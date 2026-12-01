# Deployment

RodPartPicker runs on **Vercel** (frontend and API, one project) with **Aiven MySQL** as the database and **Resend** for login-code email. The domain is `rodpartpicker.app` (Name.com, nameservers pointed to Vercel).

## Why one Vercel project

The auth cookies are `SameSite=lax` and the API rejects writes whose `Origin` isn't `APP_ORIGIN`, so the SPA and the API must be served from the same origin. `vercel.json` uses Vercel **Services**:

- `web`: the Vite build at the repo root (`dist/`), with a rewrite to `index.html` so deep links like `/builder/rod` load the SPA.
- `api`: the FastAPI app in `api/` (`app.main:app`, Python version from `api/.python-version`). It receives the full path, so routes keep their `/api` prefix.

The top-level rewrites send `/api/*` to `api` and everything else to `web`.

`.vercelignore` keeps secrets (`.env*`, `*.pem`) and local build folders out of CLI uploads.

Pushes to `main` deploy to production through the GitHub integration. Preview deploys (other branches) have no environment variables set, so their API fails at startup. That's expected.

## Database (Aiven)

- MySQL 8.4 on Aiven's free plan, database `defaultdb`, TLS required.
- `DB_SSL_CA` holds the CA certificate: its PEM text in Vercel, or a file path locally. `make_engine()` and `app.migrate` both use `ssl_context()` from `app/db.py`, and the UTC `init_command` stays in place.
- The free plan allows about 46 connections in total, and Vercel runs several API instances, so production sets `DB_POOL_SIZE=2` and `DB_MAX_OVERFLOW=3`.
- Aiven requires a primary key on every table (`sql_require_primary_key`). Keep that in mind when you write migrations.

**Running migrations against production.** Keep the Aiven credentials in a gitignored `.env.production` at the repo root, with `DB_SSL_CA` set to the absolute path of `ca.pem`. Then run:

```sh
cd api && uv run --env-file ../.env.production python -m app.migrate
```

Run new migrations before merging code that depends on them.

## Environment variables (Vercel, Production)

| Variable | Value |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Aiven connection details |
| `DB_SSL_CA` | Aiven CA certificate (PEM text) |
| `DB_POOL_SIZE` / `DB_MAX_OVERFLOW` | `2` / `3` |
| `JWT_SECRET`, `CODE_HMAC_SECRET` | Production-only, 64 hex characters each. Changing them signs everyone out. |
| `APP_ORIGIN` | `https://rodpartpicker.app` |
| `COOKIE_SECURE` | `true` |
| `TRUST_PROXY_HEADERS` | `true` (Vercel sets `X-Forwarded-For`, which the per-IP rate limit reads) |
| `EMAIL_BACKEND` | `resend` (`console` writes codes to the function logs at WARNING level) |
| `RESEND_API_KEY` | A **sending-only** Resend key limited to `rodpartpicker.app` |
| `EMAIL_FROM` | `RodPartPicker <login@rodpartpicker.app>` |

List them with `npx vercel env ls production`. After you change one, redeploy (`npx vercel deploy --prod`) for it to take effect.

## Domain and email DNS

All DNS lives in Vercel (`npx vercel dns ls rodpartpicker.app`). `www.rodpartpicker.app` redirects to the root domain with a 308. Resend's records:

| Name | Type | Purpose |
|---|---|---|
| `resend._domainkey` | TXT | DKIM signing key |
| `send` | MX + TXT | SPF and bounce handling (Amazon SES) |
| `rsend` | CNAME | Resend sending infrastructure |
| `_dmarc` | TXT | `v=DMARC1; p=none;` (monitor only). Tighten it to `p=quarantine` once mail has been delivering cleanly for a while. |
