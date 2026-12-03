# M13 — Possession Execution & Worksite Handover Evidence

## Outcome
Extend approved infrastructure possessions with an auditable execution log and explicit worksite handback evidence, without controlling railway infrastructure.

## Acceptance criteria
- Create execution records only for approved possessions within authorized station/time windows.
- Record accountable possession lead, work-party references, actual start/end timestamps, and milestone observations.
- Capture worksite-clearance checklist outcomes and safe evidence-reference metadata.
- Require independent authorized handback review with accepted/rework-required decision and rationale.
- Prevent acceptance when required checklist items are incomplete or execution falls outside the approved window without a separately recorded exception.
- Preserve immutable execution snapshots and append-only actor events; guard concurrent review.
- Add tenant-scoped bounded APIs, possession detail UI, and tests for window validation, reviewer separation, lifecycle, and tenant isolation.

## Boundaries
No signalling, interlocking, track circuit, train movement authority, safety-critical control, or automatic possession grant/release.