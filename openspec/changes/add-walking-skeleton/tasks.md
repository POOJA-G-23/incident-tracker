# Tasks

## 1. Service health

- [x] 1.1 Test: readiness returns 200 after a successful Mongo ping and sanitized 503 on failed/rejected ping; liveness remains 200 during a database outage (red)
- [x] 1.2 Test: HTTP startup completes when Mongo is initially unavailable, and shutdown closes the HTTP listener and Mongo connection (red)
- [x] 1.3 Implement managed Mongo connection lifecycle and readiness check; keep `/healthz` independent of Mongo (green). Verify health and lifecycle tests pass
- [x] 1.4 Document `MONGODB_URI`, startup behavior, `/healthz`, `/readyz`, and graceful shutdown in README. Verify the URI matches `.env.example`

## 2. Incident domain and persistence

- [x] 2.1 Test: incident factory defaults to `open`, validates title, severity, priority (`P1`–`P4`), category, and status (red)
- [x] 2.2 Implement incident domain types/rules and `IncidentStore` interface (green). Verify domain tests pass
- [x] 2.3 Test: Mongoose model enforces fields and timestamps; store lists newest first (red)
- [x] 2.4 Implement Mongoose model/store. Verify model and store tests pass

## 3. Incident HTTP API

- [x] 3.1 Test: create, list, retrieve, update, and delete APIs with valid requests (red)
- [x] 3.2 Test: invalid body/query/ID, missing record, and unavailable database produce consistent problem-details responses (red)
- [x] 3.3 Test: search and status/severity/priority filters combine correctly (red)
- [x] 3.4 Implement Zod validation, use cases, and REST routes for all CRUD operations and list filters (green). Verify route tests pass
- [x] 3.5 Add `mongodb-memory-server` integration coverage for persisted create/list/retrieve/update/delete. Verify Mongoose behavior end to end

## 4. Incident dashboard

- [x] 4.1 Test: dashboard shows total and per-status counts, badges, and an empty state (red)
- [x] 4.2 Test: create/edit/view/delete actions update the dashboard and counts (red)
- [x] 4.3 Test: search and status/severity/priority filters show matching incidents (red)
- [x] 4.4 Test: loading and API failures have visible feedback (red)
- [x] 4.5 Implement responsive dashboard, incident forms, detail view, actions, badges, search, filters, and loading/empty/error states using the existing API proxy (green). Verify frontend tests pass

## 5. Documentation and integration check

- [x] 5.1 Update README with implemented features, architecture, setup, API endpoints, limitations, and screenshot guidance
- [ ] 5.2 Run tests, lint, typecheck, coverage, builds, and strict OpenSpec validation; verify all checks pass

## Workflow follow-up

- Explain-back checkpoint with the author, then `openspec archive add-walking-skeleton` after approval
- Next change: `add-login` (register, login, protect incident routes)
