# RailSync M11 — Infrastructure possession reinstatement closeout

## Purpose
Record evidence that a completed planned station possession has been cleared and handed back for the railway operator's independent review. This is a governance record, not a track-authority or safety certification.

## Workflow
- A tenant-scoped closeout may be submitted only against an existing possession in `completed` state.
- One closeout per possession is enforced by a unique organization/possession index.
- Submission requires a work summary and four passing, note-backed checks: worksite cleared, materials removed, station assets inspected, and operational handover recorded.
- Evidence is stored as references only (`vault://`, `s3://`, `gs://`); bytes are not uploaded, downloaded or served.
- A different organization member independently accepts or requests rework. The submitter cannot decide their own closeout.
- Decisions use a conditional update from `submitted`; competing decisions cannot overwrite one another. Events and organization audit records are appended.
- List endpoint supports status filtering and bounded pagination.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/infrastructure/closeouts?status=submitted&page=1&limit=25` | List closeouts |
| POST | `/api/v1/infrastructure/possessions/:id/closeouts` | Submit completed possession for review |
| PATCH | `/api/v1/infrastructure/closeouts/:id/decision` | Independently accept or request rework |

## Required request fields
`workSummary`, four `checks` entries with `key`, `passed`, `note`, and optional `evidenceReferences`.

## Boundaries
Acceptance records an internal handover review only. It does not grant track access, change station/platform availability, authorize train movements, certify engineering work, perform signalling checks, notify external parties, or replace railway operating rules and competent-person sign-off.
