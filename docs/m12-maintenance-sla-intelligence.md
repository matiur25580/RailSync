# M12 — Maintenance SLA intelligence

## Purpose
Expose deterministic operational deadline states for recorded rolling-stock maintenance work orders.

## Rules
- The work-order `targetAt` is the recorded deadline; the report does not invent or rewrite deadlines.
- Priority response targets remain Critical 4h, High 24h, Normal 72h and Low 120h (as defined by the existing M6 service).
- Active work is overdue at or after its target time.
- Active work is at risk when the remaining time is within the smaller of two hours or 20% of the priority target.
- Completed and cancelled work retain their terminal classifications regardless of deadline.
- Missing/invalid deadlines are untracked.

## API
`GET /api/v1/maintenance/sla-summary` returns a tenant-scoped summary. Optional filters: `status` and `priority`.

## Boundaries
This is a read-only operational indicator based on recorded work-order fields. It does not change work-order status, dispatch staff, issue alerts, assert safety certification or represent statutory/regulatory compliance.
