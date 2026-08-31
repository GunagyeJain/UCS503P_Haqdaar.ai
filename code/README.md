# Haqdaar.ai

Voice + text eligibility matcher for Indian government welfare schemes.
UCS503P course project, Thapar Institute of Engineering and Technology.

**Team:** Dibyanshu Samal, Gunagye Jain, Yash Jagwan

This repo follows the phased implementation pipeline in
[`docs/phase0-requirements.md`](docs/phase0-requirements.md) and the project
proposal. **Phase 0 and Phase 1 are done; this is that scaffold.** Phases
2–6 (matching engine, scraper, voice layer, testing, deployment, pilot) are
not implemented yet — see "What's not here yet" below.

## Quick start

Requires Node 20.11+ and Docker.

```bash
npm install
cp .env.example .env
npm run db:up        # starts PostgreSQL in Docker
npm run db:deploy     # applies Prisma migrations
npm run dev            # API on :4000, web app on :3000
```

Then open:

| URL | What it is |
|---|---|
| http://localhost:3000 | Web app (placeholder page — confirms the skeleton runs) |
| http://localhost:4000/api/health | DB connectivity check |

## What's here (Phase 0 + Phase 1)

- **Canonical applicant profile schema** and **eligibility rule contract**,
  both in Zod, in `packages/shared` — the single source of truth reused by
  the frontend form, the API, and (later) the voice extractor and scraper.
  See [`docs/phase0-requirements.md`](docs/phase0-requirements.md) for the
  data dictionary and the `UNKNOWN`-resolution logic behind the schema.
- **NestJS API** skeleton (`apps/api`) with Prisma models for `schemes`
  (JSONB eligibility + raw source prose) and `applicant_profile`, a GIN
  index on the eligibility column from day one, and a `/api/health`
  endpoint that verifies DB connectivity.
- **Next.js frontend** skeleton (`apps/web`) with a shared profile-state
  module (`src/lib/profile-state.tsx`) — stubbed now, populated by the
  typed form in Phase 2 and left flexible for the voice layer in Phase 3.
- **Docker Compose** for local Postgres.
- **CI** (`.github/workflows/ci.yml`) running lint + typecheck + build +
  Prisma migration + a Prisma read/write smoke test on every push.
- **`.env.example`** with provider config (LLM/STT/TTS) scaffolded as env
  vars so swapping providers in Phase 3 is a config change, not a code
  change.

## What's not here yet

- `match_schemes()` SQL function and the matching endpoint (Phase 2)
- The myScheme Playwright scraper (Phase 2)
- The typed applicant-profile form UI (Phase 2)
- The voice layer — STT/TTS, LLM extraction, the conversational turn loop
  (Phase 3)
- End-to-end tests against the Section 6 metrics (Phase 4)
- Production deployment config (Phase 5)

## Repo layout

```
.
├── docs/
│   └── phase0-requirements.md   Phase 0 deliverable: schema decisions, data dictionary
├── packages/shared/             Zod contract: applicant profile + eligibility rules
├── apps/api/                    NestJS + Prisma
│   └── prisma/schema.prisma     schemes, applicant_profile, GIN index
└── apps/web/                    Next.js App Router
    └── src/lib/profile-state.tsx  shared profile state (stub)
```

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | API + web in watch mode |
| `npm run build` | Builds shared → api → web in dependency order |
| `npm run typecheck` / `npm run lint` | Across all workspaces |
| `npm run db:up` / `db:down` | Postgres container lifecycle |
| `npm run db:deploy` | Applies pending Prisma migrations |
| `npm run db:studio` | Prisma Studio |
