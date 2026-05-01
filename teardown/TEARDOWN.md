# AI Image Generator — Teardown Guide

This directory contains scripts to bring down all AWS infrastructure safely, in the correct dependency order.

---

## Teardown Order (Why It Matters)

```
1. K8s workloads + Ingress   ← deletes the ALB first (avoids orphaned load balancers)
2. Monitoring stack          ← Prometheus/Grafana PVCs and namespaces
3. EKS cluster               ← terminates all EC2 nodes, removes VPC resources
4. Managed services          ← ElastiCache Redis, DocumentDB
5. ECR repositories          ← all container images
6. S3 bucket                 ← all generated content
7. IAM roles & policies      ← service accounts and deploy user
8. DNS + SSL                 ← Route 53 A records, ACM certificates
9. Secrets + Logs            ← Secrets Manager, CloudWatch log groups
```

If you skip Step 1 before deleting EKS, the ALB will become an orphaned resource that still incurs cost and blocks VPC deletion.

---

## Prerequisites

Set these env vars before running any script:

```bash
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export AWS_REGION=us-east-1
export CLUSTER_NAME=ai-image-generator-cluster
export DOMAIN=yourdomain.com
```

---

## Full Teardown (All Resources)

```bash
# Makes the scripts executable
chmod +x teardown/*.sh

# Run the master script — prompts for confirmation before each step
./teardown/teardown-all.sh
```

You will be asked to type `DESTROY` and the environment name before anything is deleted.

---

## Step-by-Step (Selective)

Run individual scripts to tear down specific layers:

### Step 1 — Kubernetes Workloads Only
```bash
./teardown/01-k8s-resources.sh
```
Deletes: all pods, deployments, services, ingress (→ ALB), HPA, ConfigMaps, Secrets, KEDA, Helm releases in the cluster.

### Step 2 — Monitoring Stack
```bash
./teardown/02-monitoring.sh
```
Deletes: kube-prometheus-stack, Grafana, AlertManager, CloudWatch Container Insights agents, all monitoring namespaces.

### Step 3 — EKS Cluster
```bash
./teardown/03-eks-cluster.sh
```
Deletes: all EC2 worker nodes, EKS control plane, CloudFormation stacks created by `eksctl`, IRSA IAM roles.
**Takes 10–15 minutes.**

### Step 4 — Managed Services (Redis + DocumentDB)
```bash
./teardown/04-managed-services.sh
```
Deletes: ElastiCache Redis cluster (or replication group), DocumentDB instance and cluster, subnet groups.
> If using MongoDB Atlas: delete the cluster manually at [cloud.mongodb.com](https://cloud.mongodb.com).

### Step 5 — ECR Repositories
```bash
./teardown/05-ecr.sh
```
Deletes: ECR repositories `ai-image-generator/backend` and `ai-image-generator/frontend`, including all container images.

### Step 6 — S3 Buckets
```bash
./teardown/06-s3.sh
```
Deletes: the generated content S3 bucket (all images/videos/audio) and the ALB access logs bucket. **Data is unrecoverable.**

### Step 7 — IAM Roles & Policies
```bash
./teardown/07-iam.sh
```
Deletes: all IRSA roles created by eksctl, `AmazonEKSLoadBalancerControllerRole`, all custom IAM policies, and the `ai-image-generator-deploy` IAM user.

### Step 8 — DNS & SSL
```bash
./teardown/08-dns-ssl.sh
```
Deletes: Route 53 A records for `app.*`, `api.*`, `grafana.*` subdomains, ACM certificates for the domain.
> The hosted zone itself is NOT deleted (in case other services use the same domain).

### Step 9 — Secrets & Log Groups
```bash
./teardown/09-secrets-logs.sh
```
Deletes: AWS Secrets Manager secrets (`ai-image-generator/production`), all CloudWatch log groups matching the cluster prefix.

---

## Quick Selective Scripts

### Remove only K8s workloads (keep EKS + AWS services)
```bash
./teardown/teardown-k8s-only.sh
```
Use this during development for a clean redeploy without reprovisioning the entire cluster. Redeploy with `kubectl apply -f k8s/`.

### Remove only monitoring
```bash
./teardown/teardown-monitoring-only.sh
```
Removes Prometheus, Grafana, and CloudWatch agents. Reinstall with:
```bash
helm install prometheus prometheus-community/kube-prometheus-stack \
  -f k8s/monitoring/prometheus-values.yaml -n monitoring --create-namespace
```

---

## Verify Everything Is Gone

Run these after teardown to confirm no resources remain (and no surprise AWS charges):

```bash
# EKS clusters
aws eks list-clusters --region $AWS_REGION

# EC2 instances with project tag
aws ec2 describe-instances \
  --filters "Name=tag:project,Values=ai-image-generator" \
            "Name=instance-state-name,Values=running,stopped" \
  --query 'Reservations[].Instances[].InstanceId'

# ElastiCache
aws elasticache describe-cache-clusters \
  --query "CacheClusters[?contains(CacheClusterId,'ai-image-generator')]"

# DocumentDB
aws docdb describe-db-clusters \
  --query "DBClusters[?contains(DBClusterIdentifier,'ai-image-generator')]"

# ECR repositories
aws ecr describe-repositories \
  --query "repositories[?contains(repositoryName,'ai-image-generator')]"

# S3 buckets
aws s3 ls | grep ai-image-generator

# Load balancers (should be none after ingress deletion)
aws elbv2 describe-load-balancers \
  --query "LoadBalancers[?contains(LoadBalancerName,'ai-image-generator')]"

# CloudFormation stacks
aws cloudformation list-stacks \
  --stack-status-filter CREATE_COMPLETE \
  --query "StackSummaries[?contains(StackName,'eksctl-ai-image-generator')]"

# Secrets
aws secretsmanager list-secrets \
  --region $AWS_REGION \
  --query "SecretList[?contains(Name,'ai-image-generator')]"

# IAM roles
aws iam list-roles \
  --query "Roles[?contains(RoleName,'ai-image-generator') || contains(RoleName,'eksctl-ai-image')].RoleName"
```

---

## Cost Reminder

After teardown, check your AWS Cost Explorer in 24–48 hours to confirm billing has stopped. Common resources that can continue to incur charges if not deleted:

| Resource | Watch For |
|----------|-----------|
| NAT Gateway | Deleted with VPC (via eksctl) |
| ALB | Must delete ingress BEFORE EKS cluster |
| EBS Volumes | Orphaned PVCs — check `aws ec2 describe-volumes` |
| ECR Storage | Deleted in Step 5 |
| Secrets Manager | 7-day minimum charge even after deletion |
| CloudWatch Logs | Charged per GB stored — deleted in Step 9 |

---

## Files in This Directory

| File | Purpose |
|------|---------|
| `teardown-all.sh` | Master script — runs all steps in order |
| `01-k8s-resources.sh` | Delete all Kubernetes workloads and Helm releases |
| `02-monitoring.sh` | Remove Prometheus, Grafana, CloudWatch agents |
| `03-eks-cluster.sh` | Delete EKS cluster, nodes, CloudFormation stacks |
| `04-managed-services.sh` | Delete ElastiCache Redis and DocumentDB |
| `05-ecr.sh` | Delete ECR repositories and all images |
| `06-s3.sh` | Empty and delete S3 buckets |
| `07-iam.sh` | Delete IAM roles, policies, and deploy user |
| `08-dns-ssl.sh` | Delete Route 53 records and ACM certificates |
| `09-secrets-logs.sh` | Delete Secrets Manager secrets and CloudWatch logs |
| `teardown-k8s-only.sh` | Quick: remove K8s workloads only (keep infrastructure) |
| `teardown-monitoring-only.sh` | Quick: remove monitoring stack only |
