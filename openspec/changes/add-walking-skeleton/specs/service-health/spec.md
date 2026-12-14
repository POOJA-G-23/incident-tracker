# Spec Delta

## Purpose

Expose liveness and readiness so operators and tests can tell a live process from a process that can reach MongoDB.

## ADDED Requirements

### Requirement: Liveness probe
The system SHALL respond to `GET /healthz` with HTTP 200 and a JSON body `{ "status": "ok" }` without checking MongoDB.

#### Scenario: Process is running
- **GIVEN** the HTTP server is listening
- **WHEN** a client requests `GET /healthz`
- **THEN** the response status is 200 and the body is `{ "status": "ok" }`

### Requirement: Readiness probe
The system SHALL respond to `GET /readyz` with HTTP 200 and `{ "status": "ready" }` only when MongoDB accepts a ping. If MongoDB is unreachable, it SHALL respond 503 with a problem-details JSON body and MUST NOT include a stack trace.

#### Scenario: MongoDB is reachable
- **GIVEN** MongoDB accepts a ping
- **WHEN** a client requests `GET /readyz`
- **THEN** the response status is 200 and the body is `{ "status": "ready" }`

#### Scenario: MongoDB is unreachable
- **GIVEN** MongoDB does not accept a ping
- **WHEN** a client requests `GET /readyz`
- **THEN** the response status is 503
- **AND** the body includes a `title` or `detail` string and no stack trace

### Requirement: Startup during database outage
The system SHALL start its HTTP listener even when MongoDB is unavailable. Until MongoDB accepts a ping, `GET /readyz` SHALL respond 503 and `GET /healthz` SHALL continue to respond 200.

#### Scenario: MongoDB is unavailable when the service starts
- **GIVEN** MongoDB is unreachable during service startup
- **WHEN** the HTTP server begins listening
- **THEN** startup completes and `GET /healthz` responds 200
- **AND** `GET /readyz` responds 503 without exposing driver details or a stack trace

### Requirement: Graceful shutdown
The system SHALL stop accepting HTTP requests and close its MongoDB connection when it receives a termination signal.

#### Scenario: Service receives a termination signal
- **GIVEN** the HTTP server and MongoDB connection are active
- **WHEN** the service receives `SIGTERM` or `SIGINT`
- **THEN** it closes the HTTP listener and MongoDB connection before exiting
