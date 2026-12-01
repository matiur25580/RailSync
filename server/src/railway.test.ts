import {describe,expect,it} from "vitest";
import {isValidOperatingDaySet,isValidRoutePath} from "./routes/railway.js";
describe("RailSync M2 network invariants",()=>{
 it("rejects repeated stations in a route path",()=>{expect(isValidRoutePath(["A","B","C"])).toBe(true);expect(isValidRoutePath(["A","B","A"])).toBe(false);});
 it("accepts a unique weekly operating-day pattern",()=>{expect(isValidOperatingDaySet([0,1,2,3,4,5,6])).toBe(true);expect(isValidOperatingDaySet([1,3,5])).toBe(true);});
 it("rejects empty, duplicate or out-of-range operating days",()=>{expect(isValidOperatingDaySet([])).toBe(false);expect(isValidOperatingDaySet([1,1,3])).toBe(false);expect(isValidOperatingDaySet([0,7])).toBe(false);});
});
