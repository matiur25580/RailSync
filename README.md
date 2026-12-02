# RailSync

**Intelligent Railway Operations & Passenger Service Coordination Platform**

RailSync is designed for railway operators, division controllers, station managers and service teams coordinating train services, stations, maintenance and passenger communications.

## M1 foundation
- React + TypeScript + Vite, Express + TypeScript and MongoDB/Mongoose.
- Validated configuration, API security baseline, health endpoint, Docker, CI and documentation.
- Railway operations dashboard shell with illustrative train board data.

## M2 identity and network registry delivered
- npm workspaces monorepo with React 19 + TypeScript + Vite and Express + TypeScript.
- MongoDB/Mongoose connection lifecycle and Zod-validated environment configuration.
- Helmet, restricted CORS, bounded JSON parsing, centralized errors and versioned API health endpoint.
- Responsive railway operations control dashboard and train departure board with clearly illustrative sample data.
- Dockerfiles, Docker Compose, GitHub Actions CI, architecture/security docs and product roadmap.

## M3 timetable and resource coordination
- Dated train service runs with route-ordered station stops and platform conflict checks.
- Crew assignment with tenant member validation and overlap protection.
- Rolling-stock register, run assignment, platform-length validation and maintenance windows.
- Operational metrics for runs, platforms, crew, fleet and maintenance.

## M4 disruption recovery and passenger intelligence
- Tenant-scoped incident desk with severity, triage, recovery and resolution lifecycle.
- Proposed recovery actions with division-controller approval and assigned execution.
- Passenger advisory drafts with approval, manual publication record and withdrawal lifecycle.
- Explainable disruption scorecard for incident severity, resolution time, recovery, advisories and cancelled runs.

## M5 service reliability and M6 fleet maintenance
- Recorded actual arrival observations against dated run stops with signed variance and a +/-5 minute on-time threshold.
- Explainable per-service punctuality summaries that exclude missing observations rather than estimating them.
- Tenant-scoped rolling-stock maintenance work orders with priority targets, controlled lifecycle transitions and append-only event notes.
- No live telemetry, train-control integration, external notification or automated maintenance dispatch.

## Local development
Requirements: Node.js 22+, npm and MongoDB 7+.

1. Copy .env.example to .env.
2. Start MongoDB locally or run docker compose up -d mongo.
3. Run npm install.
4. Run npm run dev.

Client: http://localhost:5174 · API: http://localhost:4100/api/v1 · Health: http://localhost:4100/api/v1/health

## Validation
- npm run typecheck
- npm test
- npm run build

## Product scope and limitations
The M1 dashboard uses illustrative train services, timings, delays and performance figures. It is not connected to live railway data, signalling, ticketing or control systems. Authentication, station/route registries, scheduling, platform allocation, maintenance and incident workflows are staged in later milestones. No deployment is included.

See docs/architecture.md, docs/security.md and docs/roadmap.md.


## M7 — Crew qualification register
- Organization-scoped qualification records linked to active operational members and duty categories (driver, guard, conductor, technician and station supervisor).
- Credential code uniqueness per crew member, issue/expiry validation, evidence-reference metadata and suspend/revoke lifecycle with append-only event notes and audit records.
- Current qualification indicators require active status, an issue date not in the future and an expiry date strictly after the evaluation time.
- Evidence is referenced as metadata only; no document upload or issuer verification is implemented.

## M8 — Crew duty readiness intelligence
- Seven-day assignment lookback and rolling 24-hour duty exposure derived from recorded assigned, confirmed and completed crew assignments.
- Explainable advisory flags for more than 12 recorded duty hours in the rolling 24 hours and less than 10 hours since the latest completed/ended duty.
- Duty-by-duty qualification matrix and per-member readiness view; overlapping intervals are not double-counted.
- These configurable operational indicators are not statutory rest, fatigue, fitness or safety compliance determinations and do not automatically block assignment.
