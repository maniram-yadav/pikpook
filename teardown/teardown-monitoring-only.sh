#!/usr/bin/env bash
# Quick script — remove only the monitoring stack (Prometheus + Grafana + CloudWatch).
set -euo pipefail

CYAN='\033[0;36m'; GREEN='\033[0;32m'; NC='\033[0m'

CLUSTER_NAME="${CLUSTER_NAME:-ai-image-generator-cluster}"
AWS_REGION="${AWS_REGION:-us-east-1}"

echo -e "${CYAN}Removing monitoring stack only...${NC}"
read -rp "Confirm? (yes/no): " C
[[ "$C" == "yes" ]] || { echo "Cancelled."; exit 0; }

aws eks update-kubeconfig --region "$AWS_REGION" --name "$CLUSTER_NAME"

helm uninstall prometheus -n monitoring 2>/dev/null || true
kubectl delete namespace monitoring --timeout=60s 2>/dev/null || true
kubectl delete namespace amazon-cloudwatch 2>/dev/null || true

echo -e "${GREEN}Done. Reinstall with: helm install prometheus prometheus-community/kube-prometheus-stack -f k8s/monitoring/prometheus-values.yaml -n monitoring${NC}"
