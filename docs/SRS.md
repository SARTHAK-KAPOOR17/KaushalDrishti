# Software Requirements Specification (SRS)

**Project:** KaushalSetu AI  
**Tagline:** *Bridging Informal Skills with Formal Recognition*  
**Version:** 1.0 (Day 1 Baseline)  
**Date:** 2026-12-03  
**Lifecycle Model:** Iterative Waterfall (20-Day Engineering Plan)

---

## 1. Problem Statement

India's informal workforce comprises hundreds of millions of skilled tradespeople—plumbers, electricians, masons, carpenters, mechanics, and technicians—who acquire practical trade competence through apprenticeships, self-learning, and years of on-the-job work rather than formal classroom instruction. Despite possessing real vocational proficiency, they lack formal credentials aligned with the National Skills Qualifications Framework (NSQF).

Traditional Recognition of Prior Learning (RPL) assessments depend heavily on manual, synchronous site visits and paper-based evaluation workflows. This creates systemic bottlenecks:
- **Inconsistent Evaluation:** Subjective interpretation of practical performance across assessors and regions.
- **Limited Geographical Accessibility:** Rural and peri-urban workers struggle to access certified assessment centers.
- **Scheduling Friction:** Coordinating candidates, assessors, tools, and physical venues delays certification.
- **Slow Assessment Workflows:** Manual collation of checklists, photos, and marks slows report generation.
- **Poor Evidence Traceability:** Paper checklists and ad-hoc photos lack cryptographic integrity, criterion linkage, and audit trails.
- **Difficulty Scaling:** Rapidly growing RPL demand outpaces certified assessor capacity.

---

## 2. Product Vision

KaushalSetu AI is a production-grade, offline-capable, AI-assisted RPL assessment platform that standardizes experience capture, skill-to-NSQF Qualification Pack mapping, practical evidence collection, and rubric-aligned evaluation—while keeping **certified human assessors and awarding authorities firmly in control of every final competency and certification decision**.

---

## 3. Target Users

1. **Informal Sector Workers / Candidates:** Skilled tradespeople seeking formal NSQF-aligned recognition of their practical experience, including users in low-connectivity environments and mobile-first contexts.
2. **Certified RPL Assessors:** Trade experts authorized by Sector Skill Councils (SSCs) or Assessment Agencies to review evidence, conduct practical/viva evaluations, score rubrics, and submit final competency assessments.
3. **Platform & Assessment Administrators:** Operations staff managing user onboarding, assessor accreditation mapping, Qualification Pack catalogs, assessment lifecycle governance, analytics, and compliance audits.

---

## 4. User Roles & Permissions (RBAC)

| Role Code | Display Name | Primary Portal | Key Capabilities | Explicit Restrictions |
|---|---|---|---|---|
| `worker` | Candidate / Worker | Worker Portal | Register/login, manage profile, declare work experience & skills, view ranked QP recommendations, download assigned assessment checklists offline, upload task evidence, view status & competency report | Cannot score assessments, modify QPs, approve own evidence, or alter assessor reviews |
| `assessor` | Certified Assessor | Assessor Portal | View assigned applications/sessions, inspect candidate profiles & declared skills, download assigned assessments for offline field use, review uploaded evidence, inspect AI-assisted observations/score suggestions, record final rubric scores & remarks, submit final review | Cannot certify outside assigned sessions, modify global QP definitions, or access unassigned candidates' PII |
| `admin` | Platform Administrator | Administrator Portal | Manage users & roles, onboard/verify assessors, manage official QP/NOS/Criteria catalogs (with provenance), assign assessments, view immutable audit logs & platform analytics | Cannot silently overwrite submitted assessor judgements without audited administrative workflow |
| `authority` *(Planned Phase 2)* | Certification Authority Reviewer | Admin / Authority View | Inspect completed assessor reviews & competency reports to issue formal certification recommendations | Deferred beyond initial Day 1–20 core MVP if covered by `admin` sign-off workflow |

---

## 5. Functional Requirements

### 5.1 Authentication & User Management (`FR-AUTH`)
- **FR-AUTH-01:** Users shall register with mobile/email, password (hashed via bcrypt/Argon2), and role (`worker` self-registration; `assessor` and `admin` provisioned/approved by `admin`).
- **FR-AUTH-02:** System shall issue short-lived JWT access tokens and refresh tokens with rotation and Redis-backed revocation/session tracking.
- **FR-AUTH-03:** Every protected endpoint shall enforce strict Role-Based Access Control (RBAC) and resource-level ownership checks.

### 5.2 Worker Profile & Experience Declaration (`FR-EXP`)
- **FR-EXP-01:** Workers shall create and update demographic, trade background, preferred language, and location profiles.
- **FR-EXP-02:** Workers shall submit structured work experience declarations (trade category, years/months of experience, job tasks performed, tools used, employment context, and optional supporting documents/letters).
- **FR-EXP-03:** Workers shall declare self-assessed skills or upload work-history documents for AI-assisted skill extraction (`worker.declaration.submitted` event).

### 5.3 Skill Extraction & NSQF Qualification Mapping (`FR-MAP`)
- **FR-MAP-01:** The FastAPI AI service shall extract and normalize skill entities from structured/unstructured worker declarations and uploaded documents.
- **FR-MAP-02:** The NSQF Qualification Mapping Engine shall match extracted skills against verified `QualificationPacks` and `AssessmentCriteria` stored in MongoDB using semantic embeddings combined with deterministic domain rules (trade, experience threshold, mandatory safety units).
- **FR-MAP-03:** Mapping results shall return ranked Qualification Packs, confidence/fit scores, matched vs. missing competencies, and human-readable explanations grounded strictly in stored QP criteria.

### 5.4 Assessment Planning & Task Management (`FR-ASM`)
- **FR-ASM-01:** Administrators (or configured workflows) shall create an `Application` and `AssessmentSession` linking a worker, a verified `QualificationPack`, and an assigned `Assessor`.
- **FR-ASM-02:** Each assessment session shall generate standardized `AssessmentTasks` derived directly from the QP's NOS units and Performance Criteria.
- **FR-ASM-03:** Workers and assessors shall view task instructions, safety requirements, required evidence types (photo/video/document/checklist), and evaluation rubrics.

### 5.5 Evidence Submission & Intelligence (`FR-EVD`)
- **FR-EVD-01:** Workers (or assessors during on-site practicals) shall capture and upload evidence files (images, short videos, PDFs/documents) mapped to specific `AssessmentTasks` and `AssessmentCriteria`.
- **FR-EVD-02:** All uploaded files shall undergo MIME-type, magic-byte, extension, and size validation before persistence.
- **FR-EVD-03:** Upon upload (`evidence.uploaded`), the FastAPI Evidence Intelligence engine shall associate evidence with criteria, extract quality/completeness signals, and flag blurry, ambiguous, or missing evidence for human review.

### 5.6 AI-Assisted Scoring & Human Assessor Review (`FR-REV`)
- **FR-REV-01:** The AI Assessment Assistance engine shall generate suggested viva questions from approved QP criteria, rubric-aligned observations, and preliminary criterion-level score suggestions (`assessment.scoring.completed`).
- **FR-REV-02:** AI suggestions shall be presented clearly as **advisory assistance** alongside raw evidence and official rubric criteria.
- **FR-REV-03:** The assigned human assessor shall independently enter or override criterion scores, record observations, accept/reject evidence, and submit the final `AssessorReview` (`assessor.review.completed`).
- **FR-REV-04:** Final certification recommendation status (`recommended`, `conditional_gap_training`, `not_yet_competent`) shall only be finalized upon explicit human assessor submission and cannot be auto-approved by AI.

### 5.7 Competency Profile & Reporting (`FR-RPT`)
- **FR-RPT-01:** Upon `assessor.review.completed`, the Competency Reporting module and FastAPI Competency Analysis engine shall generate a structured `CompetencyReport` containing NOS-wise scores, skill-gap summary, verified evidence references, and human assessor remarks.
- **FR-RPT-02:** Workers and administrators shall view and export the competency profile report with full traceability to the QP version and assessor sign-off.

### 5.8 Administration, Notifications & Audit Logging (`FR-ADM`)
- **FR-ADM-01:** Administrators shall manage Qualification Packs, NOS units, and Assessment Criteria with explicit provenance metadata (`sourceUrl`, `retrievalDate`, `verificationStatus`: `verified` | `provisional`).
- **FR-ADM-02:** Every security-sensitive and assessment-lifecycle mutation (login, role change, QP update, evidence upload, AI score generation, assessor score override, final review submission) shall emit an immutable `AuditLog` entry.
- **FR-ADM-03:** Users shall receive in-app notifications (and optional webhook/email hooks) for mapping completion, assessment assignment, evidence flags, and final report readiness.

---

## 6. Non-Functional Requirements (`NFR`)

- **NFR-PERF-01 (API Latency):** P95 latency for synchronous Express.js CRUD APIs shall be < 300 ms under nominal load (excluding file upload streaming and async AI jobs).
- **NFR-PERF-02 (Async Processing):** Long-running AI tasks (document parsing, embeddings mapping, vision evidence analysis, report synthesis) shall execute asynchronously via Kafka without blocking HTTP request threads.
- **NFR-SCAL-01 (Horizontal Scaling):** Express.js API servers and FastAPI AI workers shall be stateless and horizontally scalable behind reverse proxies / container orchestrators.
- **NFR-AVAIL-01 (Graceful Degradation):** Core portals and offline assessment workflows shall remain operational during intermittent internet loss or temporary FastAPI/Kafka unavailability (returning queued/degraded states cleanly).
- **NFR-OBS-01 (Observability):** Both Express.js and FastAPI shall expose `/metrics` endpoints in Prometheus format; Grafana dashboards shall track API latency, error rates, Kafka consumer lag, Redis hit ratio, AI inference duration, and infrastructure health.
- **NFR-TEST-01 (Testability):** Critical business rules, RBAC guards, offline sync conflict logic, and AI guardrails shall be covered by automated unit and integration tests.

---

## 7. System Constraints

1. **Mandatory Stack:** React + Vite + Tailwind + TanStack Query + IndexedDB (Frontend); Node.js + Express.js ES Modules + MongoDB/Mongoose + JWT (Main Backend); Python + FastAPI + Pydantic + Scikit-learn + NLP/Embeddings + LLM Abstraction + CV (AI Microservice); Docker/Compose, Kafka, Redis, Prometheus, Grafana, GitHub Actions (Infrastructure).
2. **Service Separation:** Express.js owns all primary business logic, RBAC, MongoDB writes, and workflow state transitions. FastAPI is strictly scoped to AI/ML and evidence intelligence workloads and must not duplicate Express.js CRUD/business logic.
3. **MongoDB Source of Truth:** All persistent domain records live in MongoDB. Redis is strictly ephemeral (caching, rate limits, temp state).
4. **No Kafka for Simple CRUD:** Kafka is reserved for asynchronous, decoupled domain events.

---

## 8. Assumptions & Dependencies

### Assumptions
- Workers and assessors have access to modern smartphones or desktop browsers supporting Progressive Web Apps (Service Workers + IndexedDB).
- Official Qualification Pack PDFs from NCVET/NQR/SSCs will be ingested and verified by administrators before production certification use (provisional packs clearly marked during development).
- External LLM providers may be unavailable or swapped; therefore, the FastAPI LLM layer must support a provider abstraction with deterministic/local fallback modes for development and testing.

### Dependencies
- MongoDB 7.x, Redis 7.x, Apache Kafka (KRaft or ZooKeeper mode per Compose setup), Prometheus, Grafana.
- Python ML/NLP libraries (`sentence-transformers` / `scikit-learn` / `pydantic` / `fastapi`) and Node.js LTS (20.x+).
- Official NQR (`nqr.gov.in`), NCVET (`ncvet.gov.in`), WMPSC (`wmpsc.in`), and CSDCI (`csdcindia.org`) qualification documentation.

---

## 9. Security Requirements (`SEC`)

- **SEC-01 (Secrets Hygiene):** Zero hardcoded credentials, JWT secrets, or API keys in source control; all configuration injected via environment variables with `.env.example` templates.
- **SEC-02 (Transport & Headers):** Enforce HTTPS in deployment, Helmet security headers, strict CORS allowlists, and parameterized Mongoose queries against NoSQL injection.
- **SEC-03 (Rate Limiting):** Redis-backed rate limiting on authentication endpoints, file uploads, and AI trigger endpoints.
- **SEC-04 (File Upload Security):** Validate file size limits, MIME types, magic bytes, and sanitize filenames; store evidence outside web root / in secure object storage with signed/authorized download paths.
- **SEC-05 (Auditability):** Append-only `AuditLogs` recording actor ID, role, action, resource ID, timestamp, correlation ID, and before/after state hashes for critical reviews.
- **SEC-06 (Least Privilege):** Internal Express-to-FastAPI communication authenticated via service-to-service shared token/mTLS header and restricted to private Docker network.

---

## 10. Offline-First Requirements (`OFF`)

- **OFF-01 (PWA Installability):** React frontend shall register a Service Worker caching the app shell and static assets for offline launch.
- **OFF-02 (IndexedDB Local Store):** Local IndexedDB stores shall persist downloaded `QualificationPacks`, `AssessmentCriteria`, `AssessmentTasks`, local assessment drafts, checklist completions, and queued evidence blobs.
- **OFF-03 (Downloadable Assessment Packs):** Both workers and assessors shall explicitly download assigned assessment sessions and criteria bundles for offline field execution.
- **OFF-04 (Offline Queue & Idempotency):** Offline mutations (draft saves, checklist ticks, evidence uploads) shall be queued with a client-generated UUID `idempotencyKey`, stable entity IDs, and `clientVersion` / `baseVersion`.
- **OFF-05 (Background Sync):** When connectivity returns, the sync engine shall flush queued operations sequentially with exponential backoff and update visible synchronization status (`synced`, `pending`, `syncing`, `conflict`, `failed`).
- **OFF-06 (Conflict Protection — Critical Safety Rule):** Offline synchronization shall detect version mismatches (`409 Conflict`) and **MUST NEVER silently overwrite a submitted or finalized human assessor decision (`AssessorReview.status === 'submitted'`)**. Conflicts must surface to the user for explicit resolution.

---

## 11. AI Limitations & Guardrails (`AI`)

- **AI-01 (No NSQF Fabrication):** LLMs and embedding models shall NEVER invent, modify, or extrapolate official NSQF QP codes, NOS units, Performance Criteria, or passing thresholds. All criteria referenced in outputs must resolve to verified `AssessmentCriteria` IDs in MongoDB.
- **AI-02 (No Autonomous Certification):** AI services shall NEVER mark a candidate as "Certified" or finalize an `AssessorReview`.
- **AI-03 (Grounded Explainability):** Every qualification mapping and evidence observation must include citations to the matched worker declaration snippets and official criterion IDs, plus explicit confidence/uncertainty indicators.
- **AI-04 (Ambiguity Escalation):** When evidence quality is low, occluded, or ambiguous, the AI engine must flag `needs_human_verification` rather than guessing competence.

---

## 12. Human-in-the-Loop Requirements (`HITL`)

- **HITL-01:** AI-generated scores and viva questions are labeled `AI Suggestion — Assessor Verification Required`.
- **HITL-02:** Assessors can view raw uploaded evidence directly alongside AI annotations and override every score with mandatory remarks when diverging significantly or rejecting evidence.
- **HITL-03:** Competency reports explicitly distinguish `aiSuggestedScore` from `assessorFinalScore` and identify the authorizing assessor (`assessorId`, `reviewedAt`).

---

## 13. MVP Scope (20-Day Engineering Target)

Included in the 20-day production-oriented MVP:
- Complete Worker, Assessor, and Admin portals (React PWA + Tailwind + IndexedDB offline drafts/evidence queue + sync manager).
- Express.js modular API covering all 13 backend domains, JWT + RBAC, Redis caching/rate-limiting, Kafka producers/consumers, MongoDB schemas.
- FastAPI AI microservice covering Document Intelligence, Skill Extraction, NSQF Mapping (embeddings + deterministic rules), Assessment Assistance, Competency Analysis, and basic Evidence Intelligence (image quality/metadata/vision-assisted tagging with fallback).
- Reference Qualification Packs (`PSC/Q0104` Plumber - General; `CON/Q0602` Assistant Electrician) with explicit provenance/provisional flags until official PDFs are parsed.
- Docker Compose orchestration, Prometheus + Grafana dashboards, GitHub Actions CI pipeline, and automated test suites.

Excluded from 20-day MVP (Future Phases):
- Direct production integration with government NSDC/Skill India Digital live APIs (requires institutional credentials).
- Aadhaar e-KYC / DigiLocker live cryptographic credential issuance.
- Real-time multi-party WebRTC video proctoring.

---

## 14. Day-1 & System Acceptance Criteria

1. All 15 SRS sections documented with unique requirement identifiers.
2. Zero contradictions between SRS, HLD, LLD, Database Design, and API Contracts.
3. Human-in-the-loop, AI non-fabrication, and offline conflict-protection constraints explicitly codified as mandatory system invariants.
4. End-to-end workflow traceability maintained from `Worker Registration` through `Certification Recommendation`.
