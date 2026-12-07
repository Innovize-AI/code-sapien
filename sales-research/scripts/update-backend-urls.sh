#!/usr/bin/env bash
# Run once after first deploy to auto-fill BACKEND_URL in both frontend run-configs.
# Cloud Run service URLs are permanent — this never needs to run again unless services are recreated.
#
# Usage (from repo root):
#   GCP_PROJECT=innovize-ai ./sales-research/scripts/update-backend-urls.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_CONFIGS="$SCRIPT_DIR/../run-configs"

PROJECT_ID="${GCP_PROJECT:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${GCP_REGION:-us-central1}"

if [[ -z "$PROJECT_ID" ]]; then
  echo "ERROR: set GCP_PROJECT or run: gcloud config set project YOUR_PROJECT_ID"
  exit 1
fi

echo "Fetching backend URLs from Cloud Run..."

STAGING_URL=$(gcloud run services describe glial-research-backend-service-staging \
  --region="$REGION" --format="value(status.url)" --project="$PROJECT_ID" 2>/dev/null || echo "")

PROD_URL=$(gcloud run services describe glial-research-backend-service \
  --region="$REGION" --format="value(status.url)" --project="$PROJECT_ID" 2>/dev/null || echo "")

if [[ -z "$STAGING_URL" ]]; then
  echo "  ⚠  glial-research-backend-service-staging not found — skipping staging frontend config"
else
  echo "  Staging backend URL: $STAGING_URL"
  sed -i "s|value: \"https://glial-research-backend-service-staging-REPLACE.a.run.app\"|value: \"$STAGING_URL\"|" \
    "$RUN_CONFIGS/staging/frontend.yaml"
  # Handle already-set URLs (re-running the script)
  sed -i "s|value: \"https://glial-research-backend-service-staging-.*\.a\.run\.app\"|value: \"$STAGING_URL\"|" \
    "$RUN_CONFIGS/staging/frontend.yaml"
  echo "  ✓ Updated run-configs/staging/frontend.yaml"
fi

if [[ -z "$PROD_URL" ]]; then
  echo "  ⚠  glial-research-backend-service not found — skipping production frontend config"
else
  echo "  Production backend URL: $PROD_URL"
  sed -i "s|value: \"https://glial-research-backend-service-REPLACE.a.run.app\"|value: \"$PROD_URL\"|" \
    "$RUN_CONFIGS/production/frontend.yaml"
  sed -i "s|value: \"https://glial-research-backend-service-.*\.a\.run\.app\"|value: \"$PROD_URL\"|" \
    "$RUN_CONFIGS/production/frontend.yaml"
  echo "  ✓ Updated run-configs/production/frontend.yaml"
fi

echo ""
echo "Commit and push to apply:"
echo "  git add sales-research/run-configs/"
echo "  git commit -m 'fix: set backend URLs in frontend run-configs'"
echo "  git push origin sales-research-v2"
