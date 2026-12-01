# RailSync M4 — Disruption recovery and passenger intelligence

## Incident desk
- Report incidents against at least one tenant-owned train run, route or station.
- Categories: infrastructure, rolling stock, weather, crew, operational and security. Severity: low, moderate, high and critical.
- Lifecycle: open → triaged → recovery in progress → resolved → closed. Resolution and closure require a note; closing is restricted to owner/admin/division controller.

## Recovery actions
- Create a proposed recovery action against an open incident, optionally assigning an active organization member and due time.
- Action types include service cancellation/reinstatement, platform change, crew reassignment, fleet replacement, route review and station response.
- Lifecycle: proposed → approved/rejected; approved → in progress → completed. Approval/rejection is restricted to owner/admin/division controller. Assigned members can execute approved actions; completion requires a note.
- Recovery records coordinate work but do not directly modify train signalling, timetables or rolling-stock state.

## Passenger advisories
- Draft an advisory with language, channel, message and one or more affected runs/stations; incident association is optional.
- Lifecycle: draft → approved → published; drafts and approved advisories can be withdrawn, as can published records.
- Approval and publication are restricted to owner/admin/division controller. Published is a manually recorded workflow state; this application does not send SMS, update station displays, push mobile notifications or publish to a public website.

## Explainable metrics
`GET /api/v1/disruption/metrics` returns incident totals, open/critical counts, average recorded resolution minutes, incidents by status/severity, recovery actions by status, advisories by status/channel and cancelled/total run counts.
- Average resolution is the arithmetic mean of `resolvedAt - createdAt` for incidents with a recorded resolution timestamp.
- Critical incidents are critical-severity incidents not resolved or closed.
- Cancelled runs are workflow records only. No delay, punctuality, passenger impact or service reliability metric is inferred without actual telemetry.

## API outline
| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/incidents` | List/report operational incidents |
| PATCH | `/incidents/:id/status` | Triage, recover, resolve or close |
| GET | `/recovery-actions` | List recovery work |
| POST | `/incidents/:id/recovery-actions` | Propose an incident recovery action |
| PATCH | `/recovery-actions/:id/status` | Approve, reject, execute or complete recovery |
| GET/POST | `/passenger-advisories` | List/create passenger advisory drafts |
| PATCH | `/passenger-advisories/:id/status` | Approve, mark published or withdraw |
| GET | `/disruption/metrics` | Explainable disruption scorecard |

All records are tenant-scoped and audited. No external messaging, signalling, live telemetry or dispatch integration is implemented.
