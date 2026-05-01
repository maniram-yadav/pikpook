# AI Image Generator — AWS EKS Deployment Guide

Production deployment guide for the AI Image Generator SaaS on AWS using Docker, Kubernetes (EKS), ALB, auto-scaling, and full observability.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                         Internet                                  │
└─────────────────────────┬────────────────────────────────────────┘
                          │
                   ┌──────▼──────┐
                   │  Route 53   │  DNS: app.yourdomain.com
                   │             │       api.yourdomain.com
                   └──────┬──────┘
                          │
                   ┌──────▼──────┐
                   │ CloudFront  │  CDN + DDoS (optional for static)
                   └──────┬──────┘
                          │
              ┌───────────▼───────────┐
              │  AWS ALB              │  SSL Termination (ACM cert)
              │  (AWS LB Controller)  │  HTTP→HTTPS redirect
              └───────────┬───────────┘
                          │
              ┌───────────▼──────────────────┐
              │   EKS Cluster                │
              │   (ai-image-generator-ns)    │
              │                              │
              │  ┌──────────┐ ┌──────────┐  │
              │  │ Frontend │ │ Backend  │  │
              │  │  Pods    │ │  Pods    │  │
              │  │ (2-5)    │ │ (3-10)   │  │
              │  └──────────┘ └────┬─────┘  │
              │                    │        │
              │             ┌──────▼──────┐ │
              │             │ Worker Pods │ │
              │             │  (2-20)     │ │
              │             │ BullMQ+KEDA │ │
              │             └─────────────┘ │
              └──────────────────────────────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                │
  ┌──────▼──────┐  ┌──────▼──────┐  ┌─────▼──────┐
  │  MongoDB    │  │  ElastiCache │  │   AWS S3   │
  │  Atlas /    │  │   Redis      │  │  (storage) │
  │  DocumentDB │  │  (6379)      │  │            │
  └─────────────┘  └─────────────┘  └────────────┘
```

**Components:**
| Component | AWS Service | Purpose |
|-----------|------------|---------|
| DNS | Route 53 | Domain routing |
| CDN | CloudFront | Static asset caching |
| Load Balancer | ALB (via AWS LB Controller) | L7 routing, SSL |
| Kubernetes | EKS | Container orchestration |
| Container Registry | ECR | Docker image storage |
| Database | MongoDB Atlas or DocumentDB | Data persistence |
| Cache / Queue | ElastiCache Redis | BullMQ + rate limiting |
| Object Storage | S3 | Generated images/videos |
| SSL Certificates | ACM | TLS termination |
| Secrets | AWS Secrets Manager | API keys & credentials |
| Monitoring | CloudWatch + Prometheus + Grafana | Metrics & alerting |
| CI/CD | GitHub Actions | Automated deployments |

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [AWS Account Setup](#2-aws-account-setup)
3. [VPC & Networking](#3-vpc--networking)
4. [EKS Cluster](#4-eks-cluster)
5. [ECR Container Registry](#5-ecr-container-registry)
6. [Managed Services Setup](#6-managed-services-setup)
7. [Docker Images](#7-docker-images)
8. [Kubernetes Deployment](#8-kubernetes-deployment)
9. [Ingress & Load Balancing](#9-ingress--load-balancing)
10. [Secrets Management](#10-secrets-management)
11. [Monitoring & Observability](#11-monitoring--observability)
12. [Auto Scaling](#12-auto-scaling)
13. [CI/CD Pipeline](#13-cicd-pipeline)
14. [Security Hardening](#14-security-hardening)
15. [DNS & SSL Setup](#15-dns--ssl-setup)
16. [Production Checklist](#16-production-checklist)
17. [Troubleshooting](#17-troubleshooting)
18. [Cost Estimation](#18-cost-estimation)

---

## 1. Prerequisites

### Install Required Tools

```bash
# AWS CLI v2
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install
aws --version   # aws-cli/2.x.x

# kubectl
curl -LO "https://dl.k8s.io/release/$(curl -sL https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl && sudo mv kubectl /usr/local/bin/
kubectl version --client

# eksctl
curl --silent --location "https://github.com/weaveworks/eksctl/releases/latest/download/eksctl_$(uname -s)_amd64.tar.gz" | tar xz -C /tmp
sudo mv /tmp/eksctl /usr/local/bin
eksctl version

# Helm
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
helm version

# Docker
# Follow https://docs.docker.com/engine/install/

# jq (JSON processor)
sudo apt-get install -y jq  # Ubuntu/Debian
```

### Configure AWS CLI

```bash
aws configure
# AWS Access Key ID: <your-key>
# AWS Secret Access Key: <your-secret>
# Default region: us-east-1
# Default output: json

# Verify
aws sts get-caller-identity
```

---

## 2. AWS Account Setup

### Create IAM User for Deployment

```bash
# Create deployment user
aws iam create-user --user-name ai-image-generator-deploy

# Attach policies
aws iam attach-user-policy \
  --user-name ai-image-generator-deploy \
  --policy-arn arn:aws:iam::aws:policy/AmazonEKSClusterPolicy

aws iam attach-user-policy \
  --user-name ai-image-generator-deploy \
  --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryFullAccess

aws iam attach-user-policy \
  --user-name ai-image-generator-deploy \
  --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess

# Create access keys (save these for GitHub Actions)
aws iam create-access-key --user-name ai-image-generator-deploy
```

### Set Variables (use throughout this guide)

```bash
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export AWS_REGION=us-east-1
export CLUSTER_NAME=ai-image-generator-cluster
export ECR_REGISTRY=${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com
export DOMAIN=yourdomain.com
export APP_DOMAIN=app.${DOMAIN}
export API_DOMAIN=api.${DOMAIN}

echo "Account: $AWS_ACCOUNT_ID"
echo "ECR: $ECR_REGISTRY"
```

---

## 3. VPC & Networking

```bash
# Create VPC (or use the eksctl approach in Phase 4 which auto-creates VPC)
# eksctl create cluster handles VPC creation automatically — skip manual VPC creation
# unless you need custom networking. The cluster in Phase 4 creates:
#   - 1 VPC with CIDR 192.168.0.0/16
#   - 3 public subnets  (for ALB, NAT Gateways)
#   - 3 private subnets (for worker nodes — pods run here)
#   - NAT Gateways in each AZ
```

---

## 4. EKS Cluster

### Create EKS Cluster with eksctl

```bash
# Create cluster configuration file
cat > eks-cluster.yaml << 'EOF'
apiVersion: eksctl.io/v1alpha5
kind: ClusterConfig

metadata:
  name: ai-image-generator-cluster
  region: us-east-1
  version: "1.30"
  tags:
    project: ai-image-generator
    environment: production

iam:
  withOIDC: true   # Required for IRSA (IAM Roles for Service Accounts)

managedNodeGroups:
  # General purpose nodes (frontend + backend API)
  - name: general
    instanceType: t3.medium
    minSize: 2
    maxSize: 8
    desiredCapacity: 3
    volumeSize: 50
    labels:
      role: general
    tags:
      k8s.io/cluster-autoscaler/enabled: "true"
      k8s.io/cluster-autoscaler/ai-image-generator-cluster: "owned"
    iam:
      withAddonPolicies:
        autoScaler: true
        cloudWatch: true
        ebs: true

  # Compute nodes for BullMQ workers (AI generation is CPU/memory heavy)
  - name: compute
    instanceType: t3.xlarge
    minSize: 1
    maxSize: 10
    desiredCapacity: 2
    volumeSize: 100
    labels:
      role: compute
    taints:
      - key: workload
        value: "worker"
        effect: NoSchedule
    tags:
      k8s.io/cluster-autoscaler/enabled: "true"
      k8s.io/cluster-autoscaler/ai-image-generator-cluster: "owned"
    iam:
      withAddonPolicies:
        autoScaler: true
        cloudWatch: true
        ebs: true

addons:
  - name: vpc-cni
    version: latest
  - name: coredns
    version: latest
  - name: kube-proxy
    version: latest
  - name: aws-ebs-csi-driver
    version: latest
    wellKnownPolicies:
      ebsCSIController: true
EOF

# Create the cluster (takes 15-20 minutes)
eksctl create cluster -f eks-cluster.yaml

# Verify
kubectl get nodes
kubectl get nodes --show-labels
```

### Install Cluster Autoscaler

```bash
# The Cluster Autoscaler automatically adds/removes EC2 nodes based on pod scheduling needs

# Create IAM policy for Cluster Autoscaler
cat > cluster-autoscaler-policy.json << 'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "autoscaling:DescribeAutoScalingGroups",
        "autoscaling:DescribeAutoScalingInstances",
        "autoscaling:DescribeLaunchConfigurations",
        "autoscaling:DescribeScalingActivities",
        "autoscaling:DescribeTags",
        "ec2:DescribeImages",
        "ec2:DescribeInstanceTypes",
        "ec2:DescribeLaunchTemplateVersions",
        "ec2:GetInstanceTypesFromInstanceRequirements",
        "eks:DescribeNodegroup"
      ],
      "Resource": ["*"]
    },
    {
      "Effect": "Allow",
      "Action": [
        "autoscaling:SetDesiredCapacity",
        "autoscaling:TerminateInstanceInAutoScalingGroup"
      ],
      "Resource": ["*"]
    }
  ]
}
EOF

aws iam create-policy \
  --policy-name AmazonEKSClusterAutoscalerPolicy \
  --policy-document file://cluster-autoscaler-policy.json

# Create IAM service account for Cluster Autoscaler
eksctl create iamserviceaccount \
  --cluster=$CLUSTER_NAME \
  --namespace=kube-system \
  --name=cluster-autoscaler \
  --attach-policy-arn=arn:aws:iam::${AWS_ACCOUNT_ID}:policy/AmazonEKSClusterAutoscalerPolicy \
  --override-existing-serviceaccounts \
  --approve

# Deploy Cluster Autoscaler
helm repo add autoscaler https://kubernetes.github.io/autoscaler
helm install cluster-autoscaler autoscaler/cluster-autoscaler \
  --namespace kube-system \
  --set autoDiscovery.clusterName=$CLUSTER_NAME \
  --set awsRegion=$AWS_REGION \
  --set rbac.serviceAccount.create=false \
  --set rbac.serviceAccount.name=cluster-autoscaler

# Verify
kubectl get deployment cluster-autoscaler -n kube-system
```

---

## 5. ECR Container Registry

```bash
# Create repositories
aws ecr create-repository \
  --repository-name ai-image-generator/backend \
  --region $AWS_REGION

aws ecr create-repository \
  --repository-name ai-image-generator/frontend \
  --region $AWS_REGION

# Enable image scanning on push (security)
aws ecr put-image-scanning-configuration \
  --repository-name ai-image-generator/backend \
  --image-scanning-configuration scanOnPush=true

aws ecr put-image-scanning-configuration \
  --repository-name ai-image-generator/frontend \
  --image-scanning-configuration scanOnPush=true

# Set lifecycle policy (keep only last 10 images to save storage costs)
cat > ecr-lifecycle.json << 'EOF'
{
  "rules": [
    {
      "rulePriority": 1,
      "description": "Keep last 10 images",
      "selection": {
        "tagStatus": "any",
        "countType": "imageCountMoreThan",
        "countNumber": 10
      },
      "action": { "type": "expire" }
    }
  ]
}
EOF

aws ecr put-lifecycle-policy \
  --repository-name ai-image-generator/backend \
  --lifecycle-policy-text file://ecr-lifecycle.json

aws ecr put-lifecycle-policy \
  --repository-name ai-image-generator/frontend \
  --lifecycle-policy-text file://ecr-lifecycle.json

echo "Backend ECR: $ECR_REGISTRY/ai-image-generator/backend"
echo "Frontend ECR: $ECR_REGISTRY/ai-image-generator/frontend"
```

---

## 6. Managed Services Setup

### 6.1 MongoDB Atlas (Recommended over DocumentDB)

**Option A — MongoDB Atlas (recommended, free tier available):**
1. Go to https://cloud.mongodb.com and create a cluster
2. Choose AWS / us-east-1 region
3. Enable VPC Peering with your EKS VPC (for private connectivity)
4. Create database user and get the connection string
5. Whitelist your EKS node security group IP range

**Option B — AWS DocumentDB (MongoDB compatible):**

```bash
# Create DocumentDB subnet group (use private subnets from EKS VPC)
VPC_ID=$(aws eks describe-cluster --name $CLUSTER_NAME \
  --query 'cluster.resourcesVpcConfig.vpcId' --output text)

PRIVATE_SUBNETS=$(aws ec2 describe-subnets \
  --filters "Name=vpc-id,Values=$VPC_ID" "Name=tag:Name,Values=*Private*" \
  --query 'Subnets[].SubnetId' --output text | tr '\t' ',')

aws docdb create-db-subnet-group \
  --db-subnet-group-name ai-image-generator-docdb-subnet \
  --db-subnet-group-description "DocDB subnet group for AI Image Generator" \
  --subnet-ids $(echo $PRIVATE_SUBNETS | tr ',' ' ')

# Create DocumentDB cluster
aws docdb create-db-cluster \
  --db-cluster-identifier ai-image-generator-db \
  --engine docdb \
  --master-username admin \
  --master-user-password "STRONG_PASSWORD_HERE" \
  --db-subnet-group-name ai-image-generator-docdb-subnet \
  --vpc-security-group-ids $VPC_ID \
  --engine-version 6.0.0 \
  --storage-encrypted

# Create DocumentDB instance
aws docdb create-db-instance \
  --db-instance-identifier ai-image-generator-db-instance \
  --db-cluster-identifier ai-image-generator-db \
  --db-instance-class db.r6g.large \
  --engine docdb

# Get connection endpoint (takes a few minutes)
aws docdb describe-db-clusters \
  --db-cluster-identifier ai-image-generator-db \
  --query 'DBClusters[0].Endpoint'
```

### 6.2 ElastiCache Redis

```bash
# Create ElastiCache subnet group (private subnets)
aws elasticache create-cache-subnet-group \
  --cache-subnet-group-name ai-image-generator-redis-subnet \
  --cache-subnet-group-description "Redis subnet group" \
  --subnet-ids $(echo $PRIVATE_SUBNETS | tr ',' ' ')

# Create Redis cluster (single node for cost; use replication group for HA)
aws elasticache create-cache-cluster \
  --cache-cluster-id ai-image-generator-redis \
  --cache-node-type cache.t3.medium \
  --engine redis \
  --engine-version 7.0 \
  --num-cache-nodes 1 \
  --cache-subnet-group-name ai-image-generator-redis-subnet \
  --port 6379

# For production HA — use Replication Group instead:
aws elasticache create-replication-group \
  --replication-group-id ai-image-generator-redis-rg \
  --replication-group-description "AI Image Generator Redis HA" \
  --cache-node-type cache.t3.medium \
  --engine redis \
  --engine-version 7.0 \
  --num-cache-clusters 2 \
  --cache-subnet-group-name ai-image-generator-redis-subnet \
  --automatic-failover-enabled \
  --multi-az-enabled

# Get Redis endpoint
aws elasticache describe-cache-clusters \
  --cache-cluster-id ai-image-generator-redis \
  --show-cache-node-info \
  --query 'CacheClusters[0].CacheNodes[0].Endpoint'
```

### 6.3 S3 Bucket (for generated images/videos)

```bash
# Create S3 bucket
aws s3api create-bucket \
  --bucket ai-image-generator-outputs-${AWS_ACCOUNT_ID} \
  --region $AWS_REGION \
  --create-bucket-configuration LocationConstraint=$AWS_REGION

# Block public access (backend serves via signed URLs)
aws s3api put-public-access-block \
  --bucket ai-image-generator-outputs-${AWS_ACCOUNT_ID} \
  --public-access-block-configuration \
    "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket ai-image-generator-outputs-${AWS_ACCOUNT_ID} \
  --versioning-configuration Status=Enabled

# Enable server-side encryption
aws s3api put-bucket-encryption \
  --bucket ai-image-generator-outputs-${AWS_ACCOUNT_ID} \
  --server-side-encryption-configuration \
    '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

# CORS configuration (for frontend uploads)
cat > s3-cors.json << 'EOF'
{
  "CORSRules": [
    {
      "AllowedHeaders": ["*"],
      "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
      "AllowedOrigins": ["https://app.yourdomain.com"],
      "MaxAgeSeconds": 3600
    }
  ]
}
EOF

aws s3api put-bucket-cors \
  --bucket ai-image-generator-outputs-${AWS_ACCOUNT_ID} \
  --cors-configuration file://s3-cors.json

echo "S3 Bucket: ai-image-generator-outputs-${AWS_ACCOUNT_ID}"
```

### 6.4 IAM Role for Backend (IRSA — IAM Roles for Service Accounts)

```bash
# Create IAM policy for backend to access S3 and Secrets Manager
cat > backend-iam-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::ai-image-generator-outputs-${AWS_ACCOUNT_ID}",
        "arn:aws:s3:::ai-image-generator-outputs-${AWS_ACCOUNT_ID}/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue",
        "secretsmanager:DescribeSecret"
      ],
      "Resource": "arn:aws:secretsmanager:${AWS_REGION}:${AWS_ACCOUNT_ID}:secret:ai-image-generator/*"
    }
  ]
}
EOF

aws iam create-policy \
  --policy-name AIImageGeneratorBackendPolicy \
  --policy-document file://backend-iam-policy.json

# Create IRSA service account for backend pods
eksctl create iamserviceaccount \
  --cluster=$CLUSTER_NAME \
  --namespace=ai-image-generator \
  --name=backend-sa \
  --attach-policy-arn=arn:aws:iam::${AWS_ACCOUNT_ID}:policy/AIImageGeneratorBackendPolicy \
  --override-existing-serviceaccounts \
  --approve
```

---

## 7. Docker Images

### 7.1 Build & Push Backend

```bash
# Authenticate Docker with ECR
aws ecr get-login-password --region $AWS_REGION | \
  docker login --username AWS --password-stdin $ECR_REGISTRY

cd backend

# Build
docker build -t ai-image-generator/backend:latest .

# Tag
docker tag ai-image-generator/backend:latest \
  $ECR_REGISTRY/ai-image-generator/backend:latest

docker tag ai-image-generator/backend:latest \
  $ECR_REGISTRY/ai-image-generator/backend:$(git rev-parse --short HEAD)

# Push
docker push $ECR_REGISTRY/ai-image-generator/backend:latest
docker push $ECR_REGISTRY/ai-image-generator/backend:$(git rev-parse --short HEAD)

cd ..
```

### 7.2 Build & Push Frontend

```bash
cd frontend

# Build (pass build-time env vars for Next.js NEXT_PUBLIC_ vars)
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.yourdomain.com \
  --build-arg NEXT_PUBLIC_APP_URL=https://app.yourdomain.com \
  -t ai-image-generator/frontend:latest .

# Tag
docker tag ai-image-generator/frontend:latest \
  $ECR_REGISTRY/ai-image-generator/frontend:latest

docker tag ai-image-generator/frontend:latest \
  $ECR_REGISTRY/ai-image-generator/frontend:$(git rev-parse --short HEAD)

# Push
docker push $ECR_REGISTRY/ai-image-generator/frontend:latest
docker push $ECR_REGISTRY/ai-image-generator/frontend:$(git rev-parse --short HEAD)

cd ..
```

### 7.3 Test Images Locally

```bash
# Quick local test before deploying
docker run --rm -p 4000:4000 \
  --env-file backend/.env \
  $ECR_REGISTRY/ai-image-generator/backend:latest

docker run --rm -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://localhost:4000 \
  $ECR_REGISTRY/ai-image-generator/frontend:latest
```

---

## 8. Kubernetes Deployment

### 8.1 Replace Placeholders

```bash
# Set your account ID in all manifests
find k8s/ -name "*.yaml" -exec \
  sed -i "s/ACCOUNT_ID/${AWS_ACCOUNT_ID}/g" {} \;

# Set your domain
find k8s/ -name "*.yaml" -exec \
  sed -i "s/yourdomain.com/${DOMAIN}/g" {} \;
```

### 8.2 Create Namespace

```bash
kubectl apply -f k8s/namespace.yaml
kubectl get namespace ai-image-generator
```

### 8.3 Apply ConfigMap

```bash
kubectl apply -f k8s/configmap.yaml
kubectl describe configmap app-config -n ai-image-generator
```

### 8.4 Create Secrets

**Option A — kubectl create (quick start):**

```bash
# Create a .env.production file with all secrets, then:
kubectl create secret generic app-secrets \
  --from-env-file=backend/.env.production \
  -n ai-image-generator \
  --dry-run=client -o yaml | kubectl apply -f -
```

**Option B — AWS Secrets Manager + External Secrets Operator (recommended):**

```bash
# 1. Store all secrets in AWS Secrets Manager
aws secretsmanager create-secret \
  --name ai-image-generator/production \
  --description "AI Image Generator production secrets" \
  --secret-string file://secrets.json  # json file with key:value pairs

# 2. Install External Secrets Operator
helm repo add external-secrets https://charts.external-secrets.io
helm install external-secrets external-secrets/external-secrets \
  -n external-secrets-system \
  --create-namespace

# 3. Create SecretStore
cat > k8s/secretstore.yaml << EOF
apiVersion: external-secrets.io/v1beta1
kind: SecretStore
metadata:
  name: aws-secretsmanager
  namespace: ai-image-generator
spec:
  provider:
    aws:
      service: SecretsManager
      region: ${AWS_REGION}
      auth:
        jwt:
          serviceAccountRef:
            name: backend-sa
EOF

# 4. Create ExternalSecret
cat > k8s/externalsecret.yaml << EOF
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: app-secrets
  namespace: ai-image-generator
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: aws-secretsmanager
    kind: SecretStore
  target:
    name: app-secrets
    creationPolicy: Owner
  dataFrom:
    - extract:
        key: ai-image-generator/production
EOF

kubectl apply -f k8s/secretstore.yaml
kubectl apply -f k8s/externalsecret.yaml
```

### 8.5 Deploy Backend

```bash
# Apply service account (IRSA)
kubectl apply -f k8s/backend/serviceaccount.yaml

# Apply deployment
kubectl apply -f k8s/backend/deployment.yaml

# Apply service
kubectl apply -f k8s/backend/service.yaml

# Apply HPA
kubectl apply -f k8s/backend/hpa.yaml

# Watch rollout
kubectl rollout status deployment/backend -n ai-image-generator

# Verify pods
kubectl get pods -n ai-image-generator -l app=backend
kubectl logs -n ai-image-generator -l app=backend --tail=50
```

### 8.6 Deploy Frontend

```bash
kubectl apply -f k8s/frontend/deployment.yaml
kubectl apply -f k8s/frontend/service.yaml
kubectl apply -f k8s/frontend/hpa.yaml

kubectl rollout status deployment/frontend -n ai-image-generator
kubectl get pods -n ai-image-generator -l app=frontend
```

### 8.7 Deploy Workers

```bash
kubectl apply -f k8s/worker/deployment.yaml

# KEDA (install first — see Phase 12)
kubectl apply -f k8s/worker/keda-scaledobject.yaml

kubectl rollout status deployment/worker -n ai-image-generator
kubectl get pods -n ai-image-generator -l app=worker
```

### 8.8 Apply Pod Disruption Budgets & Network Policies

```bash
kubectl apply -f k8s/pdb.yaml
kubectl apply -f k8s/network-policy.yaml
```

---

## 9. Ingress & Load Balancing

### 9.1 Install AWS Load Balancer Controller

```bash
# Create IAM policy for AWS Load Balancer Controller
curl -O https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/v2.7.1/docs/install/iam_policy.json

aws iam create-policy \
  --policy-name AWSLoadBalancerControllerIAMPolicy \
  --policy-document file://iam_policy.json

# Create service account with IRSA
eksctl create iamserviceaccount \
  --cluster=$CLUSTER_NAME \
  --namespace=kube-system \
  --name=aws-load-balancer-controller \
  --role-name AmazonEKSLoadBalancerControllerRole \
  --attach-policy-arn=arn:aws:iam::${AWS_ACCOUNT_ID}:policy/AWSLoadBalancerControllerIAMPolicy \
  --approve

# Install via Helm
helm repo add eks https://aws.github.io/eks-charts
helm repo update

helm install aws-load-balancer-controller eks/aws-load-balancer-controller \
  -n kube-system \
  --set clusterName=$CLUSTER_NAME \
  --set serviceAccount.create=false \
  --set serviceAccount.name=aws-load-balancer-controller \
  --set region=$AWS_REGION \
  --set vpcId=$(aws eks describe-cluster --name $CLUSTER_NAME \
    --query 'cluster.resourcesVpcConfig.vpcId' --output text)

# Verify
kubectl get deployment -n kube-system aws-load-balancer-controller
```

### 9.2 Get ACM Certificate ARN

```bash
# Request a certificate (covers both app and api subdomains)
CERT_ARN=$(aws acm request-certificate \
  --domain-name "${DOMAIN}" \
  --subject-alternative-names "*.${DOMAIN}" \
  --validation-method DNS \
  --query CertificateArn --output text)

echo "Certificate ARN: $CERT_ARN"
# Update k8s/ingress.yaml with this ARN

# Get validation records (add to Route 53)
aws acm describe-certificate --certificate-arn $CERT_ARN \
  --query 'Certificate.DomainValidationOptions[].ResourceRecord'
```

### 9.3 Update and Apply Ingress

```bash
# Replace CERT_ID placeholder in ingress.yaml with your actual cert ID
CERT_ID=$(echo $CERT_ARN | cut -d'/' -f2)
sed -i "s/CERT_ID/${CERT_ID}/g" k8s/ingress.yaml

# Apply ingress
kubectl apply -f k8s/ingress.yaml

# Watch ALB provisioning (takes 2-3 minutes)
kubectl get ingress -n ai-image-generator -w

# Get the ALB DNS name
ALB_DNS=$(kubectl get ingress app-ingress -n ai-image-generator \
  -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
echo "ALB DNS: $ALB_DNS"
```

### 9.4 Test ALB Endpoints

```bash
# Test API health
curl -H "Host: api.${DOMAIN}" http://$ALB_DNS/health

# Test frontend
curl -H "Host: app.${DOMAIN}" http://$ALB_DNS/
```

---

## 10. Secrets Management

### Store Secrets in AWS Secrets Manager

```bash
# Create the main secrets bundle
aws secretsmanager create-secret \
  --name "ai-image-generator/production" \
  --description "AI Image Generator production API keys" \
  --secret-string '{
    "MONGODB_URI": "mongodb+srv://user:pass@cluster.mongodb.net/ai-image-generator",
    "REDIS_URL": "redis://your-elasticache-endpoint:6379",
    "JWT_SECRET": "your-min-32-char-secret",
    "NEXTAUTH_SECRET": "your-nextauth-secret",
    "OPENAI_API_KEY": "sk-...",
    "ANTHROPIC_API_KEY": "sk-ant-...",
    "ELEVENLABS_API_KEY": "sk_...",
    "STRIPE_SECRET_KEY": "sk_live_...",
    "STRIPE_WEBHOOK_SECRET": "whsec_...",
    "AWS_ACCESS_KEY_ID": "...",
    "AWS_SECRET_ACCESS_KEY": "...",
    "S3_BUCKET_NAME": "ai-image-generator-outputs-'${AWS_ACCOUNT_ID}'"
  }'

# Rotate a specific secret
aws secretsmanager update-secret \
  --secret-id "ai-image-generator/production" \
  --secret-string '{"OPENAI_API_KEY": "sk-new-key"}'

# Verify
aws secretsmanager get-secret-value \
  --secret-id "ai-image-generator/production" | jq '.SecretString | fromjson | keys'
```

---

## 11. Monitoring & Observability

### 11.1 Create Monitoring Namespace

```bash
kubectl create namespace monitoring
```

### 11.2 Install kube-prometheus-stack (Prometheus + Grafana + AlertManager)

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --values k8s/monitoring/prometheus-values.yaml \
  --wait

# Verify
kubectl get pods -n monitoring
kubectl get svc -n monitoring
```

### 11.3 Apply ServiceMonitor for Backend

```bash
kubectl apply -f k8s/monitoring/servicemonitor.yaml
```

### 11.4 Access Grafana (Port Forward)

```bash
# Port forward to access locally
kubectl port-forward -n monitoring svc/prometheus-grafana 3001:80

# Open: http://localhost:3001
# Default login: admin / (password from prometheus-values.yaml)

# Or get via secret:
kubectl get secret prometheus-grafana -n monitoring \
  -o jsonpath='{.data.admin-password}' | base64 -d; echo
```

### 11.5 Enable AWS CloudWatch Container Insights

```bash
# Install CloudWatch agent with Fluent Bit
ClusterName=$CLUSTER_NAME
RegionName=$AWS_REGION
FluentBitHttpPort='2020'
FluentBitReadFromHead='Off'

curl https://raw.githubusercontent.com/aws-samples/amazon-cloudwatch-container-insights/latest/k8s-deployment-manifest-templates/deployment-mode/daemonset/container-insights-monitoring/quickstart/cwagent-fluent-bit-quickstart.yaml | \
  sed "s/{{cluster_name}}/$ClusterName/g;s/{{region_name}}/$RegionName/g;s/{{http_server_toggle}}/$FluentBitHttpPort/g;s/{{http_server_port}}/$FluentBitHttpPort/g;s/{{read_from_head}}/$FluentBitReadFromHead/g" | \
  kubectl apply -f -

# View logs in CloudWatch
echo "CloudWatch Log Groups:"
echo "  /aws/containerinsights/$CLUSTER_NAME/application"
echo "  /aws/containerinsights/$CLUSTER_NAME/performance"
```

### 11.6 Install KEDA (for queue-based worker scaling)

```bash
helm repo add kedacore https://kedacore.github.io/charts
helm repo update

helm install keda kedacore/keda \
  --namespace keda \
  --create-namespace

# Verify
kubectl get pods -n keda

# Apply KEDA ScaledObject for workers
# First update ElastiCache endpoint in keda-scaledobject.yaml
REDIS_ENDPOINT=$(aws elasticache describe-cache-clusters \
  --cache-cluster-id ai-image-generator-redis \
  --show-cache-node-info \
  --query 'CacheClusters[0].CacheNodes[0].Endpoint.Address' --output text)

sed -i "s/ELASTICACHE_ENDPOINT/${REDIS_ENDPOINT}/g" k8s/worker/keda-scaledobject.yaml
kubectl apply -f k8s/worker/keda-scaledobject.yaml
```

### 11.7 Useful Monitoring Commands

```bash
# Watch all pods
kubectl get pods -n ai-image-generator -w

# Check resource usage (requires metrics-server)
kubectl top pods -n ai-image-generator
kubectl top nodes

# Check HPA status
kubectl get hpa -n ai-image-generator
kubectl describe hpa backend-hpa -n ai-image-generator

# Check worker scaling
kubectl get scaledobject -n ai-image-generator

# View application logs (last 100 lines, follow)
kubectl logs -n ai-image-generator -l app=backend -f --tail=100
kubectl logs -n ai-image-generator -l app=worker -f --tail=100
kubectl logs -n ai-image-generator -l app=frontend -f --tail=100
```

---

## 12. Auto Scaling

### 12.1 HPA Targets

| Deployment | Min | Max | CPU Target | Memory Target |
|------------|-----|-----|-----------|--------------|
| backend | 3 | 10 | 60% | 75% |
| frontend | 2 | 5 | 70% | 80% |
| worker | 2 | 20 | via KEDA | via KEDA |

### 12.2 Metrics Server (Required for HPA)

```bash
# Check if metrics-server is installed
kubectl get deployment metrics-server -n kube-system

# If not, install:
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# Verify
kubectl top nodes
kubectl top pods -n ai-image-generator
```

### 12.3 Test Horizontal Scaling

```bash
# Simulate load to trigger backend HPA scale-up
kubectl run load-generator --image=busybox -n ai-image-generator \
  --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://backend-svc/health; done"

# Watch HPA react
kubectl get hpa backend-hpa -n ai-image-generator -w

# Clean up
kubectl delete pod load-generator -n ai-image-generator
```

---

## 13. CI/CD Pipeline

### 13.1 GitHub Actions Setup

Add the following secrets to your GitHub repository (`Settings → Secrets → Actions`):

| Secret Name | Value |
|-------------|-------|
| `AWS_ACCOUNT_ID` | Your AWS account ID |
| `AWS_ACCESS_KEY_ID` | IAM user access key |
| `AWS_SECRET_ACCESS_KEY` | IAM user secret key |
| `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com` |
| `NEXT_PUBLIC_APP_URL` | `https://app.yourdomain.com` |

The workflow file is at [.github/workflows/deploy.yml](.github/workflows/deploy.yml).

**Trigger:** Push to `main` branch automatically builds and deploys.

### 13.2 Manual Deploy

```bash
# Trigger manually from GitHub Actions UI
# or use the CLI:
gh workflow run deploy.yml --ref main
```

### 13.3 Rollback

```bash
# Rollback to previous revision
kubectl rollout undo deployment/backend -n ai-image-generator
kubectl rollout undo deployment/frontend -n ai-image-generator
kubectl rollout undo deployment/worker -n ai-image-generator

# Rollback to specific revision
kubectl rollout history deployment/backend -n ai-image-generator
kubectl rollout undo deployment/backend --to-revision=3 -n ai-image-generator

# Verify
kubectl rollout status deployment/backend -n ai-image-generator
```

---

## 14. Security Hardening

### 14.1 Apply Network Policies

```bash
kubectl apply -f k8s/network-policy.yaml
```

### 14.2 Pod Security Standards

```bash
# Label namespace to enforce restricted pod security
kubectl label namespace ai-image-generator \
  pod-security.kubernetes.io/enforce=baseline \
  pod-security.kubernetes.io/warn=restricted
```

### 14.3 Scan Images for Vulnerabilities

```bash
# ECR scans on push (enabled in Phase 5)
# View scan results
aws ecr describe-image-scan-findings \
  --repository-name ai-image-generator/backend \
  --image-id imageTag=latest \
  --query 'imageScanFindings.findings[?severity==`HIGH` || severity==`CRITICAL`]'
```

### 14.4 Enable AWS GuardDuty (Threat Detection)

```bash
aws guardduty create-detector --enable
```

### 14.5 Rotate Secrets Regularly

```bash
# Update a secret value (triggers External Secrets Operator refresh on next cycle)
aws secretsmanager update-secret \
  --secret-id "ai-image-generator/production" \
  --secret-string '{"JWT_SECRET":"new-rotated-secret-value"}'

# Force refresh in cluster
kubectl annotate externalsecret app-secrets -n ai-image-generator \
  force-sync=$(date +%s) --overwrite
```

---

## 15. DNS & SSL Setup

### 15.1 Create Route 53 Hosted Zone

```bash
# Create hosted zone (if you don't have one)
aws route53 create-hosted-zone \
  --name ${DOMAIN} \
  --caller-reference $(date +%s)

# Get Name Servers (configure these at your domain registrar)
aws route53 list-hosted-zones-by-name --dns-name ${DOMAIN} \
  --query 'HostedZones[0].Id' --output text | \
  xargs -I{} aws route53 get-hosted-zone --id {} \
  --query 'DelegationSet.NameServers'
```

### 15.2 Create DNS Records Pointing to ALB

```bash
# Get your ALB DNS name
ALB_DNS=$(kubectl get ingress app-ingress -n ai-image-generator \
  -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')

HOSTED_ZONE_ID=$(aws route53 list-hosted-zones-by-name \
  --dns-name ${DOMAIN} \
  --query 'HostedZones[0].Id' --output text | cut -d'/' -f3)

ALB_HOSTED_ZONE_ID=$(aws elbv2 describe-load-balancers \
  --query "LoadBalancers[?DNSName=='${ALB_DNS}'].CanonicalHostedZoneId" \
  --output text)

# Create A records (ALIAS) for app and api subdomains
cat > route53-change.json << EOF
{
  "Changes": [
    {
      "Action": "CREATE",
      "ResourceRecordSet": {
        "Name": "app.${DOMAIN}",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "${ALB_HOSTED_ZONE_ID}",
          "DNSName": "dualstack.${ALB_DNS}",
          "EvaluateTargetHealth": true
        }
      }
    },
    {
      "Action": "CREATE",
      "ResourceRecordSet": {
        "Name": "api.${DOMAIN}",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "${ALB_HOSTED_ZONE_ID}",
          "DNSName": "dualstack.${ALB_DNS}",
          "EvaluateTargetHealth": true
        }
      }
    }
  ]
}
EOF

aws route53 change-resource-record-sets \
  --hosted-zone-id $HOSTED_ZONE_ID \
  --change-batch file://route53-change.json

# Verify DNS propagation (takes 1-5 minutes)
dig app.${DOMAIN}
dig api.${DOMAIN}
```

### 15.3 Validate ACM Certificate

```bash
# Get CNAME validation records from ACM
aws acm describe-certificate --certificate-arn $CERT_ARN \
  --query 'Certificate.DomainValidationOptions[].ResourceRecord'

# Add these CNAME records to Route 53 for validation
# Or use automatic DNS validation:
aws acm describe-certificate --certificate-arn $CERT_ARN \
  --query 'Certificate.DomainValidationOptions' | jq -r '
  .[] | {
    Name: .ResourceRecord.Name,
    Type: .ResourceRecord.Type,
    Value: .ResourceRecord.Value
  }'
# Add these as CNAME records in Route 53
```

---

## 16. Production Checklist

### Infrastructure
- [ ] EKS cluster created with private node groups
- [ ] ECR repositories created with lifecycle policies and scan-on-push
- [ ] MongoDB Atlas or DocumentDB provisioned and accessible from EKS
- [ ] ElastiCache Redis provisioned with HA replication group
- [ ] S3 bucket created with encryption, versioning, and CORS
- [ ] ACM certificate issued and validated
- [ ] Route 53 hosted zone configured with correct NS records
- [ ] ALB provisioned via AWS Load Balancer Controller
- [ ] DNS A records pointing to ALB

### Security
- [ ] No plaintext secrets in Kubernetes manifests or Git history
- [ ] AWS Secrets Manager populated with all API keys
- [ ] IRSA service account configured for backend S3/Secrets access
- [ ] Network policies applied
- [ ] ECR image scanning enabled
- [ ] GuardDuty enabled
- [ ] S3 public access blocked

### Kubernetes
- [ ] Namespace created
- [ ] ConfigMap applied
- [ ] Secrets applied via External Secrets Operator
- [ ] Backend deployment, service, HPA deployed
- [ ] Frontend deployment, service, HPA deployed
- [ ] Worker deployment with KEDA ScaledObject deployed
- [ ] Ingress applied and ALB assigned
- [ ] PodDisruptionBudgets applied
- [ ] Resources limits set on all containers

### Monitoring
- [ ] kube-prometheus-stack installed
- [ ] ServiceMonitor created for backend
- [ ] CloudWatch Container Insights enabled
- [ ] Grafana accessible and dashboards configured
- [ ] AlertManager configured with notification channels (Slack/PagerDuty/email)
- [ ] Cluster Autoscaler deployed
- [ ] KEDA installed and ScaledObjects applied

### Application
- [ ] Backend health endpoint returns 200
- [ ] Frontend loads correctly over HTTPS
- [ ] API requests from frontend to backend succeed
- [ ] MongoDB connection successful
- [ ] Redis connection and BullMQ queue processing working
- [ ] S3 uploads and downloads working
- [ ] Stripe/Razorpay webhooks configured with correct endpoint URL
- [ ] Image generation end-to-end working

### CI/CD
- [ ] GitHub Actions secrets configured
- [ ] Deploy workflow triggers on main branch push
- [ ] Rollback procedure tested

---

## 17. Troubleshooting

### Pod Not Starting

```bash
# Describe the pod for events
kubectl describe pod <pod-name> -n ai-image-generator

# Check logs
kubectl logs <pod-name> -n ai-image-generator --previous  # crashed container logs

# Check resource constraints
kubectl describe node <node-name> | grep -A 10 "Allocated resources"
```

### ImagePullBackOff

```bash
# Verify ECR authentication
aws ecr get-login-password --region $AWS_REGION | \
  docker login --username AWS --password-stdin $ECR_REGISTRY

# Check the image exists
aws ecr list-images --repository-name ai-image-generator/backend

# Check node IAM role has ECR access
kubectl describe pod <pod-name> -n ai-image-generator | grep Image
```

### Backend Cannot Connect to MongoDB

```bash
# Exec into backend pod
kubectl exec -it <backend-pod> -n ai-image-generator -- /bin/sh

# Test connection
nc -zv <mongodb-endpoint> 27017
```

### Backend Cannot Connect to Redis

```bash
kubectl exec -it <backend-pod> -n ai-image-generator -- /bin/sh
nc -zv <redis-endpoint> 6379
```

### HPA Not Scaling

```bash
# Check metrics-server
kubectl top pods -n ai-image-generator

# Check HPA events
kubectl describe hpa backend-hpa -n ai-image-generator

# Check if metrics are available
kubectl get --raw "/apis/metrics.k8s.io/v1beta1/namespaces/ai-image-generator/pods" | jq .
```

### Ingress / ALB Not Created

```bash
# Check ALB controller logs
kubectl logs -n kube-system deployment/aws-load-balancer-controller

# Check ingress events
kubectl describe ingress app-ingress -n ai-image-generator
```

### Worker Jobs Stuck

```bash
# Connect to Redis and inspect BullMQ queues
kubectl run redis-cli --image=redis:7-alpine -n ai-image-generator \
  --rm -it -- redis-cli -h <redis-endpoint>

# In redis-cli:
KEYS bull:*
LLEN bull:image-generation:wait
LLEN bull:image-generation:active
LLEN bull:image-generation:failed
```

### Full Cluster Health Check

```bash
# One-command health snapshot
kubectl get all -n ai-image-generator
kubectl get hpa -n ai-image-generator
kubectl top pods -n ai-image-generator
kubectl get events -n ai-image-generator --sort-by='.lastTimestamp' | tail -20
```

---

## 18. Cost Estimation

Approximate monthly cost for a small production deployment (us-east-1):

| Service | Spec | Est. Cost/Month |
|---------|------|----------------|
| EKS Control Plane | 1 cluster | $73 |
| EC2 Nodes — general | 3x t3.medium | $90 |
| EC2 Nodes — compute | 2x t3.xlarge | $240 |
| MongoDB Atlas | M10 (2 vCPU, 2GB) | $57 |
| ElastiCache Redis | cache.t3.medium | $50 |
| S3 + Data Transfer | 100GB storage | $5–20 |
| ALB | 1 LB + LCU | $20–50 |
| ECR | 10GB storage | $1 |
| CloudWatch | Logs + metrics | $10–30 |
| NAT Gateway | 3 AZs | $100 |
| **Total** | | **~$650–720/mo** |

**Cost Optimization Tips:**
- Use Spot Instances for worker nodes (saves ~70% on compute)
- Use Reserved Instances for stable nodes (saves ~30–40%)
- Scale down non-production clusters at night
- Use S3 Intelligent-Tiering for old generated content
- Enable NAT Gateway cost optimization (single AZ for non-HA)

---

## Quick Reference Commands

```bash
# Deploy all at once
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/worker/
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/pdb.yaml
kubectl apply -f k8s/network-policy.yaml

# Check status
kubectl get all -n ai-image-generator

# Restart a deployment (force new pod creation)
kubectl rollout restart deployment/backend -n ai-image-generator
kubectl rollout restart deployment/frontend -n ai-image-generator
kubectl rollout restart deployment/worker -n ai-image-generator

# Scale manually (overrides HPA temporarily)
kubectl scale deployment/backend --replicas=5 -n ai-image-generator

# Delete all app resources (does NOT delete cluster or managed services)
kubectl delete namespace ai-image-generator
```
