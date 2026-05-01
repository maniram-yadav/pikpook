#!/usr/bin/env bash
# Step 7 — Delete IAM roles, policies, and service users created for this project.
set -euo pipefail

GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

AWS_ACCOUNT_ID="${AWS_ACCOUNT_ID:-$(aws sts get-caller-identity --query Account --output text)}"
CLUSTER_NAME="${CLUSTER_NAME:-ai-image-generator-cluster}"
AWS_REGION="${AWS_REGION:-us-east-1}"

echo -e "${CYAN}[07] Deleting IAM resources...${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  read -rp "Delete IAM roles, policies, and deploy user? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

# Helper: detach all policies from a role and delete it
delete_role() {
  local role="$1"
  if ! aws iam get-role --role-name "$role" &>/dev/null; then
    echo -e "  ${YELLOW}Role '$role' not found. Skipping.${NC}"
    return
  fi

  echo "  Detaching policies from role: $role"
  for policy_arn in $(aws iam list-attached-role-policies \
    --role-name "$role" \
    --query 'AttachedPolicies[].PolicyArn' \
    --output text); do
    aws iam detach-role-policy --role-name "$role" --policy-arn "$policy_arn" 2>/dev/null || true
  done

  # Delete inline policies
  for policy_name in $(aws iam list-role-policies \
    --role-name "$role" \
    --query 'PolicyNames[]' \
    --output text); do
    aws iam delete-role-policy --role-name "$role" --policy-name "$policy_name" 2>/dev/null || true
  done

  # Remove from instance profiles
  for profile in $(aws iam list-instance-profiles-for-role \
    --role-name "$role" \
    --query 'InstanceProfiles[].InstanceProfileName' \
    --output text 2>/dev/null); do
    aws iam remove-role-from-instance-profile \
      --instance-profile-name "$profile" \
      --role-name "$role" 2>/dev/null || true
  done

  aws iam delete-role --role-name "$role"
  echo "  Deleted role: $role"
}

# Helper: delete a managed policy by name
delete_policy() {
  local name="$1"
  local arn
  arn=$(aws iam list-policies \
    --query "Policies[?PolicyName=='${name}'].Arn" \
    --output text 2>/dev/null)
  if [[ -z "$arn" || "$arn" == "None" ]]; then
    echo -e "  ${YELLOW}Policy '$name' not found. Skipping.${NC}"
    return
  fi

  # Detach from all roles before deleting
  for role in $(aws iam list-entities-for-policy --policy-arn "$arn" \
    --query 'PolicyRoles[].RoleName' --output text 2>/dev/null); do
    aws iam detach-role-policy --role-name "$role" --policy-arn "$arn" 2>/dev/null || true
  done

  aws iam delete-policy --policy-arn "$arn"
  echo "  Deleted policy: $name"
}

# IRSA roles (eksctl creates these with pattern: eksctl-<cluster>-addon-iamserviceaccount-*)
echo "Deleting IRSA roles created by eksctl..."
for role in $(aws iam list-roles \
  --query "Roles[?contains(RoleName,'eksctl-${CLUSTER_NAME}')].RoleName" \
  --output text); do
  delete_role "$role"
done

# ALB Controller role (explicitly named)
delete_role "AmazonEKSLoadBalancerControllerRole"

# Custom policies
echo "Deleting custom IAM policies..."
delete_policy "AWSLoadBalancerControllerIAMPolicy"
delete_policy "AmazonEKSClusterAutoscalerPolicy"
delete_policy "AIImageGeneratorBackendPolicy"

# Deploy IAM user (created in Phase 2 of deployment guide)
DEPLOY_USER="ai-image-generator-deploy"
if aws iam get-user --user-name "$DEPLOY_USER" &>/dev/null; then
  echo "Deleting deploy IAM user: $DEPLOY_USER"

  # Delete access keys
  for key_id in $(aws iam list-access-keys \
    --user-name "$DEPLOY_USER" \
    --query 'AccessKeyMetadata[].AccessKeyId' \
    --output text); do
    aws iam delete-access-key \
      --user-name "$DEPLOY_USER" \
      --access-key-id "$key_id"
  done

  # Detach policies
  for policy_arn in $(aws iam list-attached-user-policies \
    --user-name "$DEPLOY_USER" \
    --query 'AttachedPolicies[].PolicyArn' \
    --output text); do
    aws iam detach-user-policy \
      --user-name "$DEPLOY_USER" \
      --policy-arn "$policy_arn"
  done

  aws iam delete-user --user-name "$DEPLOY_USER"
  echo "  Deleted user: $DEPLOY_USER"
else
  echo -e "${YELLOW}  IAM user '$DEPLOY_USER' not found.${NC}"
fi

echo -e "${GREEN}[07] IAM resources deleted.${NC}"
