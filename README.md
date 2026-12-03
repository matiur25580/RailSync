# RailSync

**Intelligent Railway Operations & Passenger Service Coordination Platform**

RailSync is designed for railway operators, division controllers, station managers and service teams coordinating train services, stations, maintenance and passenger communications.

## Delivered milestones
- **M1/M2:** TypeScript MERN foundation, identity, organization scope, station/route/service registry and operations dashboard.
- **M3:** dated train runs, route-ordered stops, platform reservations, crew and rolling-stock assignments, maintenance windows.
- **M4:** incident lifecycle, recovery actions, passenger advisory workflow and disruption metrics.
- **M5/M6:** recorded arrival reliability and rolling-stock maintenance work orders.
- **M7/M8:** crew qualification register and explainable duty readiness indicators.
- **M9:** tenant-scoped infrastructure possession register with controlled approval, lifecycle history and audit.
- **M10:** timetable overlap analysis for approved/active possessions and recorded run stops.
- **M11:** completed-possession reinstatement closeout with mandatory checks, evidence references and independent review.
- **M12:** rolling-stock maintenance SLA classification and tenant-scoped operational summaries.
- **M13:** approved-possession execution records, worksite handback checklist and independent review.
- **M14:** tenant-scoped timetable change proposals, deterministic resource-conflict evaluation and independent approval before schedule revision.

## Local development
Requirements: Node.js 22+, npm and MongoDB 7+.
1. Copy `.env.example` to `.env`.
2. Start MongoDB locally or run `docker compose up -d mongo`.
3. Run `npm install`.
4. Run `npm run dev`.

Client: http://localhost:5174 · API: http://localhost:4100/api/v1 · Health: http://localhost:4100/api/v1/health

## Validation
- `npm run typecheck`
- `npm test`
- `npm run build`

See `docs/architecture.md`, `docs/security.md`, `docs/roadmap.md`, `docs/m9-m10-infrastructure-possession-impact.md`, `docs/m13-possession-execution-implementation.md` and `docs/m14-timetable-change-control-implementation.md`.

## Operational limitations
Possession and timetable impact workflows are administrative planning aids. They do not grant track authority, change live station/platform state, dispatch trains, recalculate schedules, provide signalling separation or certify railway safety. Impact results depend on the completeness and accuracy of recorded timetable stops. No live railway integrations or deployment are included.


---

## Product brief and intended users
RailSync serves railway operators, division controllers, station managers, timetable planners, rolling-stock teams, crew managers, incident coordinators and passenger-service teams. It organizes train runs, station/route data, platform and asset planning, disruptions, maintenance, crew qualification and infrastructure possession records.

## Enterprise capability map
- Tenant-scoped station, route and train-service registry.
- Dated train runs, route-ordered stops, platform reservations and resource assignment.
- Incident recovery workflows and reviewed passenger advisory records.
- Arrival reliability reporting and rolling-stock maintenance work orders.
- Crew qualification and explainable duty-readiness screening.
- Infrastructure possession approval, timetable overlap analysis, execution handback and closeout governance.
- Timetable change control with immutable before/after snapshots and approval-time conflict revalidation.

## Architecture and quality
React/TypeScript/Vite, Express/TypeScript and MongoDB/Mongoose with validated API boundaries and tenant-aware access control. Preserve role-gated approval, route-order integrity, lifecycle history and audit events. Run typecheck, tests and build scripts; verify CI independently.

## Railway safety and operational boundaries
RailSync is an administrative planning aid. Possession records do not grant track authority; impact analysis does not provide signalling separation, train dispatch, live platform state or certified safety assurance. Timetable impact depends on completeness of recorded stops. Crew readiness indicators are not a substitute for statutory qualification checks or competent operational authorization. No live railway control-system integration is implied.

## Illustrative dashboard gallery
These 12 vertically arranged panels are **illustrative mockups** using fictional train services and operational data. They are not production captures, live timetable feeds or railway-control interfaces.

![RailSync twelve illustrative dashboard screens](docs/assets/dashboard-gallery.svg)

1. **Rail operations overview** — Service status, active incidents and division workload.
2. **Station and route registry** — Stations, routes, route order and service metadata.
3. **Timetable and train-run board** — Dated runs, stops and scheduled movement overview.
4. **Platform and rolling-stock assignment** — Platform reservations, vehicle assignments and conflicts.
5. **Rail incident command** — Incident severity, recovery actions and accountable owners.
6. **Passenger advisory workspace** — Reviewed passenger updates and disruption communications.
7. **Arrival reliability intelligence** — Recorded arrival performance and delay indicators.
8. **Rolling-stock maintenance** — Maintenance work orders and asset availability.
9. **Crew qualification register** — Crew competency records, expiry and evidence references.
10. **Duty readiness assessment** — Explainable qualification and duty readiness screening.
11. **Infrastructure possession planning** — Possession requests, approvals and lifecycle history.
12. **Timetable impact analysis** — Recorded-stop overlap analysis for approved/active possessions.

## Roadmap and production readiness
Existing milestone documentation remains authoritative. Future candidates include verified timetable/rolling-stock data adapters, notification delivery, stronger concurrency guarantees, accessibility, observability, resilience testing and independent railway safety/security assessment. These are not claimed as delivered.
