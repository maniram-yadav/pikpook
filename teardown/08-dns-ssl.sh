#!/usr/bin/env bash
# Step 8 — Delete Route 53 DNS records and ACM SSL certificates.
set -euo pipefail

GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; NC='\033[0m'

AWS_REGION="${AWS_REGION:-us-east-1}"
DOMAIN="${DOMAIN:-yourdomain.com}"

echo -e "${CYAN}[08] Cleaning up DNS records and SSL certificates...${NC}"

if [[ "${1:-}" != "--confirm" ]]; then
  read -rp "Delete Route 53 records and ACM certificates for '$DOMAIN'? (yes/no): " CONFIRM
  [[ "$CONFIRM" == "yes" ]] || { echo "Skipped."; exit 0; }
fi

# ── Route 53 — Delete app/api A records ─────────────────────────────────────

HOSTED_ZONE_ID=$(aws route53 list-hosted-zones-by-name \
  --dns-name "${DOMAIN}" \
  --query 'HostedZones[0].Id' \
  --output text 2>/dev/null | cut -d'/' -f3)

if [[ -n "$HOSTED_ZONE_ID" && "$HOSTED_ZONE_ID" != "None" ]]; then
  echo "Found Hosted Zone: $HOSTED_ZONE_ID"

  # Get and delete A records for app.* and api.*
  for subdomain in "app.${DOMAIN}" "api.${DOMAIN}" "grafana.${DOMAIN}"; do
    RECORD=$(aws route53 list-resource-record-sets \
      --hosted-zone-id "$HOSTED_ZONE_ID" \
      --query "ResourceRecordSets[?Name=='${subdomain}.']" \
      --output json 2>/dev/null)

    if [[ "$RECORD" != "[]" && -n "$RECORD" ]]; then
      echo "  Deleting DNS record: $subdomain"
      # Build delete change batch from existing record
      DELETE_BATCH=$(echo "$RECORD" | python3 -c "
import sys, json
records = json.load(sys.stdin)
if not records:
    print(json.dumps({'Changes': []}))
    sys.exit(0)
changes = [{'Action': 'DELETE', 'ResourceRecordSet': r} for r in records]
print(json.dumps({'Changes': changes}))
")
      aws route53 change-resource-record-sets \
        --hosted-zone-id "$HOSTED_ZONE_ID" \
        --change-batch "$DELETE_BATCH" 2>/dev/null || true
    else
      echo -e "  ${YELLOW}No record found for $subdomain. Skipping.${NC}"
    fi
  done

  echo ""
  echo -e "${YELLOW}NOTE: The hosted zone itself ('${DOMAIN}') was NOT deleted.${NC}"
  echo "       Delete it manually if you no longer need the domain:"
  echo "       aws route53 delete-hosted-zone --id $HOSTED_ZONE_ID"
else
  echo -e "${YELLOW}No hosted zone found for '$DOMAIN'. Skipping DNS cleanup.${NC}"
fi

# ── ACM — Delete certificates ─────────────────────────────────────────────

echo ""
echo "Looking for ACM certificates for '*.$DOMAIN'..."
CERT_ARNS=$(aws acm list-certificates \
  --region "$AWS_REGION" \
  --query "CertificateSummaryList[?DomainName=='*.${DOMAIN}' || DomainName=='${DOMAIN}'].CertificateArn" \
  --output text 2>/dev/null)

if [[ -n "$CERT_ARNS" && "$CERT_ARNS" != "None" ]]; then
  for CERT_ARN in $CERT_ARNS; do
    echo "  Deleting ACM certificate: $CERT_ARN"
    aws acm delete-certificate \
      --certificate-arn "$CERT_ARN" \
      --region "$AWS_REGION" 2>/dev/null || \
      echo -e "  ${YELLOW}Could not delete (may be in use by ALB — ensure ALB is deleted first).${NC}"
  done
else
  echo -e "${YELLOW}No ACM certificates found for '$DOMAIN'.${NC}"
fi

echo -e "${GREEN}[08] DNS and SSL cleanup complete.${NC}"
