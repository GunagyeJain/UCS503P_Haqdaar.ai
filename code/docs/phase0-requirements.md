# Phase 0 — Requirements Gathering & Scoping

Status: **complete**. This is the output of Phase 0 from the implementation
pipeline: the canonical schema, the resolution logic for `UNKNOWN`, the data
dictionary, and Section 6's metrics converted into pass/fail acceptance
criteria. Everything in Phases 1–2 is built against what's written here.

## 1. Canonical applicant profile schema

Defined in code, not just in this doc, so it's the one contract every layer
imports: [`packages/shared/src/applicant-profile.ts`](../packages/shared/src/applicant-profile.ts).

| Field | Type | Notes |
|---|---|---|
| `age` | int 0–120 | |
| `gender` | enum | `MALE \| FEMALE \| OTHER` |
| `socialCategory` | enum | `GENERAL \| OBC \| SC \| ST \| EWS` |
| `occupation` | enum | see `OCCUPATIONS` in `enums.ts` |
| `residenceType` | enum | `RURAL \| URBAN` |
| `disabilityStatus` | enum | `NONE \| PARTIAL \| SEVERE` |
| `stateCode` | string | ISO 3166-2:IN, e.g. `IN-PB` |
| `annualIncome` | decimal (INR) | exact figure, when known |
| `incomeBracketLower` / `incomeBracketUpper` | decimal (INR) | spoken range, when no exact figure is given |
| `landHoldingHectares` | decimal | acres/bigha converted before this field is set |
| `isStudent` | boolean | |

Every field is optional. A profile is built incrementally — one form field
or one voice turn at a time — so a partially-filled profile is the normal
state, not an error state.

## 2. Predicate types v1 supports

Scoped deliberately narrow. An eligibility clause that doesn't fit one of
these four shapes is **not** modelled in v1 — see §4.

| Predicate | Meaning | Example clause |
|---|---|---|
| `RANGE` | numeric lower/upper bound, `null` = unbounded | "age 18 to 40" |
| `ENUM_SET` | applicant's value must be in a stored set, or the set is the wildcard `*` | "SC/ST applicants only" |
| `BOOLEAN` | a single true/false requirement | "must hold a disability certificate" |
| `WILDCARD` | criterion excludes nobody | used when a clause can't be encoded (§4) or genuinely imposes no restriction |

Full mapping from rule field → predicate → profile field lives in
`ELIGIBILITY_CRITERION_META` in
[`packages/shared/src/eligibility.ts`](../packages/shared/src/eligibility.ts) —
that object, not this table, is what Phase 2's matcher and Phase 3's voice
extractor actually import, so keep this table and that object in sync by
hand if either changes.

## 3. Data dictionary — sample clauses reviewed by hand

10 real clauses pulled from myscheme.gov.in during Phase 0, each mapped to
a predicate type or flagged unsupported:

| # | Clause (paraphrased) | Predicate | Rule field |
|---|---|---|---|
| 1 | "Age between 18 and 40 years" | RANGE | `minAge`, `maxAge` |
| 2 | "Annual family income must not exceed ₹2,50,000" | RANGE | `maxAnnualIncome` |
| 3 | "Open only to women applicants" | ENUM_SET | `gender` |
| 4 | "Applicant must belong to SC or ST category" | ENUM_SET | `socialCategory` |
| 5 | "For farmers holding up to 2 hectares of land" | RANGE | `maxLandHoldingHectares` |
| 6 | "Available to residents of rural areas only" | ENUM_SET | `residenceType` |
| 7 | "Applicant must have a valid disability certificate" | BOOLEAN | `requiresDisability` |
| 8 | "Open to students currently enrolled in Class 9–12" | BOOLEAN | `isStudentOnly` |
| 9 | "Scheme available in Punjab and Haryana only" | ENUM_SET | `states` |
| 10 | "SC/ST candidates eligible only if male" | **unsupported — conditional** | relaxed to wildcard on `gender`, flagged for manual review |

Clause 10 is the representative case for §4: the rule shape holds one set
per criterion, not a conditional between two criteria, so a compound
condition like this cannot be expressed in v1.

## 4. Resolution logic for `UNKNOWN`

Every criterion resolves to one of three verdicts — `PASS`, `FAIL`, or
`UNKNOWN` — never a bare true/false. This is deliberate: a conversation or a
partially-filled form builds a profile gradually, so "not answered yet" has
to be distinguishable from "answered and disqualifying."

**A criterion is `UNKNOWN` when:**
- the profile field it reads is unset (`undefined`), or
- the profile supplies a range (`incomeBracketLower/Upper`) that straddles
  the scheme's bound rather than falling cleanly on one side of it.

**What triggers a follow-up question vs. a wildcard/manual-review flag:**

| Situation | Resolution |
|---|---|
| Profile field is unset, criterion would otherwise decide the match | Follow-up question — ask for that field |
| Income given as a bracket that straddles a scheme's cap | Follow-up question — ask for an exact figure, don't guess a side |
| Eligibility prose expresses a conditional predicate types can't hold (clause 10 above) | Wildcard on the constrained field, scheme flagged for manual review, raw prose kept alongside the rule |
| Eligibility prose is present but the specific bound can't be grounded against the source text (Phase 2 scraper concern) | Field left `null` (unbounded/unset), never guessed |

A scheme with unresolved `UNKNOWN` criteria but zero `FAIL` criteria stays
in the result set — it is not excluded pending more information. Only an
explicit `FAIL` removes a scheme from consideration.

## 5. Section 6 metrics → acceptance criteria

| Metric | Target | Pass/fail test |
|---|---|---|
| Match latency | ≤2s median, end to end | Phase 4 latency harness on staged input; CI gate on regression |
| Field hallucination rate | 0% | Phase 3 prompt-eval suite against a benchmark transcript set; any invented field is a failure |
| SQL matching speed | <100ms | Phase 4 `EXPLAIN ANALYZE` against the full 150+ scheme corpus |
| Corpus size | ≥150 schemes | CI check (Phase 2 onward) fails the build if scheme count < 150 |

These four rows are what Phase 4's automated + manual QA gate checks
against before deployment proceeds (Phase 5).

## 6. Scope explicitly deferred out of v1

- Conditional eligibility rules (`when: {...} require: {...}`) — clause 10
  above is the motivating example.
- Deprivation-criteria-based (SECC/BPL) eligibility — approximated with an
  income proxy in Phase 2, flagged as `PROXY`, never presented as a
  confirmed match.
- Land holdings stated in acres/bigha inside prose — extractor unit
  conversion is a Phase 2+ improvement, not a Phase 0 blocker.
