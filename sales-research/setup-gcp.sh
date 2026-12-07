#!/usr/bin/env bash
# One-time GCP setup: APIs, Artifact Registry, Secret Manager, Cloud Deploy pipeline, Cloud Build trigger, IAM.
# Run once before first deploy. Safe to re-run — skips already-completed steps.
#
# Reads secret values from (in order, root overrides backend):
#   sales-research/backend/.env  (base)
#   .env  (repo root — overrides backend values)
#
# Usage (run from repo root):
#   GCP_PROJECT=innovize-ai ./sales-research/setup-gcp.sh
#   GCP_PROJECT=innovize-ai ./sales-research/setup-gcp.sh --from secrets
#
# Steps: env | apis | artifact-registry | secrets | clouddeploy | trigger | iam

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

PROJECT_ID="${GCP_PROJECT:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${GCP_REGION:-us-central1}"
REPO="sales-research"
BRANCH="${DEPLOY_BRANCH:-sales-research-v2}"
PIPELINE="glial-sales-deploy-pipeline"

if [[ -z "$PROJECT_ID" ]]; then
  echo "ERROR: set GCP_PROJECT or run: gcloud config set project YOUR_PROJECT_ID"
  exit 1
fi

# ── Step control ─────────────────────────────────────────────────────────────
STEPS=(env apis artifact-registry secrets clouddeploy trigger iam)
FROM_STEP="${FROM_STEP:-}"

if [[ "${1:-}" == "--from" && -n "${2:-}" ]]; then
  FROM_STEP="$2"
fi

_skip=false
[[ -n "$FROM_STEP" ]] && _skip=true

should_run() {
  local step=$1
  if $_skip; then
    if [[ "$step" == "$FROM_STEP" ]]; then
      _skip=false
    else
      echo "⏭  Skipping: $step"
      return 1
    fi
  fi
  return 0
}

echo "Project : $PROJECT_ID"
echo "Region  : $REGION"
echo "Branch  : $BRANCH"
[[ -n "$FROM_STEP" ]] && echo "Resuming from: $FROM_STEP"
echo ""

# ── Step: env ────────────────────────────────────────────────────────────────
# Always runs — secrets depend on env vars being loaded regardless of --from
if true; then
  load_env() {
    local file=$1
    if [[ ! -f "$file" ]]; then
      echo "  (not found: $file)"
      return
    fi
    echo "  Loading $file"
    while IFS= read -r line; do
      line="${line//$'\r'/}"
      [[ "$line" =~ ^\s*# ]] && continue
      [[ -z "${line//[[:space:]]/}" ]] && continue
      [[ "$line" != *=* ]] && continue
      key="${line%%=*}"
      value="${line#*=}"
      key="${key// /}"
      value="${value#"${value%%[![:space:]]*}"}"
      value="${value%"${value##*[![:space:]]}"}"
      if [[ "$value" =~ ^\"(.*)\"$ ]]; then value="${BASH_REMATCH[1]}"; fi
      if [[ "$value" =~ ^\'(.*)\'$ ]]; then value="${BASH_REMATCH[1]}"; fi
      export "$key=$value"
    done < "$file"
  }

  echo "▶ [env] Loading .env files..."
  load_env "$SCRIPT_DIR/backend/.env"  # base — service-specific vars
  load_env "$REPO_ROOT/.env"           # overrides — root values take precedence
fi

# ── Step: apis ───────────────────────────────────────────────────────────────
if should_run "apis"; then
  echo "▶ [apis] Enabling GCP APIs..."
  gcloud services enable \
    run.googleapis.com \
    artifactregistry.googleapis.com \
    cloudbuild.googleapis.com \
    clouddeploy.googleapis.com \
    secretmanager.googleapis.com \
    iap.googleapis.com \
    --project="$PROJECT_ID" --quiet
  echo "  ✓ APIs enabled"
fi

# ── Step: artifact-registry ──────────────────────────────────────────────────
if should_run "artifact-registry"; then
  echo "▶ [artifact-registry] Creating Artifact Registry repo '$REPO'..."
  if gcloud artifacts repositories describe "$REPO" \
       --location="$REGION" --project="$PROJECT_ID" &>/dev/null; then
    echo "  ✓ Already exists (skipping)"
  else
    gcloud artifacts repositories create "$REPO" \
      --repository-format=docker \
      --location="$REGION" \
      --project="$PROJECT_ID" --quiet
    echo "  ✓ Created: $REPO"
  fi
fi

# ── Step: secrets ────────────────────────────────────────────────────────────
if should_run "secrets"; then
  push_secret() {
    local name=$1 env_var=$2 prompt=$3 optional=${4:-required}
    local value="${!env_var:-}"

    if gcloud secrets describe "$name" --project="$PROJECT_ID" &>/dev/null; then
      echo "  ✓ $name already exists (skipping)"
      return 0
    fi

    if [[ -z "$value" ]]; then
      echo -n "  $env_var not set — enter $prompt: "
      read -rs value; echo
    else
      echo "  Using \$$env_var → $name"
    fi

    if [[ -z "$value" ]]; then
      if [[ "$optional" == "optional" ]]; then
        echo -n "-" | gcloud secrets create "$name" \
          --data-file=- --project="$PROJECT_ID" --quiet
        echo "  (created $name with placeholder — update later)"
        return 0
      fi
      echo "  ERROR: no value for required secret $name"
      return 1
    fi

    echo -n "$value" | gcloud secrets create "$name" \
      --data-file=- --project="$PROJECT_ID" --quiet
    echo "  ✓ Created $name"
  }

  echo "▶ [secrets] Creating secrets..."
  push_secret "LANGCHAIN_TRACING_V2" "LANGCHAIN_TRACING_V2" "LANGCHAIN_TRACING_V2"
  push_secret "LANGCHAIN_ENDPOINT" "LANGCHAIN_ENDPOINT" "LANGCHAIN_ENDPOINT"
  push_secret "LANGCHAIN_PROJECT" "LANGCHAIN_PROJECT" "LANGCHAIN_PROJECT"
  push_secret "GOOGLE_DRIVE_FOLDER_ID" "GOOGLE_DRIVE_FOLDER_ID" "GOOGLE_DRIVE_FOLDER_ID"
  push_secret "N8N_WEBHOOK_URL" "N8N_WEBHOOK_URL" "N8N_WEBHOOK_URL"
  push_secret "SUPABASE_URL" "SUPABASE_URL" "SUPABASE_URL"
  push_secret "LINKEDIN_RAPID_BASE_URL" "LINKEDIN_RAPID_BASE_URL" "LINKEDIN_RAPID_BASE_URL"
  push_secret "OPENAI_API_KEY" "OPENAI_API_KEY" "OPENAI_API_KEY"
  push_secret "LANGCHAIN_API_KEY" "LANGCHAIN_API_KEY" "LANGCHAIN_API_KEY"
  push_secret "TAVILY_API_KEY" "TAVILY_API_KEY" "TAVILY_API_KEY"
  push_secret "GOOGLE_API_KEY" "GOOGLE_API_KEY" "GOOGLE_API_KEY"
  push_secret "ANTHROPIC_API_KEY" "ANTHROPIC_API_KEY" "ANTHROPIC_API_KEY"
  push_secret "CLAUDE_API_KEY" "CLAUDE_API_KEY" "CLAUDE_API_KEY"
  push_secret "APOLLO_API_KEY" "APOLLO_API_KEY" "APOLLO_API_KEY"
  push_secret "RAPID_API_KEY" "RAPID_API_KEY" "RAPID_API_KEY"
  push_secret "SUPABASE_ANON_KEY" "SUPABASE_ANON_KEY" "SUPABASE_ANON_KEY"
  push_secret "SUPABASE_SERVICE_ROLE_KEY" "SUPABASE_SERVICE_ROLE_KEY" "SUPABASE_SERVICE_ROLE_KEY"
  push_secret "DB_PASSWORD" "DB_PASSWORD" "DB_PASSWORD"
  push_secret "DATABASE_URL" "DATABASE_URL" "DATABASE_URL"
  push_secret "PINECONE_API_KEY" "PINECONE_API_KEY" "PINECONE_API_KEY"
  push_secret "TASK_SECRET" "TASK_SECRET" "TASK_SECRET"
  push_secret "MILLION_VERIFIER_API_KEY" "MILLION_VERIFIER_API_KEY" "MILLION_VERIFIER_API_KEY"
  push_secret "SLACK_SIGNING_SECRET" "SLACK_SIGNING_SECRET" "SLACK_SIGNING_SECRET"
fi

# ── Step: clouddeploy ────────────────────────────────────────────────────────
if should_run "clouddeploy"; then
  echo "▶ [clouddeploy] Registering Cloud Deploy pipeline and targets..."
  gcloud deploy apply \
    --file="$SCRIPT_DIR/clouddeploy.yaml" \
    --region="$REGION" \
    --project="$PROJECT_ID" --quiet
  echo "  ✓ Pipeline '$PIPELINE' registered (staging auto, production requires approval, then trial)"
fi

# ── Step: trigger ────────────────────────────────────────────────────────────
if should_run "trigger"; then
  TRIGGER_NAME="glial-build-trigger"
  echo "▶ [trigger] Creating Cloud Build trigger..."
  if gcloud builds triggers describe "$TRIGGER_NAME" --project="$PROJECT_ID" &>/dev/null; then
    echo "  ✓ Trigger '$TRIGGER_NAME' already exists (skipping)"
  else
    gcloud builds triggers create github \
      --project="$PROJECT_ID" \
      --name="$TRIGGER_NAME" \
      --repo-owner="Innovize-AI" \
      --repo-name="code-sapien" \
      --branch-pattern="^${BRANCH}$" \
      --build-config="sales-research/cloudbuild.yaml" \
      --included-files="sales-research/**" \
      --description="Deploy Glial on changes to sales-research/" \
      --quiet
    echo "  ✓ Trigger created: $TRIGGER_NAME"
  fi
  echo "  Disable the old Glial backend and frontend triggers, or one push releases twice."
fi

# ── Step: iam ────────────────────────────────────────────────────────────────
if should_run "iam"; then
  echo "▶ [iam] Granting IAM permissions..."
  PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format="value(projectNumber)")
  CB_SA="${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com"
  CR_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
  CD_SA="service-${PROJECT_NUMBER}@gcp-sa-clouddeploy.iam.gserviceaccount.com"

  # Cloud Build SA
  for role in roles/run.admin roles/iam.serviceAccountUser roles/secretmanager.secretAccessor roles/clouddeploy.releaser; do
    gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="serviceAccount:$CB_SA" --role="$role" --condition=None --quiet
    echo "  ✓ $role → Cloud Build SA"
  done

  # Cloud Run compute SA (used by Cloud Deploy execution environment for render and deploy)
  for role in roles/secretmanager.secretAccessor roles/aiplatform.user roles/logging.logWriter roles/storage.objectViewer roles/clouddeploy.jobRunner roles/run.admin roles/iam.serviceAccountUser; do
    gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="serviceAccount:$CR_SA" --role="$role" --condition=None --quiet
    echo "  ✓ $role → Cloud Run / Execution SA"
  done

  # Runtime service accounts for the frontend and the Slack gateway
  for sa in glial-frontend-sa glial-slack-gateway-sa; do
    gcloud iam service-accounts describe "$sa@$PROJECT_ID.iam.gserviceaccount.com" --project="$PROJECT_ID" &>/dev/null \
      || gcloud iam service-accounts create "$sa" --project="$PROJECT_ID" --quiet
    echo "  ✓ service account $sa"
  done

  gcloud secrets add-iam-policy-binding SLACK_SIGNING_SECRET --project="$PROJECT_ID" \
    --member="serviceAccount:glial-slack-gateway-sa@$PROJECT_ID.iam.gserviceaccount.com" \
    --role=roles/secretmanager.secretAccessor --quiet

  # IAP service agent (puts Google sign-in in front of the frontends)
  gcloud beta services identity create --service=iap.googleapis.com --project="$PROJECT_ID" --quiet

  # Cloud Deploy SA (needs to deploy to Cloud Run)
  for role in roles/run.admin roles/iam.serviceAccountUser; do
    gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="serviceAccount:$CD_SA" --role="$role" --condition=None --quiet
    echo "  ✓ $role → Cloud Deploy SA"
  done
fi

echo ""
echo "═══════════════════════════════════════════════════════"
echo "  Setup complete."
echo ""
echo "  Flow: push to '${BRANCH}' → Cloud Build CI → Cloud Deploy staging (auto)"
echo "    → Manual promote to production (requires approval in GCP Console)"
echo ""
echo "  First deploy (manual, run from repo root):"
echo "  gcloud builds submit \\"
echo "    --config=sales-research/cloudbuild.yaml \\"
echo "    --substitutions=SHORT_SHA=manual1 \\"
echo "    --project=$PROJECT_ID ."
echo "═══════════════════════════════════════════════════════"
