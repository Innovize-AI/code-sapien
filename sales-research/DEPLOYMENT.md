# Glial — Deployment Guide

## Architecture

```
Push to sales-research-v2
    │
    ▼
Cloud Build (CI)
  ├── build backend image
  ├── build frontend image
  ├── build Slack gateway image
  ├── push all to Artifact Registry
  └── create Cloud Deploy release
           │
           ▼
    Cloud Deploy
      ├── staging    → auto-deploy
      ├── production → manual promote + approval required (includes the Slack gateway)
      └── trial      → manual promote
```

**Key design**: the frontend image does NOT bake the backend URL. Its route handlers proxy
`/api/*` and `/sales-research/*` to `BACKEND_URL` at runtime, so the same image promotes from
staging to production. Backend and frontend both require sign-in: nothing is open to `allUsers`
except the Slack gateway, which checks Slack's signature.

---

## Prerequisites

- `gcloud` CLI installed and authenticated: `gcloud auth login`
- Access to GCP project `innovize-ai`
- GitHub repo `Innovize-AI/code-sapien` connected to Cloud Build (one-time, GCP Console)
- `sales-research/backend/.env` filled in locally (values are read by `setup-gcp.sh`)

---

## Step 1 — One-time GCP setup

Run from the repo root (`code-sapien/`), in Git Bash:

```bash
GCP_PROJECT=innovize-ai ./sales-research/setup-gcp.sh
```

This script steps through (safe to re-run, skips already-completed steps):

| Step | What it does |
|------|-------------|
| `env` | Loads `backend/.env`, then the repo-root `.env` |
| `apis` | Enables Cloud Run, Artifact Registry, Cloud Build, Cloud Deploy, Secret Manager, IAP |
| `artifact-registry` | Creates `sales-research` Docker repo in `us-central1` |
| `secrets` | Creates Secret Manager secrets from `.env` values |
| `clouddeploy` | Registers the delivery pipeline + staging/production/trial targets |
| `trigger` | Creates Cloud Build Creates `glial-build-trigger` on `sales-research-v2` if it does not exist |
| `iam` | Grants IAM roles and creates the frontend and Slack gateway service accounts |

Resume from a step: `GCP_PROJECT=innovize-ai ./sales-research/setup-gcp.sh --from secrets`

### Secrets

Each Secret Manager secret has the same name as its env var. Existing secrets are skipped.

`LANGCHAIN_TRACING_V2`, `LANGCHAIN_ENDPOINT`, `LANGCHAIN_PROJECT`, `GOOGLE_DRIVE_FOLDER_ID`, `N8N_WEBHOOK_URL`, `SUPABASE_URL`, `LINKEDIN_RAPID_BASE_URL`, `OPENAI_API_KEY`, `LANGCHAIN_API_KEY`, `TAVILY_API_KEY`, `GOOGLE_API_KEY`, `ANTHROPIC_API_KEY`, `CLAUDE_API_KEY`, `APOLLO_API_KEY`, `RAPID_API_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DB_PASSWORD`, `DATABASE_URL`, `PINECONE_API_KEY`, `TASK_SECRET`, `MILLION_VERIFIER_API_KEY`, `SLACK_SIGNING_SECRET`

Before the first release to an environment, also do the manual steps in
[BACKEND_IAM_ROLLOUT.md](BACKEND_IAM_ROLLOUT.md): Pub/Sub and Cloud Scheduler tokens, and who may
sign in to the frontend. The deploy step handles the Cloud Run invoker bindings.

---

## Step 2 — Connect GitHub to Cloud Build (if not done)

```
https://console.cloud.google.com/cloud-build/triggers/connect
```

Connect the `Innovize-AI/code-sapien` repository.

---

## Step 3 — Switch the triggers

The `trigger` step creates `glial-build-trigger`. Disable the two old triggers
that use `backend/cloudbuild.yaml` and `frontend/cloudbuild.yaml`, so a push cannot release twice.

---

## Step 4 — First deploy

Trigger manually from the repo root. Use a clean checkout of `sales-research-v2`: the command
uploads the whole folder you run it from.

```bash
gcloud builds submit \
  --config=sales-research/cloudbuild.yaml \
  --substitutions=SHORT_SHA=manual1 \
  --project=innovize-ai \
  .
```

### What happens:

**Cloud Build (CI):**
1. `build-and-push` — skaffold builds and pushes the three images
2. `create-release` — creates Cloud Deploy release `release-<SHA>`

**Cloud Deploy (staging auto-deploy):**
- Deploys `glial-research-backend-service-staging` and `glial-research-frontend-service-staging`

---

## Step 5 — BACKEND_URL

The run-configs already hold the backend URLs. Only if a service is deleted and recreated:

```bash
GCP_PROJECT=innovize-ai ./sales-research/scripts/update-backend-urls.sh
```

---

## Step 6 — Point Slack at the gateway (after the production release)

Slack app → Interactivity → Request URL:
`https://glial-slack-gateway-512561667165.us-central1.run.app/slack/interactions`

---

## Step 7 — Promote to production

After validating staging:

```bash
# List releases
gcloud deploy releases list \
  --delivery-pipeline=glial-sales-deploy-pipeline \
  --region=us-central1 --project=innovize-ai

# Promote (requires approval in GCP Console)
gcloud deploy releases promote \
  --release=release-<SHA> \
  --delivery-pipeline=glial-sales-deploy-pipeline \
  --to-target=production \
  --region=us-central1 --project=innovize-ai
```

Or approve directly in GCP Console: Cloud Deploy → `glial-sales-deploy-pipeline` → Approve.

---

## Step 8 — Custom domains

`glial`, `staging.glial` and `trial.glial.innovizeai.com` map to the frontend services. After a
release, check each domain asks for Google sign-in.

---

## Subsequent deploys (automatic)

Push changes to `sales-research-v2`:

```bash
git push origin sales-research-v2
```

Cloud Build fires for any file changed under `sales-research/**`.
Staging auto-deploys. Production requires manual promote + approval.

---

## Updating any secret

```bash
echo -n "new-value" | gcloud secrets versions add <NAME> \
  --data-file=- --project=innovize-ai
```

Redeploy to pick up the new version (Cloud Deploy always pulls `:latest` secrets).

---

## Services

| Service | Cloud Run name | Environment |
|---------|---------------|-------------|
| Backend (FastAPI) | `glial-research-backend-service-staging` | staging |
| Frontend (Next.js) | `glial-research-frontend-service-staging` | staging |
| Backend (FastAPI) | `glial-research-backend-service` | production |
| Frontend (Next.js) | `glial-research-frontend-service` | production |
| Slack gateway (Node) | `glial-slack-gateway` | production |
| Backend (FastAPI) | `glial-research-backend-service-trial` | trial |
| Frontend (Next.js) | `glial-research-frontend-service-trial` | trial |

All in `us-central1`. Environment settings live in `run-configs/<env>/`.

---

## Old pipelines

`backend/` and `frontend/` still hold their own `cloudbuild.yaml`, `skaffold.yaml`,
`delivery-pipeline.yaml` and `deploy/`. After a good production release, delete those and the
`glial-sales-backend-pipeline` and `glial-sales-frontend-pipeline` pipelines.
