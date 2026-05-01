#!/usr/bin/env bash
# Step 5 — Delete ECR repositories and ALL container images inside them.
set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

AWS_REGION="${AWS_REGION:-us-east-1}"

REPOS=(
  "ai-image-generator/backend"
  "ai-image-generator/frontend"
)

echo -e "${CYAN}[05] Deleting ECR repositories and all images...${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  echo -e "${RED}All Docker images in ECR will be permanently deleted.${NC}"
  read -rp "Delete ECR repositories? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

for REPO in "${REPOS[@]}"; do
  if aws ecr describe-repositories \
    --repository-names "$REPO" \
    --region "$AWS_REGION" &>/dev/null; then

    echo "Deleting ECR repository: $REPO"

    # Force-delete including all images
    aws ecr delete-repository \
      --repository-name "$REPO" \
      --force \
      --region "$AWS_REGION"

    echo "  Deleted: $REPO"
  else
    echo -e "${YELLOW}  Repository '$REPO' not found. Skipping.${NC}"
  fi
done

echo -e "${GREEN}[05] ECR repositories deleted.${NC}"
