# Spec Delta

## Purpose

Manage validated incident records in MongoDB through a REST API and a responsive React dashboard.

## ADDED Requirements

### Requirement: Incident record fields and validation
Each incident SHALL contain a non-empty title, description, severity (`low`, `medium`, `high`), priority (`P1`, `P2`, `P3`, `P4`), optional category, status (`open`, `in-progress`, `resolved`), and creation/update timestamps. New incidents SHALL default to status `open`. The API SHALL reject invalid field values with HTTP 400 problem-details JSON and SHALL NOT expose stack traces.

#### Scenario: New incident defaults
- **GIVEN** a valid incident without an explicit status
- **WHEN** the incident is created
- **THEN** it is stored with status `open` and creation/update timestamps

#### Scenario: Invalid incident fields
- **GIVEN** a request with an empty title or unsupported severity, priority, or status
- **WHEN** a client creates or updates an incident
- **THEN** the API returns HTTP 400 problem-details JSON without a stack trace
- **AND** invalid data is not persisted

### Requirement: Incident CRUD API
The system SHALL expose `POST /api/incidents`, `GET /api/incidents`, `GET /api/incidents/:id`, `PATCH /api/incidents/:id`, and `DELETE /api/incidents/:id`. Records SHALL be persisted in MongoDB and responses SHALL use a stable string `id` rather than exposing MongoDB `_id`.

#### Scenario: Create and retrieve an incident
- **GIVEN** a valid incident request
- **WHEN** a client creates it and then retrieves its returned ID
- **THEN** creation returns HTTP 201 and retrieval returns HTTP 200 with the saved incident

#### Scenario: List incidents
- **GIVEN** zero or more stored incidents
- **WHEN** a client requests `GET /api/incidents`
- **THEN** the API returns HTTP 200 with a JSON array, newest first

#### Scenario: Update an incident
- **GIVEN** an existing incident and a valid partial update
- **WHEN** a client sends `PATCH /api/incidents/:id`
- **THEN** the API returns HTTP 200 with the updated incident and updated timestamp

#### Scenario: Delete an incident
- **GIVEN** an existing incident
- **WHEN** a client sends `DELETE /api/incidents/:id`
- **THEN** the record is removed and the API returns HTTP 204

#### Scenario: Invalid or missing incident identifier
- **GIVEN** a malformed ID or an ID that does not exist
- **WHEN** a client retrieves, updates, or deletes the incident
- **THEN** the API returns a consistent 400 or 404 problem-details response without a stack trace

#### Scenario: Database unavailable
- **GIVEN** MongoDB is unreachable
- **WHEN** a client requests an incident operation
- **THEN** the API returns HTTP 503 problem-details JSON without a stack trace

### Requirement: Incident search and filters
`GET /api/incidents` SHALL accept optional `search`, `status`, `severity`, and `priority` query parameters. Search SHALL match title, description, or category; supplied filters SHALL combine conjunctively. Invalid filter values SHALL return HTTP 400.

#### Scenario: Search and filter incidents
- **GIVEN** incidents with different text, statuses, severities, and priorities
- **WHEN** a client supplies search text and one or more valid filters
- **THEN** only records matching every supplied criterion are returned

#### Scenario: Invalid filter
- **GIVEN** an unsupported status, severity, or priority query value
- **WHEN** a client requests the incident list
- **THEN** the API returns HTTP 400 problem-details JSON

### Requirement: Incident dashboard
The React application SHALL display total, open, in-progress, and resolved incident counts, along with incidents showing severity, priority, and status badges. It SHALL provide search and status/severity/priority filters, create/edit forms, viewing and deleting actions, and loading, empty, and error states. Successful changes SHALL update the visible list and counts.

#### Scenario: Dashboard summary and list
- **GIVEN** incidents are returned by the API
- **WHEN** the user opens the dashboard
- **THEN** it displays the total and per-status counts and each incident's severity, priority, and status

#### Scenario: Search and filter from dashboard
- **GIVEN** incidents with differing fields
- **WHEN** the user enters search text or selects filters
- **THEN** only matching incidents are displayed while summary counts continue to represent all incidents

#### Scenario: Create, edit, view, or delete
- **GIVEN** the user creates, edits, views, or deletes an incident
- **WHEN** the corresponding API request succeeds
- **THEN** the dashboard reflects the saved data and updated counts

#### Scenario: Loading, empty, and error responses
- **GIVEN** the incident request is loading, returns an empty list, or fails
- **WHEN** the dashboard renders the result
- **THEN** it shows an appropriate loading indicator, empty-state message, or actionable error without an uncaught exception
