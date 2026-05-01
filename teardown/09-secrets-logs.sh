#!/usr/bin/env bash
# Step 9 — Delete AWS Secrets Manager secrets and CloudWatch log groups.
set -euo pipefail

GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

AWS_REGION="${AWS_REGION:-us-east-1}"
CLUSTER_NAME="${CLUSTER_NAME:-ai-image-generator-cluster}"

echo -e "${CYAN}[09] Deleting Secrets Manager secrets and CloudWatch log groups...${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  read -rp "Delete Secrets Manager secrets and CloudWatch logs? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

# ── Secrets Manager ──────────────────────────────────────────────────────────

echo "Deleting Secrets Manager secrets..."
SECRET_NAMES=(
  "ai-image-generator/production"
  "ai-image-generator/staging"
)

for secret in "${SECRET_NAMES[@]}"; do
  if aws secretsmanager describe-secret \
    --secret-id "$secret" \
    --region "$AWS_REGION" &>/dev/null; then
    echo "  Scheduling deletion: $secret"
    # force-delete-without-recovery skips the 7-30 day recovery window
    aws secretsmanager delete-secret \
      --secret-id "$secret" \
      --force-delete-without-recovery \
      --region "$AWS_REGION"
    echo "  Deleted: $secret"
  else
    echo -e "  ${YELLOW}Secret '$secret' not found. Skipping.${NC}"
  fi
done

# ── CloudWatch Log Groups ─────────────────────────────────────────────────────

echo ""
echo "Deleting CloudWatch log groups..."

LOG_GROUP_PREFIXES=(
  "/aws/containerinsights/${CLUSTER_NAME}"
  "/aws/eks/${CLUSTER_NAME}"
  "/ai-image-generator"
)

for prefix in "${LOG_GROUP_PREFIXES[@]}"; do
  LOG_GROUPS=$(aws logs describe-log-groups \
    --log-group-name-prefix "$prefix" \
    --region "$AWS_REGION" \
    --query 'logGroups[].logGroupName' \
    --output text 2>/dev/null)

  if [[ -n "$LOG_GROUPS" ]]; then
    for lg in $LOG_GROUPS; do
      echo "  Deleting log group: $lg"
      aws logs delete-log-group \
        --log-group-name "$lg" \
        --region "$AWS_REGION" 2>/dev/null || true
    done
  else
    echo -e "  ${YELLOW}No log groups found matching prefix: $prefix${NC}"
  fi
done

echo -e "${GREEN}[09] Secrets and log groups deleted.${NC}"
