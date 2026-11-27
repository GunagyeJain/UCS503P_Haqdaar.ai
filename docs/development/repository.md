# Repository map

The repository follows the UCS503 project template: application code lives in `code/`,
documentation in `docs/`, and the proposal and reports in their own folders. Local tool configuration is not committed.

```text
UCS503P_Haqdaar.ai/
  README.md              project overview
  code/                  the Haqdaar.ai application
    apps/
      api/               NestJS service and ingestion CLI
        src/             modules, domain types, database adapter, entry points
        db/migrations/   ordered SQL schema and matcher changes
        tests/           unit and SQL integration tests
        api/, vercel.json  Vercel serverless entry and configuration
      caller-site/       citizen Next.js application
        src/app/         routes and root layout
        src/features/    home and eligibility-check components
        src/components/  reusable UI and layout components
        src/api/         typed API client
        src/i18n/        translations and language state
        src/styles/      application CSS
        public/          browser-served images, CSS and animation frames
      web/               curator Next.js application
        app/             routes, layouts and server actions
        components/      console UI
        lib/             server API, session and formatting helpers
    assets/source/       original media, outside the public web roots
    data/                local source corpus cache and operational logs
    scripts/dev/         Windows launch/stop implementations
    scripts/quality/     repository documentation checks
    docker-compose.yml   local PostgreSQL entry point
    run.bat, stop.bat    one-click launchers (call scripts/dev)
    .env.example         API configuration template
  docs/                  life-cycle documentation:
    requirements/        requirements traceability
    design/              architecture, design decisions, API contract
    development/         setup, repository map, workflow
    testing/             test strategy and verification
    operations/          running, refresh, deployment, troubleshooting
  project-proposal/      project proposal (LaTeX + PDF)
  project-report-prototype-stage/  mid-semester evaluation report
  project-report-final/  final report
  .github/workflows/     scheduled scheme ingestion
```

## Placement rules

Application code belongs to its application, and feature-specific UI belongs to its feature.
Shared UI must not import a feature. Routes compose features and shared components.
Keep API controllers focused on transport and validation, services on orchestration,
domain modules on pure rules/types, and SQL/migrations under the API that owns the database.
All SQL lives in repositories (`schemes/scheme.repository.ts`, `profile/profile.repository.ts`,
`match/match-log.repository.ts`, `ingest/ingest-run.repository.ts`) over the shared `Database`
adapter; services hold use-case logic and contain no SQL. The batch ingester keeps its bulk upsert in
one transaction in `ingest/ingest.ts` and uses `IngestRunRepository` for run bookkeeping.

Keep migrations, tests, configuration, package manifests and lockfiles with their owner.
Do not relocate Next.js route directories or tooling configuration just to reduce root files.
The applications keep independent dependency installations: npm for API/citizen and pnpm for console.
The repository is not a single package-manager workspace.

Original media belongs under `assets/source`; encoded deliverables belong in the citizen
site's `public`. The source ZIP is local and ignored; the WebP frames are deployable assets.
`node_modules`, `.next`, `dist`, `coverage`, `.impeccable`, and `*.tsbuildinfo` are generated,
ignored local state. They stay beside the tools that create them. Do not commit or manually
move those trees while a development server is running.

## Migration notes

The home film moved from `src/components` to `src/features/home`; check components moved
to `src/features/check`; `components/ed` became `components/layout`; app CSS moved to
`src/styles`. API `test` became `tests`, including its compiler/Jest configuration.
Launchers delegate to `scripts/dev`. In late November 2026 the application moved into this course
repository: the code under `code/`, the documentation under `docs/` (`architecture/` and `api/` became
`design/`, `quality/` became `testing/`) and the reports under `project-report-*/`. Application names and runtime routes are stable.
