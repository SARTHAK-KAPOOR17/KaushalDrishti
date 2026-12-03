# MongoDB Database Design — KaushalSetu AI

**Project:** KaushalSetu AI  
**Database Engine:** MongoDB 7.x with Mongoose ODM (Node.js ESM)  
**Version:** 1.0 (Day 1 Baseline)  
**Date:** 2026-12-03

---

## 1. Design Principles

1. **MongoDB as Single Source of Truth:** All persistent entities reside in MongoDB; Redis caches read-heavy QP metadata and ephemeral tokens only.
2. **Traceability & Immutability:** Published Qualification Packs are versioned (`qpCode + version`), Assessments snapshot `qpVersion`, and `AuditLogs` are append-only.
3. **Offline Sync & Idempotency:** Mutable candidate/assessor records include `version` (optimistic locking) and `idempotencyKey` (unique sparse index where applicable) to ensure safe offline replay without duplicating records or overwriting finalized human decisions.
4. **Strict Human-AI Separation:** AI outputs (`AssessmentScores.aiSuggested`) are stored separately from human assessor scores (`AssessorReviews` / `AssessmentScores.assessorFinal`).

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    Users ||--o| WorkerProfiles : "owns (worker)"
    Users ||--o{ SkillDeclarations : "submits (worker)"
    Users ||--o{ Applications : "applies (worker)"
    Users ||--o{ AssessmentSessions : "assigned (assessor)"
    Users ||--o{ Notifications : "receives"
    Users ||--o{ AuditLogs : "actor"

    QualificationPacks ||--o{ AssessmentCriteria : "defines"
    QualificationPacks ||--o{ Applications : "targets"
    QualificationPacks ||--o{ AssessmentSessions : "evaluated_against"

    Applications ||--o| AssessmentSessions : "spawns"
    AssessmentSessions ||--o{ AssessmentTasks : "contains"
    AssessmentSessions ||--o{ EvidenceFiles : "collects"
    AssessmentSessions ||--o{ AssessmentScores : "records"
    AssessmentSessions ||--o| AssessorReviews : "finalized_by"
    AssessmentSessions ||--o| CompetencyReports : "produces"

    AssessmentTasks ||--o{ EvidenceFiles : "evidenced_by"
    AssessmentCriteria ||--o{ AssessmentScores : "scored_for"
```

---

## 3. Collection Specifications (All 14 Collections)

### 3.1 `Users`
- **Responsibility:** Authentication identity, credentials, role assignment, account status.
- **Owner:** Auth & User Management Modules.
- **Key Fields:**
  - `_id` (ObjectId), `email` (String, lowercase, unique sparse), `phone` (String, unique sparse), `passwordHash` (String, select: false), `fullName` (String, required), `role` (`'worker' | 'assessor' | 'admin'`, required), `status` (`'active' | 'pending_verification' | 'suspended'`), `assessorProfile` (Object: `sscRegistrationId`, `accreditedTrades[]`, `verifiedBy`), `lastLoginAt` (Date), `createdAt`, `updatedAt`.
- **Indexes:** `{ email: 1 }` (unique, sparse), `{ phone: 1 }` (unique, sparse), `{ role: 1, status: 1 }`.
- **Validation:** At least one of `email` or `phone` required; `role` restricted to enum.

### 3.2 `WorkerProfiles`
- **Responsibility:** Informal worker demographic, trade background, location, language, and readiness metadata.
- **Owner:** Worker Profile Module (owned by `userId`).
- **Key Fields:**
  - `_id`, `userId` (ObjectId ref `Users`, unique), `preferredLanguage` (String, default `'en'`), `location` (`{ state, district, pincode }`), `primaryTrade` (String), `totalExperienceMonths` (Number, min 0), `educationLevel` (String), `literacySupportMode` (`'standard' | 'voice_assisted'`), `profileCompleteness` (Number, 0–100), `createdAt`, `updatedAt`.
- **Indexes:** `{ userId: 1 }` (unique), `{ primaryTrade: 1, 'location.state': 1 }`.

### 3.3 `QualificationPacks`
- **Responsibility:** Official or provisional NSQF Qualification Pack catalog and provenance.
- **Owner:** Qualification Pack Module (`admin` write, public/authenticated read).
- **Key Fields:**
  - `_id`, `qpCode` (String, required, e.g. `'PSC/Q0104'`), `nqrCode` (String), `version` (String, required, e.g. `'2.0'`), `title` (String, required), `nsqfLevel` (Number, required), `sectorSkillCouncil` (String, required), `sector` (String), `occupation` (String), `nosUnits` (Array of `{ nosCode, title, category }`), `passingThresholdPercent` (Number, min 0, max 100), `verificationStatus` (`'verified' | 'provisional'`, required), `provenance` (`{ sourceUrl, documentTitle, retrievalDate, checksum }`), `isActive` (Boolean, default true), `createdAt`, `updatedAt`.
- **Indexes:** `{ qpCode: 1, version: 1 }` (unique), `{ isActive: 1, nsqfLevel: 1 }`, text index on `{ title: 'text', qpCode: 'text', occupation: 'text' }`.

### 3.4 `AssessmentCriteria`
- **Responsibility:** Granular Performance Criteria (PC), Knowledge Criteria (KC), and evidence expectations belonging to a QP + NOS unit.
- **Owner:** Qualification Pack Module (`admin`).
- **Key Fields:**
  - `_id`, `qpId` (ObjectId ref `QualificationPacks`, required), `qpCode` (String), `nosCode` (String, required), `criterionCode` (String, required, e.g. `'PC1'`), `criterionType` (`'performance' | 'knowledge' | 'safety'`), `description` (String, required), `requiredEvidenceTypes` (`['photo' | 'video' | 'document' | 'checklist']`), `maxScore` (Number, min 1), `weight` (Number), `verificationStatus` (`'verified' | 'provisional'`), `createdAt`, `updatedAt`.
- **Indexes:** `{ qpId: 1, nosCode: 1, criterionCode: 1 }` (unique), `{ qpId: 1, criterionType: 1 }`.

### 3.5 `SkillDeclarations`
- **Responsibility:** Worker-submitted work history, informal apprenticeships, tools used, uploaded experience documents, and AI-extracted normalized skills + QP mapping matches.
- **Owner:** Experience Declaration & Qualification Mapping Modules (owned by `workerId`).
- **Key Fields:**
  - `_id`, `workerId` (ObjectId ref `Users`, required), `experiences` (Array of `{ roleTitle, employerOrMasterName, tradeCategory, durationMonths, tasksSummary, toolsUsed[], location }`), `selfDeclaredSkills` (`[String]`), `supportingDocKeys` (`[String]`), `aiExtractionStatus` (`'pending' | 'processing' | 'completed' | 'failed'`), `extractedSkills` (Array of `{ rawText, normalizedSkill, confidence }`), `mappingResults` (Array of `{ qpId, qpCode, fitScore, matchedCriteriaIds[], missingCompetencies[], explanation, advisoryOnly: true }`), `idempotencyKey` (String), `version` (Number, default 1), `createdAt`, `updatedAt`.
- **Indexes:** `{ workerId: 1, createdAt: -1 }`, `{ idempotencyKey: 1 }` (unique, sparse), `{ aiExtractionStatus: 1 }`.

### 3.6 `Applications`
- **Responsibility:** Formal RPL application linking a worker, a chosen `QualificationPack`, and a `SkillDeclaration`.
- **Owner:** Assessment Management Module.
- **Key Fields:**
  - `_id`, `workerId` (ObjectId ref `Users`, required), `declarationId` (ObjectId ref `SkillDeclarations`), `qpId` (ObjectId ref `QualificationPacks`, required), `qpVersion` (String, required), `status` (`'draft' | 'submitted' | 'assigned' | 'in_assessment' | 'reviewed' | 'rejected'`), `assignedAssessorId` (ObjectId ref `Users`), `assignedBy` (ObjectId ref `Users`), `createdAt`, `updatedAt`.
- **Indexes:** `{ workerId: 1, status: 1 }`, `{ assignedAssessorId: 1, status: 1 }`, `{ qpId: 1 }`.

### 3.7 `AssessmentSessions` (Versioned Lifecycle Entity)
- **Responsibility:** Core assessment execution workspace tracking workflow state, offline sync version, QP snapshot version, and lock status after assessor finalization.
- **Owner:** Assessment Management Module.
- **Key Fields:**
  - `_id`, `applicationId` (ObjectId ref `Applications`, unique), `workerId` (ObjectId ref `Users`, required), `assessorId` (ObjectId ref `Users`, required), `qpId` (ObjectId ref `QualificationPacks`, required), `qpSnapshot` (`{ qpCode, version, title, passingThresholdPercent }`), `status` (`'planned' | 'in_progress' | 'evidence_submitted' | 'ai_scored' | 'under_review' | 'finalized'`), `offlineBundleVersion` (Number, default 1), `version` (Number, default 1 — optimistic concurrency lock), `finalizedAt` (Date), `isLocked` (Boolean, default false), `submittedAt` (Date), `createdAt`, `updatedAt`.
- **Indexes:** `{ workerId: 1, status: 1 }`, `{ assessorId: 1, status: 1 }`, `{ applicationId: 1 }` (unique).
- **Versioning Rule:** Any update checks `version`; once `isLocked === true` (`status === 'finalized'`), offline sync or worker mutations return `409 Conflict`.

### 3.8 `AssessmentTasks`
- **Responsibility:** Practical and viva tasks generated from the QP's NOS units for a given `AssessmentSession`.
- **Owner:** Assessment Management Module.
- **Key Fields:**
  - `_id`, `sessionId` (ObjectId ref `AssessmentSessions`, required), `nosCode` (String, required), `title` (String, required), `instructions` (String, required), `criterionIds` (`[ObjectId]` ref `AssessmentCriteria`), `checklistItems` (Array of `{ itemId, label, workerCompleted, assessorVerified }`), `status` (`'pending' | 'in_progress' | 'completed'`), `clientUpdatedAt` (Date), `version` (Number, default 1), `createdAt`, `updatedAt`.
- **Indexes:** `{ sessionId: 1, nosCode: 1 }`.

### 3.9 `EvidenceFiles`
- **Responsibility:** Metadata, cryptographic integrity hash, criterion linkage, storage pointer, and AI quality signals for uploaded photos/videos/documents.
- **Owner:** Evidence Management Module.
- **Key Fields:**
  - `_id`, `sessionId` (ObjectId ref `AssessmentSessions`, required), `taskId` (ObjectId ref `AssessmentTasks`, required), `uploadedBy` (ObjectId ref `Users`, required), `criterionIds` (`[ObjectId]` ref `AssessmentCriteria`), `originalFilename` (String), `storageKey` (String, required, unique), `mimeType` (String, required), `sizeBytes` (Number, required), `sha256Checksum` (String, required), `capturedAt` (Date), `geoMetadata` (`{ lat, lng }` optional), `idempotencyKey` (String, required), `aiAnalysisStatus` (`'pending' | 'completed' | 'flagged' | 'failed'`), `aiSignals` (`{ qualityScore, blurDetected, predictedCriteria[], flags[], summary, advisoryOnly: true }`), `assessorVerification` (`'pending' | 'accepted' | 'rejected'`), `assessorNotes` (String), `createdAt`, `updatedAt`.
- **Indexes:** `{ sessionId: 1, taskId: 1 }`, `{ idempotencyKey: 1 }` (unique), `{ sha256Checksum: 1 }`, `{ aiAnalysisStatus: 1 }`.

### 3.10 `AssessmentScores`
- **Responsibility:** Criterion-level scores comparing AI advisory suggestions against human assessor final scores.
- **Owner:** Scoring and Evaluation Module.
- **Key Fields:**
  - `_id`, `sessionId` (ObjectId ref `AssessmentSessions`, required), `criterionId` (ObjectId ref `AssessmentCriteria`, required), `maxScore` (Number, required), `aiSuggestedScore` (Number, min 0), `aiConfidence` (Number, 0–1), `aiObservation` (String), `aiSuggestedVivaQuestions` (`[String]`), `assessorScore` (Number, min 0), `assessorObservation` (String), `overrideReason` (String), `scoredBy` (ObjectId ref `Users`), `scoredAt` (Date), `version` (Number, default 1), `createdAt`, `updatedAt`.
- **Indexes:** `{ sessionId: 1, criterionId: 1 }` (unique).
- **Validation:** `aiSuggestedScore <= maxScore` and `assessorScore <= maxScore`; AI fields never overwrite `assessorScore`.

### 3.11 `AssessorReviews`
- **Responsibility:** Authoritative human assessor evaluation decision, aggregate scores, remarks, and certification recommendation.
- **Owner:** Scoring & Assessor Review Module (only assigned `assessor` may submit).
- **Key Fields:**
  - `_id`, `sessionId` (ObjectId ref `AssessmentSessions`, required, unique), `assessorId` (ObjectId ref `Users`, required), `status` (`'draft' | 'submitted'`), `totalAssessorScore` (Number), `totalMaxScore` (Number), `percentageScore` (Number), `recommendation` (`'recommended_for_certification' | 'gap_training_required' | 'not_yet_competent'`), `overallRemarks` (String, required on submit), `evidenceIntegrityConfirmed` (Boolean, required on submit), `reviewVersion` (Number, default 1), `submittedAt` (Date), `createdAt`, `updatedAt`.
- **Indexes:** `{ sessionId: 1 }` (unique), `{ assessorId: 1, status: 1 }`.
- **Invariant:** Once `status === 'submitted'`, record is immutable (except through formal audited admin reopening workflow if ever needed in future phases).

### 3.12 `CompetencyReports`
- **Responsibility:** Final traceable RPL competency profile report generated after `assessor.review.completed`.
- **Owner:** Competency Reporting Module.
- **Key Fields:**
  - `_id`, `sessionId` (ObjectId ref `AssessmentSessions`, required, unique), `workerId` (ObjectId ref `Users`, required), `assessorId` (ObjectId ref `Users`, required), `reviewId` (ObjectId ref `AssessorReviews`, required), `qpSnapshot` (`{ qpCode, version, title, nsqfLevel, verificationStatus }`), `nosBreakdown` (Array of `{ nosCode, nosTitle, score, maxScore, status }`), `skillGaps` (`[String]`), `aiNarrativeSummary` (String), `assessorRecommendation` (String, required), `reportVersion` (Number, default 1), `generatedAt` (Date), `createdAt`.
- **Indexes:** `{ sessionId: 1 }` (unique), `{ workerId: 1, generatedAt: -1 }`.

### 3.13 `AuditLogs` (Append-Only)
- **Responsibility:** Tamper-evident compliance and operational audit log.
- **Owner:** Audit Logging Module (internal write only; `admin` read).
- **Key Fields:**
  - `_id`, `correlationId` (String, required), `actorId` (ObjectId ref `Users`), `actorRole` (String), `action` (String, required, e.g. `'ASSESSOR_REVIEW_SUBMITTED'`), `resourceType` (String, required), `resourceId` (String, required), `outcome` (`'success' | 'failure' | 'conflict'`), `metadata` (Mixed — sanitized, never stores passwords/tokens), `ipAddress` (String), `userAgent` (String), `createdAt` (Date, immutable).
- **Indexes:** `{ createdAt: -1 }`, `{ actorId: 1, createdAt: -1 }`, `{ resourceType: 1, resourceId: 1, createdAt: -1 }`, `{ correlationId: 1 }`.
- **Validation:** Mongoose pre-hooks block `updateOne`, `findOneAndUpdate`, `deleteOne` to enforce append-only semantics.

### 3.14 `Notifications`
- **Responsibility:** User notifications for assessment assignments, AI mapping readiness, evidence flags, and competency reports.
- **Owner:** Notification Module.
- **Key Fields:**
  - `_id`, `recipientId` (ObjectId ref `Users`, required), `type` (String, required), `title` (String, required), `message` (String, required), `resourceRef` (`{ resourceType, resourceId }`), `isRead` (Boolean, default false), `readAt` (Date), `sourceEventId` (String), `createdAt`, `updatedAt`.
- **Indexes:** `{ recipientId: 1, isRead: 1, createdAt: -1 }`, `{ sourceEventId: 1, recipientId: 1 }` (unique, sparse — idempotent notification delivery).
