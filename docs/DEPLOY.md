# Deploying for free (Render + Neon)

The app runs as **one Docker web service** on Render's free plan (Next.js public, FastAPI on loopback, see `Dockerfile`).
Render's free filesystem is **ephemeral** (it is wiped on every restart and spin-down) and free Render Postgres
**expires after 30 days**, so player progress is kept in a free **Neon** Postgres database instead (no card, no expiry).
Facts checked 2026-12-26 against render.com/docs/free and Neon's free-plan FAQ; re-check them before relying on them.

## What you get, and the limits

| | Render free web service | Neon free Postgres |
|---|---|---|
| Cost / card | $0, no card to start | $0, no card |
| Idle behaviour | spins down after 15 min without traffic; ~1 min cold start | compute scales to zero after 5 min; wakes on connect |
| Hours | 750 free instance hours per month | 100 CU-hours and 1 GB storage per project per month |
| Data | local files are lost on restart | persistent (progress survives restarts and redeploys) |
| Other | 512 MB RAM, 0.1 CPU; not meant for production | |

Fine for a demo or a small public launch; the first visitor after idle waits about a minute. Upgrade the Render plan
(or move to Fly.io with a volume) if you need always-on service.

## One-time setup (needs your accounts; ~10 minutes)

1. **Put the repo on GitHub** (Render deploys from Git). From the repo root:
   `git remote add origin https://github.com/<you>/<repo>.git` then `git push -u origin feat/arcade-engine`
   (a private repo works; merge to `main` first if you prefer deploying `main`).
2. **Database (Neon):** the Neon project `cold-bird-22908306` (org `org-shiny-breeze-24844175`, region `aws-ap-southeast-1`, Postgres 18) is already linked: `neon init` wrote its connection strings to the git-ignored `.env.local` (`DATABASE_URL` pooled, `DATABASE_URL_UNPOOLED` direct). For Render, copy the **pooled** string from the Neon console (project > Connect) into the `ARCADE_DATABASE_URL` env var. Treat it as a secret; never commit or paste it in chat.
3. **Create the service:** in the Render dashboard choose *New > Blueprint*, select the repo. It reads `render.yaml`
   (free Docker web service, health check `/api/health`). When prompted for `ARCADE_DATABASE_URL`, paste the Neon
   connection string. Do not commit it anywhere.
4. Wait for the first build (several minutes: it builds the Next.js app). Open the `onrender.com` URL.

The app creates its tables on startup (Alembic migrations), so the empty database needs no manual setup.

## Verify after deploying

- `https://<service>.onrender.com/api/health` returns `{"status":"ok"}`.
- Open the site, skip placement, answer a question, then restart the service from the Render dashboard (or wait for it
  to spin down and visit again): your XP and completed concepts must still be there. If they reset, the service is
  still on SQLite, so check that `ARCADE_DATABASE_URL` is set.
- The cookie is `Secure` + httpOnly (`ARCADE_COOKIE_SECURE=true`), so use the https URL.

## Python sandbox runtime

The Python sandbox runtime (Pyodide, about 13 MB) is installed from npm and copied into `frontend/public/sandbox/pyodide/`
by `npm run build`, so it ships inside the image and is served by the same service. Learners download it once per browser;
it runs in their browser, not on Render, so it does not use the 512 MB server limit.

## Updating content or code

Push to the tracked branch; Render rebuilds and redeploys automatically. Content is baked into the image, so lesson edits
need a redeploy. Run `python -m app.cli validate` (from `backend\`) before pushing.

## Optional: frontend on AWS Amplify

Amplify Hosting runs the Next.js frontend only; it cannot run the FastAPI backend, which stays on Render + Neon.

1. Deploy the backend first (above) and note its https URL.
2. In the Amplify console: **Create new app → GitHub → this repo → branch**. Tick "My app is a monorepo" with root
   `frontend`; Amplify picks up [`amplify.yml`](../amplify.yml).
3. Add the environment variable `API_ORIGIN` = your Render URL (no trailing slash).
4. Deploy. `/api/*` is rewritten to the backend, so the cookie stays first-party.

Not verified: no AWS account was available here, so this config is untested. AWS pricing and free-tier terms were not
checked, and an account with a payment method is normally required.

## What has and has not been verified

Verified: Postgres URL handling and the Alembic DDL (`tests/test_postgres_support.py`); the blueprint and Dockerfile stay
consistent (`tests/test_deploy_files.py`); and on 2026-12-26 the app's real code (migrations, run twice, then answers, XP,
hearts, streaks, badges, completions and placement) was exercised against the live Neon project on Postgres 18, inside a
temporary schema that was dropped afterwards.
**Not verified:** a Docker image build and an actual Render deployment (no Docker daemon here; deployment needs your
Render account). To repeat the Postgres check locally, set `ARCADE_TEST_POSTGRES_URL` to a *throwaway* database and run
`pytest tests/test_postgres_support.py` (that test drops the `public` schema, so never point it at real data).

If the container exceeds 512 MB on Render, the logs will show it being killed: the fallback is a paid Render plan.

### Troubleshooting: connection "closed unexpectedly" / timeouts

Some networks (seen on a locked-down dev machine) drop the standard Postgres SSL handshake while allowing TLS itself.
Adding `&sslnegotiation=direct` to the connection string fixes it there. Render's network does not need it. Also drop
`channel_binding=require` from the string if a client library does not support it.
