# AWS IAM Setup Guide — AI Image Generator

Complete instructions for setting up an AWS IAM user with scoped permissions to manage every resource this project needs. Starting point: **root account access**.

---

## Overview

You will create three separate identities:

| Identity | Used For | Permissions |
|----------|----------|-------------|
| **Root account** | One-time IAM bootstrap only | Full account access (dangerous — lock it down) |
| `ai-image-generator-admin` | Your day-to-day deployment work | Project-scoped policy (this guide) |
| `ai-image-generator-cicd` | GitHub Actions CI/CD only | ECR push + EKS describe (minimal) |

---

## Phase 1 — Secure the Root Account

> The root account can do anything including close the account. Never use it for day-to-day work.

### 1.1 Enable MFA on Root

1. Sign in to the AWS Console as root at https://console.aws.amazon.com
2. Click your account name (top-right) → **Security credentials**
3. Under **Multi-factor authentication (MFA)** → **Assign MFA device**
4. Choose **Authenticator app** (Google Authenticator, Authy, etc.)
5. Scan the QR code and enter two consecutive OTP codes to confirm
6. Click **Add MFA**

### 1.2 Set Up Billing Alerts (Prevent Surprise Charges)

```bash
# Enable billing alerts (must be done from the root account Console)
# Go to: Billing → Billing preferences → Enable "Receive Billing Alerts"
# Then create a CloudWatch billing alarm:

aws cloudwatch put-metric-alarm \
  --alarm-name "MonthlyBillingAlert-100USD" \
  --alarm-description "Alert when monthly charges exceed $100" \
  --metric-name EstimatedCharges \
  --namespace AWS/Billing \
  --statistic Maximum \
  --dimensions Name=Currency,Value=USD \
  --period 86400 \
  --evaluation-periods 1 \
  --threshold 100 \
  --comparison-operator GreaterThanOrEqualToThreshold \
  --alarm-actions arn:aws:sns:us-east-1:ACCOUNT_ID:billing-alerts \
  --region us-east-1
```

### 1.3 Never Create Root Access Keys

If root access keys already exist, delete them immediately:

1. AWS Console → your account name → **Security credentials**
2. Under **Access keys** → **Delete** any existing root access keys
3. Root operations should only be done through the Console with MFA

---

## Phase 2 — Create the Project Admin IAM User

Run all commands below from a terminal with root credentials configured **once** — then switch to the new user.

### 2.1 Set Shell Variables

```bash
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export AWS_REGION=us-east-1
export ADMIN_USER=ai-image-generator-admin
export CICD_USER=ai-image-generator-cicd
export POLICY_NAME=AIImageGeneratorProjectPolicy
export CICD_POLICY_NAME=AIImageGeneratorCICDPolicy

echo "Account ID: $AWS_ACCOUNT_ID"
```

### 2.2 Create the Admin User

```bash
# Create user
aws iam create-user \
  --user-name "$ADMIN_USER" \
  --tags Key=project,Value=ai-image-generator Key=role,Value=admin

# Verify
aws iam get-user --user-name "$ADMIN_USER"
```

### 2.3 Enable Console Access (Optional — for AWS Console Login)

```bash
# Set a strong password for Console access
# Replace CHANGE_THIS_PASSWORD with a strong password (min 12 chars, mixed case, numbers, symbols)
aws iam create-login-profile \
  --user-name "$ADMIN_USER" \
  --password "CHANGE_THIS_PASSWORD_Abc123!@#" \
  --password-reset-required

# Get your account sign-in URL
echo "Console Login URL: https://${AWS_ACCOUNT_ID}.signin.aws.amazon.com/console"
```

### 2.4 Create the Project IAM Policy

The policy file `project-policy.json` in this directory contains exactly the permissions needed — no more.

```bash
# Create the policy from the JSON file in this directory
POLICY_ARN=$(aws iam create-policy \
  --policy-name "$POLICY_NAME" \
  --description "Scoped permissions for AI Image Generator project management" \
  --policy-document file://$(dirname "$0")/project-policy.json \
  --query 'Policy.Arn' \
  --output text)

echo "Policy ARN: $POLICY_ARN"
# Save this — you'll use it below
```

### 2.5 Attach the Policy to the Admin User

```bash
aws iam attach-user-policy \
  --user-name "$ADMIN_USER" \
  --policy-arn "$POLICY_ARN"

# Verify attached policies
aws iam list-attached-user-policies --user-name "$ADMIN_USER"
```

### 2.6 Create Access Keys for the Admin User

```bash
# Create access key
ADMIN_KEYS=$(aws iam create-access-key --user-name "$ADMIN_USER")

ADMIN_KEY_ID=$(echo "$ADMIN_KEYS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['AccessKey']['AccessKeyId'])")
ADMIN_SECRET=$(echo "$ADMIN_KEYS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['AccessKey']['SecretAccessKey'])")

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  SAVE THESE CREDENTIALS — shown only once           ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║  AWS_ACCESS_KEY_ID     = $ADMIN_KEY_ID"
echo "║  AWS_SECRET_ACCESS_KEY = $ADMIN_SECRET"
echo "╚══════════════════════════════════════════════════════╝"
echo ""
echo "Store these in a password manager (1Password, Bitwarden, etc.)"
echo "DO NOT paste them into any file in this repository."
```

---

## Phase 3 — Create the CI/CD IAM User (GitHub Actions)

This user has minimal permissions: only ECR push and EKS kubeconfig read.

### 3.1 Create the CI/CD User

```bash
aws iam create-user \
  --user-name "$CICD_USER" \
  --tags Key=project,Value=ai-image-generator Key=role,Value=cicd
```

### 3.2 Create and Attach the CI/CD Policy

```bash
CICD_POLICY_ARN=$(aws iam create-policy \
  --policy-name "$CICD_POLICY_NAME" \
  --description "Minimal CI/CD permissions: ECR push + EKS kubeconfig for AI Image Generator" \
  --policy-document file://$(dirname "$0")/github-actions-policy.json \
  --query 'Policy.Arn' \
  --output text)

aws iam attach-user-policy \
  --user-name "$CICD_USER" \
  --policy-arn "$CICD_POLICY_ARN"

echo "CI/CD Policy ARN: $CICD_POLICY_ARN"
```

### 3.3 Create Access Keys for CI/CD User

```bash
CICD_KEYS=$(aws iam create-access-key --user-name "$CICD_USER")

CICD_KEY_ID=$(echo "$CICD_KEYS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['AccessKey']['AccessKeyId'])")
CICD_SECRET=$(echo "$CICD_KEYS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['AccessKey']['SecretAccessKey'])")

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  CI/CD CREDENTIALS — for GitHub Actions Secrets     ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║  AWS_ACCESS_KEY_ID     = $CICD_KEY_ID"
echo "║  AWS_SECRET_ACCESS_KEY = $CICD_SECRET"
echo "╚══════════════════════════════════════════════════════╝"
```

---

## Phase 4 — Configure AWS CLI Profiles

After creating the users above, switch away from root entirely.

### 4.1 Configure the Admin Profile

```bash
# Add a named profile for the project admin
aws configure --profile ai-image-generator

# At the prompts enter:
# AWS Access Key ID:     <ADMIN_KEY_ID from Phase 2.6>
# AWS Secret Access Key: <ADMIN_SECRET from Phase 2.6>
# Default region:        us-east-1
# Default output format: json
```

### 4.2 Configure the CI/CD Profile (Local Testing)

```bash
aws configure --profile ai-image-generator-cicd

# At the prompts enter:
# AWS Access Key ID:     <CICD_KEY_ID from Phase 3.3>
# AWS Secret Access Key: <CICD_SECRET from Phase 3.3>
# Default region:        us-east-1
# Default output format: json
```

### 4.3 Verify Both Profiles

```bash
# Verify admin profile
aws sts get-caller-identity --profile ai-image-generator
# Expected: UserId, Account, Arn with "ai-image-generator-admin"

# Verify cicd profile
aws sts get-caller-identity --profile ai-image-generator-cicd
# Expected: UserId, Account, Arn with "ai-image-generator-cicd"

# List all configured profiles
cat ~/.aws/credentials
```

### 4.4 Set the Admin Profile as Default (Recommended)

Add to your shell profile (`~/.bashrc`, `~/.zshrc`, or `~/.bash_profile`):

```bash
# Add this line — sets the project profile as default for this project
export AWS_PROFILE=ai-image-generator
```

Then reload:

```bash
source ~/.bashrc   # or: source ~/.zshrc
```

Now all `aws` commands will use the project admin profile without `--profile` flag.

### 4.5 Check the credentials file

```bash
# View the credentials file (confirm both profiles exist)
cat ~/.aws/credentials

# Expected output (keys are masked here):
# [ai-image-generator]
# aws_access_key_id = AKIA...
# aws_secret_access_key = ...
#
# [ai-image-generator-cicd]
# aws_access_key_id = AKIA...
# aws_secret_access_key = ...
```

---

## Phase 5 — Use Credentials with Deployment Scripts

### 5.1 Use in DEPLOYMENT.md Commands

All commands in `DEPLOYMENT.md` work automatically once `AWS_PROFILE` is set.

```bash
# Set the profile before running any deployment command
export AWS_PROFILE=ai-image-generator
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export AWS_REGION=us-east-1

# Then run deployment commands normally, e.g.:
eksctl create cluster -f eks-cluster.yaml
aws ecr get-login-password | docker login --username AWS --password-stdin ...
kubectl apply -f k8s/
```

### 5.2 Use in Teardown Scripts

```bash
export AWS_PROFILE=ai-image-generator
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export AWS_REGION=us-east-1
export CLUSTER_NAME=ai-image-generator-cluster
export DOMAIN=yourdomain.com

./teardown/teardown-all.sh
```

### 5.3 Switch Profiles Per Command (Without Exporting)

```bash
# Run a single command as the admin user
aws eks list-clusters --profile ai-image-generator

# Run a single command as the cicd user
aws ecr list-images \
  --repository-name ai-image-generator/backend \
  --profile ai-image-generator-cicd
```

---

## Phase 6 — Configure GitHub Actions Secrets

The CI/CD credentials from Phase 3.3 go into GitHub as encrypted secrets.

### 6.1 Add Secrets via GitHub CLI

```bash
# Install gh CLI: https://cli.github.com/
gh auth login

# Set your repo (adjust org/repo name)
REPO="your-github-username/ai-image-generator"

gh secret set AWS_ACCOUNT_ID      --body "$AWS_ACCOUNT_ID"   --repo "$REPO"
gh secret set AWS_ACCESS_KEY_ID   --body "$CICD_KEY_ID"      --repo "$REPO"
gh secret set AWS_SECRET_ACCESS_KEY --body "$CICD_SECRET"    --repo "$REPO"
gh secret set NEXT_PUBLIC_API_URL --body "https://api.yourdomain.com" --repo "$REPO"
gh secret set NEXT_PUBLIC_APP_URL --body "https://app.yourdomain.com" --repo "$REPO"

# Verify all secrets are set
gh secret list --repo "$REPO"
```

### 6.2 Add Secrets via GitHub UI (Manual Alternative)

1. Go to your repository on GitHub
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret** for each:

| Secret Name | Value |
|-------------|-------|
| `AWS_ACCOUNT_ID` | Your 12-digit AWS account ID |
| `AWS_ACCESS_KEY_ID` | CI/CD user key ID (from Phase 3.3) |
| `AWS_SECRET_ACCESS_KEY` | CI/CD user secret (from Phase 3.3) |
| `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com` |
| `NEXT_PUBLIC_APP_URL` | `https://app.yourdomain.com` |

---

## Phase 7 — Grant the Admin User Access to EKS (aws-auth ConfigMap)

After creating the EKS cluster, you must add the admin user to the `aws-auth` ConfigMap so `kubectl` works.

```bash
# After running: eksctl create cluster ...
# The root user who created the cluster is automatically added.
# Add the admin IAM user:

eksctl create iamidentitymapping \
  --cluster ai-image-generator-cluster \
  --region us-east-1 \
  --arn "arn:aws:iam::${AWS_ACCOUNT_ID}:user/${ADMIN_USER}" \
  --group system:masters \
  --username ai-image-generator-admin

# For the CI/CD user (needs only deploy permission, not cluster-admin):
# The GitHub Actions workflow uses: aws eks update-kubeconfig
# which works as long as the user has eks:DescribeCluster permission (already in the CI/CD policy)
# BUT also needs to be in aws-auth as a Kubernetes user:

eksctl create iamidentitymapping \
  --cluster ai-image-generator-cluster \
  --region us-east-1 \
  --arn "arn:aws:iam::${AWS_ACCOUNT_ID}:user/${CICD_USER}" \
  --group system:masters \
  --username ai-image-generator-cicd

# Verify
kubectl get configmap aws-auth -n kube-system -o yaml
```

---

## Phase 8 — Rotate Credentials (Regular Maintenance)

Access keys should be rotated every 90 days.

```bash
# Create a new key
NEW_KEYS=$(aws iam create-access-key --user-name "$ADMIN_USER")
NEW_KEY_ID=$(echo "$NEW_KEYS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['AccessKey']['AccessKeyId'])")
NEW_SECRET=$(echo "$NEW_KEYS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['AccessKey']['SecretAccessKey'])")

echo "New Key ID: $NEW_KEY_ID"
echo "New Secret: $NEW_SECRET"

# Update ~/.aws/credentials with the new values
aws configure set aws_access_key_id "$NEW_KEY_ID" --profile ai-image-generator
aws configure set aws_secret_access_key "$NEW_SECRET" --profile ai-image-generator

# Verify new key works
aws sts get-caller-identity --profile ai-image-generator

# Deactivate old key first (safer than immediate delete — gives time to verify)
OLD_KEY_ID="AKIA_OLD_KEY_ID_HERE"
aws iam update-access-key \
  --user-name "$ADMIN_USER" \
  --access-key-id "$OLD_KEY_ID" \
  --status Inactive

# After confirming everything works, delete the old key
aws iam delete-access-key \
  --user-name "$ADMIN_USER" \
  --access-key-id "$OLD_KEY_ID"

# List remaining keys (should be exactly 1)
aws iam list-access-keys --user-name "$ADMIN_USER"
```

---

## Phase 9 — Verify Permissions

Run these checks to confirm the admin user has exactly the access needed.

```bash
# Switch to admin profile
export AWS_PROFILE=ai-image-generator

# Verify identity
aws sts get-caller-identity

# Test EKS access
aws eks list-clusters --region us-east-1

# Test ECR access
aws ecr describe-repositories --region us-east-1

# Test S3 access (project buckets only)
aws s3 ls | grep ai-image-generator

# Test Secrets Manager
aws secretsmanager list-secrets --region us-east-1

# Test ElastiCache
aws elasticache describe-cache-clusters --region us-east-1

# Test IAM self-inspection
aws iam get-user
aws iam list-attached-user-policies --user-name ai-image-generator-admin

# Test that restricted actions are DENIED (should fail with AccessDenied)
aws iam list-users   # Should fail — user cannot list all IAM users
aws s3 ls s3://some-other-bucket  # Should fail — scoped to ai-image-generator-* only
```

---

## What Each Policy Grants

### `project-policy.json` (Admin User)

| Section | Services | Why Needed |
|---------|----------|------------|
| `EKSFullAccess` | eks:* | Create/delete/manage the EKS cluster |
| `EC2ForEKSAndNetworking` | ec2:* (scoped) | VPC, subnets, NAT gateways, security groups, launch templates for worker nodes |
| `ECRFullAccess` | ecr:* | Create repos, push/pull images, lifecycle policies |
| `S3ForProjectBuckets` | s3:* scoped to `ai-image-generator-*` | Generated content bucket, ALB logs bucket |
| `ElastiCacheFullAccess` | elasticache:* | Provision and manage Redis cluster |
| `DocumentDBFullAccess` | rds:* + docdb:* | DocumentDB cluster (uses RDS API internally) |
| `SecretsManagerForProject` | secretsmanager:* scoped | Store/retrieve all API keys |
| `ACMForSSL` | acm:* | Request and manage SSL certificates |
| `Route53ForDNS` | route53:* | Create hosted zones and A records |
| `ELBForALB` | elasticloadbalancing:* | AWS Load Balancer Controller manages ALBs |
| `AutoScalingForClusterAutoscaler` | autoscaling:* | Cluster Autoscaler scales node groups |
| `CloudFormationForEksctl` | cloudformation:* | eksctl uses CloudFormation under the hood |
| `CloudWatchAndLogs` | cloudwatch:* + logs:* | Metrics, alerts, log groups |
| `IAMLimitedForEKSRoles` | iam:* (scoped) | Create IRSA service account roles for pods |
| `IAMUserManagement` | iam user ops scoped to `ai-image-generator-*` | Manage CI/CD user only |
| `STSForAssumeRole` | sts:* | Get identity, assume roles |
| `GuardDuty` | guardduty:* | Enable threat detection |
| `SSMForEKSNodeAccess` | ssm:GetParameter | eksctl reads EKS AMI parameters from SSM |

### `github-actions-policy.json` (CI/CD User)

| Section | Services | Why Needed |
|---------|----------|------------|
| `ECRPushPull` | ecr scoped to project repos | Build and push Docker images |
| `ECRAuthToken` | ecr:GetAuthorizationToken | `docker login` to ECR |
| `EKSDescribeForKubeconfig` | eks:Describe/List | `aws eks update-kubeconfig` |
| `STSGetCallerIdentity` | sts:GetCallerIdentity | Verify the CI/CD identity |

---

## Security Best Practices Checklist

- [ ] Root account has MFA enabled
- [ ] Root access keys do NOT exist
- [ ] Billing alerts set (Phase 1.2)
- [ ] Admin user has MFA enabled (Console only)
- [ ] No credentials stored in any file in this repository
- [ ] Admin credentials stored in a password manager
- [ ] CI/CD credentials stored only in GitHub Actions Secrets
- [ ] Access key rotation reminder set for 90 days
- [ ] IAM policy uses least-privilege (no `*` resource where possible)
- [ ] S3 policy scoped to `ai-image-generator-*` buckets only
- [ ] Secrets Manager policy scoped to `ai-image-generator/*` path only

---

## Files in This Directory

| File | Purpose |
|------|---------|
| `AWS_IAM_SETUP.md` | This guide |
| `project-policy.json` | IAM policy for the admin user — attach with `aws iam create-policy` |
| `github-actions-policy.json` | Minimal IAM policy for CI/CD user |

---

## Quick Reference

```bash
# Day-to-day: set this before any project work
export AWS_PROFILE=ai-image-generator
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export AWS_REGION=us-east-1
export CLUSTER_NAME=ai-image-generator-cluster
export DOMAIN=yourdomain.com

# Check who you are
aws sts get-caller-identity

# Update kubectl config (after cluster is created)
aws eks update-kubeconfig --region $AWS_REGION --name $CLUSTER_NAME

# Verify kubectl works
kubectl get nodes
kubectl get all -n ai-image-generator
```
