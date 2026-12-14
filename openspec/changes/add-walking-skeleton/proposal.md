# Proposal

## Why

The scaffold has a health endpoint and a static React page, but no MongoDB path and no way to record an incident. Reviewers need a thin end-to-end slice first: persist one incident and see it in the UI. Login is approved for the product but is a later change so this slice stays demoable and explainable.

## What Changes

- Connect the Express app to MongoDB using `MONGODB_URI` (local default `mongodb://localhost:27017/incident-tracker`).
- Add `GET /readyz` that reports ready only when MongoDB accepts a ping.
- Keep the HTTP service live if MongoDB is unavailable at startup; readiness reports unavailable until MongoDB can be reached.
- Close the HTTP listener and MongoDB connection cleanly on process shutdown.
- Manage incidents with title, description, severity, priority (`P1` through `P4`), optional category, status, and timestamps.
- Provide create, list, retrieve, update, and delete APIs with search and status, severity, and priority filters.
- Replace the placeholder React page with a dashboard showing status counts, searchable/filterable incidents, and create, view, edit, and delete actions.
- Show loading, empty, and error states in the UI.
- Keep `GET /healthz` as liveness without a database check.

## Capabilities

### New Capabilities

- `service-health`: process liveness and MongoDB readiness probes
- `incident-records`: create and list incident records with the approved fields

### Modified Capabilities

- None (no main specs exist yet)

## Impact

- Server: managed Mongo connection, liveness/readiness routes, validated Mongoose incident model, REST routes and filters under `/api/incidents`
- Client: incident dashboard, counts, badges, forms, search, filters, and API error/loading/empty feedback
- Tests: MongoDB-backed CRUD/filter/validation integration tests and React interaction/component tests
- Ops: still local Mongo for demo; no Docker in this change
- GitHub target later: [POOJA-G-23](https://github.com/POOJA-G-23/)

## Out of scope

- Login, register, JWT, and route protection (next change: `add-login`)
- Authentication, notifications, and multi-tenancy
- Pagination, comments, attachments, and real-time updates
- Docker Compose, Playwright e2e, public GitHub push
