#!/usr/bin/env bash
# Step 3 — Delete EKS cluster, node groups, and IRSA service accounts.
# This terminates all EC2 worker nodes and the control plane.
set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

CLUSTER_NAME="${CLUSTER_NAME:-ai-image-generator-cluster}"
AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID="${AWS_ACCOUNT_ID:-$(aws sts get-caller-identity --query Account --output text)}"

echo -e "${CYAN}[03] Deleting EKS cluster: $CLUSTER_NAME${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  echo -e "${RED}This will TERMINATE all EC2 worker nodes and delete the EKS control plane.${NC}"
  read -rp "Delete EKS cluster '$CLUSTER_NAME'? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

# Verify cluster exists
aws eks describe-cluster --name "$CLUSTER_NAME" --region "$AWS_REGION" &>/dev/null || {
  echo -e "${YELLOW}Cluster '$CLUSTER_NAME' not found. Already deleted?${NC}"
  exit 0
}

# Delete IRSA service accounts (cleans up IAM roles created by eksctl)
echo "Deleting IRSA service accounts..."
for sa in aws-load-balancer-controller cluster-autoscaler backend-sa; do
  eksctl delete iamserviceaccount \
    --cluster="$CLUSTER_NAME" \
    --name="$sa" \
    --region="$AWS_REGION" 2>/dev/null || true
done

# Delete the cluster (eksctl handles node groups and VPC cleanup)
echo "Deleting EKS cluster with eksctl (this takes 10-15 minutes)..."
eksctl delete cluster \
  --name "$CLUSTER_NAME" \
  --region "$AWS_REGION" \
  --wait

# Delete any leftover CloudFormation stacks from eksctl
echo "Cleaning up leftover CloudFormation stacks..."
for stack in $(aws cloudformation list-stacks \
  --region "$AWS_REGION" \
  --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE \
  --query "StackSummaries[?contains(StackName, 'eksctl-${CLUSTER_NAME}')].StackName" \
  --output text); do
  echo "  Deleting stack: $stack"
  aws cloudformation delete-stack --stack-name "$stack" --region "$AWS_REGION"
done

# Delete IAM policies created during setup
echo "Deleting custom IAM policies..."
for policy in \
  AWSLoadBalancerControllerIAMPolicy \
  AmazonEKSClusterAutoscalerPolicy \
  AIImageGeneratorBackendPolicy; do
  POLICY_ARN=$(aws iam list-policies \
    --query "Policies[?PolicyName=='${policy}'].Arn" \
    --output text 2>/dev/null)
  if [[ -n "$POLICY_ARN" && "$POLICY_ARN" != "None" ]]; then
    echo "  Deleting policy: $policy"
    # Detach from all entities first
    for role in $(aws iam list-entities-for-policy --policy-arn "$POLICY_ARN" \
      --query 'PolicyRoles[].RoleName' --output text 2>/dev/null); do
      aws iam detach-role-policy --role-name "$role" --policy-arn "$POLICY_ARN" 2>/dev/null || true
    done
    aws iam delete-policy --policy-arn "$POLICY_ARN" 2>/dev/null || true
  fi
done

echo -e "${GREEN}[03] EKS cluster deleted.${NC}"
