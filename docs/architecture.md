# Architecture

RailSync is a TypeScript monorepo with a React/Vite operations client and an Express API. The API is versioned under /api/v1; MongoDB persistence is accessed through Mongoose.

## Runtime boundaries
- Client: React 19 + TypeScript + Vite, development port 5174.
- API: Express 4 + TypeScript, port 4100.
- Persistence: MongoDB 7 via Mongoose 8.
- Configuration: Zod validation at process startup.

## Planned operational domains
1. Railway identity, divisions, stations and role permissions.
2. Train services, routes, timetables, station stops and platform allocation.
3. Crew/rolling-stock assignment and maintenance windows.
4. Disruption incidents, service recovery and passenger notifications.
5. Operational KPIs, timetable adherence and division-level reporting.

M1 dashboard figures and train board rows are illustrative sample data, not live railway information.
