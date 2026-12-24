# CreatorHub production checklist

Runbook for deploying CreatorHub to Railway with CI, error monitoring and a post-deploy audit.

> **Fill in sections 5 and 6 yourself after deploying.** They are left blank on purpose: they
> are the proof that the live app was really checked.

## 0. Where everything lives

| Concern | File |
| --- | --- |
| CI (typecheck, lint, tests, build on every PR) | `.github/workflows/ci.yml` |
| Railway build (generate, migrate, build) | `scripts/railway-build.sh` |
| Railway start | `scripts/railway-start.sh` |
| Railway settings as code (see the warning in 2.3) | `railway.toml` |
| Versioned SQL migrations | `prisma/migrations/` |
| Sentry (browser / server / edge) | `instrumentation-client.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `src/instrumentation.ts` |
| Last-resort React error boundary | `src/app/global-error.tsx` |
| Deliberate-error page for the Sentry test (ADMIN only) | `/admin/sentry-test` |
| Automated part of the smoke test | `scripts/smoke-test.sh` |

Golden rules: never `prisma db push` against production (only `prisma migrate deploy`), never merge
a red CI run, never commit `.env*` files (secrets live in Railway variables), and every shell script
starts with `set -euo pipefail`.

## 1. Before you start

- [ ] `prisma/migrations/` exists in the repository and is committed (created in Lab 04 with
      `npx prisma migrate dev --name init`). Without it `prisma migrate deploy` has nothing to apply.
- [ ] The GitHub repository is public (or your instructor has access) and `.env.local` is **not** committed.
- [ ] You have a Railway account and a Sentry account (free tiers are enough).

## 2. Railway

### 2.1 Create the project

1. New Project, **Deploy from GitHub repo**, pick this repository and the branch to deploy.
2. In the same project: **Add**, **Database**, **PostgreSQL**. Railway names the service `Postgres`.
3. On the web service open **Settings**, **Networking**, **Generate Domain**. Copy the
   `https://<name>.up.railway.app` URL: you need it for the variables below.

### 2.2 Variables (web service, Variables tab)

| Variable | Value | Notes |
| --- | --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | Reference to the database service (private network). |
| `AUTH_SECRET` | output of `openssl rand -base64 32` | Different from your local secret. |
| `AUTH_URL` | `https://<name>.up.railway.app` | Must be `https`; also makes Auth.js trust the host. |
| `NEXT_PUBLIC_APP_URL` | `https://<name>.up.railway.app` | Used for Open Graph and canonical URLs. **Baked in at build time.** |
| `NEXT_PUBLIC_SENTRY_DSN` | DSN from section 3 | **Baked in at build time.** |
| `GITHUB_ID`, `GITHUB_SECRET` | from your GitHub OAuth app | Optional. Callback URL: `https://<name>.up.railway.app/api/auth/callback/github`. |
| `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | from Sentry | Optional: uploads source maps for readable stack traces. |

Do **not** set `NODE_ENV` or `RAILPACK_NODE_PRUNE_DEPS` yourself: the build needs the dev
dependencies (TypeScript, Tailwind).

> `NEXT_PUBLIC_*` variables are compiled into the JavaScript bundle. After changing one, trigger a
> **new deployment**: a restart is not enough.

### 2.3 Build and deploy settings

Railway deprecated "Config as Code" (`railway.toml` / `railway.json`): existing services read it
only until **2027-01-01**, and new services may not read it at all. **Enter the same values in the
dashboard** (service **Settings**, Build and Deploy sections) so the deployment never depends on the file:

| Setting | Value |
| --- | --- |
| Builder | Railpack (the default; Nixpacks is no longer a valid builder) |
| Custom build command | `bash scripts/railway-build.sh` |
| Pre-deploy command | `npx prisma migrate deploy` |
| Custom start command | `bash scripts/railway-start.sh` |
| Healthcheck path | `/` |
| Healthcheck timeout | `300` |

**Why the pre-deploy command?** Railway's private network (`*.railway.internal`, which is what
`${{Postgres.DATABASE_URL}}` points to) does not exist while the app is being *built*. So
`scripts/railway-build.sh` runs `prisma migrate deploy` itself only when `DATABASE_URL` is reachable
(public URL) and otherwise skips it and says so in the log. The pre-deploy command then applies the
migrations right before the new version goes live, with the private network available. Running
the command twice is safe: the second run reports "No pending migrations".

### 2.4 Deploy and verify the migration

- [ ] Deployment finished and the service shows a green **Active** status.
- [ ] Build log contains `==> Deploying Database Migrations...` (either the migration output or the
      "skipping, runs in pre-deploy" message).
- [ ] Pre-deploy log shows `prisma migrate deploy` finishing with `All migrations have been
      successfully applied` or `No pending migrations to apply`.

### 2.5 Seed the test accounts once

Railway's private database host is not reachable from your computer, so use the **public** connection
string (Postgres service, **Connect** / **Variables**, `DATABASE_PUBLIC_URL`):

```bash
DATABASE_URL="<DATABASE_PUBLIC_URL>" npm run db:seed
```

(Alternative: open a shell inside the running service with `railway ssh` and run `npm run db:seed`.)

This creates `admin@creatorhub.dev`, `editor@creatorhub.dev` and `viewer@creatorhub.dev` with the
**publicly documented** passwords from the course. Anyone who reads the lab can sign in, so after the
project is graded either delete these users or re-run the seed with
`SEED_ADMIN_PASSWORD`, `SEED_EDITOR_PASSWORD` and `SEED_VIEWER_PASSWORD` set to private values.

## 3. Sentry

1. Create a project, platform **Next.js**. Copy its DSN.
2. Put it in the Railway variable `NEXT_PUBLIC_SENTRY_DSN`, then **redeploy** (it is baked into the build).
3. Sign in as `admin@creatorhub.dev`, open `/admin/sentry-test` and click **Throw uncaught client error**.
4. In Sentry, check **Issues** (the event) and **Replays** (the recorded session). Replays are
   recorded for 100% of sessions that hit an error and 10% of all others; text is masked and media blocked.

Notes: Sentry drops an identical error that was just reported by the same process, so clicking the
same server-error button repeatedly shows only the first one. Ad blockers can block browser events.

## 4. GitHub CI

- [ ] **Actions** tab: the `CI Quality Gate` workflow is enabled and the latest run is green.
- [ ] Settings, Branches: protect `main`, require a pull request and require the `ci` status check
      before merging ("zero red merges").

The workflow runs, in order: `npm ci`, `npx prisma generate`, `npm run typecheck`, `npm run lint`,
`npm run test:run` and `npm run build`.

## 5. Production record (fill in)

- **Live Railway URL:** `https://________________________.up.railway.app`
- **Deployed commit / branch:** `________________________`
- **Sentry project:** `________________`
- **Sentry DSN confirmed (set in Railway and visible in the browser bundle):** [ ] yes
  - DSN (public key partly masked): `https://abc123…@o0000000.ingest.sentry.io/0000000`
- **Date of the smoke test:** `____-__-__`

## 6. Post-deploy smoke test

Run the automated part against the live site, then complete the manual rows:

```bash
bash scripts/smoke-test.sh https://<name>.up.railway.app
```

| Smoke test target | Expected pass result | Passed | Notes |
| --- | --- | :---: | --- |
| `https://<name>.up.railway.app/` | Homepage loads cleanly with the LCP hero image | [ ] | |
| `https://<name>.up.railway.app/blog/first-post` | HTML source contains valid Open Graph meta tags (absolute `og:image`) | [ ] | |
| `/api/auth/signin` | Signing in as `editor@creatorhub.dev` succeeds | [ ] | |
| `/dashboard/posts` | Publishing a new post persists to Railway PostgreSQL and updates the feed | [ ] | manual |
| `/admin` | A non-ADMIN user is redirected to `/dashboard` | [ ] | |
| Sentry dashboard | The intentional test error shows up as an event **and** a Session Replay | [ ] | manual |

Extra checks:

- [ ] The browser shows the padlock (HTTPS) and the console has no mixed-content or Auth callback warnings.
- [ ] `curl -I https://<name>.up.railway.app` shows `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`.
- [ ] Sign in works and stays signed in (no redirect loop back to the sign-in page).

## 7. Final submission checklist

- [ ] `.github/workflows/ci.yml` is active and passing on GitHub.
- [ ] Railway project has a PostgreSQL service and a live HTTPS URL.
- [ ] Deployment logs show `prisma migrate deploy` succeeded.
- [ ] Seed script was executed once against the Railway database.
- [ ] CreatorHub is reachable over HTTPS without mixed-content or Auth callback warnings.
- [ ] An uncaught error recorded a Session Replay in Sentry.
- [ ] This file contains the live URL, the DSN confirmation and the completed grid above.

## 8. Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Build: `Cannot resolve environment variable: DATABASE_URL` | The variable is missing for the web service. `prisma.config.ts` needs it even for `prisma generate`. |
| Build or pre-deploy: `P1001 Can't reach database server` | Build step with a private URL (the script skips it automatically) or the pre-deploy command is not configured. Check section 2.3. |
| `UntrustedHost` / sign-in bounces back to the sign-in page | `AUTH_URL` is missing or not the exact `https://` domain; fix it and redeploy. |
| Healthcheck fails | The app must listen on `$PORT` on `0.0.0.0` (`scripts/railway-start.sh` does). Check the deploy log for a crash. |
| Open Graph URLs show `localhost` | `NEXT_PUBLIC_APP_URL` was set after the build. Set it and redeploy. |
| No events in Sentry | `NEXT_PUBLIC_SENTRY_DSN` set after the build, ad blocker, or the same server error was already reported (dedupe). |
| HTTP 429 for everyone | Requests reach the app without a client IP (`x-forwarded-for`), so all visitors share one bucket. Raise `RATE_LIMIT_PER_MINUTE` while you investigate. |
| CI: `npm ci` fails with a missing optional dependency (rollup, lightningcss, ...) | The lockfile was created on another operating system. Delete `node_modules` and `package-lock.json`, run `npm install`, commit the new lockfile. |

## 9. Rolling back

- App code: Railway, service **Deployments**, redeploy the last healthy deployment.
- Database: migrations only go forward. Never edit a migration that already ran in production:
  fix mistakes with a **new** migration (`npx prisma migrate dev --name fix_xyz`), merge it through a green CI run, deploy.
