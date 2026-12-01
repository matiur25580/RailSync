import { describe, expect, it } from "vitest";
import { canTransitionAdvisory, canTransitionIncident, canTransitionRecovery, summarizeDisruption } from "./disruption.js";
describe("disruption incident lifecycle", () => {
  it("requires triage and recovery before resolution", () => {
    expect(canTransitionIncident("open","triaged")).toBe(true);
    expect(canTransitionIncident("triaged","recovery_in_progress")).toBe(true);
    expect(canTransitionIncident("recovery_in_progress","resolved")).toBe(true);
    expect(canTransitionIncident("open","closed")).toBe(false);
    expect(canTransitionIncident("closed","open")).toBe(false);
  });
});
describe("recovery action lifecycle", () => {
  it("requires approval before execution and completion", () => {
    expect(canTransitionRecovery("proposed","approved")).toBe(true);
    expect(canTransitionRecovery("approved","in_progress")).toBe(true);
    expect(canTransitionRecovery("in_progress","completed")).toBe(true);
    expect(canTransitionRecovery("proposed","completed")).toBe(false);
    expect(canTransitionRecovery("rejected","approved")).toBe(false);
  });
});
describe("passenger advisory lifecycle", () => {
  it("requires approval before publication and supports withdrawal", () => {
    expect(canTransitionAdvisory("draft","approved")).toBe(true);
    expect(canTransitionAdvisory("approved","published")).toBe(true);
    expect(canTransitionAdvisory("draft","published")).toBe(false);
    expect(canTransitionAdvisory("published","withdrawn")).toBe(true);
  });
});
describe("disruption analytics", () => {
  it("calculates open risk and average resolution duration with explicit counts", () => {
    const now=new Date("2026-12-01T12:00:00Z");
    const summary=summarizeDisruption({
      incidents:[
        {status:"open",severity:"critical",createdAt:new Date("2026-12-01T08:00:00Z")},
        {status:"resolved",severity:"high",createdAt:new Date("2026-12-01T08:00:00Z"),resolvedAt:now}
      ],
      actions:[{status:"approved"},{status:"completed"}],
      advisories:[{status:"published",channel:"station_display"},{status:"draft",channel:"web"}],
      runs:[{status:"cancelled"},{status:"arrived"}]
    });
    expect(summary).toMatchObject({totalIncidents:2,openIncidents:1,criticalIncidents:1,averageResolutionMinutes:240,cancelledRuns:1,totalRuns:2});
    expect(summary.advisoriesByChannel).toMatchObject({station_display:1,web:1});
  });
  it("returns null when no resolved incident has a resolution timestamp", () => {
    const summary=summarizeDisruption({incidents:[{status:"open",severity:"low",createdAt:new Date()}],actions:[],advisories:[],runs:[]});
    expect(summary.averageResolutionMinutes).toBeNull();
  });
});
