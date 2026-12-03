# High-Level Design (HLD) — KaushalSetu AI

**Project:** KaushalSetu AI — *Bridging Informal Skills with Formal Recognition*  
**Version:** 1.0 (Day 1 Baseline)  
**Date:** 2026-12-03

---

## 1. Architecture Overview

KaushalSetu AI adopts a **modular microservice-oriented, event-driven architecture** engineered around strict separation of concerns:

- **Presentation Layer (React 18 PWA):** Three role-specific interfaces (Worker Portal, Assessor Portal, Administrator Portal) backed by TanStack Query, Service Workers, and IndexedDB for offline-first field operation.
- **Application & Orchestration Layer (Node.js + Express.js ES Modules):** Owns all core business logic, REST APIs, JWT authentication, RBAC authorization, MongoDB persistence, Redis caching/rate-limiting, and Kafka event publishing/consumption.
- **AI Intelligence Layer (Python + FastAPI):** Dedicated stateless AI microservice handling Document Intelligence, Skill Extraction, NSQF Qualification Mapping, Assessment Assistance, Competency Analysis, and Evidence Intelligence.
- **Data, Cache & Event Backbone:** MongoDB (primary source of truth), Redis (ephemeral cache, rate limits, temporary job state), Apache Kafka (asynchronous domain events with DLQ).
- **Observability Stack:** Prometheus scraping `/metrics` from Express.js, FastAPI, Redis, Kafka, and host exporters, visualized in Grafana dashboards.

```mermaid
flowchart LR
    subgraph Client["Presentation Layer (React PWA)"]
        WP["Worker Portal"]
        AP["Assessor Portal"]
        ADP["Admin Portal"]
        SW["Service Worker and IndexedDB"]
        WP --> SW
        AP --> SW
        ADP --> SW
    end

    subgraph App["Application Layer (Node.js + Express.js)"]
        API["Express REST API + RBAC"]
        KProd["Kafka Producer"]
        KCons["Kafka Consumers"]
        API --> KProd
    end

    subgraph AI["AI Intelligence Layer (Python + FastAPI)"]
        DOC["Document Intelligence"]
        SKL["Skill Extraction"]
        MAP["NSQF Mapping Engine"]
        ASS["Assessment Assistance"]
        CMP["Competency Analysis"]
        EVD["Evidence Intelligence"]
    end

    subgraph Data["Data, Cache and Event Backbone"]
        MDB[("MongoDB")]
        RDS[("Redis")]
        KFK["Apache Kafka + DLQ"]
        OBJ["Evidence Storage"]
    end

    subgraph Obs["Observability"]
        PRM["Prometheus"]
        GRF["Grafana"]
        PRM --> GRF
    end

    SW -- "HTTPS REST + Offline Sync" --> API
    API -- "CRUD and Audit" --> MDB
    API -- "Cache and Rate Limit" --> RDS
    API -- "Store and Stream" --> OBJ
    API -- "Internal Sync Calls (Auth Token)" --> AI
    KProd --> KFK
    KFK --> KCons
    KCons -- "Invoke AI Jobs" --> AI
    KCons -- "Persist Results" --> MDB
    API -. "/metrics" .-> PRM
    AI -. "/metrics" .-> PRM
    KFK -. "Exporter" .-> PRM
    RDS -. "Exporter" .-> PRM
```

---

## 2. Component Responsibilities & Service Boundaries

| Component | Technology | Owns | Explicitly Does NOT Own |
|---|---|---|---|
| **React PWA** | React, Vite, Tailwind, TanStack Query, IndexedDB | UI rendering, client validation, offline draft storage, evidence queue, background sync trigger | Authoritative RBAC enforcement, final scoring calculations, AI prompts |
| **Express.js Backend** | Node.js ESM, Express, Mongoose, JWT | Auth/RBAC, 13 business modules, MongoDB writes, state transitions, Kafka orchestration, audit logging | Heavy ML inference, embeddings computation, direct CV/OCR processing |
| **FastAPI AI Service** | Python, FastAPI, Pydantic, Scikit-learn, NLP, LLM Abstraction, CV | Skill extraction, semantic QP matching, rubric-aligned observations, viva question drafts, gap analysis, image/video quality analysis | User accounts, JWT issuing, direct MongoDB business mutations, certification decisions |
| **MongoDB** | MongoDB 7 + Mongoose | All persistent domain entities, QP/NOS criteria, assessments, reviews, immutable audit logs | Ephemeral rate-limit counters |
| **Redis** | Redis 7 | API rate limiting, QP catalog cache, short-lived session/revocation state, temporary processing flags | Permanent source of truth for any domain entity |
| **Apache Kafka** | Kafka + Consumers + DLQ | Asynchronous domain workflows (mapping, evidence analysis, scoring, report generation, notifications) | Synchronous CRUD reads/writes |

---

## 3. End-to-End RPL Workflow Data Flow

```mermaid
sequenceDiagram
    actor W as Worker
    participant PWA as React PWA
    participant EXP as Express.js API
    participant MDB as MongoDB
    participant KFK as Kafka
    participant AI as FastAPI AI Service
    actor A as Human Assessor

    W->>PWA: Register and submit experience declaration
    PWA->>EXP: POST /api/v1/declarations
    EXP->>MDB: Save SkillDeclaration + AuditLog
    EXP->>KFK: Publish worker.declaration.submitted
    EXP-->>PWA: 202 Accepted (mapping queued)

    KFK->>EXP: Consume qualification.mapping.requested
    EXP->>AI: POST /internal/v1/mapping/match
    AI-->>EXP: Ranked QPs + matched/missing criteria + explanations
    EXP->>MDB: Persist mapping results
    EXP->>KFK: Publish qualification.mapping.completed

    W->>PWA: Upload practical evidence (online or offline queue)
    PWA->>EXP: POST /api/v1/evidence (with idempotencyKey)
    EXP->>MDB: Save EvidenceFile metadata
    EXP->>KFK: Publish evidence.uploaded
    KFK->>EXP: Consume evidence.uploaded
    EXP->>AI: POST /internal/v1/evidence/analyze
    AI-->>EXP: Criterion links + quality/ambiguity flags

    W->>PWA: Submit AssessmentSession
    PWA->>EXP: POST /api/v1/assessments/:id/submit
    EXP->>KFK: Publish assessment.scoring.requested
    KFK->>EXP: Consume assessment.scoring.requested
    EXP->>AI: POST /internal/v1/assessment/assist-score
    AI-->>EXP: Advisory rubric scores + viva prompts
    EXP->>MDB: Store AssessmentScores (aiSuggested)
    EXP->>KFK: Publish assessment.scoring.completed

    A->>PWA: Inspect raw evidence + AI suggestions
    A->>PWA: Enter final scores and remarks
    PWA->>EXP: POST /api/v1/reviews/:sessionId/submit
    EXP->>MDB: Persist AssessorReview (final) + AuditLog
    EXP->>KFK: Publish assessor.review.completed
    KFK->>EXP: Generate CompetencyReport + notify Worker
```

---

## 4. AI/ML Workflow & Guardrails

1. **Provider Abstraction:** FastAPI wraps external/local LLM calls behind a clean `LLMProvider` interface (`OpenAIProvider`, `GeminiProvider`, `MockDeterministicProvider` for offline/CI tests).
2. **Deterministic + Semantic Hybrid Mapping:**
   - Normalize extracted skills via NLP embeddings (`sentence-transformers` / `scikit-learn` TF-IDF fallback).
   - Fetch verified `QualificationPacks` and `AssessmentCriteria` passed from Express.js (never invented by LLM).
   - Apply deterministic eligibility rules (experience years, trade alignment, mandatory health & safety NOS coverage).
   - Rank QPs and output transparent explanations citing exact criterion IDs.
3. **Human-in-the-Loop Enforcement:**
   - All AI outputs carry `advisoryOnly: true` and `requiresHumanVerification: true`.
   - FastAPI has zero authority to mutate `AssessorReviews` or set certification status.

---

## 5. Offline-First PWA Architecture

```mermaid
flowchart TD
    UI["Worker / Assessor UI"] --> NET{"Network Online?"}
    NET -- "Yes" --> API["Express.js API"]
    NET -- "No" --> IDB["IndexedDB Local Store"]
    IDB --> DRAFTS["Assessment Drafts and Checklists"]
    IDB --> CACHE["Downloaded QP and Criteria Bundles"]
    IDB --> QUEUE["Sync Mutation Queue (idempotencyKey + baseVersion)"]
    SW["Service Worker (Workbox/PWA)"] -- "Connectivity Restored" --> SYNC["Background Sync Engine"]
    QUEUE --> SYNC
    SYNC --> EXP["POST /api/v1/sync/batch"]
    EXP --> CHK{"Version Conflict or Assessor Finalized?"}
    CHK -- "No Conflict" --> COMMIT["Apply Idempotently + Return Server Version"]
    CHK -- "Conflict Detected" --> FLAG["Return 409 Conflict (Never Overwrite Assessor Decision)"]
    FLAG --> UI
```

Key guarantees:
- Stable client UUIDs + `idempotencyKey` prevent duplicate evidence or checklist submissions across retries.
- Optimistic concurrency (`version` integer on sessions/tasks/reviews) detects stale offline edits.
- If `AssessorReview.status === "submitted"` on the server, any conflicting offline draft update is rejected (`409 Conflict`) and surfaced to the user without overwriting the finalized human decision.

---

## 6. Security Architecture

- **Authentication:** Short-lived JWT Access Tokens (15 min) + Refresh Tokens (7 days, rotated on use, revocable via Redis blacklist/token family store).
- **Authorization:** Express.js RBAC middleware (`requireRole('worker' | 'assessor' | 'admin')`) plus resource ownership guards (e.g., assessors only access assigned `AssessmentSessions`; workers only access their own profiles/reports).
- **Upload Security:** Strict file size caps, extension allowlists, MIME + magic-byte inspection, randomized storage keys, and authorized stream endpoints rather than open static directory exposure.
- **Internal Service Trust:** FastAPI listens on the internal Docker bridge network and validates `X-Internal-Service-Token` on `/internal/v1/*`.
- **Audit Trail:** All auth events, QP edits, AI score generations, score overrides, and final reviews write immutable records to `AuditLogs`.

---

## 7. Event-Driven Architecture (Apache Kafka)

Kafka handles asynchronous domain processing with:
- **Versioned Event Envelopes:** `{ eventId, eventType, eventVersion: "1.0", occurredAt, correlationId, idempotencyKey, payload }`.
- **Idempotent Consumers:** Processed `eventId` / `idempotencyKey` tracked before side-effect execution.
- **Retries & Dead-Letter Queue (DLQ):** Bounded retries with exponential backoff; poison messages routed to `<topic>.dlq` for operator inspection without stalling partitions.

---

## 8. Deployment & Scalability Architecture

- **Local / Staging:** Multi-container `docker-compose.yml` running `frontend`, `backend`, `ai-service`, `mongodb`, `redis`, `kafka`, `prometheus`, and `grafana` on isolated networks (`public-net`, `internal-net`).
- **CI/CD:** GitHub Actions workflows for lint, unit/integration tests, Docker image builds, and security/secret checks on every PR targeting `develop` or `main`.
- **Horizontal Scaling Strategy:**
  - Stateless `backend` and `ai-service` replicas scale independently based on CPU/queue depth.
  - Kafka consumer groups scale up to partition count per topic (`evidence.uploaded`, `assessment.scoring.requested`).
  - Read-heavy QP catalogs served from Redis cache (`TTL` + invalidation on admin update).
