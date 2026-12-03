# Low-Level Design (LLD) — KaushalSetu AI

**Project:** KaushalSetu AI  
**Version:** 1.0 (Day 1 Baseline)  
**Date:** 2026-12-03

---

## 1. Backend Module Boundaries (Node.js + Express.js ES Modules)

Directory layout under `backend/src/` (planned for Days 2–12):

```text
backend/
├── src/
│   ├── config/          # env validation, db, redis, kafka, logger, metrics
│   ├── middleware/      # auth, rbac, rateLimiter, validate, errorHandler, correlationId
│   ├── modules/
│   │   ├── auth/                # Authentication Module (JWT, refresh, logout)
│   │   ├── users/               # User Management Module
│   │   ├── workers/             # Worker Profile Module
│   │   ├── declarations/        # Experience Declaration Module
│   │   ├── qualificationPacks/  # Qualification Pack & Criteria Module
│   │   ├── mapping/             # Qualification Mapping Module
│   │   ├── assessments/         # Assessment Management Module (Sessions & Tasks)
│   │   ├── evidence/            # Evidence Management Module (Upload & Validation)
│   │   ├── assessors/           # Assessor Management Module
│   │   ├── scoring/             # Scoring and Evaluation Module (AI + Assessor)
│   │   ├── reports/             # Competency Reporting Module
│   │   ├── notifications/       # Notification Module
│   │   ├── audit/               # Audit Logging Module
│   │   └── sync/                # Offline Synchronization & Conflict Handler
│   ├── integrations/
│   │   └── aiClient.js          # HTTP client for FastAPI internal endpoints
│   ├── events/
│   │   ├── producer.js          # Kafka event publisher
│   │   └── consumers/           # mapping, evidence, scoring, reporting, notification
│   ├── utils/                   # AppError, asyncHandler, idempotency, checksum
│   ├── app.js
│   └── server.js
└── tests/
```

Each domain module follows a clean layered structure:
`*.routes.js` → `*.validation.js` → `*.controller.js` → `*.service.js` → `*.model.js` (Mongoose).

### Module Dependency & Boundary Rules
1. Controllers handle HTTP parsing/responses only; zero DB queries in controllers.
2. Services enforce domain invariants and call `auditService.record(...)` on critical state transitions.
3. Modules communicate across boundaries via service interfaces or domain events—never by mutating another module's Mongoose model arbitrarily outside defined service methods.

---

## 2. Frontend Module Boundaries (React + Vite + Tailwind)

Directory layout under `frontend/src/` (planned for Days 13–17):

```text
frontend/src/
├── app/                 # Router, TanStack Query client, AuthProvider, SyncProvider
├── api/                 # Axios instance (JWT interceptors) + typed API modules
├── offline/             # IndexedDB wrapper (idb), sync queue, conflict resolver
├── sw/                  # Service Worker registration and update handler
├── components/          # Shared UI primitives (StatusBadge, FileDropzone, SyncBanner)
├── portals/
│   ├── worker/          # Registration, profile, experience, mapping, tasks, evidence, report
│   ├── assessor/        # Assigned queue, candidate view, rubric, AI hints, final review
│   └── admin/           # Users, assessors, QP manager, sessions, audit logs, analytics
└── utils/               # Formatters, role guards, offline version helpers
```

---

## 3. FastAPI AI Service Boundaries (`ai-service/`)

Directory layout under `ai-service/app/` (planned for Days 8–11):

```text
ai-service/app/
├── main.py              # FastAPI app, /health, /metrics, internal auth middleware
├── core/                # Settings, logging, LLM provider abstraction, embeddings loader
├── schemas/             # Pydantic v2 request/response models (strictly typed)
├── engines/
│   ├── document_intelligence.py   # Resume/letter text & structured field extraction
│   ├── skill_extraction.py        # Skill entity extraction + normalization
│   ├── nsqf_mapping.py            # Embedding similarity + deterministic rules + explainability
│   ├── assessment_assistance.py   # Viva question generation + rubric observations
│   ├── competency_analysis.py     # Skill-gap calculation + narrative summary
│   └── evidence_intelligence.py   # Image/video quality checks + criterion association
└── routers/
    └── internal_v1.py             # /internal/v1/* endpoints consumed only by Express.js
```

### AI Service Invariants
- FastAPI receives explicit `qualificationPacks` / `assessmentCriteria` payloads (or IDs + criteria snapshots) from Express.js; it **never** invents new QP codes or criteria.
- Every response includes `modelInfo`, `confidence`, `advisoryOnly: true`, and `warnings` (e.g., `insufficient_evidence`, `needs_human_review`).

---

## 4. Database Collection Design Summary

Detailed schemas, indexes, and validation rules are specified in [DATABASE_DESIGN.md](../DATABASE_DESIGN.md). At the LLD level, all 14 MongoDB collections fall into four ownership domains:

| Domain | Collections | Primary Writer |
|---|---|---|
| Identity & Profiles | `Users`, `WorkerProfiles`, `SkillDeclarations` | Auth / User / Worker / Declaration Services |
| Standards Catalog | `QualificationPacks`, `AssessmentCriteria` | Qualification Pack Service (`admin`) |
| Assessment Lifecycle | `Applications`, `AssessmentSessions`, `AssessmentTasks`, `EvidenceFiles`, `AssessmentScores`, `AssessorReviews`, `CompetencyReports` | Assessment / Evidence / Scoring / Reporting Services |
| Governance & Messaging | `AuditLogs`, `Notifications` | Audit & Notification Services |

---

## 5. Kafka Event Contracts

All Kafka events use topic names matching the domain event contract and JSON envelope v1.0:

```json
{
  "eventId": "uuid-v4",
  "eventType": "evidence.uploaded",
  "eventVersion": "1.0",
  "occurredAt": "2026-12-03T10:30:00.000Z",
  "correlationId": "req-uuid-v4",
  "idempotencyKey": "evd-upload-uuid-v4",
  "payload": {}
}
```

| Topic / Event | Producer | Consumer Group(s) | Key Payload Fields | Retry / DLQ |
|---|---|---|---|---|
| `worker.registered` | Auth Service | `notification-cg`, `audit-cg` | `userId`, `role`, `registeredAt` | 3 retries → `.dlq` |
| `worker.declaration.submitted` | Declaration Service | `mapping-cg`, `notification-cg` | `declarationId`, `workerId`, `tradeHint` | 3 retries → `.dlq` |
| `qualification.mapping.requested` | Mapping Service | `mapping-cg` | `requestId`, `workerId`, `declarationId` | 3 retries → `.dlq` |
| `qualification.mapping.completed` | Mapping Consumer | `notification-cg` | `requestId`, `workerId`, `rankedMatches[]` | 3 retries → `.dlq` |
| `assessment.created` | Assessment Service | `notification-cg` | `sessionId`, `applicationId`, `workerId`, `assessorId`, `qpId` | 3 retries → `.dlq` |
| `evidence.uploaded` | Evidence Service | `evidence-cg` | `evidenceId`, `sessionId`, `taskId`, `criterionIds[]`, `storageKey`, `mimeType` | 3 retries → `.dlq` |
| `assessment.submitted` | Assessment Service | `scoring-cg`, `notification-cg` | `sessionId`, `workerId`, `assessorId`, `submittedAt` | 3 retries → `.dlq` |
| `assessment.scoring.requested` | Assessment/Scoring Service | `scoring-cg` | `sessionId`, `qpId`, `evidenceIds[]` | 3 retries → `.dlq` |
| `assessment.scoring.completed` | Scoring Consumer | `notification-cg` | `sessionId`, `scoreRecordId`, `flaggedCriteriaCount` | 3 retries → `.dlq` |
| `assessor.review.completed` | Scoring/Review Service | `reporting-cg`, `notification-cg` | `reviewId`, `sessionId`, `assessorId`, `recommendation` | 5 retries → `.dlq` |
| `competency.report.generated` | Reporting Consumer | `notification-cg` | `reportId`, `sessionId`, `workerId` | 3 retries → `.dlq` |

---

## 6. Redis Keyspaces & Responsibilities

| Key Pattern | Purpose | TTL | Eviction Policy |
|---|---|---|---|
| `rl:auth:<ip>` / `rl:api:<userId>` | Sliding-window / fixed-window rate limiting | 60s – 900s | Safe to reset |
| `qp:active:list` / `qp:<qpCode>:<ver>` | Cached verified Qualification Packs & criteria | 1 hour (invalidated on admin update) | Cache-aside from MongoDB |
| `session:refresh:<tokenFamilyId>` | Refresh token rotation & revocation state | 7 days | Explicit delete on logout/reuse |
| `job:status:<correlationId>` | Temporary async processing status for UI polling | 15 minutes | Ephemeral |
| `idem:kafka:<consumerGroup>:<eventId>` | Short-term deduplication fast-path (backed by MongoDB unique index for critical writes) | 24 hours | Re-verified in MongoDB |

---

## 7. API Design Conventions & Error Handling

### Response Envelope
Success:
```json
{
  "success": true,
  "data": {},
  "meta": {
    "correlationId": "uuid",
    "timestamp": "2026-12-03T10:30:00.000Z"
  }
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT_ASSESSOR_FINALIZED",
    "message": "Offline draft cannot overwrite a finalized assessor review.",
    "details": []
  },
  "meta": {
    "correlationId": "uuid",
    "timestamp": "2026-12-03T10:30:00.000Z"
  }
}
```

### Standard HTTP Status Codes
- `200 OK` / `201 Created` / `202 Accepted` (async Kafka workflows)
- `400 Bad Request` (validation failure)
- `401 Unauthorized` (missing/expired/invalid JWT)
- `403 Forbidden` (RBAC or ownership violation)
- `404 Not Found`
- `409 Conflict` (duplicate idempotency conflict or offline version/finalization conflict)
- `422 Unprocessable Entity` (domain rule violation)
- `429 Too Many Requests` (Redis rate limit)
- `500 Internal Server Error` / `503 Service Unavailable`

---

## 8. Authentication & Authorization Flow

```mermaid
sequenceDiagram
    participant C as Client (React PWA)
    participant RL as Redis Rate Limiter
    participant AUTH as Express Auth Middleware
    participant RBAC as RBAC + Ownership Guard
    participant SVC as Domain Service

    C->>RL: Request with Bearer JWT
    RL-->>C: 429 if limit exceeded
    RL->>AUTH: Forward request
    AUTH->>AUTH: Verify JWT signature and expiry
    AUTH-->>C: 401 if invalid or expired
    AUTH->>RBAC: Attach req.user (userId, role)
    RBAC->>RBAC: Check allowed roles + resource ownership
    RBAC-->>C: 403 if unauthorized
    RBAC->>SVC: Execute business operation
    SVC-->>C: Standardized JSON response
```
