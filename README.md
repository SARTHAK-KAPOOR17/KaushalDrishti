# KaushalSetu AI

**Bridging Informal Skills with Formal Recognition.**

KaushalSetu AI is an offline-capable, AI-assisted Recognition of Prior Learning (RPL) assessment platform aligned with India's National Skills Qualifications Framework (NSQF). It standardizes experience declaration, skill extraction, Qualification Pack (QP) mapping, practical evidence capture, and rubric-aligned scoring—while keeping certified human assessors and awarding authorities in full control of every final competency and certification decision.

> **Current Phase:** Day 1 — Project Initialization, Requirements Engineering & System Architecture (`2026-12-03`).  
> Application services (`frontend/`, `backend/`, `ai-service/`, `infra/`) are **planned** for Days 2–20 and are not yet implemented.

---

## 1. Problem Statement

Millions of workers in India's informal economy acquire trade expertise through apprenticeships and on-the-job experience but lack formal vocational credentials. Traditional RPL assessments rely heavily on manual, synchronous workflows that suffer from inconsistent evaluation, limited geographical reach, scheduling delays, poor evidence traceability, and scaling bottlenecks. KaushalSetu AI augments human assessors with standardized digital workflows, traceable evidence capture, and grounded AI assistance.

---

## 2. Project Objectives

- Support the complete RPL lifecycle: **Worker Registration → Experience Declaration → Skill Extraction → NSQF QP Mapping → Assessment Planning → Practical Task Evaluation → Evidence Submission → AI-Assisted Scoring → Human Assessor Review → Competency Profile → Certification Recommendation**.
- Enable **offline-first field operation** via React PWA, Service Workers, and IndexedDB with idempotent background sync.
- Enforce strict **Human-in-the-Loop (HITL)** governance: AI never invents NSQF criteria, never overrides human decisions, and never issues autonomous certifications.

---

## 3. Key Features (Planned vs. Completed)

| Capability | Status | Details |
|---|---|---|
| Requirements, HLD/LLD, DB Design & API Contracts | **Completed (Day 1)** | Documented under `docs/` |
| NSQF Reference Trade Research (`PSC/Q0104`, `CON/Q0602`) | **Completed (Day 1, Provisional PDF Granularity)** | Verified core metadata in [TRADE_AND_NSQF_RESEARCH.md](docs/TRADE_AND_NSQF_RESEARCH.md) |
| Worker, Assessor & Administrator React PWA Portals | **Planned (Days 13–17)** | Offline IndexedDB drafts, evidence queue, rubric review |
| Node.js + Express.js Modular Backend (13 Domains + Sync) | **Planned (Days 3–7)** | JWT, RBAC, Mongoose, Redis, Kafka orchestration |
| Python + FastAPI AI Intelligence Microservice | **Planned (Days 8–11)** | Document/Skill extraction, NSQF mapping, evidence & competency AI |
| Kafka Event Backbone + Prometheus/Grafana Observability | **Planned (Days 2, 12, 18)** | Async workflows, DLQs, 5 Grafana dashboards |

---

## 4. Technology Stack

- **Frontend (Planned):** React.js (ES6+), Vite, Tailwind CSS, React Router, Axios, TanStack Query, IndexedDB, PWA Service Worker
- **Main Backend (Planned):** Node.js, Express.js (ES Modules), MongoDB, Mongoose, JWT, Role-Based Access Control
- **AI/ML Microservice (Planned):** Python, FastAPI, Pydantic, Scikit-learn, NLP & Embeddings, LLM Provider Abstraction, Computer Vision
- **Infrastructure (Planned):** Docker, Docker Compose, Apache Kafka, Redis, GitHub Actions CI/CD, Prometheus, Grafana

---

## 5. Architecture Overview

```mermaid
flowchart LR
    PWA["React PWA (Worker, Assessor, Admin + IndexedDB)"] -->|HTTPS REST & Sync| API["Express.js API + RBAC"]
    API -->|Source of Truth| MDB[("MongoDB")]
    API -->|Cache & Rate Limit| RDS[("Redis")]
    API <-->|Internal AI Calls| AI["FastAPI AI Service"]
    API -->|Domain Events| KFK["Apache Kafka + DLQ"]
    KFK -->|Async Consumers| API
    API -.->|/metrics| PRM["Prometheus & Grafana"]
    AI -.->|/metrics| PRM
```

For full architectural details, see [High-Level Design](docs/architecture/HLD.md) and [Low-Level Design](docs/architecture/LLD.md).

---

## 6. Repository Structure

```text
KaushalSetu/
├── docs/
│   ├── architecture/
│   │   ├── HLD.md                    # High-Level Architecture & Mermaid diagrams
│   │   └── LLD.md                    # Module boundaries, Kafka & Redis contracts
│   ├── API_CONTRACTS.md              # Express.js & Node-to-FastAPI contracts
│   ├── DATABASE_DESIGN.md            # 14 MongoDB collections, indexes & ER diagram
│   ├── DEFINITION_OF_DONE.md         # Quality & phase gate criteria
│   ├── ENGINEERING_STANDARDS.md      # Coding, Git, PR & security standards
│   ├── PROJECT_ROADMAP.md            # 20-day Iterative Waterfall schedule
│   ├── SRS.md                        # Software Requirements Specification
│   └── TRADE_AND_NSQF_RESEARCH.md    # Official NSQF trade & QP research
├── .env.example                      # Environment variable placeholders
├── .gitignore                        # Secret, dependency & artifact exclusions
└── README.md                         # Project overview & continuous status
```

*(Application directories `frontend/`, `backend/`, `ai-service/`, and `infra/` will be scaffolded on Day 2.)*

---

## 7. Setup, Configuration, Testing, Deployment & Monitoring

- **Environment Configuration:** Copy `.env.example` to `.env` and populate secrets locally before Day 2 container startup. Never commit `.env`.
- **Setup, Testing, Deployment & Monitoring:** Docker Compose orchestration, automated test runners (`npm test`, `pytest`), Prometheus scraping, and Grafana dashboards are **planned for Days 2–18** per [PROJECT_ROADMAP.md](docs/PROJECT_ROADMAP.md).
- **Documentation Links:**
  - [Software Requirements Specification](docs/SRS.md)
  - [Trade & NSQF Research](docs/TRADE_AND_NSQF_RESEARCH.md)
  - [High-Level Design](docs/architecture/HLD.md)
  - [Low-Level Design](docs/architecture/LLD.md)
  - [Database Design](docs/DATABASE_DESIGN.md)
  - [API Contracts](docs/API_CONTRACTS.md)
  - [Engineering Standards](docs/ENGINEERING_STANDARDS.md)
  - [Project Roadmap](docs/PROJECT_ROADMAP.md)
  - [Definition of Done](docs/DEFINITION_OF_DONE.md)

---

## 8. Development Roadmap & Current Status

- **Model:** Iterative Waterfall (20 Days, 5 Phase Gates)
- **Completed:** Day 1 — Repository inspection, GitHub milestone/issues/branches, SRS, NSQF research, HLD, LLD, DB Design, API Contracts, Engineering Standards, Roadmap, Definition of Done, security baseline.
- **Next (Day 2):** Monorepo scaffold, Docker Compose baseline, health checks, and GitHub Actions CI pipeline.

---

## 9. Known Limitations (Day 1)

- No runnable application code (`frontend/`, `backend/`, `ai-service/`) exists yet in Day 1.
- Granular item-level mark weights and verbatim line-by-line PC tables beyond retrieved SSC summaries in `PSC/Q0104` and `CON/Q0602` are marked **provisional** pending direct official PDF ingestion.

---

## 10. Contributors

- Maintained on GitHub: [SARTHAK-KAPOOR17/KaushalSetu](https://github.com/SARTHAK-KAPOOR17/KaushalSetu)
