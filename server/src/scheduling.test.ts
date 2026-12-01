import { describe, expect, it } from "vitest";
import { canTransitionRun, hasNoOverlap, hasValidInterval, isValidStopSequence } from "./scheduling.js";
describe("RailSync M3 timetable invariants", () => {
  it("requires the complete route station sequence in exact order", () => {
    expect(isValidStopSequence(["A","B","C"],["A","B","C"])).toBe(true);
    expect(isValidStopSequence(["A","B","C"],["A","C"])).toBe(false);
    expect(isValidStopSequence(["A","B","C"],["A","C","B"])).toBe(false);
  });
  it("detects half-open interval overlaps and allows adjacent allocations", () => {
    const existing=[{startsAt:new Date("2026-12-01T10:00:00Z"),endsAt:new Date("2026-12-01T10:15:00Z")}];
    expect(hasNoOverlap(existing,{startsAt:new Date("2026-12-01T10:15:00Z"),endsAt:new Date("2026-12-01T10:30:00Z")})).toBe(true);
    expect(hasNoOverlap(existing,{startsAt:new Date("2026-12-01T10:10:00Z"),endsAt:new Date("2026-12-01T10:20:00Z")})).toBe(false);
    expect(hasValidInterval(new Date("2026-12-01T10:00:00Z"),new Date("2026-12-01T10:00:00Z"))).toBe(false);
  });
  it("guards run status transitions and terminal states", () => {
    expect(canTransitionRun("planned","confirmed")).toBe(true);
    expect(canTransitionRun("boarding","departed")).toBe(true);
    expect(canTransitionRun("planned","departed")).toBe(false);
    expect(canTransitionRun("arrived","cancelled")).toBe(false);
  });
});
