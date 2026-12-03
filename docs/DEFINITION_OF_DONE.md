# Definition of Done (DoD) — KaushalSetu AI

**Project:** KaushalSetu AI  
**Version:** 1.0 (Day 1 Baseline)  
**Date:** 2026-12-03

---

## 1. Universal Task & Pull Request Definition of Done

A feature, module, or documentation task is **Done** only when all applicable criteria pass:

1. **Scope & Acceptance Criteria:** Every acceptance criterion in the linked GitHub Issue is verified and checked off.
2. **Code Quality:** Follows `docs/ENGINEERING_STANDARDS.md` (modular, shallow nesting, no duplicated logic, docstrings/comments on non-obvious intent).
3. **Architecture Alignment:** Respects service boundaries (Express.js owns business logic/MongoDB; FastAPI owns AI/ML only; Redis ephemeral only; Kafka async events only).
4. **Security & Privacy:**
   - No `.env`, credentials, or private keys committed.
   - RBAC and resource ownership enforced on every API route.
   - Inputs validated via schema validators; file uploads checked for MIME, magic bytes, and size.
   - Audit log emitted for state-changing security/assessment actions.
5. **AI & Human-in-the-Loop Safety:**
   - AI outputs flagged `advisoryOnly: true`.
   - Zero fabricated NSQF codes/criteria; zero autonomous certification.
6. **Offline-First Integrity:**
   - Offline mutations carry `idempotencyKey` and `baseVersion`.
   - Server enforces `409 Conflict` when an `AssessorReview` is already submitted.
7. **Automated Testing & Validation:**
   - Relevant unit/integration tests pass after the final edit without skipped or relaxed assertions.
   - Documentation/Mermaid syntax validated on doc PRs.
8. **Continuous Documentation & GitHub Hygiene:**
   - `README.md` updated to reflect actual implemented state (planned vs. implemented clearly marked).
   - Meaningful Conventional Commits pushed to feature branch; PR opened and reviewed against `develop`; linked GitHub issue updated/closed only after validation.

---

## 2. Iterative Waterfall Phase Gate Criteria

| Phase Gate | Exit Criteria |
|---|---|
| **Gate 1 (End of Day 2)** | All Day 1 specs complete & cross-consistent; Docker Compose services boot cleanly; health checks & CI pipeline green on `develop`. |
| **Gate 2 (End of Day 7)** | All 14 Express.js domain modules implemented, tested, and documented; RBAC, audit logging, and offline sync conflict guard verified. |
| **Gate 3 (End of Day 12)** | FastAPI AI endpoints & Kafka consumer groups + DLQ verified end-to-end; guardrail tests confirm zero NSQF fabrication. |
| **Gate 4 (End of Day 17)** | Worker, Assessor, and Admin React PWA portals functional; offline IndexedDB queueing and background sync conflict recovery tested. |
| **Gate 5 (End of Day 20)** | Prometheus & all 5 Grafana dashboards active; security audit & full regression tests pass; `develop` merged to `main`. |
