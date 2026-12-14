# Incident Tracker

[![CI](https://github.com/POOJA-G-23/incident-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/POOJA-G-23/incident-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A MERN incident management application for tracking, monitoring, and resolving operational issues.

## Features

- Create, view, edit, and delete incident records.
- Track incident severity (Low, Medium, High).
- Assign priorities from P1 to P4.
- Manage incident categories and statuses (Open, In Progress, Resolved).
- Search incidents by title, description, or category.
- Filter incidents by status, severity, and priority.
- View dashboard statistics for total, open, in-progress, and resolved incidents.
- Display loading, empty, and error feedback when interacting with the API.
- Validate API requests and handle database availability.

## Technologies Used

**Frontend**

- React 19
- TypeScript
- Vite
- CSS

**Backend**

- Node.js
- Express 5
- TypeScript
- Mongoose
- Zod

**Database**

- MongoDB

**Testing and Development**

- Vitest
- React Testing Library
- Supertest
- OpenSpec
- Code0
- Git and GitHub

## Quick Start

### Prerequisites

- Node.js 22
- MongoDB
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/POOJA-G-23/incident-tracker.git
cd incident-tracker
```

Install dependencies:

```bash
npm install
```

Configure environment variables:

```bash
cp .env.example .env
```

Update `MONGODB_URI` in `.env` if required.

The default MongoDB connection string is:

```text
mongodb://localhost:27017/incident-tracker
```

### Run the Application

Start the backend in one terminal:

```bash
npm run dev --workspace server
```

Start the frontend in another terminal:

```bash
npm run dev --workspace client
```

The application will be available at:

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000

Vite proxies `/api` requests to the backend API.

## Architecture

The application follows a client-server architecture.

- The React and Vite frontend provides the incident management dashboard and user interactions.
- The Express backend exposes REST API endpoints.
- MongoDB stores incident records.
- Mongoose manages database models and operations.
- Zod validates API input and response data.

Server responsibilities are separated into domain types, application store contracts, infrastructure adapters, and HTTP interface routes.

The application includes MongoDB connection management, startup retry handling, health checks, readiness checks, and graceful shutdown.

Authentication, notifications, pagination, and real-time updates are not included.

## Incident API

All incident routes use the `/api/incidents` base path.

Incident records contain a required title, description, severity, and priority. Category is optional, and status defaults to `open`.

| Method | Endpoint             | Purpose                      |
| ------ | -------------------- | ---------------------------- |
| POST   | `/api/incidents`     | Create an incident           |
| GET    | `/api/incidents`     | List incidents, newest first |
| GET    | `/api/incidents/:id` | Retrieve one incident        |
| PATCH  | `/api/incidents/:id` | Partially update an incident |
| DELETE | `/api/incidents/:id` | Delete an incident           |

### Search and Filtering

The list endpoint supports the following optional query parameters:

- `search`
- `status`
- `severity`
- `priority`

Example:

```text
/api/incidents?search=checkout&status=in-progress&severity=high&priority=P1
```

### Health Checks

| Endpoint       | Purpose                                          |
| -------------- | ------------------------------------------------ |
| `GET /healthz` | Checks process liveness without checking MongoDB |
| `GET /readyz`  | Checks MongoDB readiness                         |

The readiness endpoint returns `503` until MongoDB is reachable.

The API uses consistent error responses:

- `400` – Invalid input
- `404` – Incident not found
- `503` – Storage unavailable

Error responses do not expose stack traces.

## Health Checks and MongoDB

The server connects to MongoDB using the `MONGODB_URI` environment variable.

- Retries the database connection if MongoDB is unavailable during startup.
- Provides separate liveness and readiness endpoints.
- Stops accepting requests during shutdown.
- Closes the MongoDB connection on `SIGINT` or `SIGTERM`.

The HTTP server can start when MongoDB is unavailable, but incident operations remain unavailable until the database connection is established.

## Screenshots

### Incident Dashboard

![Incident Tracker Dashboard](screenshots/dashboard.png)

The dashboard provides an overview of incident statistics and records. Users can search, filter, and manage incidents from a single interface.

### New Incident Form

![New Incident Form](screenshots/new-incident.png)

The form allows users to create incidents by entering details such as title, description, severity, priority, category, and status.

## Development Workflow

The project followed a specification-driven and test-driven development workflow using OpenSpec and Code0.

### AI-Assisted Development with Code0

Code0 was used as an AI development assistant for planning, implementation, and testing. The work was organized into two approved tasks with the following five development activities.

**1. MongoDB Lifecycle and Readiness**

- Implemented MongoDB connection management, startup retry handling, health and readiness probes, and graceful shutdown.

**2. Specification and Implementation Planning**

- Reviewed and updated the incident management specification.
- Prepared the implementation plan before starting the MVP work.

**3. Test-Driven Development**

- Added failing backend tests for incident CRUD operations and filtering.
- Added failing React dashboard tests to guide frontend implementation.

**4. Backend Incident Management**

- Implemented the MongoDB incident model and validated CRUD operations.
- Added backend filtering functionality.

**5. Frontend, Documentation, and Verification**

- Developed the React incident dashboard and incident forms.
- Added search, filters, and dashboard statistics.
- Updated documentation and completed final checks.

### Verification and Testing

The implementation was verified through manual testing and automated checks.

- Tested incident creation, viewing, editing, and deletion.
- Verified incident status updates.
- Tested dashboard statistics, search, and filters.
- Backend and frontend automated tests: **33 tests passed**.
- TypeScript type checks passed.
- Frontend and backend production builds passed.
- Code formatting checks passed.
- Coverage checks passed.
- OpenSpec validation passed.
- Dependency audit reported zero vulnerabilities.

AI-assisted implementation was reviewed through application testing, automated tests, and build verification before being committed and pushed to GitHub.

## Future Improvements

- User authentication and role-based access control.
- Incident assignment and ownership.
- Email and notification integration.
- Pagination for large incident lists.
- Real-time incident updates.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
