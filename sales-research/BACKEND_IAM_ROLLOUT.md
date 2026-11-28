# Making the Glial backend private (Cloud Run IAM)

The frontend now proxies every `/api/*` and `/sales-research/*` call through a Next.js route
handler (`frontend/src/lib/backend-proxy.ts`). The handler sends a Google ID token in
`X-Serverless-Authorization`, so the backend can stop being public. Nothing in this file has been
applied yet. Do it per environment, **staging first**.

Replace `PROJECT`, `REGION` (us-central1) and the service names per environment
(`-staging`, `-trial`, or none for production).

## 1. Deploy the new frontend first

Deploy the frontend with `BACKEND_URL` set (it is in `frontend/deploy/frontend-*.yaml`). The backend
is still public at this point, so the app keeps working. Check the app on staging: login, a
report, the discovery stream (SSE), a file upload.

## 2. Give each frontend its own service account and let it call the backend

```powershell
gcloud iam service-accounts create glial-frontend-sa --project=PROJECT
gcloud run services update glial-research-frontend-service-staging --region=REGION --project=PROJECT `
  --service-account=glial-frontend-sa@PROJECT.iam.gserviceaccount.com
gcloud run services add-iam-policy-binding glial-research-backend-service-staging --region=REGION --project=PROJECT `
  --member="serviceAccount:glial-frontend-sa@PROJECT.iam.gserviceaccount.com" --role="roles/run.invoker"
```

## 3. Let the callers that are not the frontend through

These call the backend today and will get 403 once IAM is required:

| Caller | Endpoint | Change |
|---|---|---|
| Pub/Sub push subscription (`APIs-Google`) | `/api/tasks/worker` | Add OIDC token to the push config |
| Cloud Scheduler job | `/api/tasks/heartbeat` | Add OIDC token to the job (keep the `x-task-secret` header) |
| External webhooks (Typeform, Calendly, Cal, Slack, ...) | `/api/webhooks/*` | Point them at the frontend URL (the Integrations page now shows it), production only |

```powershell
gcloud iam service-accounts create glial-invoker-sa --project=PROJECT
gcloud run services add-iam-policy-binding glial-research-backend-service-staging --region=REGION --project=PROJECT `
  --member="serviceAccount:glial-invoker-sa@PROJECT.iam.gserviceaccount.com" --role="roles/run.invoker"

# Pub/Sub push subscription
gcloud pubsub subscriptions update SUBSCRIPTION --project=PROJECT `
  --push-auth-service-account=glial-invoker-sa@PROJECT.iam.gserviceaccount.com `
  --push-auth-token-audience=https://glial-research-backend-service-staging-512561667165.us-central1.run.app

# Cloud Scheduler job
gcloud scheduler jobs update http JOB_NAME --location=REGION --project=PROJECT `
  --oidc-service-account-email=glial-invoker-sa@PROJECT.iam.gserviceaccount.com `
  --oidc-token-audience=https://glial-research-backend-service-staging-512561667165.us-central1.run.app
```

Pub/Sub also needs `roles/iam.serviceAccountTokenCreator` for its service agent on that service
account (`service-PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com`).

## 4. Make the backend private

```powershell
gcloud run services remove-iam-policy-binding glial-research-backend-service-staging --region=REGION --project=PROJECT `
  --member="allUsers" --role="roles/run.invoker"
```

Then remove `run.googleapis.com/invoker-iam-disabled: true` from
`backend/deploy/backend-<env>.yaml`. That annotation turns the IAM check off, so the backend stays
public until it goes. Redeploying from the old YAML puts it back.

## 5. Check

- `curl.exe -i https://BACKEND_URL/api/config` with no token returns 403.
- The app works through the frontend (login, reports, streams, uploads).
- Scheduler runs and Pub/Sub push deliveries show success; `/api/tasks/worker` returns 200.

## Roll back

```powershell
gcloud run services add-iam-policy-binding glial-research-backend-service-staging --region=REGION --project=PROJECT `
  --member="allUsers" --role="roles/run.invoker"
```

## Notes

- If the frontend is behind IAP (staging, trial), external webhooks cannot reach it. Keep webhooks on
  production, or accept that they are not available on staging and trial.
- Deploying from these YAMLs can undo IAP on the frontends. Add the IAP setting to the YAML or
  re-enable it after each deploy.
- The frontend now carries all API traffic and streams. Its Cloud Run timeout is 3600 seconds,
  matching the backend.
