# M13 implementation — Possession execution and worksite handback

## API and workflow
- `GET /api/v1/infrastructure/executions?page=1&limit=25&status=submitted` — bounded tenant execution queue.
- `POST /api/v1/infrastructure/possessions/:id/executions` — record execution for an approved possession, including actual start/end, lead, work-party references, milestone observations, handback checks and evidence references.
- `PATCH /api/v1/infrastructure/executions/:id/decision` — independent accepted/rework-required handback decision with rationale.

## Safeguards
- Possession, lead and reviewer are resolved within the authenticated organization; organization IDs are never accepted from clients.
- Execution must fit the approved possession window or include a documented exception, restricted to owner/admin/division controller.
- Milestone timestamps must fall inside the recorded actual execution window.
- Every required handback checklist item must pass with a meaningful note.
- The execution snapshot is immutable; decisions use status/version compare-and-set.
- Submitters cannot review their own execution; append-only event and audit records capture submission and decision.
- Evidence references accept bounded vault/S3/GCS-style identifiers only.

## Boundaries
This workflow records execution evidence. It does not operate signalling/interlocking, track circuits, train movement authority, grant/release possessions or certify operational safety.

## Verification
Pure policy tests cover approved-window exceptions, checklist completeness and independent review. Full CI and database-backed API integration tests are required before merge.
