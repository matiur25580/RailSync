import { describe, expect, it } from "vitest";
import { classifyMaintenanceSla, summarizeMaintenanceSla } from "./maintenanceSlaIntelligence.js";

const now = new Date("2026-12-03T10:00:00.000Z");
describe("maintenance SLA intelligence", () => {
  it("classifies overdue, at-risk and on-track work orders at boundaries", () => {
    const base = { priority: "critical" as const, status: "in_progress" as const };
    expect(classifyMaintenanceSla({ ...base, targetAt: new Date("2026-12-03T09:59:59Z") }, now).state).toBe("overdue");
    expect(classifyMaintenanceSla({ ...base, targetAt: new Date("2026-12-03T10:30:00Z") }, now).state).toBe("at_risk");
    expect(classifyMaintenanceSla({ ...base, targetAt: new Date("2026-12-03T11:00:01Z") }, now).state).toBe("on_track");
  });

  it("does not classify completed or cancelled orders as overdue", () => {
    const targetAt = new Date("2026-12-03T08:00:00Z");
    expect(classifyMaintenanceSla({ priority: "high", status: "completed", targetAt }, now).state).toBe("completed");
    expect(classifyMaintenanceSla({ priority: "low", status: "cancelled", targetAt }, now).state).toBe("cancelled");
  });

  it("returns untracked when a deadline is absent", () => {
    expect(classifyMaintenanceSla({ priority: "normal", status: "planned" }, now).state).toBe("untracked");
  });

  it("summarizes states without mutating work orders", () => {
    const result = summarizeMaintenanceSla([
      { priority: "critical", status: "in_progress", targetAt: new Date("2026-12-03T09:00:00Z") },
      { priority: "low", status: "completed", targetAt: new Date("2026-12-03T09:00:00Z") },
      { priority: "normal", status: "planned", targetAt: new Date("2026-12-03T11:00:00Z") }
    ], now);
    expect(result).toEqual({ total: 3, overdue: 1, atRisk: 1, onTrack: 0, completed: 1, cancelled: 0, untracked: 0 });
  });
});
