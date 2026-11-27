# Operations and recovery

## Database lifecycle

Build the API before CLI commands. From `apps/api`, `npm run migrate` applies unapplied
`db/migrations/*.sql` in filename order, recording them in `schema_migrations`. Each file
runs in a transaction. Startup also migrates. Existing migrations must remain immutable.
The database stores schemes, ingest runs, curator edits and match logs; see architecture.

Before schema or corpus changes in a shared environment, take a PostgreSQL backup using
your database provider or `pg_dump`. Keep backups outside Git and verify a restore into a
separate database before relying on them. This project does not implement automatic rollback
or a backup scheduler. Do not remove Docker volumes to fix an application startup problem.

## Corpus lifecycle

`npm run scrape` populates `data/myscheme/raw`; `npm run ingest` normalises cached records
into PostgreSQL. `node dist/cli.js refresh` performs both as a recorded batch. Review failed
runs and flagged rules in the console. A full refresh can change corpus versions and therefore
match results. Retain cache/logs for diagnosis; reruns use the existing cache and upsert by source URL.

`.github/workflows/ingest-weekly.yml` schedules refresh for Monday 03:00 Asia/Calcutta and
also supports manual dispatch. It requires the GitHub repository secret `HAQDAAR_DATABASE_URL`
for a reachable database. Do not place that credential in the workflow file.

## Deployment checklist

- Build each application using its own lockfile and package manager.
- Configure API and app environment values for the deployed origins; use explicit CORS origins.
- Serve public traffic over HTTPS and replace the development curator code.
- Keep the database and provider credentials server-side; restrict database access.
- Include API migrations alongside compiled output and citizen public assets alongside its build.
- Verify health, typed matching, provider failure fallback, curator sign-in and a representative replay.
- Measure the report's query/extraction latency targets in the deployed environment.

## Hosted deployment (Vercel + Supabase)

| Part | Vercel project | URL |
|---|---|---|
| Citizen site (`code/apps/caller-site`) | `haqdaar` | <https://haqdaarai.vercel.app> |
| Curator console (`code/apps/web`) | `haqdaar-console` | <https://haqdaarai-console.vercel.app> |
| API (`code/apps/api`) | `haqdaar-api` | <https://haqdaarai-api.vercel.app/api/health> |

The database is a Supabase PostgreSQL 17 project. The API reaches it through the Supabase
transaction pooler (port 6543), set as `HAQDAAR_DATABASE_URL` in the Vercel project.

- **API.** Vercel's Node runtime cannot `require()` ES modules, and NestJS 12 is ESM-only, so
  `npm run build:vercel` compiles with `tsc` (which emits the decorator metadata Nest needs) and
  then bundles `dist/serverless.js` with esbuild into one CommonJS file, `build/serverless.cjs`.
  `api/index.js` is the serverless function, and `vercel.json` rewrites every path to it. The
  migrations ship with the function and run on a cold start. Environment: `HAQDAAR_DATABASE_URL`,
  `ADMIN_ACCESS_CODE`, `SARVAM_API_KEY` and `CORS_ORIGINS` (the citizen site's URL).
- **Citizen site.** Environment: `NEXT_PUBLIC_API_URL` (the API URL, without `/api`).
- **Curator console.** Environment: `HAQDAAR_API_URL` and `NEXT_PUBLIC_CITIZEN_SITE_URL`.

Redeploy each part from its folder with `npx vercel deploy --prod`. A `NEXT_PUBLIC_` value is
built into the site, so redeploy after changing it. To load a new corpus into Supabase, run
`node dist/cli.js migrate` against the session pooler (port 5432), then copy the `schemes`,
`ingest_runs` and `curator_edits` data with `pg_dump --data-only`. Alternatively, point the
weekly refresh workflow's `HAQDAAR_DATABASE_URL` secret at Supabase.

## Troubleshooting

- No matches or zero corpus: check `/api/health`, database URL and completed ingest runs.
- API unavailable: check Postgres, build output, port 4000 and migration errors.
- Browser CORS error: match the exact citizen origin in `CORS_ORIGINS` and restart the API.
- Voice unavailable: inspect capability flags and server-side Sarvam configuration; use the typed form.
- Extraction incomplete: review `dropped`/`missingRequired` and correct the form.
- Film frames missing: regenerate from the source ZIP; verify `public/scroll-frames` is deployed.
- Frontend build font errors: check network access to the configured font service.
- Port already in use: identify the owner before using the legacy port-based stop script.
