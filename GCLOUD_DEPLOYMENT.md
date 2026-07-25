# Google Cloud Run — Deployment Guide

This guide deploys the PikPook as two Cloud Run services:
- **backend** — Express API (port 4000)
- **frontend** — Next.js (port 3000)

Supports two environments: **`dev`** and **`prod`**, each with isolated secrets, service names, and resource configs. Images are tagged with the git commit SHA and optionally a semantic version.

External dependencies (MongoDB, Redis) are **not** managed by Cloud Run. Use [MongoDB Atlas](https://www.mongodb.com/atlas) and [Redis Cloud](https://redis.io/cloud) (or GCP Memorystore) for managed options.

---

## Prerequisites

- [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install) installed and authenticated
- Docker installed locally
- A GCP project (create one at https://console.cloud.google.com)
- MongoDB Atlas cluster URI ready (separate clusters recommended for dev vs prod)
- Redis connection URL ready

---

## 1. Initial Setup

### Authenticate and set project

```bash
gcloud auth login
gcloud auth configure-docker

export PROJECT_ID="your-gcp-project-id"
export REGION="us-central1"

gcloud config set project $PROJECT_ID
gcloud config set run/region $REGION
```

### Enable required APIs

```bash
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  cloudbuild.googleapis.com
```

---

## 2. Set Environment and Release Tag

Set these variables at the start of every build/deploy session.

```bash
# Choose environment: dev or prod
export ENV="dev"          # or "prod"

# Release tag — git SHA (short) is the default; append a semver when cutting a release
export GIT_SHA=$(git rev-parse --short HEAD)
export IMAGE_TAG="${ENV}-${GIT_SHA}"         # e.g. dev-a1b2c3d

# For a versioned release, override with a semver tag instead:
# export RELEASE_VERSION="v1.2.0"
# export IMAGE_TAG="${ENV}-${RELEASE_VERSION}"   # e.g. prod-v1.2.0

echo "Environment : $ENV"
echo "Image tag   : $IMAGE_TAG"
```

> **Tag convention:**
> | Scenario | Tag example |
> |---|---|
> | Dev branch push | `dev-a1b2c3d` |
> | Prod hotfix | `prod-b4e5f6g` |
> | Prod release | `prod-v1.2.0` |

---

## 3. Create Artifact Registry Repository

Run once per project:

```bash
gcloud artifacts repositories create pikpook \
  --repository-format=docker \
  --location=$REGION \
  --description="PikPook Docker images"

gcloud auth configure-docker $REGION-docker.pkg.dev
```

Set the registry base path:

```bash
export REGISTRY="$REGION-docker.pkg.dev/$PROJECT_ID/pikpook"
```

---

## 4. Create Service Accounts (one per environment)

```bash
# Dev service account
gcloud iam service-accounts create ai-imggen-dev-sa \
  --display-name="PikPook Dev SA"

# Prod service account
gcloud iam service-accounts create ai-imggen-prod-sa \
  --display-name="PikPook Prod SA"

# Grant Secret Manager access to each
for env in dev prod; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:ai-imggen-${env}-sa@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor"
done
```

---

## 5. Store Secrets in Secret Manager

Secrets are namespaced by environment (`DEV__` and `PROD__` prefix) so both environments live in the same GCP project without colliding.

### Create helper function

```bash
# Usage: create_secret <ENV_PREFIX> <SECRET_NAME> <VALUE>
create_secret() {
  local prefix=$1 name=$2 value=$3
  echo -n "$value" | gcloud secrets create "${prefix}__${name}" --data-file=-
}
```

### Dev secrets

```bash
PREFIX="DEV"

create_secret $PREFIX MONGODB_URI        "mongodb+srv://user:pass@dev-cluster.mongodb.net/ai-image-gen-dev"
create_secret $PREFIX REDIS_URL          "rediss://user:pass@dev-redis-host:6380"
create_secret $PREFIX JWT_SECRET         "dev-super-secret-jwt-key-min-32-chars!!"
create_secret $PREFIX OPENAI_API_KEY     "sk-..."
create_secret $PREFIX ANTHROPIC_API_KEY  "sk-ant-..."
create_secret $PREFIX ELEVENLABS_API_KEY "sk_..."
create_secret $PREFIX STABILITY_API_KEY  "sk-..."
create_secret $PREFIX REPLICATE_API_TOKEN "r8_..."
create_secret $PREFIX STRIPE_SECRET_KEY  "sk_test_..."
create_secret $PREFIX STRIPE_WEBHOOK_SECRET "whsec_..."
create_secret $PREFIX RAZORPAY_KEY_ID    "rzp_test_..."
create_secret $PREFIX RAZORPAY_KEY_SECRET "dev-razorpay-secret"
create_secret $PREFIX AWS_REGION         "us-east-1"
create_secret $PREFIX AWS_ACCESS_KEY_ID  "AKIAIOSFODNN7EXAMPLE"
create_secret $PREFIX AWS_SECRET_ACCESS_KEY "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
create_secret $PREFIX S3_BUCKET_NAME     "ai-image-gen-dev-outputs"
```

### Prod secrets

```bash
PREFIX="PROD"

create_secret $PREFIX MONGODB_URI        "mongodb+srv://user:pass@prod-cluster.mongodb.net/ai-image-gen"
create_secret $PREFIX REDIS_URL          "rediss://user:pass@prod-redis-host:6380"
create_secret $PREFIX JWT_SECRET         "prod-super-secret-jwt-key-min-32-chars!!"
create_secret $PREFIX OPENAI_API_KEY     "sk-..."
create_secret $PREFIX ANTHROPIC_API_KEY  "sk-ant-..."
create_secret $PREFIX ELEVENLABS_API_KEY "sk_..."
create_secret $PREFIX STABILITY_API_KEY  "sk-..."
create_secret $PREFIX REPLICATE_API_TOKEN "r8_..."
create_secret $PREFIX STRIPE_SECRET_KEY  "sk_live_..."
create_secret $PREFIX STRIPE_WEBHOOK_SECRET "whsec_..."
create_secret $PREFIX RAZORPAY_KEY_ID    "rzp_live_..."
create_secret $PREFIX RAZORPAY_KEY_SECRET "prod-razorpay-secret"
create_secret $PREFIX AWS_REGION         "us-east-1"
create_secret $PREFIX AWS_ACCESS_KEY_ID  "AKIAIOSFODNN7EXAMPLE"
create_secret $PREFIX AWS_SECRET_ACCESS_KEY "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
create_secret $PREFIX S3_BUCKET_NAME     "ai-image-gen-prod-outputs"
```

### Update an existing secret value

```bash
# Example: rotate prod JWT secret
echo -n "new-prod-jwt-secret-min-32-chars!!" | \
  gcloud secrets versions add PROD__JWT_SECRET --data-file=-
```

---

## 6. Build and Push Backend Docker Image

Tag images with the release tag set in step 2. A `env-latest` floating tag is also pushed for quick reference.

> The frontend image is built later (step 8.5), **after** the backend URL is known — Next.js bakes every `NEXT_PUBLIC_*` var into the JS bundle at `docker build` time, so `NEXT_PUBLIC_API_URL` has to be passed as a `--build-arg` before the backend even exists. Setting it later via `gcloud run deploy --set-env-vars` has no effect on an already-built image.

```bash
export BACKEND_IMAGE="$REGISTRY/backend"
export FRONTEND_IMAGE="$REGISTRY/frontend"

docker build -t $BACKEND_IMAGE:$IMAGE_TAG ./backend
docker tag  $BACKEND_IMAGE:$IMAGE_TAG $BACKEND_IMAGE:${ENV}-latest
docker push $BACKEND_IMAGE:$IMAGE_TAG
docker push $BACKEND_IMAGE:${ENV}-latest
```

> **Using Cloud Build instead of local Docker:**
> ```bash
> gcloud builds submit ./backend \
>   --tag $BACKEND_IMAGE:$IMAGE_TAG
> docker tag $BACKEND_IMAGE:$IMAGE_TAG $BACKEND_IMAGE:${ENV}-latest   # tag locally after push
> ```

---

## 7. Environment-Specific Config

Define resource and env-var differences between `dev` and `prod`:

```bash
if [ "$ENV" = "prod" ]; then
  # Prod: always-warm instances, higher memory, tighter rate limits
  MIN_INSTANCES_BACKEND=1
  MAX_INSTANCES_BACKEND=20
  MEMORY_BACKEND="1Gi"
  MIN_INSTANCES_FRONTEND=1
  MAX_INSTANCES_FRONTEND=10
  MEMORY_FRONTEND="512Mi"
  NODE_ENV_VALUE="production"
  RATE_LIMIT_GENERAL_MAX=2000
  RATE_LIMIT_AUTH_MAX=20
  RATE_LIMIT_GEN_MAX=60
else
  # Dev: scale-to-zero, smaller footprint
  MIN_INSTANCES_BACKEND=0
  MAX_INSTANCES_BACKEND=5
  MEMORY_BACKEND="512Mi"
  MIN_INSTANCES_FRONTEND=0
  MAX_INSTANCES_FRONTEND=3
  MEMORY_FRONTEND="256Mi"
  NODE_ENV_VALUE="development"
  RATE_LIMIT_GENERAL_MAX=5000   # relaxed for testing
  RATE_LIMIT_AUTH_MAX=100
  RATE_LIMIT_GEN_MAX=200
fi

# Service names include environment suffix
export SVC_BACKEND="backend-${ENV}"
export SVC_FRONTEND="frontend-${ENV}"
export SA_EMAIL="ai-imggen-${ENV}-sa@$PROJECT_ID.iam.gserviceaccount.com"

# Secret references use the env prefix
export SECRET_PREFIX="${ENV^^}"   # DEV or PROD (uppercased)
```

---

## 8. Deploy Backend to Cloud Run

> Deploy backend first to capture its URL for the frontend.

> **Why `FRONTEND_URL` is set here even though the frontend doesn't exist yet:** Cloud Run service URLs are predictable (`SERVICE-PROJECT_NUMBER.REGION.run.app`), so we compute it up front. This matters because `--set-env-vars` **replaces the entire env-var set** on the revision it creates (unlike `--update-env-vars`, which merges). If `FRONTEND_URL` is left out of this base list, any later redeploy that reuses this same command wipes out the value patched in by step 10 and silently falls back to the app's `http://localhost:3000` default — which is what causes Cashfree's `return_url`/`notify_url` to point at localhost in production. Always include `FRONTEND_URL` here, and prefer `--update-env-vars` (not `--set-env-vars`) for one-off patches to a live service.

```bash
export PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
export FRONTEND_URL_PREDICTED="https://${SVC_FRONTEND}-${PROJECT_NUMBER}.${REGION}.run.app"

gcloud run deploy $SVC_BACKEND \
  --image=$BACKEND_IMAGE:$IMAGE_TAG \
  --platform=managed \
  --region=$REGION \
  --service-account=$SA_EMAIL \
  --allow-unauthenticated \
  --port=4000 \
  --min-instances=$MIN_INSTANCES_BACKEND \
  --max-instances=$MAX_INSTANCES_BACKEND \
  --memory=$MEMORY_BACKEND \
  --cpu=1 \
  --tag=$IMAGE_TAG \
  --set-env-vars="\
NODE_ENV=$NODE_ENV_VALUE,\
PORT=4000,\
FRONTEND_URL=$FRONTEND_URL_PREDICTED,\
IMAGE_PROVIDER=openai,\
LLM_PROVIDER=openai,\
PAYMENT_PROVIDER=stripe,\
TOKENS_PER_USD=1000,\
MIN_RECHARGE_USD=5,\
ACCESS_TOKEN_EXPIRES_IN=24h,\
REFRESH_TOKEN_EXPIRES_IN=7d,\
JWT_EXPIRES_IN=7d,\
RATE_LIMIT_GENERAL_WINDOW_MS=900000,\
RATE_LIMIT_GENERAL_MAX=$RATE_LIMIT_GENERAL_MAX,\
RATE_LIMIT_AUTH_WINDOW_MS=900000,\
RATE_LIMIT_AUTH_MAX=$RATE_LIMIT_AUTH_MAX,\
RATE_LIMIT_GENERATION_WINDOW_MS=60000,\
RATE_LIMIT_GENERATION_MAX=$RATE_LIMIT_GEN_MAX" \
  --set-secrets="\
MONGODB_URI=${SECRET_PREFIX}__MONGODB_URI:latest,\
REDIS_URL=${SECRET_PREFIX}__REDIS_URL:latest,\
JWT_SECRET=${SECRET_PREFIX}__JWT_SECRET:latest,\
OPENAI_API_KEY=${SECRET_PREFIX}__OPENAI_API_KEY:latest,\
ANTHROPIC_API_KEY=${SECRET_PREFIX}__ANTHROPIC_API_KEY:latest,\
ELEVENLABS_API_KEY=${SECRET_PREFIX}__ELEVENLABS_API_KEY:latest,\
STRIPE_SECRET_KEY=${SECRET_PREFIX}__STRIPE_SECRET_KEY:latest,\
STRIPE_WEBHOOK_SECRET=${SECRET_PREFIX}__STRIPE_WEBHOOK_SECRET:latest,\
AWS_REGION=${SECRET_PREFIX}__AWS_REGION:latest,\
AWS_ACCESS_KEY_ID=${SECRET_PREFIX}__AWS_ACCESS_KEY_ID:latest,\
AWS_SECRET_ACCESS_KEY=${SECRET_PREFIX}__AWS_SECRET_ACCESS_KEY:latest,\
S3_BUCKET_NAME=${SECRET_PREFIX}__S3_BUCKET_NAME:latest"
```

### Capture the backend URL

```bash
export BACKEND_URL=$(gcloud run services describe $SVC_BACKEND \
  --region=$REGION \
  --format="value(status.url)")

echo "[$ENV] Backend URL: $BACKEND_URL"
```

---

## 8.5 Build and Push Frontend Docker Image

Now that `$BACKEND_URL` is known, build the frontend image with it baked in via `--build-arg`. `NEXT_PUBLIC_APP_URL` reuses the same `$FRONTEND_URL_PREDICTED` computed in step 8 (Cloud Run's predictable URL format: `SERVICE-PROJECT_NUMBER.REGION.run.app`), so it doesn't require a prior frontend deploy to know its own URL.

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=$BACKEND_URL \
  --build-arg NEXT_PUBLIC_APP_URL=$FRONTEND_URL_PREDICTED \
  -t $FRONTEND_IMAGE:$IMAGE_TAG ./frontend
docker tag  $FRONTEND_IMAGE:$IMAGE_TAG $FRONTEND_IMAGE:${ENV}-latest
docker push $FRONTEND_IMAGE:$IMAGE_TAG
docker push $FRONTEND_IMAGE:${ENV}-latest
```

> **Using Cloud Build instead of local Docker:**
> ```bash
> gcloud builds submit ./frontend \
>   --tag $FRONTEND_IMAGE:$IMAGE_TAG \
>   --substitutions=_NEXT_PUBLIC_API_URL=$BACKEND_URL,_NEXT_PUBLIC_APP_URL=$FRONTEND_URL_PREDICTED
> # requires a cloudbuild.yaml that forwards these substitutions to `docker build --build-arg`
> ```

---

## 9. Deploy Frontend to Cloud Run

```bash
gcloud run deploy $SVC_FRONTEND \
  --image=$FRONTEND_IMAGE:$IMAGE_TAG \
  --platform=managed \
  --region=$REGION \
  --service-account=$SA_EMAIL \
  --allow-unauthenticated \
  --port=3000 \
  --min-instances=$MIN_INSTANCES_FRONTEND \
  --max-instances=$MAX_INSTANCES_FRONTEND \
  --memory=$MEMORY_FRONTEND \
  --cpu=1 \
  --tag=$IMAGE_TAG \
  --set-env-vars="NODE_ENV=$NODE_ENV_VALUE" \
  --set-secrets="NEXTAUTH_SECRET=${SECRET_PREFIX}__NEXTAUTH_SECRET:latest"
```

`NEXTAUTH_SECRET` is required in production — without it every `/api/auth/*` route (including `/api/auth/providers`) 500s. `NEXTAUTH_URL` / OAuth client secrets aren't needed here: the app now sets `trustHost: true` (Cloud Run's host is trusted from the proxy headers) and Google/GitHub sign-in is disabled outside development, leaving only the Credentials provider in prod.

> `NEXT_PUBLIC_API_URL` is deliberately **not** set here via `--set-env-vars` — it was already baked into the image at build time (step 8.5) and a runtime env var of the same name would have no effect on the compiled JS.

### Capture the frontend URL

```bash
export FRONTEND_URL=$(gcloud run services describe $SVC_FRONTEND \
  --region=$REGION \
  --format="value(status.url)")

echo "[$ENV] Frontend URL: $FRONTEND_URL"
```

---

## 10. Update Backend CORS

`FRONTEND_URL` was already set to its predicted value in step 8, so this step is a confirmation, not the first time it's set — reconfirm it now that the frontend's actual URL is known (it should match the prediction unless a custom domain is in play), and add `CORS_ADDITIONAL_ORIGINS` for the frontend's per-revision tagged URL (`--tag=$IMAGE_TAG` gives it a URL distinct from the base service URL) so requests from that tagged URL aren't rejected:

```bash
export FRONTEND_TAGGED_URL=$(gcloud run services describe $SVC_FRONTEND \
  --region=$REGION \
  --format="value(status.traffic[0].url)")

gcloud run services update $SVC_BACKEND \
  --region=$REGION \
  --update-env-vars="FRONTEND_URL=$FRONTEND_URL,CORS_ADDITIONAL_ORIGINS=$FRONTEND_TAGGED_URL"
```

---

## 11. Verify Deployment

```bash
curl $BACKEND_URL/health
echo "[$ENV] Frontend: $FRONTEND_URL"
```

---

## 12. Canary / Traffic Splitting (Prod only)

Cloud Run revision tags (set via `--tag` above) enable traffic splitting. Use this to canary a new revision before routing 100% traffic:

```bash
# Send 10% of prod traffic to the new revision, 90% to stable
gcloud run services update-traffic backend-prod \
  --region=$REGION \
  --to-tags=$IMAGE_TAG=10,STABLE=90

# Promote to 100% when confident
gcloud run services update-traffic backend-prod \
  --region=$REGION \
  --to-tags=$IMAGE_TAG=100

# Or roll back instantly
gcloud run services update-traffic backend-prod \
  --region=$REGION \
  --to-tags=STABLE=100
```

---

## 13. Custom Domain (Optional)

```bash
# Prod backend API
gcloud run domain-mappings create \
  --service=backend-prod \
  --domain=api.yourdomain.com \
  --region=$REGION

# Prod frontend
gcloud run domain-mappings create \
  --service=frontend-prod \
  --domain=yourdomain.com \
  --region=$REGION

# Dev frontend (subdomain)
gcloud run domain-mappings create \
  --service=frontend-dev \
  --domain=dev.yourdomain.com \
  --region=$REGION
```

---

## Updating an Existing Deployment

Set `ENV` and compute a new `IMAGE_TAG`, then repeat steps 6–10. The backend service already exists, so its URL can be captured up front instead of guessing it:

```bash
export ENV="prod"
export GIT_SHA=$(git rev-parse --short HEAD)
export IMAGE_TAG="${ENV}-${GIT_SHA}"

export BACKEND_URL=$(gcloud run services describe backend-prod --region=$REGION --format="value(status.url)")
export PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
export FRONTEND_URL_PREDICTED="https://frontend-prod-${PROJECT_NUMBER}.${REGION}.run.app"

# Rebuild and push (frontend needs NEXT_PUBLIC_* baked in — see step 8.5)
docker build -t $BACKEND_IMAGE:$IMAGE_TAG ./backend && docker push $BACKEND_IMAGE:$IMAGE_TAG
docker build \
  --build-arg NEXT_PUBLIC_API_URL=$BACKEND_URL \
  --build-arg NEXT_PUBLIC_APP_URL=$FRONTEND_URL_PREDICTED \
  -t $FRONTEND_IMAGE:$IMAGE_TAG ./frontend && docker push $FRONTEND_IMAGE:$IMAGE_TAG

# Re-deploy (Cloud Run creates a new revision automatically)
gcloud run deploy backend-prod --image=$BACKEND_IMAGE:$IMAGE_TAG --region=$REGION
gcloud run deploy frontend-prod --image=$FRONTEND_IMAGE:$IMAGE_TAG --region=$REGION
```

> Omitting env-var flags here is intentional and safe: `gcloud run deploy` with no `--set-env-vars`/`--update-env-vars` carries forward the previous revision's env vars (including `FRONTEND_URL`) unchanged. If you instead re-run the full step 8 command, that's also safe now that it includes `FRONTEND_URL=$FRONTEND_URL_PREDICTED` — just don't hand-edit that list to drop it, since `--set-env-vars` replaces the whole set rather than merging.

---

## Useful Management Commands

```bash
# List all services across environments
gcloud run services list --region=$REGION

# View live logs
gcloud run services logs tail backend-dev  --region=$REGION
gcloud run services logs tail backend-prod --region=$REGION

# List revisions and their tags
gcloud run revisions list --service=backend-prod --region=$REGION

# Describe a service
gcloud run services describe backend-prod --region=$REGION

# List all image tags in the registry
gcloud artifacts docker tags list $REGISTRY/backend
```

---

## Teardown

```bash
# Set ENV to the environment you want to tear down
export ENV="dev"    # or "prod"

# Delete Cloud Run services
gcloud run services delete backend-${ENV}  --region=$REGION --quiet
gcloud run services delete frontend-${ENV} --region=$REGION --quiet

# Delete secrets for this environment
export SECRET_PREFIX="${ENV^^}"
for secret in MONGODB_URI REDIS_URL JWT_SECRET OPENAI_API_KEY ANTHROPIC_API_KEY \
  ELEVENLABS_API_KEY STABILITY_API_KEY REPLICATE_API_TOKEN \
  STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET \
  AWS_REGION AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY S3_BUCKET_NAME; do
  gcloud secrets delete "${SECRET_PREFIX}__${secret}" --quiet
done

# Delete service account for this environment
gcloud iam service-accounts delete \
  "ai-imggen-${ENV}-sa@$PROJECT_ID.iam.gserviceaccount.com" --quiet

# Delete Artifact Registry (deletes ALL images — run only if tearing down everything)
gcloud artifacts repositories delete pikpook \
  --location=$REGION --quiet
```

---

## Architecture Summary

```
Internet
   │
   ├─► Cloud Run: frontend-dev  (Next.js, port 3000) ─── tag: dev-<sha>
   ├─► Cloud Run: frontend-prod (Next.js, port 3000) ─── tag: prod-<sha> / prod-v1.x.x
   │
   │   each frontend calls its own backend via NEXT_PUBLIC_API_URL
   │
   ├─► Cloud Run: backend-dev  (Express, port 4000) ─── DEV__ secrets, scale-to-zero
   └─► Cloud Run: backend-prod (Express, port 4000) ─── PROD__ secrets, min 1 instance
               │
               ├─► MongoDB Atlas  (separate clusters for dev / prod)
               ├─► Redis Cloud / Memorystore
               └─► AWS S3  (separate buckets: ai-image-gen-dev-outputs / prod-outputs)
```

| | Dev | Prod |
|---|---|---|
| Service names | `backend-dev`, `frontend-dev` | `backend-prod`, `frontend-prod` |
| Image tag | `dev-<git-sha>` | `prod-<git-sha>` or `prod-v1.x.x` |
| Secret prefix | `DEV__` | `PROD__` |
| Min instances | 0 (scale to zero) | 1 (always warm) |
| Max instances | 5 / 3 | 20 / 10 |
| Memory (backend) | 512Mi | 1Gi |
| Rate limits | Relaxed | Standard |
