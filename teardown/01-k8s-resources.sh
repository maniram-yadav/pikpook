#!/usr/bin/env bash
# Step 1 — Delete all Kubernetes resources.
# Must run BEFORE deleting the EKS cluster so the ALB/ingress is cleanly removed.
set -euo pipefail

YELLOW='\033[1;33m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; RED='\033[0;31m'; NC='\033[0m'

NAMESPACE="ai-image-generator"
CLUSTER_NAME="${CLUSTER_NAME:-ai-image-generator-cluster}"
AWS_REGION="${AWS_REGION:-us-east-1}"

echo -e "${CYAN}[01] Deleting Kubernetes resources in namespace: $NAMESPACE${NC}"

# Skip confirmation prompt when called from teardown-all.sh
if [[ "${1:-}" != "--confirm" ]]; then
  read -rp "Delete all K8s resources in '$NAMESPACE'? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

# Update kubeconfig
echo "Updating kubeconfig for cluster: $CLUSTER_NAME"
aws eks update-kubeconfig \
  --region "$AWS_REGION" \
  --name "$CLUSTER_NAME" 2>/dev/null || {
    echo -e "${YELLOW}Could not connect to EKS cluster. It may already be deleted.${NC}"
    exit 0
  }

# 1. Delete KEDA ScaledObjects first (prevents KEDA from fighting deletions)
echo "Removing KEDA ScaledObjects..."
kubectl delete scaledobject --all -n "$NAMESPACE" 2>/dev/null || true

# 2. Delete Ingress first — this triggers AWS ALB deletion (important: wait for it)
echo "Deleting Ingress (triggers ALB deprovisioning)..."
kubectl delete ingress --all -n "$NAMESPACE" 2>/dev/null || true
echo "Waiting 30s for ALB to be deprovisioned..."
sleep 30

# 3. Delete all workloads
echo "Deleting Deployments..."
kubectl delete deployment --all -n "$NAMESPACE" 2>/dev/null || true

echo "Deleting Services..."
kubectl delete service --all -n "$NAMESPACE" 2>/dev/null || true

echo "Deleting HPAs..."
kubectl delete hpa --all -n "$NAMESPACE" 2>/dev/null || true

echo "Deleting ConfigMaps..."
kubectl delete configmap --all -n "$NAMESPACE" 2>/dev/null || true

echo "Deleting Secrets..."
kubectl delete secret --all -n "$NAMESPACE" 2>/dev/null || true

echo "Deleting ServiceAccounts..."
kubectl delete serviceaccount --all -n "$NAMESPACE" 2>/dev/null || true

echo "Deleting NetworkPolicies..."
kubectl delete networkpolicy --all -n "$NAMESPACE" 2>/dev/null || true

echo "Deleting PodDisruptionBudgets..."
kubectl delete pdb --all -n "$NAMESPACE" 2>/dev/null || true

# 4. Delete ExternalSecrets (if External Secrets Operator is installed)
kubectl delete externalsecret --all -n "$NAMESPACE" 2>/dev/null || true
kubectl delete secretstore --all -n "$NAMESPACE" 2>/dev/null || true

# 5. Delete the namespace (this catches anything missed above)
echo "Deleting namespace '$NAMESPACE'..."
kubectl delete namespace "$NAMESPACE" --timeout=120s 2>/dev/null || true

# 6. Uninstall AWS Load Balancer Controller (Helm)
echo "Uninstalling AWS Load Balancer Controller..."
helm uninstall aws-load-balancer-controller -n kube-system 2>/dev/null || true

# 7. Uninstall KEDA
echo "Uninstalling KEDA..."
helm uninstall keda -n keda 2>/dev/null || true
kubectl delete namespace keda 2>/dev/null || true

# 8. Uninstall Cluster Autoscaler
echo "Uninstalling Cluster Autoscaler..."
helm uninstall cluster-autoscaler -n kube-system 2>/dev/null || true

# 9. Uninstall External Secrets Operator
helm uninstall external-secrets -n external-secrets-system 2>/dev/null || true
kubectl delete namespace external-secrets-system 2>/dev/null || true

echo -e "${GREEN}[01] Kubernetes resources deleted.${NC}"
