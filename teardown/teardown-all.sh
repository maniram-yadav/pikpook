#!/usr/bin/env bash
# Master teardown script — destroys ALL resources in correct dependency order.
# Run individual scripts in teardown/ for selective cleanup.
set -euo pipefail

RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo -e "${RED}"
echo "╔══════════════════════════════════════════════════════════╗"
echo "║         AI IMAGE GENERATOR — FULL TEARDOWN               ║"
echo "║   This will DELETE ALL AWS resources permanently.        ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

echo -e "${YELLOW}The following will be permanently deleted:${NC}"
echo "  1. All Kubernetes workloads (pods, deployments, services, ingress)"
echo "  2. Monitoring stack (Prometheus, Grafana, CloudWatch agents)"
echo "  3. EKS cluster + all EC2 worker nodes"
echo "  4. ElastiCache Redis cluster"
echo "  5. DocumentDB cluster (if used)"
echo "  6. ECR repositories + all container images"
echo "  7. S3 bucket + all generated content"
echo "  8. IAM roles and policies"
echo "  9. ACM certificates"
echo " 10. Route 53 DNS records"
echo " 11. AWS Secrets Manager secrets"
echo " 12. CloudWatch log groups"
echo ""
echo -e "${RED}THIS ACTION IS IRREVERSIBLE.${NC}"
echo ""

read -rp "Type DESTROY to confirm full teardown: " CONFIRM
if [[ "$CONFIRM" != "DESTROY" ]]; then
  echo "Teardown cancelled."
  exit 0
fi

echo ""
echo -e "${YELLOW}Double-check: environment to destroy?${NC}"
read -rp "Enter environment name (e.g. production): " ENV_NAME
if [[ -z "$ENV_NAME" ]]; then
  echo "No environment specified. Cancelled."
  exit 0
fi

echo ""
echo -e "${CYAN}Starting teardown at $(date)...${NC}"
echo ""

run_step() {
  local step="$1"
  local script="$2"
  echo -e "${CYAN}━━━ Step $step ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  if [[ -f "$SCRIPT_DIR/$script" ]]; then
    bash "$SCRIPT_DIR/$script" --confirm
  else
    echo -e "${YELLOW}Script $script not found, skipping.${NC}"
  fi
  echo ""
}

run_step "1/9" "01-k8s-resources.sh"
run_step "2/9" "02-monitoring.sh"
run_step "3/9" "03-eks-cluster.sh"
run_step "4/9" "04-managed-services.sh"
run_step "5/9" "05-ecr.sh"
run_step "6/9" "06-s3.sh"
run_step "7/9" "07-iam.sh"
run_step "8/9" "08-dns-ssl.sh"
run_step "9/9" "09-secrets-logs.sh"

echo -e "${GREEN}"
echo "╔══════════════════════════════════════════════════════════╗"
echo "║              TEARDOWN COMPLETE                           ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo -e "${NC}"
echo "All resources deleted at $(date)."
echo ""
echo "Verify nothing remains:"
echo "  aws ec2 describe-vpcs --filters 'Name=tag:project,Values=ai-image-generator'"
echo "  aws eks list-clusters"
echo "  aws ecr describe-repositories"
