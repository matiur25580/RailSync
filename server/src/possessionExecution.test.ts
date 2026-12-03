import { describe, expect, it } from "vitest";
import { completeHandbackChecklist, requiredHandbackChecks, validExecutionWindow, canReviewExecution } from "./possessionExecution.js";
const checks = requiredHandbackChecks.map((key) => ({ key, passed: true, note: "Checked and recorded" }));
describe("possession execution and handback", () => {
  const start = new Date("2026-12-03T08:00:00.000Z"), end = new Date("2026-12-03T18:00:00.000Z");
  it("accepts execution inside the approved window and requires a reason outside it", () => {
    expect(validExecutionWindow(start, end, new Date("2026-12-03T09:00:00Z"), new Date("2026-12-03T17:00:00Z"))).toBe(true);
    expect(validExecutionWindow(start, end, new Date("2026-12-03T07:00:00Z"), end)).toBe(false);
    expect(validExecutionWindow(start, end, new Date("2026-12-03T07:00:00Z"), end, "Approved by controller due to access delay")).toBe(true);
    expect(validExecutionWindow(start, end, end, new Date("2026-12-03T08:00:00Z"))).toBe(false);
  });
  it("requires all handback checks to pass with notes", () => {
    expect(completeHandbackChecklist(checks)).toBe(true);
    expect(completeHandbackChecklist(checks.slice(1))).toBe(false);
    expect(completeHandbackChecklist(checks.map((x, i) => i === 0 ? { ...x, passed: false } : x))).toBe(false);
  });
  it("requires independent review of a submitted execution", () => {
    expect(canReviewExecution("operator-1", "lead-1", "reviewer-1", "submitted", "accepted")).toBe(true);
    expect(canReviewExecution("operator-1", "lead-1", "lead-1", "submitted", "accepted")).toBe(false);
    expect(canReviewExecution("operator-1", "lead-1", "operator-1", "submitted", "accepted")).toBe(false);
    expect(canReviewExecution("operator-1", "lead-1", "reviewer-1", "accepted", "rework_required")).toBe(false);
  });
});
