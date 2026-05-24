# Google Cloud Run — Deployment Guide

This guide deploys the AI Image Generator as two Cloud Run services:
- **backend** — Express API (port 4000)
- **frontend** — Next.js (port 3000)

External dependencies (MongoDB, Redis) are **not** managed by Cloud Run. Use [MongoDB Atlas](https://www.mongodb.com/atlas) and [Redis Cloud](https://redis.io/cloud) (or GCP Memorystore) for managed options.

---

## Prerequisites

- [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install) installed and authenticated
- Docker installed locally
- A GCP project (create one at https://console.cloud.google.com)
- MongoDB Atlas cluster URI ready
- Redis connection URL ready

---

## 1. Initial Setup

### Authenticate and set project

```bash
gcloud auth login
gcloud auth configure-docker

# Set your project ID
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

## 2. Create Artifact Registry Repository

```bash
gcloud artifacts repositories create ai-image-generator \
  --repository-format=docker \
  --location=$REGION \
  --description="AI Image Generator Docker images"

# Authenticate Docker to push to Artifact Registry
gcloud auth configure-docker $REGION-docker.pkg.dev
```

Set the image base path for convenience:

```bash
export REGISTRY="$REGION-docker.pkg.dev/$PROJECT_ID/ai-image-generator"
```

---

## 3. Store Secrets in Secret Manager

Store each sensitive value as a secret so Cloud Run can inject them at runtime:

```bash
# MongoDB
echo -n "mongodb+srv://user:pass@cluster.mongodb.net/ai-image-generator" | \
  gcloud secrets create MONGODB_URI --data-file=-

# Redis
echo -n "rediss://user:pass@redis-host:6380" | \
  gcloud secrets create REDIS_URL --data-file=-

# Auth
echo -n "your-super-secret-jwt-key-min-32-chars!!" | \
  gcloud secrets create JWT_SECRET --data-file=-

# OpenAI
echo -n "sk-..." | \
  gcloud secrets create OPENAI_API_KEY --data-file=-

# Anthropic (if using)
echo -n "sk-ant-..." | \
  gcloud secrets create ANTHROPIC_API_KEY --data-file=-

# ElevenLabs (if using)
echo -n "sk_..." | \
  gcloud secrets create ELEVENLABS_API_KEY --data-file=-

# Stability AI (if using)
echo -n "sk-..." | \
  gcloud secrets create STABILITY_API_KEY --data-file=-

# Replicate (if using)
echo -n "r8_..." | \
  gcloud secrets create REPLICATE_API_TOKEN --data-file=-

# Stripe (if using)
echo -n "sk_live_..." | \
  gcloud secrets create STRIPE_SECRET_KEY --data-file=-

echo -n "whsec_..." | \
  gcloud secrets create STRIPE_WEBHOOK_SECRET --data-file=-

# Razorpay (if using)
echo -n "rzp_live_..." | \
  gcloud secrets create RAZORPAY_KEY_ID --data-file=-

echo -n "your-razorpay-secret" | \
  gcloud secrets create RAZORPAY_KEY_SECRET --data-file=-

# AWS S3
echo -n "us-east-1" | \
  gcloud secrets create AWS_REGION --data-file=-

echo -n "AKIAIOSFODNN7EXAMPLE" | \
  gcloud secrets create AWS_ACCESS_KEY_ID --data-file=-

echo -n "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" | \
  gcloud secrets create AWS_SECRET_ACCESS_KEY --data-file=-

echo -n "ai-image-generator-outputs" | \
  gcloud secrets create S3_BUCKET_NAME --data-file=-
```

---

## 4. Create a Service Account for Cloud Run

```bash
gcloud iam service-accounts create ai-image-generator-sa \
  --display-name="AI Image Generator Cloud Run SA"

export SA_EMAIL="ai-image-generator-sa@$PROJECT_ID.iam.gserviceaccount.com"

# Grant Secret Manager access
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 5. Build and Push Docker Images

### Build and push backend

```bash
docker build -t $REGISTRY/backend:latest ./backend
docker push $REGISTRY/backend:latest
```

### Build and push frontend

```bash
docker build -t $REGISTRY/frontend:latest ./frontend
docker push $REGISTRY/frontend:latest
```

> **Tip:** To build with Cloud Build instead of locally:
> ```bash
> gcloud builds submit ./backend --tag $REGISTRY/backend:latest
> gcloud builds submit ./frontend --tag $REGISTRY/frontend:latest
> ```

---

## 6. Deploy Backend to Cloud Run

> Deploy backend first so you can get its URL for the frontend's `NEXT_PUBLIC_API_URL`.

```bash
gcloud run deploy backend \
  --image=$REGISTRY/backend:latest \
  --platform=managed \
  --region=$REGION \
  --service-account=$SA_EMAIL \
  --allow-unauthenticated \
  --port=4000 \
  --min-instances=1 \
  --max-instances=10 \
  --memory=1Gi \
  --cpu=1 \
  --set-env-vars="NODE_ENV=production,PORT=4000,IMAGE_PROVIDER=openai,LLM_PROVIDER=openai,PAYMENT_PROVIDER=stripe,TOKENS_PER_USD=1000,MIN_RECHARGE_USD=5,ACCESS_TOKEN_EXPIRES_IN=24h,REFRESH_TOKEN_EXPIRES_IN=7d,JWT_EXPIRES_IN=7d,RATE_LIMIT_GENERAL_WINDOW_MS=900000,RATE_LIMIT_GENERAL_MAX=2000,RATE_LIMIT_AUTH_WINDOW_MS=900000,RATE_LIMIT_AUTH_MAX=20,RATE_LIMIT_GENERATION_WINDOW_MS=60000,RATE_LIMIT_GENERATION_MAX=60" \
  --set-secrets="MONGODB_URI=MONGODB_URI:latest,REDIS_URL=REDIS_URL:latest,JWT_SECRET=JWT_SECRET:latest,OPENAI_API_KEY=OPENAI_API_KEY:latest,ANTHROPIC_API_KEY=ANTHROPIC_API_KEY:latest,ELEVENLABS_API_KEY=ELEVENLABS_API_KEY:latest,STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest,STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest,AWS_REGION=AWS_REGION:latest,AWS_ACCESS_KEY_ID=AWS_ACCESS_KEY_ID:latest,AWS_SECRET_ACCESS_KEY=AWS_SECRET_ACCESS_KEY:latest,S3_BUCKET_NAME=S3_BUCKET_NAME:latest"
```

### Capture the backend URL

```bash
export BACKEND_URL=$(gcloud run services describe backend \
  --region=$REGION \
  --format="value(status.url)")

echo "Backend URL: $BACKEND_URL"
```

---

## 7. Deploy Frontend to Cloud Run

```bash
gcloud run deploy frontend \
  --image=$REGISTRY/frontend:latest \
  --platform=managed \
  --region=$REGION \
  --service-account=$SA_EMAIL \
  --allow-unauthenticated \
  --port=3000 \
  --min-instances=1 \
  --max-instances=10 \
  --memory=512Mi \
  --cpu=1 \
  --set-env-vars="NODE_ENV=production,NEXT_PUBLIC_API_URL=$BACKEND_URL"
```

### Capture the frontend URL

```bash
export FRONTEND_URL=$(gcloud run services describe frontend \
  --region=$REGION \
  --format="value(status.url)")

echo "Frontend URL: $FRONTEND_URL"
```

---

## 8. Update Backend CORS with Frontend URL

After both services are deployed, update the backend's `FRONTEND_URL` env var so CORS allows the frontend origin:

```bash
gcloud run services update backend \
  --region=$REGION \
  --update-env-vars="FRONTEND_URL=$FRONTEND_URL"
```

---

## 9. Verify Deployment

```bash
# Health check backend
curl $BACKEND_URL/health

# Open frontend in browser
echo "Open: $FRONTEND_URL"
```

---

## 10. Custom Domain (Optional)

Map a custom domain to either service:

```bash
# Backend API
gcloud run domain-mappings create \
  --service=backend \
  --domain=api.yourdomain.com \
  --region=$REGION

# Frontend
gcloud run domain-mappings create \
  --service=frontend \
  --domain=yourdomain.com \
  --region=$REGION
```

Then add the DNS records shown in the output to your domain registrar.

---

## Updating an Existing Deployment

Rebuild the image and deploy a new revision:

```bash
# Backend
docker build -t $REGISTRY/backend:latest ./backend
docker push $REGISTRY/backend:latest
gcloud run deploy backend --image=$REGISTRY/backend:latest --region=$REGION

# Frontend
docker build -t $REGISTRY/frontend:latest ./frontend
docker push $REGISTRY/frontend:latest
gcloud run deploy frontend --image=$REGISTRY/frontend:latest --region=$REGION
```

---

## Useful Management Commands

```bash
# List all Cloud Run services
gcloud run services list --region=$REGION

# View logs (live tail)
gcloud run services logs tail backend --region=$REGION
gcloud run services logs tail frontend --region=$REGION

# Describe a service
gcloud run services describe backend --region=$REGION

# Roll back to a previous revision
gcloud run services update-traffic backend \
  --to-revisions=backend-00001-abc=100 \
  --region=$REGION

# Delete a service (destructive)
gcloud run services delete backend --region=$REGION
gcloud run services delete frontend --region=$REGION
```

---

## Teardown

```bash
# Delete Cloud Run services
gcloud run services delete backend --region=$REGION --quiet
gcloud run services delete frontend --region=$REGION --quiet

# Delete Artifact Registry repository
gcloud artifacts repositories delete ai-image-generator \
  --location=$REGION --quiet

# Delete secrets (run for each secret name)
for secret in MONGODB_URI REDIS_URL JWT_SECRET OPENAI_API_KEY ANTHROPIC_API_KEY \
  ELEVENLABS_API_KEY STABILITY_API_KEY REPLICATE_API_TOKEN \
  STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET \
  AWS_REGION AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY S3_BUCKET_NAME; do
  gcloud secrets delete $secret --quiet
done

# Delete service account
gcloud iam service-accounts delete $SA_EMAIL --quiet
```

---

## Architecture Summary

```
Internet
   │
   ├─► Cloud Run: frontend (Next.js, port 3000)
   │         │ NEXT_PUBLIC_API_URL
   │         ▼
   └─► Cloud Run: backend (Express, port 4000)
               │
               ├─► MongoDB Atlas (external)
               ├─► Redis Cloud / Memorystore (external)
               └─► AWS S3 (external storage)
```
