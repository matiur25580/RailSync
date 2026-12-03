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

See `docs/architecture.md`, `docs/security.md`, `docs/roadmap.md` and `docs/m9-m10-infrastructure-possession-impact.md`.

## Operational limitations
Possession and timetable impact workflows are administrative planning aids. They do not grant track authority, change live station/platform state, dispatch trains, recalculate schedules, provide signalling separation or certify railway safety. Impact results depend on the completeness and accuracy of recorded timetable stops. No live railway integrations or deployment are included.
