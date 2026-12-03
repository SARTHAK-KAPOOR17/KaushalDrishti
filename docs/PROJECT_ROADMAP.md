# 20-Day Project Roadmap — KaushalSetu AI

**Execution Model:** Iterative Waterfall Model  
**Timeline:** 20 Engineering Days  
**Start Date:** 2026-12-03

---

## Iterative Waterfall Phase Gates

```mermaid
flowchart LR
    P1["Phase 1: Requirements and Architecture (Days 1-2)"] --> G1{"Gate 1: Specs Approved"}
    G1 --> P2["Phase 2: Core Backend and Standards Data (Days 3-7)"]
    P2 --> G2{"Gate 2: Core API and DB Verified"}
    G2 --> P3["Phase 3: AI Intelligence and Async Events (Days 8-12)"]
    P3 --> G3{"Gate 3: AI and Kafka Verified"}
    G3 --> P4["Phase 4: React PWA Portals and Offline Sync (Days 13-17)"]
    P4 --> G4{"Gate 4: E2E Offline and Portals Verified"}
    G4 --> P5["Phase 5: Observability, Hardening and Release (Days 18-20)"]
```

---

## 20-Day Detailed Schedule

### Phase 1 — Foundation, Requirements & Architecture (Days 1–2)
- **Day 1 (Current):** Repository inspection, GitHub milestone/issues/branches setup, `SRS.md`, official NSQF trade research (`TRADE_AND_NSQF_RESEARCH.md`), `HLD.md`, `LLD.md`, `DATABASE_DESIGN.md`, `API_CONTRACTS.md`, `ENGINEERING_STANDARDS.md`, `PROJECT_ROADMAP.md`, `DEFINITION_OF_DONE.md`, `.gitignore`, `.env.example`, `README.md`.
- **Day 2:** Monorepo skeleton (`backend/`, `ai-service/`, `frontend/`, `infra/`), Docker Compose baseline (MongoDB, Redis, Kafka, Prometheus, Grafana), health endpoints, and GitHub Actions CI pipeline baseline.
  - **Phase Gate 1:** Architecture & CI skeleton validated on `develop`.

### Phase 2 — Core Express.js Backend & Qualification Data (Days 3–7)
- **Day 3:** Express.js core app setup (error envelope, correlation IDs, Helmet/CORS, Redis rate limiter, Winston/Pino logging) + `Users` & `Auth` modules (JWT + refresh rotation + RBAC middleware).
- **Day 4:** `WorkerProfiles`, `QualificationPacks`, and `AssessmentCriteria` modules + Redis QP caching + verified/provisional seed loader (`PSC/Q0104`, `CON/Q0602`).
- **Day 5:** `SkillDeclarations` & `Applications` modules + `AuditLogs` append-only middleware/service.
- **Day 6:** `AssessmentSessions`, `AssessmentTasks`, and `EvidenceFiles` module (magic-byte/MIME validation, SHA-256 checksum, authorized stream download).
- **Day 7:** `AssessorReviews`, `AssessmentScores`, `CompetencyReports`, `Notifications`, and `/sync/batch` offline conflict engine + integration tests.
  - **Phase Gate 2:** All 14 Express API domain modules passing unit/integration tests.

### Phase 3 — FastAPI AI Intelligence & Kafka Event Processing (Days 8–12)
- **Day 8:** FastAPI service skeleton, Pydantic schemas, `X-Internal-Service-Token` auth, `LLMProvider` abstraction + `MockDeterministicProvider`.
- **Day 9:** Document Intelligence & Skill Extraction engines (`/internal/v1/documents/extract`, `/skills/extract`).
- **Day 10:** NSQF Qualification Mapping Engine (embeddings + deterministic domain rules + explainability) + guardrail tests.
- **Day 11:** Assessment Assistance, Competency Analysis, and Evidence Intelligence engines (image metadata/blur/quality + criterion association).
- **Day 12:** Kafka producer & idempotent consumer groups (`mapping-cg`, `evidence-cg`, `scoring-cg`, `reporting-cg`, `notification-cg`) + DLQ handling + end-to-end backend-Kafka-FastAPI integration tests.
  - **Phase Gate 3:** Event-driven AI pipeline verified with zero NSQF fabrication or autonomous certification.

### Phase 4 — React PWA Portals & Offline-First Synchronization (Days 13–17)
- **Day 13:** Vite + React + Tailwind + React Router + TanStack Query + Auth/RBAC routing + PWA Service Worker baseline.
- **Day 14:** IndexedDB schema (`idb`), downloadable assessment bundles, offline mutation queue, and sync banner UI.
- **Day 15:** Worker Portal (registration, profile, experience declaration, mapping explanations, tasks, offline evidence queue, competency report).
- **Day 16:** Assessor Portal (assigned queue, candidate evidence viewer, AI suggestion badges, rubric scoring, override remarks, final review submission, offline conflict dialog).
- **Day 17:** Administrator Portal (user/assessor management, QP/Criteria manager with provenance status, session assignment, audit log viewer, analytics) + frontend tests.
  - **Phase Gate 4:** Full Worker → Assessor → Report workflow tested online and offline.

### Phase 5 — Observability, Security Hardening & Production Release (Days 18–20)
- **Day 18:** Prometheus metrics instrumentation across Express, FastAPI, Redis, and Kafka + Grafana dashboard JSON provisioning (5 required dashboards).
- **Day 19:** End-to-end regression testing, security audit (RBAC penetration checks, upload validation, rate limits, secret scan), and performance benchmarking.
- **Day 20:** Final release documentation, tag `v1.0.0`, merge validated `develop` into `main`, and final verification report.
  - **Phase Gate 5:** Production readiness sign-off.
