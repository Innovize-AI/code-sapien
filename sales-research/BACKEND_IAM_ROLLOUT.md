# Making the Glial backend private (Cloud Run IAM)

The frontend proxies every `/api/*` and `/sales-research/*` call through a Next.js
route handler (`frontend/src/lib/backend-proxy.ts`). The handler sends a Google ID token in
`X-Serverless-Authorization`, so the backend does not need to be public.

**The deploy YAMLs already require this.** `run-configs/*/backend.yaml` has the IAM check on, and
`run-configs/*/frontend.yaml` runs as `glial-frontend-sa`. Do steps 1 to 3 for an environment
**before** you release to it, or the release fails or the app gets 403. Staging first.

Replace `PROJECT`, `REGION` (us-central1) and the service names per environment
(`-staging`, `-trial`, or none for production).

## 1. Create the frontend service account (once)

```powershell
gcloud iam service-accounts create glial-frontend-sa --project=innovize-ai
```

The account that runs the deploy (the Cloud Deploy execution service account, by default the
compute one) needs permission to use it:

```powershell
gcloud iam service-accounts add-iam-policy-binding glial-frontend-sa@innovize-ai.iam.gserviceaccount.com --project=innovize-ai --member="serviceAccount:512561667165-compute@developer.gserviceaccount.com" --role="roles/iam.serviceAccountUser"
```

## 2. Let it call the backend

```powershell
gcloud run services add-iam-policy-binding glial-research-backend-service-staging --region=REGION --project=PROJECT `
  --member="serviceAccount:glial-frontend-sa@PROJECT.iam.gserviceaccount.com" --role="roles/run.invoker"
```

## 3. Let the callers that are not the frontend through

These call the backend today and will get 403 once IAM is required:

| Caller | Endpoint | Change |
|---|---|---|
| Pub/Sub push subscription (`APIs-Google`) | `/api/tasks/worker` | Add OIDC token to the push config |
| Cloud Scheduler job | `/api/tasks/heartbeat` | Add OIDC token to the job (keep the `x-task-secret` header) |
| External webhooks (Typeform, Calendly, Cal, ...) | `/api/webhooks/*` | Blocked by frontend IAP, see below |
| Slack interactivity buttons | `/slack/interactions` | Use the Slack gateway, see below |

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

## 4. Release, then remove any public binding

Release to the environment, then remove `allUsers` if it is there. While that binding exists the
backend is still public. An error saying the binding does not exist is fine.

```powershell
gcloud run services remove-iam-policy-binding glial-research-backend-service-staging --region=REGION --project=PROJECT `
  --member="allUsers" --role="roles/run.invoker"
```

## 5. Check

- `curl.exe -i https://BACKEND_URL/api/config` with no token returns 403.
- The app works through the frontend (login, reports, streams, uploads).
- Scheduler runs and Pub/Sub push deliveries show success; `/api/tasks/worker` returns 200.

## Roll back

Set `run.googleapis.com/invoker-iam-disabled: "true"` in `run-configs/<env>/backend.yaml`
and release again. For an immediate fix without a release:

```powershell
gcloud run services update glial-research-backend-service-staging --region=REGION --project=PROJECT --no-invoker-iam-check
```

## Frontend sign-in (IAP)

`run-configs/*/frontend.yaml` turns on Identity-Aware Proxy, so people sign in with Google before the
app loads. Do this per environment, with the release.

```powershell
gcloud services enable iap.googleapis.com --project=innovize-ai
gcloud beta services identity create --service=iap.googleapis.com --project=innovize-ai
```

Let IAP call the frontend (without this every page returns 403):

```powershell
gcloud run services add-iam-policy-binding glial-research-frontend-service-staging --region=us-central1 --project=innovize-ai --member="serviceAccount:service-512561667165@gcp-sa-iap.iam.gserviceaccount.com" --role="roles/run.invoker"
```

Give each person access (replace the email):

```powershell
gcloud iap web add-iam-policy-binding --project=innovize-ai --region=us-central1 --resource-type=cloud-run --service=glial-research-frontend-service-staging --member="user:person@example.com" --role="roles/iap.httpsResourceAccessor"
```

Remove any `allUsers` binding on the frontend, the same way as for the backend.

People outside your Google organization need a custom OAuth client, set up once in the console.

## What IAP blocks

Anything that cannot sign in with Google cannot reach the frontend. External webhooks
(`/api/webhooks/*`) therefore stop working. Slack buttons go through the gateway below.
Outgoing Slack notifications, Pub/Sub and Cloud Scheduler are not affected.

## Slack gateway (production)

`slack-gateway/` is a small public service that accepts only `POST /slack/interactions`, checks
Slack's signature, and passes the request to the private backend. Before the production release:

```powershell
gcloud iam service-accounts create glial-slack-gateway-sa --project=innovize-ai
```

```powershell
gcloud iam service-accounts add-iam-policy-binding glial-slack-gateway-sa@innovize-ai.iam.gserviceaccount.com --project=innovize-ai --member="serviceAccount:512561667165-compute@developer.gserviceaccount.com" --role="roles/iam.serviceAccountUser"
```

```powershell
gcloud run services add-iam-policy-binding glial-research-backend-service --region=us-central1 --project=innovize-ai --member="serviceAccount:glial-slack-gateway-sa@innovize-ai.iam.gserviceaccount.com" --role="roles/run.invoker"
```

Create the secret `SLACK_SIGNING_SECRET` in Secret Manager (console), using the Signing Secret
from the Slack app's Basic Information page. Then let the gateway read it:

```powershell
gcloud secrets add-iam-policy-binding SLACK_SIGNING_SECRET --project=innovize-ai --member="serviceAccount:glial-slack-gateway-sa@innovize-ai.iam.gserviceaccount.com" --role="roles/secretmanager.secretAccessor"
```

After the release, set the Slack app's Interactivity Request URL to
`https://glial-slack-gateway-512561667165.us-central1.run.app/slack/interactions`.

## Notes

- Check each custom domain (for example `glial.innovizeai.com`) asks for sign-in, not only the
  `run.app` URL.
- The frontend carries all API traffic and streams. Its Cloud Run timeout is 3600 seconds,
  matching the backend.
