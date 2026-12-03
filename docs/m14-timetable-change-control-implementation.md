# M14 implementation — Timetable Change Control & Publication Readiness

## API
- `GET /api/v1/timetable/change-proposals?page=1&limit=25&status=submitted` — tenant-scoped proposal queue.
- `POST /api/v1/runs/:id/change-proposals` — submit proposed departure/arrival, route-ordered stop times/platforms, reason and bounded evidence references.
- `PATCH /api/v1/timetable/change-proposals/:id/decision` — independent `approved` or `revision_required` decision with rationale.

## Review and safeguards
- Organization scope and actor identity are derived from the authenticated user record; clients cannot select a tenant, requester or reviewer.
- Only planned/confirmed runs can be changed; service, route and station order are immutable in a proposal.
- Source run revision and immutable before/after snapshots are stored at submission.
- Deterministic evaluation checks stop chronology, origin-local service operating day, active station/platform state, reserved platform overlap, approved/active possession overlap, assigned crew coverage/conflicts and rolling-stock maintenance/assignment conflicts.
- Approval re-evaluates the proposal and rejects stale run revisions; the run update uses a compare-and-set revision guard.
- Platform reservations are refreshed after applying an approved change; crew and rolling-stock assignment windows are aligned to the revised run window.
- Requesters cannot review their own proposals. Reviewer rationale, proposal events and audit records are persisted.
- Policy unit tests cover run intervals, stop timeline order, terminal platform buffers and reviewer separation.

## Operational notes and limitations
The API updates the internal planned/confirmed run record only. It does not publish passenger-facing timetables, send passenger notifications, dispatch trains, authorize track access, operate signalling/interlocking or certify railway safety. Conflict evaluation depends on the completeness of recorded resource, crew, maintenance and possession data. High-concurrency production dispatch still requires transactional reservation controls, database-backed integration tests, operational data integrations and independent railway safety/security review.

## Verification
Run `npm run typecheck`, `npm test`, `npm run lint` and `npm run build` from the repository root. CI results must be checked against the exact feature-branch head before considering this milestone validated.
