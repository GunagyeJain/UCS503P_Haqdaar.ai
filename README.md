# Haqdaar.ai

**A multimodal, deterministic eligibility matcher for Indian government welfare schemes.**

*Haqdaar* — Hindi/Urdu for "one who is rightfully entitled" — helps citizens discover which of the hundreds of central and state welfare schemes they actually qualify for. Speak your situation or type it in; a deterministic SQL matching engine, not an LLM, decides eligibility, so every result is auditable and reproducible.

> UCS503P Project · Thapar Institute of Engineering and Technology · Submitted to Paramveer Sidhu

---

## About

Citizens face massive information asymmetry when it comes to government welfare schemes: thousands of schemes exist across central and state levels, eligibility criteria are written in dense legal prose, and existing LLM-based tools hallucinate — quietly excluding people who actually qualify. Haqdaar.ai addresses this with:

- **Multimodal input** — a typed form and voice dictation both write into the same profile fields. A spoken answer always lands in an editable text box, so a mis-transcription is never a dead end.
- **Deterministic matching** — an LLM is used only to extract structured fields from speech; a PostgreSQL/JSONB rules engine, not the model, decides eligibility.
- **Real scale** — a batch scraper targets [myscheme.gov.in](https://www.myscheme.gov.in/) for a corpus of **150+ schemes**, rather than a small hand-typed sample that would understate the real fragmentation problem.

See [`project-proposal/`](./project-proposal) for the full write-up: problem statement, architecture, evaluation criteria, and scope.

## Repository structure

```
.
└── project-proposal/    # Project Proposal — added 16 Aug 2026
    └── haqdaar-ai-proposal.{tex,pdf}
```

## Team

| Name | Roll No. |
|---|---|
| Dibyanshu Samal | 1024030023 |
| Gunagye Jain | 1024030019 |
| Yash Jagwan | 1024030018 |

## Course

Project Proposal for **UCS503P**, submitted to **Paramveer Sidhu**, Thapar Institute of Engineering and Technology — 16 August 2026.
