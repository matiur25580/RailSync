# Security baseline

- Helmet applies baseline HTTP security headers.
- CORS is restricted to the configured client origin.
- JSON request bodies are capped at 1 MB.
- Environment variables are validated at startup; secrets must not be committed.
- MongoDB connection errors prevent API startup.
- API errors return generic messages and do not expose stack traces to clients.

## M3 operational controls
- Timetable runs, platform reservations, crew assignments, fleet assets and maintenance windows are scoped to the authenticated organization.
- Every run's stop sequence must exactly match the active route topology. Station, platform, crew member and rolling-stock references are resolved within the tenant.
- Platform, crew, rolling-stock and maintenance conflicts are checked before allocation. High-concurrency dispatch needs transactional/serialized reservation writes and independent safety review.
- No live train telemetry, signalling, ticketing, safety certification or passenger alert integration is implemented.

## M4 disruption controls
- Incident, recovery action and advisory records are scoped to the authenticated organization. Linked runs, routes, stations and assignees are validated within that tenant.
- Only owner/admin/division-controller roles approve or reject recovery plans and approve/publish passenger advisories.
- Advisory publication is a workflow state only; no external distribution is sent.
- Analytics use stored incident timestamps, workflow states and run records; passenger impact is not inferred without telemetry.

## M7/M8 crew controls
- Qualification records are scoped to the authenticated organization and linked only to active members in that organization.
- Credential codes are unique per crew member. Status changes append event notes and audit records.
- Evidence references are metadata only; issuer verification is not performed.
- Duty exposure uses recorded assignments, avoids overlap double-counting and provides planning advisories only, not statutory or safety certification.

## M9/M10 infrastructure controls
- Possession records and all linked stations are scoped to the authenticated organization. Client-supplied organization identifiers are ignored.
- Approval/rejection requires owner, admin or division-controller role; lifecycle changes append actor/time/note events and organization audit records.
- Impact analysis includes approved/active possessions only and compares their time windows with recorded station stop times.
- Results are planning advisories, not track authority, dispatch instructions, signalling conflict detection or safety certification.
