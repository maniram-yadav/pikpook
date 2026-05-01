#!/usr/bin/env bash
# Quick script — remove only Kubernetes workloads without touching AWS managed services.
# Use this during development to redeploy a clean slate without re-provisioning infrastructure.
set -euo pipefail

CYAN='\033[0;36m'; GREEN='\033[0;32m'; NC='\033[0m'

NAMESPACE="ai-image-generator"
CLUSTER_NAME="${CLUSTER_NAME:-ai-image-generator-cluster}"
AWS_REGION="${AWS_REGION:-us-east-1}"

echo -e "${CYAN}Removing K8s workloads only (EKS cluster and AWS services remain)...${NC}"
read -rp "Confirm? (yes/no): " C
[[ "$C" == "yes" ]] || { echo "Cancelled."; exit 0; }

aws eks update-kubeconfig \
  --region "$AWS_REGION" \
  --name "$CLUSTER_NAME"

# Delete ingress first (triggers ALB cleanup)
kubectl delete ingress --all -n "$NAMESPACE" 2>/dev/null || true
sleep 20

kubectl delete deployment --all -n "$NAMESPACE" 2>/dev/null || true
kubectl delete service     --all -n "$NAMESPACE" 2>/dev/null || true
kubectl delete hpa          --all -n "$NAMESPACE" 2>/dev/null || true
kubectl delete configmap    --all -n "$NAMESPACE" 2>/dev/null || true
kubectl delete secret       --all -n "$NAMESPACE" 2>/dev/null || true
kubectl delete scaledobject --all -n "$NAMESPACE" 2>/dev/null || true
kubectl delete namespace "$NAMESPACE" --timeout=60s 2>/dev/null || true

echo -e "${GREEN}Done. Re-deploy with: kubectl apply -f k8s/${NC}"
