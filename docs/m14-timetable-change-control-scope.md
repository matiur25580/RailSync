# M14 — Timetable Change Control & Publication Readiness

## Outcome
Introduce a tenant-scoped, auditable change-control workflow for proposed edits to scheduled train runs. A proposal captures the current run revision, requested timetable changes and an immutable before/after snapshot. Authorized reviewers assess operational conflicts and decide whether the proposal is approved or requires revision. Approval updates only the planned/confirmed schedule record; it does not publish a public timetable or dispatch a train.

## Scope
- Create change proposals only for non-terminal planned or confirmed train runs.
- Capture a bounded, validated set of changed schedule fields: departure/arrival instants and route-ordered stop times/platform assignments.
- Preserve immutable original run revision and proposed schedule snapshots, requester, reason and evidence-reference metadata.
- Re-evaluate proposed stop/platform allocations against tenant-scoped platform reservations, other planned/confirmed runs, maintenance windows and active possession windows using deterministic conflict rules.
- Return explainable conflict findings (resource, interval, related run/possession, severity) and record the evaluation timestamp/version.
- Require independent reviewer approval or revision-required decision with rationale; requester cannot review own proposal.
- Approval uses optimistic concurrency against the run revision and revalidates conflicts immediately before applying the schedule.
- Append proposal events and audit records; prevent edits to submitted proposals and repeated decisions.
- Provide tenant-scoped list/detail/create/decision APIs, React workspace, policy tests and operator documentation.

## Acceptance criteria
- Organization scope always comes from the authenticated session; client-supplied organization identifiers are ignored.
- Only owner, admin or division controller may approve; permitted scheduling roles may submit.
- A proposal must reference an existing run in the same tenant and must not alter service, route, station sequence or terminal/cancelled state.
- Every stop remains in the route's exact configured order; timestamps are valid and within the run interval; platform numbers exist and are available.
- Conflict evaluation is deterministic and does not silently treat missing operational data as conflict-free.
- No schedule mutation occurs until independent approval succeeds and the source run revision still matches.
- Every decision and schedule application is append-only auditable and concurrency-safe.
- Tests cover interval conflicts, stop order, stale revisions, segregation of duties, tenant isolation and terminal-state rejection.

## Boundaries
This is an internal timetable change governance aid. It does not publish passenger-facing timetables, send notifications, dispatch trains, control signalling/interlocking, guarantee real-time resource availability or certify railway safety. Operational conflict checks depend on recorded data completeness and are not an authorization to operate.
