# Engineering Standards — KaushalSetu AI

**Project:** KaushalSetu AI  
**Version:** 1.0 (Day 1 Baseline)  
**Date:** 2026-12-03

---

## 1. Coding Conventions

### 1.1 JavaScript / Node.js (Express.js Backend & React Frontend)
- **ES Modules Only:** Backend uses `"type": "module"` with explicit `.js` relative import extensions where required by Node.js ESM.
- **Modern ES6+:** Prefer `const` over `let`, avoid `var`, use `async/await` with centralized `asyncHandler`, destructuring, and optional chaining.
- **Formatting & Linting:** ESLint + Prettier enforced in CI (`2`-space indentation, single quotes, semicolons, trailing commas).
- **Modularity:** Small, single-responsibility functions; shallow nesting with early returns; zero duplicated business logic across modules.
- **React Practices:** Functional components with hooks, TanStack Query for server state, IndexedDB helpers isolated under `src/offline/`.

### 1.2 Python (FastAPI AI Microservice)
- **Style:** PEP 8 formatted via `ruff` / `black`, `4`-space indentation, strict Python type annotations on all functions and Pydantic v2 schemas.
- **Boundary Discipline:** FastAPI handles AI/ML and evidence intelligence exclusively; never duplicate Express.js CRUD, JWT auth, or certification logic in Python.
- **Provider Abstraction:** All LLM calls route through `LLMProvider` interfaces with deterministic fallback providers for tests and offline environments.

---

## 2. Naming Conventions

| Artifact | Convention | Example |
|---|---|---|
| Git branches | `<type>/day-<n>-<short-slug>` | `feature/day-1-architecture`, `fix/sync-conflict-guard` |
| Backend files | `camelCase.<layer>.js` | `qualificationPack.service.js`, `evidence.controller.js` |
| React components | `PascalCase.jsx` | `EvidenceUploader.jsx`, `AssessorRubricCard.jsx` |
| Python modules | `snake_case.py` | `nsqf_mapping.py`, `evidence_intelligence.py` |
| MongoDB collections | `PascalCase` plural (documented) / Mongoose model `PascalCase` | `AssessmentSessions`, `AuditLogs` |
| Kafka topics | `domain.entity.action` (lowercase dot-separated) | `evidence.uploaded`, `assessor.review.completed` |
| Environment vars | `SCREAMING_SNAKE_CASE` | `JWT_ACCESS_SECRET`, `KAFKA_BROKERS` |

---

## 3. Git Branching Strategy

```text
main (protected release branch — never commit directly)
  └── develop (integration branch for validated features)
        ├── feature/<scope>
        ├── fix/<scope>
        └── docs/<scope>
```

- Every change starts on a branch created from `develop`.
- Feature branches merge into `develop` via Pull Requests after validation and review.
- `develop` merges into `main` at Iterative Waterfall phase gates after full regression verification.

---

## 4. Commit Message Format (Conventional Commits)

Format: `<type>(<optional-scope>): <imperative summary>`

Allowed types:
- `feat:` New user-facing or internal capability
- `fix:` Bug fix
- `docs:` Documentation updates (`SRS.md`, `README.md`, architecture)
- `refactor:` Code restructuring without behavior change
- `test:` Adding or updating unit/integration/e2e tests
- `chore:` Tooling, dependencies, `.gitignore`, `.env.example`
- `ci:` GitHub Actions workflows, Docker/Compose CI updates

Commits must be small, atomic, and free of secrets or build artifacts.

---

## 5. Testing Standards

- **Backend (Express.js):** Unit tests for services, RBAC guards, validation schemas, and sync conflict logic; integration tests against test MongoDB/Redis instances; mock Kafka/FastAPI clients where isolated.
- **AI Service (FastAPI):** `pytest` unit tests for Pydantic validation, deterministic rule filters, embedding similarity scoring, and non-fabrication guardrails using `MockDeterministicProvider`.
- **Frontend (React PWA):** Component tests (Vitest + React Testing Library) for role portals, offline queue persistence, and conflict UI banners.
- **Minimum Gate:** All tests must pass in CI before merging any PR into `develop`.

---

## 6. Pull Request Requirements & Code Review Checklist

Every Pull Request must include:
- Clear title, summary of changes, and linked GitHub Issue (`Closes #N` or `Addresses #N`).
- Testing & validation evidence actually executed.
- `README.md` update (or explicit note explaining why no README change is required).
- Acceptance criteria checklist from the linked issue.

### Reviewer Checklist
- [ ] Single-responsibility modules; no duplicated logic or unnecessary abstractions.
- [ ] RBAC and ownership checks verified on new endpoints.
- [ ] Zero hardcoded secrets, tokens, or `.env` files.
- [ ] Offline idempotency and assessor-decision lock preserved.
- [ ] AI outputs strictly advisory and grounded in stored Qualification Pack criteria.
- [ ] Errors handled consistently with standard JSON error envelope and correlation IDs.
- [ ] Prometheus metrics / structured logs added for new critical flows.

---

## 7. Documentation & Security Standards

- **Continuous Documentation:** Root `README.md` and `docs/*` must reflect actual implemented state—never claim planned items are built.
- **Secrets Hygiene:** Store local secrets only in untracked `.env` files; maintain `.env.example` with safe placeholders.
- **Upload Safety:** Validate size, extension, MIME, and magic bytes; never serve raw uploads publicly without authorization.
- **Least Privilege:** Internal Express-to-FastAPI endpoints require `X-Internal-Service-Token`; MongoDB/Redis/Kafka reside on internal Docker networks.
