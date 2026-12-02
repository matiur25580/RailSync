# RailSync M9/M10 — Infrastructure possessions and timetable impact intelligence

## M9 — Infrastructure possession register
- Create organization-scoped planned infrastructure work windows with a human reference, title, description, affected stations and ISO start/end timestamps.
- Validate all station references against the authenticated organization; closed stations cannot be selected.
- Enforce unique possession references per organization and positive time windows.
- Controlled lifecycle: proposed → approved → active → completed; proposed may also be rejected or cancelled, and approved/active work may be cancelled.
- Approval/rejection is restricted to owner, admin and division-controller roles. Every transition appends an actor/time/note event and organization audit record.
- This is an administrative planning register; it does not reserve track access or change station/platform availability.

## M10 — Timetable possession impact intelligence
- Compare approved/active possession windows with recorded dated train-run stops at the affected stations.
- Report each overlapping run/station/stop, the overlap interval, possession reference, service number and service date.
- Summarize conflict count, unique affected runs, services and stations, grouped by possession.
- Date range is validated and capped at 93 days. Proposed/rejected/cancelled/completed possessions are excluded.
- Analysis uses recorded stop arrival/departure timestamps and does not estimate passenger impact, recalculate schedules or auto-cancel/re-route services.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/infrastructure/possessions` | List/create possession records |
| PATCH | `/infrastructure/possessions/:id/status` | Review and progress lifecycle |
| GET | `/infrastructure/impact?from=ISO&to=ISO` | Explainable timetable overlap analysis |

## Security and limitations
- Organization identity comes only from the authenticated account, never a client-supplied organization ID.
- Station links, records and analytics are tenant-scoped.
- This workflow is not a signalling, track-authority, dispatch or safety-control system. Human railway authority and approved operating procedures remain mandatory.
- No GIS track-segment model, engineering work permit, contractor integration, live train telemetry or automatic passenger notification is included.
