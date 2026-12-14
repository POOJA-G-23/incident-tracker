# Design

## Context

See `proposal.md` for why. The server is an Express app factory with MongoDB lifecycle/readiness and Zod environment config. Incident persistence and UI are the next slice. Vite proxies `/api` to port 4000. Layers stay domain, application, infrastructure, interface.

Login is approved for the product and is not designed here.

## Goals / Non-Goals

**Goals:**

- Keep business rules in the domain/application layers and persistence behind an `IncidentStore` interface
- Validate HTTP bodies and query filters with Zod; return consistent problem-details errors
- Test the API against Mongoose using `mongodb-memory-server`, without requiring developer-installed MongoDB
- Provide full incident CRUD, search, and status/severity/priority filtering
- Keep the dashboard as one responsive page with summary counts, a list, forms, and useful request states

**Non-Goals:**

- Authentication, notifications, multi-tenancy
- OpenAPI file in this change (add when CRUD is complete)
- Pagination, comments, attachments, real-time updates, Docker

## Decisions

1. **Repository interface over calling Mongoose from routes.** Routes stay thin. Alternative: Mongoose in the controller. Rejected: harder to test and explain.

2. **Default status `open` in domain, not the client.** Statuses are `open`, `in-progress`, and `resolved`. The client may update status through validated edits.

3. **`mongodb-memory-server` for HTTP integration tests.** Alternative: require local Mongo in CI. Rejected: CI would be flaky for reviewers. Alternative: fake store only. Rejected: would not prove Mongoose mapping.

4. **`GET /readyz` pings Mongo; `GET /healthz` does not.** Start listening before attempting the database connection, retry failed startup connections, and close both resources on `SIGINT`/`SIGTERM`. Alternative: one endpoint and fail startup when Mongo is down. Rejected: liveness should remain observable while readiness reports the database outage.

5. **Problem-details-shaped JSON** (`type`, `title`, `status`, `detail`) without RFC 9457 content-type if that fights Express defaults. Alternative: ad-hoc `{ error: string }`. Rejected: the scaffold already calls for a consistent error body.

6. **Incident `id` is a string** (Mongo ObjectId hex). JSON never exposes `_id` only.
7. **Priority is `P1` through `P4`, with P1 most urgent.** Severity stays low/medium/high; category is optional text. Search and filters can be applied to the incident collection without introducing a separate search service.

## Risks / Trade-offs

- [mongodb-memory-server slow or blocked on Windows] → pin a known version; if CI cannot download binaries, fall back to fake store plus one documented manual Mongo check
- [MongoDB remains unavailable] → keep the HTTP process live, report readiness as unavailable, retry the connection, and log connection failures without exposing them in HTTP responses
- [Public create/list until login] → accepted for this slice; next change `add-login` protects `/api/incidents`
- [No pagination] → fine for demo data; document as a limitation later

## Migration Plan

- Set `MONGODB_URI` (default local) and run `make run`. MongoDB may start later; the server retries and becomes ready after a successful ping.
- Send `SIGINT` or `SIGTERM` for graceful HTTP and MongoDB shutdown.
- Rollback: revert the change branch; no stored schema migrations.

## Open Questions

None that block this change. Login design belongs in `add-login`.
