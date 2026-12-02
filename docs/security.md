# Security baseline

- Helmet applies baseline HTTP security headers.
- CORS is restricted to the configured client origin.
- JSON request bodies are capped at 1 MB.
- Environment variables are validated at startup; secrets must not be committed.
- MongoDB connection errors prevent API startup.
- API errors return generic messages and do not expose stack traces to clients.

## Before production
Implement authenticated identity, division/tenant-scoped authorization, RBAC, rate limits, structured redacted logs, request correlation, secret rotation, TLS, backup/restore validation, security testing and incident response. M1 has no authenticated operational APIs or live train-control integration.

## M3 operational controls
- Timetable runs, platform reservations, crew assignments, fleet assets and maintenance windows are scoped to the authenticated organization.
- Every run's stop sequence must exactly match the active route topology. Station, platform, crew member and rolling-stock references are resolved within the tenant.
- Platform, crew, rolling-stock and maintenance conflicts are checked before allocation. For high-concurrency production dispatch, use transactional/serialized reservation writes and independent safety review; this application is not a signalling or dispatch control system.
- No live train telemetry, signalling, ticketing, safety certification or passenger alert integration is implemented.

## M4 disruption controls
- Incident, recovery action and advisory records are scoped to the authenticated organization. Linked runs, routes, stations and assignees are validated within that tenant.
- Only owner/admin/division-controller roles approve or reject recovery plans and approve/publish passenger advisories. Assigned members can execute approved recovery actions.
- Advisory publication is a workflow state only. No SMS, station display, mobile app or web distribution is sent by this application.
- Analytics use stored incident timestamps, workflow states and run records. Cancelled runs are counted, but delays, punctuality, passenger impact and service reliability are not inferred without telemetry.


## M7 crew qualification controls
- Qualification records are scoped to the authenticated user's organization and linked only to active members in that organization.
- Credential codes are unique per organization and crew member. Status changes are restricted to active → suspended/revoked and append an event note plus organization-scoped audit event.
- Evidence references are metadata strings only. The platform does not upload, validate or independently verify certificates or issuing authorities.

## M8 crew duty readiness controls
- Readiness queries use only the authenticated organization's active members, qualification records and crew assignments.
- Duty exposure is calculated from recorded assignments, clips intervals to a rolling 24-hour window and avoids double-counting overlapping time.
- Thresholds (>12 hours in 24h and <10 hours since latest ended duty) are explicit planning advisories, not legal or statutory rules. Incomplete or inaccurate assignment data can make the indicators incomplete; they do not replace railway safety procedures or professional review.
