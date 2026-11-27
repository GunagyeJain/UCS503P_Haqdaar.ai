![Tiet Logo](assets/tiet-logo.svg){ .tiet-logo }

**UCS503: Software Engineering (Project)**  
**TIET Patiala**

# Haqdaar.ai

**A multimodal, deterministic eligibility matcher for Indian government welfare schemes.**

**Team**: Dibyanshu Samal (1024030023), Gunagye Jain (1024030019), Yash Jagwan (1024030018)  
**Supervisor**: Paramveer Sidhu

A citizen speaks or types their situation once. The words land in an editable form, and a
PostgreSQL/JSONB rules engine (not a language model) decides which of the 4,700+ central and
state schemes on [myscheme.gov.in](https://www.myscheme.gov.in/) they qualify for, with the
reason for every match.

The application code is in the repository's `code/` folder; its
[README](../code/README.md) has the quick start.

## 1. Requirements

- [Requirements traceability](requirements/traceability.md): report requirements mapped to implementation and verification gaps.
- [Mid-semester report](../project-report-prototype-stage/Mid_Semester_Evaluation_Report.pdf): the original specification.
- [Project proposal](../project-proposal/main.pdf).

## 2. Design

- [Architecture](design/architecture.md): subsystems, ingestion, matching, the phone line and data stores.
- [Design decisions](design/decisions.md): reasons behind the structure.
- [API contract](design/api.md): endpoints, validation and authentication.

## 3. Implementation

- [Local setup](development/setup.md): dependencies, environment, database and app startup.
- [Repository map](development/repository.md): where each kind of file belongs.
- [Development workflow](development/README.md): changes, builds and module boundaries.

## 4. Testing

- [Testing](testing/testing.md): automated coverage and manual scenarios.
- [Verification](testing/verification.md): checks run and their limitations.

## 5. Deployment and operations

- [Operations](operations/README.md): migrations, refresh, the phone line, recovery and troubleshooting.
- [Security](../code/SECURITY.md): secrets, personal data and deployment boundaries.

## 6. Journals

- [Weekly journals](journals/): one folder per team member.

Update the relevant guide whenever a command, interface, path or behavior changes.
Coverage claims refer to existing tests; performance targets are not measured guarantees.
