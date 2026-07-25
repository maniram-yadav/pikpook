# Google Cloud Run — Deployment Guide

This guide deploys the PikPook as two Cloud Run services:
- **backend** — Express API (port 4000)
- **frontend** — Next.js (port 3000)

Supports two environments: **`dev`** and **`prod`**, each with isolated secrets, service names, and resource configs. Images are tagged with the git commit SHA and optionally a semantic version.

External dependencies (MongoDB, Redis) are **not** managed by Cloud Run. Use [MongoDB Atlas](https://www.mongodb.com/atlas) for MongoDB. Redis is self-hosted as a `redis:7-alpine` container on a Compute Engine VM (see [step 4](#4-set-up-self-hosted-redis-compute-engine)), reachable from Cloud Run over a private VPC connector — no public IP, no managed-Redis bill.

---

## Prerequisites

- [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install) installed and authenticated
- Docker installed locally
- A GCP project (create one at https://console.cloud.google.com)
- MongoDB Atlas cluster URI ready (separate clusters recommended for dev vs prod)
- `openssl` available locally (used to generate the Redis password)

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

## 4. Set Up Self-Hosted Redis (Compute Engine)

Redis runs as a plain `redis:7-alpine` container (the same image as [docker-compose.yml](backend/docker-compose.yml)) on a small Compute Engine VM with no public IP. Cloud Run can't reach a VM directly — its outbound traffic stays inside Google's network by default — so a **Serverless VPC Access connector** bridges the two: Cloud Run pushes traffic into the VPC, and the VM listens on its internal IP in that same VPC. A firewall rule restricted to the connector's IP range is the only thing allowed to reach port 6379.

> This single VM serves **both** `dev` and `prod`, separated by Redis DB index (0 and 1), to keep cost down. For full isolation, repeat this section with a `-${ENV}` suffix on every resource name and use a separate VM per environment.

### Enable additional APIs

```bash
gcloud services enable compute.googleapis.com vpcaccess.googleapis.com
```

### Create a Serverless VPC Access connector

```bash
gcloud compute networks vpc-access connectors create redis-connector \
  --region=$REGION \
  --network=default \
  --range=10.8.0.0/28 \
  --min-instances=2 \
  --max-instances=3 \
  --machine-type=e2-micro
```

### Create a firewall rule restricted to the connector's range

```bash
gcloud compute firewall-rules create allow-redis-from-connector \
  --network=default \
  --direction=INGRESS \
  --action=ALLOW \
  --rules=tcp:6379 \
  --source-ranges=10.8.0.0/28 \
  --target-tags=redis-server
```

### Generate and store a Redis password

```bash
export REDIS_PASSWORD=$(openssl rand -base64 24)
echo -n "$REDIS_PASSWORD" | gcloud secrets create REDIS_PASSWORD --data-file=-
```

### Create a persistent disk for Redis data

```bash
export ZONE="${REGION}-a"

gcloud compute disks create redis-data-disk \
  --size=10GB \
  --zone=$ZONE \
  --type=pd-ssd
```

### Create the VM (Container-Optimized OS running the Redis container)

```bash
gcloud compute instances create-with-container redis-vm \
  --zone=$ZONE \
  --machine-type=e2-small \
  --network=default \
  --no-address \
  --tags=redis-server \
  --disk=name=redis-data-disk,mode=rw,device-name=redis-data \
  --container-image=redis:7-alpine \
  --container-mount-disk=mount-path=/data,name=redis-data \
  --container-arg="--requirepass" \
  --container-arg="$REDIS_PASSWORD" \
  --container-arg="--appendonly" \
  --container-arg="yes" \
  --container-restart-policy=always
```

> `--no-address` means the VM has no public IP — it's reachable only from inside the VPC (i.e. through the connector), matching the "not managed by Cloud Run, but not exposed to the internet either" goal.

### Capture the internal IP and build REDIS_URL

```bash
export REDIS_INTERNAL_IP=$(gcloud compute instances describe redis-vm \
  --zone=$ZONE \
  --format="value(networkInterfaces[0].networkIP)")

export REDIS_URL_DEV="redis://:${REDIS_PASSWORD}@${REDIS_INTERNAL_IP}:6379/0"
export REDIS_URL_PROD="redis://:${REDIS_PASSWORD}@${REDIS_INTERNAL_IP}:6379/1"

echo "Redis internal IP : $REDIS_INTERNAL_IP"
echo "Dev REDIS_URL      : $REDIS_URL_DEV"
echo "Prod REDIS_URL     : $REDIS_URL_PROD"
```

Use `$REDIS_URL_DEV` / `$REDIS_URL_PROD` for the `REDIS_URL` secret in the next step, and pass `--vpc-connector=redis-connector --vpc-egress=private-ranges-only` on every backend Cloud Run deploy (already included in [step 9](#9-deploy-backend-to-cloud-run)) so the backend can actually reach `$REDIS_INTERNAL_IP`.

---

## 5. Create Service Accounts (one per environment)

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

## 6. Store Secrets in Secret Manager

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
create_secret $PREFIX REDIS_URL          "$REDIS_URL_DEV"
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
create_secret $PREFIX REDIS_URL          "$REDIS_URL_PROD"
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

## 7. Build and Push Docker Images

Tag images with the release tag set in step 2. A `env-latest` floating tag is also pushed for quick reference.

```bash
export BACKEND_IMAGE="$REGISTRY/backend"
export FRONTEND_IMAGE="$REGISTRY/frontend"

# Backend
docker build -t $BACKEND_IMAGE:$IMAGE_TAG ./backend
docker tag  $BACKEND_IMAGE:$IMAGE_TAG $BACKEND_IMAGE:${ENV}-latest
docker push $BACKEND_IMAGE:$IMAGE_TAG
docker push $BACKEND_IMAGE:${ENV}-latest

# Frontend
docker build -t $FRONTEND_IMAGE:$IMAGE_TAG ./frontend
docker tag  $FRONTEND_IMAGE:$IMAGE_TAG $FRONTEND_IMAGE:${ENV}-latest
docker push $FRONTEND_IMAGE:$IMAGE_TAG
docker push $FRONTEND_IMAGE:${ENV}-latest
```


```bash
export PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
export FRONTEND_URL_PREDICTED="https://${SVC_FRONTEND}-${PROJECT_NUMBER}.${REGION}.run.app"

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
> gcloud builds submit ./backend \
>   --tag $BACKEND_IMAGE:$IMAGE_TAG
> docker tag $BACKEND_IMAGE:$IMAGE_TAG $BACKEND_IMAGE:${ENV}-latest   # tag locally after push
>
> gcloud builds submit ./frontend \
>   --tag $FRONTEND_IMAGE:$IMAGE_TAG
> ```

---

## 8. Environment-Specific Config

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

## 9. Deploy Backend to Cloud Run

> Deploy backend first to capture its URL for the frontend.

> **Why `FRONTEND_URL` is set here even though the frontend doesn't exist yet:** Cloud Run service URLs are predictable (`SERVICE-PROJECT_NUMBER.REGION.run.app`), so we compute it up front. This matters because `--set-env-vars` **replaces the entire env-var set** on the revision it creates (unlike `--update-env-vars`, which merges). If `FRONTEND_URL` is left out of this base list, any later redeploy that reuses this same command wipes out the value patched in by step 11 and silently falls back to the app's `http://localhost:3000` default — which is what causes Cashfree's `return_url`/`notify_url` to point at localhost in production. Always include `FRONTEND_URL` here, and prefer `--update-env-vars` (not `--set-env-vars`) for one-off patches to a live service.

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
  --vpc-connector=redis-connector \
  --vpc-egress=private-ranges-only \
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

## 10. Deploy Frontend to Cloud Run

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
  --set-env-vars="NODE_ENV=$NODE_ENV_VALUE,NEXT_PUBLIC_API_URL=$BACKEND_URL"
```

### Capture the frontend URL

```bash
export FRONTEND_URL=$(gcloud run services describe $SVC_FRONTEND \
  --region=$REGION \
  --format="value(status.url)")

echo "[$ENV] Frontend URL: $FRONTEND_URL"
```

---

## 11. Update Backend CORS

`FRONTEND_URL` was already set to its predicted value in step 9, so this step is a confirmation, not the first time it's set — reconfirm it now that the frontend's actual URL is known (it should match the prediction unless a custom domain is in play):

```bash
gcloud run services update $SVC_BACKEND \
  --region=$REGION \
  --update-env-vars="FRONTEND_URL=$FRONTEND_URL"
```

---

## 12. Verify Deployment

```bash
curl $BACKEND_URL/health
echo "[$ENV] Frontend: $FRONTEND_URL"
```

---

## 13. Canary / Traffic Splitting (Prod only)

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

## 14. Custom Domain (GoDaddy → Cloud Run)

Cloud Run's `domain-mappings` feature lets you point a domain you bought on GoDaddy straight at a Cloud Run service. Domain mapping is only available in [certain regions](https://cloud.google.com/run/docs/mapping-custom-domains) — if `$REGION` isn't supported, map the domain in a supported region (e.g. `us-central1`) even if your services run elsewhere, or front Cloud Run with a Global External HTTPS Load Balancer instead (see [note](#alternative-load-balancer--cloud-run) below).

### 14.1 Verify domain ownership

Google requires proof you own the domain before it will map it. Run:

```bash
gcloud domains verify yourdomain.com
```

This opens a browser flow via **Google Search Console**. Sign in with the same account used for `gcloud auth login`, then add/confirm the domain as a property. Search Console will show a TXT record — add it in GoDaddy:

1. GoDaddy → **My Products** → your domain → **DNS** → **Manage DNS**
2. Add a record: Type `TXT`, Name `@`, Value `<the string Search Console gave you>`, TTL 1 hour
3. Back in Search Console, click **Verify** (DNS can take a few minutes to a few hours to propagate)

> If the domain is already a verified property in Search Console under this Google account, you can skip straight to the next step.

### 14.2 Create the domain mappings

```bash
# Prod backend API
gcloud run domain-mappings create \
  --service=backend-prod \
  --domain=api.yourdomain.com \
  --region=$REGION

# Prod frontend (apex/root domain)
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

If a mapping fails with a permission/ownership error, the domain (or its apex, for subdomains) isn't verified yet under the account running `gcloud` — redo step 14.1.

### 14.3 Get the DNS records Cloud Run expects

```bash
gcloud run domain-mappings describe \
  --domain=yourdomain.com \
  --region=$REGION \
  --format="table(status.resourceRecords)"
```

Repeat for `api.yourdomain.com` and `dev.yourdomain.com`. Each mapping returns either:
- **Apex domain (`yourdomain.com`)** → a set of `A` and `AAAA` records (Cloud Run doesn't support CNAME at the root)
- **Subdomain (`api.yourdomain.com`, `dev.yourdomain.com`)** → a single `CNAME` record pointing to `ghs.googlehosted.com.`

### 14.4 Add the records in GoDaddy

In GoDaddy → **DNS Management** for the domain:

| Cloud Run needs | GoDaddy record | Name | Value | TTL |
|---|---|---|---|---|
| Apex `A` records | Type `A` | `@` | each IP from step 14.3 (add one row per IP) | 1 hour |
| Apex `AAAA` records | Type `AAAA` | `@` | each IPv6 from step 14.3 | 1 hour |
| Subdomain `CNAME` | Type `CNAME` | `api` (or `dev`) | `ghs.googlehosted.com.` | 1 hour |

Notes specific to GoDaddy:
- GoDaddy auto-creates a default `A @ Parked` record and sometimes a wildcard `CNAME` — delete/edit those if they conflict with the ones above (only one set of records per name/type is allowed).
- GoDaddy typically doesn't allow a `CNAME` at `@` (the apex) — this is why Cloud Run gives you `A`/`AAAA` records for apex domains instead.
- Leave "Forwarding" off for `yourdomain.com` in GoDaddy if it's set up — forwarding conflicts with serving the domain directly from Cloud Run.

### 14.5 Wait for propagation and SSL provisioning

```bash
# Poll mapping status until CertificateStatus is CERTIFICATE_STATUS_ACTIVE
gcloud run domain-mappings describe \
  --domain=yourdomain.com \
  --region=$REGION \
  --format="value(status.conditions)"
```

DNS propagation from GoDaddy is usually 10–60 minutes; Google's managed SSL certificate provisions automatically after DNS resolves correctly and can take up to ~24 hours (usually much faster). Once active:

```bash
curl -I https://yourdomain.com
curl -I https://api.yourdomain.com
```

#### Alternative: Load Balancer + Cloud Run

If your Cloud Run region doesn't support domain mappings, or you want a CDN, Cloud Armor, or multiple services under one domain via URL paths, create a **Global External HTTPS Load Balancer** with a **Serverless NEG** pointing at each Cloud Run service, then in GoDaddy point the domain's `A`/`AAAA` records at the load balancer's static IP instead of using `domain-mappings`. This is more setup but removes the region restriction.

---

## Updating an Existing Deployment

Set `ENV` and compute a new `IMAGE_TAG`, then repeat steps 7–11:

```bash
export ENV="prod"
export GIT_SHA=$(git rev-parse --short HEAD)
export IMAGE_TAG="${ENV}-${GIT_SHA}"

# Rebuild and push
docker build -t $BACKEND_IMAGE:$IMAGE_TAG ./backend && docker push $BACKEND_IMAGE:$IMAGE_TAG
docker build -t $FRONTEND_IMAGE:$IMAGE_TAG ./frontend && docker push $FRONTEND_IMAGE:$IMAGE_TAG

# Re-deploy (Cloud Run creates a new revision automatically)
gcloud run deploy backend-prod --image=$BACKEND_IMAGE:$IMAGE_TAG --region=$REGION
gcloud run deploy frontend-prod --image=$FRONTEND_IMAGE:$IMAGE_TAG --region=$REGION
```

> Omitting env-var flags here is intentional and safe: `gcloud run deploy` with no `--set-env-vars`/`--update-env-vars` carries forward the previous revision's env vars (including `FRONTEND_URL`) unchanged. If you instead re-run the full step 9 command, that's also safe now that it includes `FRONTEND_URL=$FRONTEND_URL_PREDICTED` — just don't hand-edit that list to drop it, since `--set-env-vars` replaces the whole set rather than merging.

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

# Check the Redis VM is running and see its container logs
gcloud compute instances describe redis-vm --zone=$ZONE --format="value(status)"
gcloud compute ssh redis-vm --zone=$ZONE --command="docker logs \$(docker ps -q --filter ancestor=redis:7-alpine)"

# Ping Redis from inside the VM (sanity check, requires the password)
gcloud compute ssh redis-vm --zone=$ZONE --command="docker exec \$(docker ps -q --filter ancestor=redis:7-alpine) redis-cli -a '$REDIS_PASSWORD' ping"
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

### Tear down shared Redis infrastructure

The Redis VM, disk, connector, and firewall rule are shared by both environments — only delete these once, when tearing down everything:

```bash
gcloud compute instances delete redis-vm --zone=$ZONE --quiet
gcloud compute disks delete redis-data-disk --zone=$ZONE --quiet
gcloud compute firewall-rules delete allow-redis-from-connector --quiet
gcloud compute networks vpc-access connectors delete redis-connector --region=$REGION --quiet
gcloud secrets delete REDIS_PASSWORD --quiet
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
               ├─► [redis-connector] (Serverless VPC Access) ─► redis-vm (Compute Engine, no public IP)
               │                                                 redis:7-alpine container, DB 0 = dev, DB 1 = prod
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
