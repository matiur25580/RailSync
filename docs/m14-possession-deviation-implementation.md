# M14 implementation — Possession deviation & corrective action review

## API
- `GET /api/v1/infrastructure/deviations/context` — bounded same-organization execution records and active members for workspace selectors.
- `GET /api/v1/infrastructure/deviations?page=1&limit=25&status=open&severity=high&category=worksite_condition` — tenant-scoped paginated queue with optional supported filters.
- `POST /api/v1/infrastructure/deviations` — creates a deviation against an existing possession execution and assigns an active organization member.
- `PATCH /api/v1/infrastructure/deviations/:id/status` — starts corrective work or submits a resolution and evidence references for independent verification.
- `PATCH /api/v1/infrastructure/deviations/:id/verify` — independent reviewer closes the item or returns it for rework.

## Controls
- Organization ID comes only from the authenticated active user record.
- Execution and action owner are resolved within that organization; client-supplied tenant IDs are not accepted.
- Tenant-unique deviation references, bounded lists and supported status/category/severity filters.
- Immutable source facts and append-only lifecycle events; status changes use status/version compare-and-set.
- Corrective action must include a resolution summary and at least one bounded `vault://`, `s3://` or `gs://` evidence reference before verification.
- Verifier must differ from both reporter and action owner; only authorized operations roles can verify.
- Closed records can only be reopened with a documented rationale, producing a new event.
- Evidence values are references only; no upload or storage credentials are handled.

## UI
The M14 workspace supports execution selection, deviation reporting, severity/category classification, same-organization action-owner assignment, due dates, action plans, progress updates, evidence-backed resolution and independent verification.

## Verification
Policy tests cover allowed transitions, reopening rationale, evidence-reference validation and reviewer separation. Run repository CI for typecheck, lint, tests and production builds against the exact feature head before considering the milestone validated.

## Boundaries
This is an administrative corrective-action register. It does not grant track authority, control signalling/interlocking, dispatch trains, assess operational safety, certify compliance or replace railway operator procedures and competent-person decisions.
