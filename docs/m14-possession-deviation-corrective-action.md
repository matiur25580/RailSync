# M14 — Possession Deviation & Corrective Action Review

## Outcome
Add a tenant-scoped, auditable workflow for recording deviations discovered during or after an infrastructure possession execution, assigning corrective actions, and independently verifying their resolution. This is an administrative evidence and follow-up register; it does not assess or certify railway safety.

## Scope
- Record a deviation against an existing possession execution in the authenticated organization.
- Capture a tenant-unique reference, category, severity, observed time, summary, detailed description, reporter, accountable action owner, due date, and corrective action plan.
- Support controlled lifecycle transitions: open → in progress → submitted for verification → closed; verification may return an item to in progress with a documented reason.
- Require a meaningful resolution summary and bounded evidence references before verification.
- Require a verifier distinct from both reporter and action owner; persist verification decision, rationale, actor and timestamp.
- Preserve original deviation details and append-only lifecycle events; use conditional updates to prevent conflicting transitions.
- Provide tenant-scoped, paginated/filterable APIs and a React workspace for reporting, assignment, progress updates and independent verification.
- Add policy/API tests for transition rules, segregation of duties, evidence validation, tenant isolation and concurrent verification.
- Document API contracts, operational limitations and follow-on roadmap.

## Data and authorization rules
- Organization scope is derived exclusively from the authenticated user record; clients cannot choose an organization.
- Possession execution, reporter, action owner and verifier must resolve within that organization.
- Only authorized operations roles may create or assign deviation actions; action owners may submit progress/resolution; independent authorized reviewers may verify.
- References and evidence identifiers are metadata only. No file upload, external storage credentials, or arbitrary URLs are accepted.
- Closed records are immutable except for an explicit reopen transition with rationale and a new append-only event.

## Acceptance criteria
1. A deviation cannot be created against an execution outside the caller's organization.
2. Action owner must be an active user in the same organization.
3. Invalid lifecycle transitions and missing rationale/resolution evidence are rejected.
4. Reporter and action owner cannot verify their own corrective action.
5. Verification uses status/version compare-and-set; concurrent decisions cannot overwrite each other.
6. Lists are bounded, tenant-scoped, paginated and filterable.
7. Frontend exposes the complete authorized workflow and reports API errors clearly.
8. Typecheck, lint, unit tests and production build pass on the exact feature commit.

## Explicit boundaries
M14 does not provide signalling/interlocking control, train movement authority, operational dispatch, live telemetry, automatic possession release, safety-case management, regulatory compliance certification or a determination that a worksite is safe. Railway operators remain responsible for their approved operating rules and competent-person decisions.
