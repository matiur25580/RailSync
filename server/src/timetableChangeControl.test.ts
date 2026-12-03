import { describe, expect, it } from "vitest";
import { canDecideTimetableChange, platformWindow, validStopTimeline, validTimetableChangeWindow } from "./timetableChangeControl.js";
const start = new Date("2026-12-04T08:00:00.000Z"), end = new Date("2026-12-04T10:00:00.000Z");
describe("M14 timetable change-control policies", () => {
  it("requires a positive finite run window", () => {
    expect(validTimetableChangeWindow(start, end)).toBe(true);
    expect(validTimetableChangeWindow(end, start)).toBe(false);
  });
  it("preserves route stop chronology and endpoint instants", () => {
    const stops = [{stationId:"A",sequence:1,platformNumber:1,departureAt:start},{stationId:"B",sequence:2,platformNumber:2,arrivalAt:new Date("2026-12-04T08:55:00Z"),departureAt:new Date("2026-12-04T09:05:00Z")},{stationId:"C",sequence:3,platformNumber:1,arrivalAt:end}];
    expect(validStopTimeline(stops,start,end)).toBe(true);
    expect(validStopTimeline([stops[0]!,stops[2]!,stops[1]!],start,end)).toBe(false);
    expect(validStopTimeline(stops,new Date("2026-12-04T07:00:00Z"),end)).toBe(false);
  });
  it("derives the same five-minute terminal platform buffers as run scheduling", () => {
    const first=platformWindow({stationId:"A",sequence:1,platformNumber:1,departureAt:start},0,1,start,end);
    const last=platformWindow({stationId:"B",sequence:2,platformNumber:2,arrivalAt:end},1,1,start,end);
    expect(first?.startsAt.toISOString()).toBe("2026-12-04T07:55:00.000Z");
    expect(last?.endsAt.toISOString()).toBe("2026-12-04T10:05:00.000Z");
  });
  it("requires an independent reviewer and a submitted proposal", () => {
    expect(canDecideTimetableChange("submitted","approved","requester","reviewer")).toBe(true);
    expect(canDecideTimetableChange("submitted","approved","same","same")).toBe(false);
    expect(canDecideTimetableChange("approved","revision_required","a","b")).toBe(false);
  });
});
