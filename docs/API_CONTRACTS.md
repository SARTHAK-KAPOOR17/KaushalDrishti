# API Contracts — KaushalSetu AI

**Project:** KaushalSetu AI  
**Version:** 1.0 (Day 1 Baseline)  
**Date:** 2026-12-03  
**Base URL (Main API):** `/api/v1`  
**Base URL (Internal AI Service):** `http://ai-service:8000/internal/v1`

---

## 1. Global Conventions

- **Authentication:** `Authorization: Bearer <accessToken>` header for protected Express.js routes; `X-Internal-Service-Token: <shared-secret>` for Express-to-FastAPI internal calls.
- **Correlation:** Clients may send `X-Correlation-Id`; Express generates a UUID v4 if absent and propagates it to Kafka events and FastAPI requests.
- **Idempotency:** Offline-capable mutations (`POST`/`PUT`/`PATCH`) accept `Idempotency-Key` header or `idempotencyKey` body field.
- **Standard Error Responses:** `400` Validation Error, `401` Unauthorized, `403` Forbidden, `404` Not Found, `409` Version/Idempotency/Finalization Conflict, `422` Domain Rule Error, `429` Rate Limit Exceeded.

---

## 2. Express.js Application APIs (Grouped by Module)

### 2.1 Authentication Module (`/api/v1/auth`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `POST` | `/auth/register` | Public | `worker` (self-reg) | `{ fullName, email?, phone?, password }` | `201 { user, accessToken, refreshToken }` | `400` invalid input, `409` email/phone exists, `429` rate limit |
| `POST` | `/auth/login` | Public | All | `{ identifier, password }` | `200 { user, accessToken, refreshToken }` | `401` bad credentials, `403` suspended, `429` rate limit |
| `POST` | `/auth/refresh` | Public | All | `{ refreshToken }` | `200 { accessToken, refreshToken }` | `401` invalid/reused refresh token |
| `POST` | `/auth/logout` | JWT | All | `{ refreshToken }` | `200 { loggedOut: true }` | `401` invalid token |
| `GET` | `/auth/me` | JWT | All | — | `200 { user }` | `401` |

### 2.2 User Management Module (`/api/v1/users`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `GET` | `/users` | JWT | `admin` | Query: `role, status, page, limit` | `200 { items[], pagination }` | `403` |
| `POST` | `/users/assessors` | JWT | `admin` | `{ fullName, email, phone?, password, sscRegistrationId, accreditedTrades[] }` | `201 { user }` | `400`, `409` duplicate |
| `PATCH` | `/users/:id/status` | JWT | `admin` | `{ status }` | `200 { user }` | `403`, `404` |

### 2.3 Worker Profile Module (`/api/v1/workers`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `GET` | `/workers/profile` | JWT | `worker` | — | `200 { profile }` | `404` |
| `PUT` | `/workers/profile` | JWT | `worker` | `{ preferredLanguage, location, primaryTrade, totalExperienceMonths, educationLevel, literacySupportMode }` | `200 { profile }` | `400` |
| `GET` | `/workers/:workerId/profile` | JWT | `assessor`, `admin` | — | `200 { profile }` | `403` unassigned assessor, `404` |

### 2.4 Experience Declaration Module (`/api/v1/declarations`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `POST` | `/declarations` | JWT | `worker` | `{ experiences[], selfDeclaredSkills[], idempotencyKey }` | `202 { declaration, mappingQueued: true }` | `400`, `409` duplicate key |
| `GET` | `/declarations/mine` | JWT | `worker` | — | `200 { declarations[] }` | `401` |
| `GET` | `/declarations/:id` | JWT | `worker` (owner), `assessor` (assigned), `admin` | — | `200 { declaration }` | `403`, `404` |

### 2.5 Qualification Pack Module (`/api/v1/qualification-packs`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `GET` | `/qualification-packs` | JWT | All | Query: `nsqfLevel, sector, verificationStatus` | `200 { packs[] }` (Redis cached) | `401` |
| `GET` | `/qualification-packs/:id` | JWT | All | — | `200 { pack, criteria[] }` | `404` |
| `POST` | `/qualification-packs` | JWT | `admin` | `{ qpCode, nqrCode?, version, title, nsqfLevel, sectorSkillCouncil, nosUnits[], passingThresholdPercent, verificationStatus, provenance }` | `201 { pack }` | `400`, `409` duplicate qpCode+version |
| `POST` | `/qualification-packs/:id/criteria` | JWT | `admin` | `{ criteria: [{ nosCode, criterionCode, criterionType, description, requiredEvidenceTypes, maxScore, weight }] }` | `201 { criteria[] }` | `400`, `404` |

### 2.6 Qualification Mapping Module (`/api/v1/mapping`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `POST` | `/mapping/request` | JWT | `worker`, `admin` | `{ declarationId }` | `202 { requestId, status: 'queued' }` | `404`, `429` |
| `GET` | `/mapping/declarations/:declarationId` | JWT | `worker` (owner), `assessor`, `admin` | — | `200 { status, extractedSkills[], mappingResults[], advisoryOnly: true }` | `403`, `404` |

### 2.7 Assessment Management Module (`/api/v1/applications`, `/api/v1/assessments`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `POST` | `/applications` | JWT | `worker`, `admin` | `{ qpId, declarationId }` | `201 { application }` | `400`, `404` |
| `POST` | `/assessments` | JWT | `admin` | `{ applicationId, assessorId }` | `201 { session, tasks[] }` | `400`, `404`, `409` already created |
| `GET` | `/assessments` | JWT | `worker` (own), `assessor` (assigned), `admin` (all) | Query: `status, page, limit` | `200 { items[], pagination }` | `401` |
| `GET` | `/assessments/:sessionId` | JWT | `worker` (owner), `assessor` (assigned), `admin` | — | `200 { session, tasks[], criteria[], evidence[], scores[], review? }` | `403`, `404` |
| `GET` | `/assessments/:sessionId/offline-bundle` | JWT | `worker` (owner), `assessor` (assigned) | — | `200 { bundleVersion, qpSnapshot, criteria[], tasks[] }` | `403`, `404` |
| `PATCH` | `/assessments/:sessionId/tasks/:taskId/checklist` | JWT | `worker` (owner), `assessor` (assigned) | `{ checklistItems[], baseVersion, idempotencyKey }` | `200 { task, version }` | `403`, `409` version or locked conflict |
| `POST` | `/assessments/:sessionId/submit` | JWT | `worker` (owner), `assessor` (assigned) | `{ baseVersion }` | `202 { session, scoringQueued: true }` | `409` already finalized, `422` missing mandatory evidence |

### 2.8 Evidence Management Module (`/api/v1/evidence`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `POST` | `/evidence` | JWT | `worker` (owner), `assessor` (assigned) | `multipart/form-data`: `file, sessionId, taskId, criterionIds[], capturedAt, idempotencyKey` | `201 { evidence }` (publishes `evidence.uploaded`) | `400` bad file/MIME/magic bytes, `409` locked session, `413` too large |
| `GET` | `/evidence/:evidenceId/download` | JWT | `worker` (owner), `assessor` (assigned), `admin` | — | `200` Binary stream with `Content-Type` | `403`, `404` |
| `PATCH` | `/evidence/:evidenceId/verify` | JWT | `assessor` (assigned) | `{ assessorVerification, assessorNotes }` | `200 { evidence }` | `403`, `409` review already submitted |

### 2.9 Assessor Management Module (`/api/v1/assessors`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `GET` | `/assessors` | JWT | `admin` | Query: `trade, status` | `200 { assessors[] }` | `403` |
| `GET` | `/assessors/me/assignments` | JWT | `assessor` | Query: `status` | `200 { sessions[] }` | `403` |

### 2.10 Scoring & Evaluation Module (`/api/v1/scoring`, `/api/v1/reviews`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `POST` | `/scoring/:sessionId/ai-assist` | JWT | `assessor` (assigned), `admin` | — | `202 { queued: true }` | `403`, `409` finalized |
| `GET` | `/scoring/:sessionId` | JWT | `assessor` (assigned), `admin` | — | `200 { scores[] }` (AI + Assessor side-by-side) | `403`, `404` |
| `PUT` | `/scoring/:sessionId/criteria/:criterionId` | JWT | `assessor` (assigned) | `{ assessorScore, assessorObservation, overrideReason?, baseVersion }` | `200 { score }` | `400` > maxScore, `403`, `409` locked/version mismatch |
| `POST` | `/reviews/:sessionId/submit` | JWT | `assessor` (assigned) | `{ recommendation, overallRemarks, evidenceIntegrityConfirmed }` | `201 { review, sessionStatus: 'finalized' }` | `400` incomplete criteria, `403`, `409` already submitted |

### 2.11 Competency Reporting Module (`/api/v1/reports`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `GET` | `/reports/session/:sessionId` | JWT | `worker` (owner), `assessor` (assigned), `admin` | — | `200 { report }` | `403`, `404` |
| `GET` | `/reports/mine` | JWT | `worker` | — | `200 { reports[] }` | `401` |

### 2.12 Notification Module (`/api/v1/notifications`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `GET` | `/notifications` | JWT | All | Query: `unreadOnly` | `200 { notifications[], unreadCount }` | `401` |
| `PATCH` | `/notifications/:id/read` | JWT | Owner | — | `200 { notification }` | `403`, `404` |

### 2.13 Audit Logging Module (`/api/v1/audit-logs`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `GET` | `/audit-logs` | JWT | `admin` | Query: `actorId, action, resourceType, from, to, page, limit` | `200 { logs[], pagination }` | `403` |

### 2.14 Offline Synchronization Module (`/api/v1/sync`)
| Method | Endpoint | Auth | Roles | Request Body | Success Response | Error Cases |
|---|---|---|---|---|---|---|
| `POST` | `/sync/batch` | JWT | `worker`, `assessor` | `{ operations: [{ idempotencyKey, entityType, entityId, operation, baseVersion, payload, clientTimestamp }] }` | `200 { results: [{ idempotencyKey, status: 'applied' \| 'duplicate' \| 'conflict' \| 'error', serverVersion?, reason? }] }` | `401` |

---

## 3. Node.js-to-FastAPI Internal Service Contract (`/internal/v1`)

All endpoints require `X-Internal-Service-Token` and `X-Correlation-Id`. FastAPI is stateless and returns structured Pydantic JSON with `advisoryOnly: true`.

| Method | FastAPI Endpoint | Caller (Express) | Request Payload | Response Payload |
|---|---|---|---|---|
| `GET` | `/internal/v1/health` | Docker / Express | — | `{ status: 'ok', llmProvider, embeddingsReady }` |
| `POST` | `/internal/v1/documents/extract` | Mapping/Declaration Consumer | `{ fileStoragePathOrText, mimeType, languageHint }` | `{ extractedExperiences[], extractedSkills[], rawTextLength, warnings[] }` |
| `POST` | `/internal/v1/skills/extract` | Mapping Consumer | `{ experiences[], selfDeclaredSkills[] }` | `{ normalizedSkills: [{ raw, normalized, category, confidence }] }` |
| `POST` | `/internal/v1/mapping/match` | Mapping Consumer | `{ normalizedSkills[], totalExperienceMonths, candidateTradeHint, qualificationPacksSnapshot[] }` | `{ rankedMatches: [{ qpId, qpCode, fitScore, matchedCriteriaIds[], missingCompetencies[], explanation }], advisoryOnly: true }` |
| `POST` | `/internal/v1/evidence/analyze` | Evidence Consumer | `{ evidenceId, storagePath, mimeType, targetCriteria[] }` | `{ qualityScore, blurDetected, predictedCriteria[], flags[], summary, needsHumanReview, advisoryOnly: true }` |
| `POST` | `/internal/v1/assessment/assist-score` | Scoring Consumer | `{ sessionId, criteria[], evidenceSummaries[], taskChecklists[] }` | `{ criterionSuggestions: [{ criterionId, suggestedScore, confidence, observation, suggestedVivaQuestions[] }], missingEvidenceFlags[], advisoryOnly: true }` |
| `POST` | `/internal/v1/competency/analyze` | Reporting Consumer | `{ qpSnapshot, nosScores[], assessorRemarks }` | `{ skillGaps[], narrativeSummary, trainingRecommendations[], advisoryOnly: true }` |
