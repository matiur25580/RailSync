# RailSync M5/M6 — Service reliability and fleet maintenance intelligence

## M5 — Recorded service reliability
- Record an actual arrival timestamp against a tenant-owned dated run stop.
- Each observation stores the scheduled and actual timestamps, signed variance in minutes, service, service date, station, stop sequence and recording member.
- Duplicate observations for the same run stop are rejected by a tenant/run/stop unique index.
- Reliability summary groups recorded observations by service. The on-time tolerance is +/-5 minutes; values above +5 are delayed and below -5 are early.
- The summary reports observation count, on-time/delayed/early counts, on-time percentage and average positive delay minutes.
- Missing observations are excluded. The platform does not estimate missing times or claim to ingest live telemetry.

## M6 — Rolling-stock maintenance work orders
- Create tenant-scoped work orders linked to non-retired rolling-stock assets.
- Categories: inspection, brakes, traction, electrical, body, safety and other.
- Priority response targets: critical 4h, high 24h, normal 72h and low 120h. Targets are guidance metadata, not an automated dispatch or notification service.
- Lifecycle: planned -> in progress -> completed; planned/in-progress work can be cancelled. Terminal states cannot be reopened.
- Every lifecycle transition appends an event note with actor and timestamp. Audit records are also written.
- Work orders coordinate maintenance administration; they do not directly change train availability, signalling or safety certification.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/runs/:id/observations` | Record actual arrival at a scheduled stop |
| GET | `/reliability/summary` | Explainable recorded-arrival reliability summary |
| GET/POST | `/maintenance/work-orders` | List/create rolling-stock work orders |
| PATCH | `/maintenance/work-orders/:id/status` | Progress or close a work order |

All operational references are checked against the authenticated organization. No public timetable feed, live GPS/telemetry, maintenance parts inventory, contractor integration or external notification is included.
