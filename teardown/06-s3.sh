#!/usr/bin/env bash
# Step 6 — Empty and delete S3 bucket (all generated images/videos are lost).
set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID="${AWS_ACCOUNT_ID:-$(aws sts get-caller-identity --query Account --output text)}"

BUCKET_NAME="ai-image-generator-outputs-${AWS_ACCOUNT_ID}"
ALB_LOGS_BUCKET="ai-image-generator-alb-logs"

echo -e "${CYAN}[06] Deleting S3 buckets...${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  echo -e "${RED}ALL generated images, videos, and audio in S3 will be permanently deleted.${NC}"
  read -rp "Delete S3 bucket '$BUCKET_NAME'? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

delete_bucket() {
  local bucket="$1"

  if ! aws s3api head-bucket --bucket "$bucket" --region "$AWS_REGION" 2>/dev/null; then
    echo -e "${YELLOW}  Bucket '$bucket' not found. Skipping.${NC}"
    return
  fi

  echo "  Emptying bucket: $bucket (this may take a while for large buckets)..."

  # Remove all versioned objects
  aws s3api list-object-versions --bucket "$bucket" \
    --query '{Objects: Versions[].{Key:Key,VersionId:VersionId}}' \
    --output json 2>/dev/null | \
  python3 -c "
import sys, json, subprocess
data = json.load(sys.stdin)
objects = data.get('Objects') or []
if not objects:
    sys.exit(0)
batch = {'Objects': objects, 'Quiet': True}
subprocess.run(['aws', 's3api', 'delete-objects', '--bucket', '$bucket', '--delete', json.dumps(batch)], check=True)
print(f'  Deleted {len(objects)} versioned objects')
" 2>/dev/null || true

  # Remove all delete markers
  aws s3api list-object-versions --bucket "$bucket" \
    --query '{Objects: DeleteMarkers[].{Key:Key,VersionId:VersionId}}' \
    --output json 2>/dev/null | \
  python3 -c "
import sys, json, subprocess
data = json.load(sys.stdin)
objects = data.get('Objects') or []
if not objects:
    sys.exit(0)
batch = {'Objects': objects, 'Quiet': True}
subprocess.run(['aws', 's3api', 'delete-objects', '--bucket', '$bucket', '--delete', json.dumps(batch)], check=True)
print(f'  Deleted {len(objects)} delete markers')
" 2>/dev/null || true

  # Remove all non-versioned objects
  aws s3 rm "s3://${bucket}" --recursive 2>/dev/null || true

  # Delete the bucket
  echo "  Deleting bucket: $bucket"
  aws s3api delete-bucket \
    --bucket "$bucket" \
    --region "$AWS_REGION"
  echo "  Deleted: $bucket"
}

delete_bucket "$BUCKET_NAME"
delete_bucket "$ALB_LOGS_BUCKET"

echo -e "${GREEN}[06] S3 buckets deleted.${NC}"
