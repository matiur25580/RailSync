# RailSync M2 — Identity and railway network registry

## Delivered
- Organization registration and sign-in with per-user salted scrypt password hashes and expiring HMAC-signed access tokens.
- Active-user lookup and role resolution from persisted identity on every protected request; tenant scope is server-derived.
- Roles: owner, admin, division controller, station manager and analyst.
- Tenant-scoped station master with division, city/state, timezone and platform metadata/status.
- Tenant-scoped route topology with origin, destination and optional via stations; all referenced stations must be active and belong to the current organization.
- Tenant-scoped train service catalogue with service number, route, category, departure/arrival clock times and weekly operating days.
- Dashboard metrics and append-only audit events for organization, station, route and service creation.
- Authenticated React console for station, route and train-service master data.

## API outline
- POST /api/v1/auth/register · POST /api/v1/auth/login · GET /api/v1/auth/me
- GET/POST /api/v1/stations
- GET/POST /api/v1/routes
- GET/POST /api/v1/services
- GET /api/v1/dashboard · GET /api/v1/audit (owner/admin)

## Security and boundaries
Tenant IDs come from the signed-in user's persisted organization membership, never request payloads. Passwords use scrypt with random per-user salts. Access tokens expire after eight hours; configure a unique high-entropy JWT_SECRET before shared environments. This milestone is master-data coordination only: it does not dispatch trains, control signalling, allocate live platforms, validate safety clearances, integrate ticketing, ingest live train telemetry or send passenger alerts. Multi-organization membership, invitations, refresh-token rotation, MFA and password recovery remain future work.

## Validation
CI runs TypeScript checks, tests and production builds on Node.js 22.
