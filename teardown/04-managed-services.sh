#!/usr/bin/env bash
# Step 4 — Delete ElastiCache Redis and DocumentDB clusters.
set -euo pipefail

GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

AWS_REGION="${AWS_REGION:-us-east-1}"
REDIS_CLUSTER_ID="ai-image-generator-redis"
REDIS_RG_ID="ai-image-generator-redis-rg"
DOCDB_CLUSTER_ID="ai-image-generator-db"
DOCDB_INSTANCE_ID="ai-image-generator-db-instance"

echo -e "${CYAN}[04] Deleting managed services (Redis, DocumentDB)...${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  read -rp "Delete ElastiCache and DocumentDB? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

# ── ElastiCache Redis ────────────────────────────────────────────────────────

# Delete standalone cluster (if used)
if aws elasticache describe-cache-clusters \
  --cache-cluster-id "$REDIS_CLUSTER_ID" \
  --region "$AWS_REGION" &>/dev/null; then
  echo "Deleting ElastiCache cluster: $REDIS_CLUSTER_ID"
  aws elasticache delete-cache-cluster \
    --cache-cluster-id "$REDIS_CLUSTER_ID" \
    --region "$AWS_REGION"
  echo "Waiting for Redis cluster deletion..."
  aws elasticache wait cache-cluster-deleted \
    --cache-cluster-id "$REDIS_CLUSTER_ID" \
    --region "$AWS_REGION"
else
  echo -e "${YELLOW}Redis cluster '$REDIS_CLUSTER_ID' not found (may already be deleted).${NC}"
fi

# Delete replication group (if used instead of standalone cluster)
if aws elasticache describe-replication-groups \
  --replication-group-id "$REDIS_RG_ID" \
  --region "$AWS_REGION" &>/dev/null; then
  echo "Deleting ElastiCache replication group: $REDIS_RG_ID"
  aws elasticache delete-replication-group \
    --replication-group-id "$REDIS_RG_ID" \
    --retain-primary-cluster \
    --region "$AWS_REGION" 2>/dev/null || \
  aws elasticache delete-replication-group \
    --replication-group-id "$REDIS_RG_ID" \
    --region "$AWS_REGION"
fi

# Delete Redis subnet group
echo "Deleting Redis subnet group..."
aws elasticache delete-cache-subnet-group \
  --cache-subnet-group-name ai-image-generator-redis-subnet \
  --region "$AWS_REGION" 2>/dev/null || true

# ── DocumentDB ───────────────────────────────────────────────────────────────

if aws docdb describe-db-clusters \
  --db-cluster-identifier "$DOCDB_CLUSTER_ID" \
  --region "$AWS_REGION" &>/dev/null; then

  echo "Deleting DocumentDB instance: $DOCDB_INSTANCE_ID"
  aws docdb delete-db-instance \
    --db-instance-identifier "$DOCDB_INSTANCE_ID" \
    --region "$AWS_REGION" 2>/dev/null || true

  echo "Waiting for DocumentDB instance deletion..."
  aws docdb wait db-instance-deleted \
    --db-instance-identifier "$DOCDB_INSTANCE_ID" \
    --region "$AWS_REGION" 2>/dev/null || true

  echo "Deleting DocumentDB cluster: $DOCDB_CLUSTER_ID"
  aws docdb delete-db-cluster \
    --db-cluster-identifier "$DOCDB_CLUSTER_ID" \
    --skip-final-snapshot \
    --region "$AWS_REGION"

  echo "Waiting for DocumentDB cluster deletion..."
  aws docdb wait db-cluster-deleted \
    --db-cluster-identifier "$DOCDB_CLUSTER_ID" \
    --region "$AWS_REGION" 2>/dev/null || true

  echo "Deleting DocumentDB subnet group..."
  aws docdb delete-db-subnet-group \
    --db-subnet-group-name ai-image-generator-docdb-subnet \
    --region "$AWS_REGION" 2>/dev/null || true

else
  echo -e "${YELLOW}DocumentDB cluster '$DOCDB_CLUSTER_ID' not found.${NC}"
  echo -e "${YELLOW}If using MongoDB Atlas: delete the cluster manually at cloud.mongodb.com${NC}"
fi

echo -e "${GREEN}[04] Managed services deleted.${NC}"
