# RailSync M3 — Timetable and resource coordination

## Dated train runs and stops
- A run is created from an active/scheduled train service and its active route.
- Every configured route station must appear exactly once in the run stop list, in route order. The first stop departure and final stop arrival must match the run window; intermediate stops require both arrival and departure instants.
- The origin station's IANA timezone determines the local service date and weekly operating-day validation.
- Times are stored as absolute instants. The client submits browser-local datetime values converted to ISO; operators must verify station-local timetable times before use.

## Platform reservations
- Every stop selects an available platform at an active tenant station.
- Intermediate platform occupancy spans arrival to departure. A terminal stop with only departure or arrival receives a five-minute buffer before/after the event time.
- Overlapping reservations for the same station/platform are rejected. Cancelling a run releases its reservations.

## Crew
- Active organization members can be assigned a duty (driver, guard, conductor, technician or station supervisor) within the run window.
- Overlapping assigned/confirmed shifts for a member are rejected across runs. Assigned crew can confirm/complete their own duty; managers can administer lifecycle transitions.

## Rolling stock and maintenance
- Fleet assets have unique tenant asset codes, class, capacity and physical length.
- A run can receive one fleet assignment. Assignments are rejected when they overlap another run or maintenance window, or when the asset is longer than a reserved platform.
- Maintenance windows are rejected when they overlap assigned runs or other scheduled/in-progress maintenance.

## API outline
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/operational-members` | Active tenant members for crew selection |
| GET/POST | `/runs` | List/schedule dated train runs |
| PATCH | `/runs/:id/status` | Confirm, board, depart, arrive or cancel a run |
| GET | `/runs/:id/resources` | Read platform, crew and rolling-stock manifest |
| POST | `/runs/:id/crew` | Assign a crew duty |
| PATCH | `/crew-assignments/:id/status` | Confirm, complete or cancel a crew duty |
| GET/POST | `/rolling-stock` | Read/register fleet assets |
| POST | `/runs/:id/rolling-stock` | Assign an asset to a run |
| GET/POST | `/rolling-stock/:id/maintenance-windows` | Read/schedule maintenance |
| PATCH | `/maintenance-windows/:id/status` | Progress or cancel maintenance |
| GET | `/operations/metrics` | Operational coordination metrics |

All operations are tenant-scoped and audited. Conflict checks run before writes; high-concurrency production dispatch requires serialized/transactional reservation controls and railway safety review. This milestone does not operate signalling, dispatch live trains, provide safety certification, integrate ticketing or ingest telemetry.
