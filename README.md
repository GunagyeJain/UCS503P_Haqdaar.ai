# Haqdaar.ai

**A multimodal, deterministic eligibility matcher for Indian government welfare schemes.**

*Haqdaar* (हक़दार) is Hindi/Urdu for "one who is rightfully entitled". A citizen speaks or
types their situation once; the words land in an editable form; a PostgreSQL/JSONB rules
engine, not a language model, decides which of the **4,700+ central and state schemes on
[myscheme.gov.in](https://www.myscheme.gov.in/)** they qualify for, and shows the reason for
every match.

> UCS503P Software Engineering project · Thapar Institute of Engineering and Technology, Patiala

**Live:** [haqdaar-sandy.vercel.app](https://haqdaar-sandy.vercel.app) (citizen site) ·
[haqdaar-console.vercel.app](https://haqdaar-console.vercel.app) (curator console, access code
required) · [API health](https://haqdaar-api-wine.vercel.app/api/health)

---

## The problem

Thousands of welfare schemes exist across central and state governments, and their
eligibility rules are written in dense legal prose. Citizens who qualify often never find out.
Chatbots built on large language models make this worse in a quiet way: they can hallucinate a
rule and wrongly tell an eligible person they don't qualify, with no way to check why.

## How Haqdaar.ai solves it

| | |
|---|---|
| **Multimodal input** | Fill a form, type a sentence, or speak in Hindi, English or another Indian language. Speech is transcribed by Sarvam AI and always lands in an editable text box, so a mis-heard word is never a dead end. |
| **Deterministic matching** | A language model (Groq-hosted Llama 3) is used *only* to turn words into form fields; a deterministic keyword extractor takes over when no model is configured. Eligibility is decided by `haqdaar_match()`, a pure SQL function over each scheme's JSONB rules. The same profile against the same corpus always gives the same answer. |
| **Explained results** | Every scheme comes back with the conditions the citizen met, anything they still need to confirm, and a link to the official page. Every match is logged and can be replayed. |
| **Real scale** | A polite, resumable scraper reads the public myscheme.gov.in API and ingests the full corpus (4,771 schemes at the last refresh), refreshed weekly. |
| **Curator console** | Admins trigger scrape/ingest runs, review rules the normaliser could not parse, edit scheme rules, and audit or replay past matches. |
| **Phone line** | Citizens without a smartphone can call in: an Exotel Voicebot asks the same questions by voice in five languages and reads out the top matches. |

## Architecture

```
citizen (form / voice / phone)                         curator
          │                                               │
          ▼                                               ▼
┌────────────────────────┐   REST   ┌──────────────────────────────────────────────┐
│ caller-site  (Next 16) │ ───────► │ api  (NestJS)                                │
│ /check  /schemes       │          │  profile: Sarvam STT → Groq / rule extractor │
└────────────────────────┘          │  match:   haqdaar_match()  (SQL, no model)   │
┌────────────────────────┐ server   │  schemes, admin, call / Exotel voicebot      │
│ web console (Next 14)  │ actions  │  cli: migrate · scrape · ingest · refresh    │
└────────────────────────┘ ───────► └──────────────────────┬───────────────────────┘
                                                           ▼
                         myscheme.gov.in ──► scraper ──► PostgreSQL (rules as JSONB)
```

| Component | Stack | Folder |
|---|---|---|
| API and ingestion CLI | NestJS 12, TypeScript, `pg`, Zod, Jest | [`code/apps/api`](code/apps/api) |
| Citizen website (English + Hindi) | Next.js 16, React 19 | [`code/apps/caller-site`](code/apps/caller-site) |
| Curator console | Next.js 14, Tailwind CSS | [`code/apps/web`](code/apps/web) |
| Matching engine | PostgreSQL 16, JSONB, SQL functions | [`code/apps/api/db/migrations`](code/apps/api/db/migrations) |

The full design is in [docs/design/architecture.md](docs/design/architecture.md), with the
[API contract](docs/design/api.md) and [design decisions](docs/design/decisions.md).

## Repository structure

This repository follows the UCS503 project template.

```
.
├── code/                             the Haqdaar.ai application
│   ├── apps/api/                     NestJS API, scraper, SQL matcher, tests
│   ├── apps/caller-site/             citizen website
│   ├── apps/web/                     curator console
│   ├── data/  scripts/  assets/      corpus cache, dev tooling, source media
│   └── run.bat  stop.bat             one-click launch on Windows
├── docs/                             engineering documentation (MkDocs site source)
│   ├── requirements/  design/  development/  testing/  operations/
├── journals/                         weekly individual journals
├── project-proposal/                 project proposal (LaTeX + PDF)
├── project-report-prototype-stage/   mid-semester evaluation report
├── project-report-final/             final report
└── mkdocs.yml                        documentation site configuration
```

## Getting started

Prerequisites: Node.js 24, pnpm, and PostgreSQL 16 (a local install, or Docker).

```bash
cd code
cp .env.example .env          # set HAQDAAR_DATABASE_URL, ADMIN_ACCESS_CODE, and optionally
                              # SARVAM_API_KEY (voice) and GROQ_API_KEY (LLM extraction)
docker compose up -d          # optional: a UTF-8 PostgreSQL on :5432

cd apps/api
npm install && npm run build
npm run migrate               # schema + SQL matching engine
npm run scrape && npm run ingest   # build the scheme corpus (about an hour the first time; resumable)
npm start                     # API on http://localhost:4000/api
```

Then start the websites in two more terminals:

```bash
cd code/apps/caller-site && npm install && npx next dev -p 3001   # citizen site
cd code/apps/web && pnpm install && pnpm dev                      # curator console on :3000
```

On Windows, `code\run.bat` does all of this in one step. Without the AI keys everything still
works: voice is disabled and free text is parsed by deterministic keyword rules. Details:
[local setup guide](docs/development/setup.md).

## Testing

```bash
cd code/apps/api
npm test
```

Unit tests cover text parsing, range recovery, rule normalisation, profile handling, the rule
extractor, ranking and the phone-line flow; integration tests run the real SQL matching engine
in a throwaway schema. See [docs/testing](docs/testing/testing.md).

## Deployment

All three parts run on Vercel, and the scheme database runs on Supabase PostgreSQL:

| Part | URL |
|---|---|
| Citizen site | <https://haqdaar-sandy.vercel.app> |
| Curator console | <https://haqdaar-console.vercel.app> |
| API | <https://haqdaar-api-wine.vercel.app/api/health> |

The API runs as a single serverless function (`code/apps/api/api/index.js`, built by
`npm run build:vercel`). The Exotel phone line needs a long-lived WebSocket server, so it is
available only when the app runs locally. Details and redeploy steps are in the
[operations guide](docs/operations/README.md#hosted-deployment-vercel-supabase).

## Documentation

The [documentation index](docs/index.md) follows the software-engineering life cycle:
[requirements traceability](docs/requirements/traceability.md) ·
[architecture](docs/design/architecture.md) ·
[development workflow](docs/development/README.md) ·
[testing](docs/testing/testing.md) ·
[operations](docs/operations/README.md).
The original specification is the
[mid-semester report](project-report-prototype-stage/Mid_Semester_Evaluation_Report.pdf).

## Data and disclaimer

Scheme information comes from myscheme.gov.in, the Government of India's national scheme
portal. Haqdaar.ai is an independent student project and is not affiliated with or endorsed by
the Government of India. Results are informational; the authority running each scheme makes
the final decision. The match log stores only the profile fields used for matching: no names,
phone numbers, audio or transcripts.

## Team

| Name | Roll No. |
|---|---|
| Dibyanshu Samal | 1024030023 |
| Gunagye Jain | 1024030019 |
| Yash Jagwan | 1024030018 |

**Course:** UCS503P Software Engineering, Thapar Institute of Engineering and Technology,
Patiala. **Supervisor:** Paramveer Sidhu.

## License

See [LICENSE](LICENSE).
