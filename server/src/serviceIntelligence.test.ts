import {describe,it,expect} from "vitest";
import {canTransitionWorkOrder,delayMinutes,maintenanceSlaHours,summarizeReliability} from "./serviceIntelligence.js";
describe("service reliability intelligence",()=>{
 it("calculates signed arrival variance in whole minutes",()=>{expect(delayMinutes({scheduledAt:new Date("2026-01-01T10:00:00Z"),actualAt:new Date("2026-01-01T10:07:30Z")})).toBe(8);});
 it("classifies a five minute tolerance as on time",()=>{expect(summarizeReliability([{serviceId:"123",varianceMinutes:5},{serviceId:"123",varianceMinutes:6},{serviceId:"123",varianceMinutes:-7}])[0]).toMatchObject({observations:3,onTime:1,delayed:1,early:1,onTimePercent:33.3});});
 it("keeps service groups independent",()=>{expect(summarizeReliability([{serviceId:"A",varianceMinutes:10},{serviceId:"B",varianceMinutes:0}])).toHaveLength(2);});
});
describe("maintenance work orders",()=>{
 it("allows only explicit forward lifecycle transitions",()=>{expect(canTransitionWorkOrder("planned","in_progress")).toBe(true);expect(canTransitionWorkOrder("completed","in_progress")).toBe(false);expect(canTransitionWorkOrder("cancelled","completed")).toBe(false);});
 it("defines priority response targets",()=>{expect(maintenanceSlaHours("critical")).toBe(4);expect(maintenanceSlaHours("low")).toBe(120);});
});
