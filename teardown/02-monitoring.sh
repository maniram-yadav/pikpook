#!/usr/bin/env bash
# Step 2 — Remove monitoring stack (Prometheus, Grafana, CloudWatch agents).
set -euo pipefail

GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

CLUSTER_NAME="${CLUSTER_NAME:-ai-image-generator-cluster}"
AWS_REGION="${AWS_REGION:-us-east-1}"

echo -e "${CYAN}[02] Removing monitoring stack...${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  read -rp "Remove Prometheus/Grafana and CloudWatch agents? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

aws eks update-kubeconfig \
  --region "$AWS_REGION" \
  --name "$CLUSTER_NAME" 2>/dev/null || {
    echo -e "${YELLOW}Cannot reach cluster. Skipping.${NC}"; exit 0
  }

# Uninstall kube-prometheus-stack (Prometheus + Grafana + AlertManager)
echo "Uninstalling kube-prometheus-stack..."
helm uninstall prometheus -n monitoring 2>/dev/null || true

# Remove CRDs left by prometheus-stack (optional — keeps them if you want to reinstall)
kubectl delete crd \
  alertmanagerconfigs.monitoring.coreos.com \
  alertmanagers.monitoring.coreos.com \
  podmonitors.monitoring.coreos.com \
  probes.monitoring.coreos.com \
  prometheusagents.monitoring.coreos.com \
  prometheuses.monitoring.coreos.com \
  prometheusrules.monitoring.coreos.com \
  scrapeconfigs.monitoring.coreos.com \
  servicemonitors.monitoring.coreos.com \
  thanosrulers.monitoring.coreos.com \
  2>/dev/null || true

# Delete monitoring namespace
kubectl delete namespace monitoring --timeout=120s 2>/dev/null || true

# Remove CloudWatch Container Insights (Fluent Bit + CW agent daemonsets)
echo "Removing CloudWatch Container Insights agents..."
kubectl delete namespace amazon-cloudwatch 2>/dev/null || true

# Remove ServiceMonitors if namespace still exists
kubectl delete servicemonitor --all -n ai-image-generator 2>/dev/null || true

echo -e "${GREEN}[02] Monitoring stack removed.${NC}"
