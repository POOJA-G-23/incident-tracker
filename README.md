# Incident tracker

[![CI](https://github.com/POOJA-G-23/incident-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/POOJA-G-23/incident-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A MERN incident management app for tracking and resolving operational issues.

## Features

- Create, view, edit, and delete incident records.
- Track severity (low, medium, high), priority (P1–P4), category, and status (open, in progress, resolved).
- Search by title, description, or category; filter by status, severity, and priority.
- Review global total, open, in-progress, and resolved counts on the dashboard.
- See loading, empty, and error feedback when using the API.

## Quick start

```bash
nvm use
make setup
cp .env.example .env
make run
```

Requires Node 22 and MongoDB. Configure `MONGODB_URI` in `.env` (defaults to
`mongodb://localhost:27017/incident-tracker`). The HTTP server starts if MongoDB is unavailable,
but incident operations remain unavailable until the database can be reached.

`make run` starts the API at `http://localhost:4000` and the Vite dashboard at
`http://localhost:5173`. Vite proxies `/api` requests to the API server.

## Architecture

The React/Vite client calls the Express API, which persists incident records in MongoDB through
Mongoose. Server responsibilities are separated into domain types, application store contracts,
infrastructure adapters, and HTTP interface routes. Zod validates API input and responses use
problem-details-shaped JSON for errors. Authentication, notifications, pagination, and real-time
updates are not included.

## Incident API

All incident routes use the `/api/incidents` base path. Records contain a required title,
description, severity, and P1–P4 priority; category is optional. Status defaults to `open`.

| Method   | Endpoint             | Purpose                      |
| -------- | -------------------- | ---------------------------- |
| `POST`   | `/api/incidents`     | Create an incident           |
| `GET`    | `/api/incidents`     | List incidents, newest first |
| `GET`    | `/api/incidents/:id` | Retrieve one incident        |
| `PATCH`  | `/api/incidents/:id` | Partially update an incident |
| `DELETE` | `/api/incidents/:id` | Delete an incident           |

The list endpoint accepts optional `search`, `status`, `severity`, and `priority` query
parameters. For example:

```text
/api/incidents?search=checkout&status=in-progress&severity=high&priority=P1
```

`GET /healthz` reports process liveness and does not check MongoDB. `GET /readyz` pings MongoDB
and returns `503` until it is reachable. Invalid input returns `400`, missing records return
`404`, and unavailable storage returns `503`, using a consistent error response without stack
traces.

## Health checks and MongoDB

The server connects using `MONGODB_URI` and retries if MongoDB is unavailable at startup.

On `SIGINT` or `SIGTERM`, the server stops accepting requests and closes the MongoDB connection.

## Screenshots

To add screenshots, capture the dashboard at desktop and mobile widths after starting the
application with representative incidents. Save approved images under `docs/screenshots/` and
link them here with brief alt text.

## Development workflow

Spec-driven (OpenSpec in `openspec/`) and test-driven. See `CLAUDE.md` and `docs/`.
