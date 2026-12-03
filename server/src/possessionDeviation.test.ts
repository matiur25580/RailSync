import {describe,it,expect} from "vitest";
import {canTransitionDeviation,validDeviationEvidence,canVerifyDeviation} from "./possessionDeviation.js";
describe("possession deviation corrective action policy",()=>{
 it("allows only supported transitions and requires a reason to reopen",()=>{
  expect(canTransitionDeviation("open","in_progress")).toBe(true);
  expect(canTransitionDeviation("in_progress","verification_pending")).toBe(true);
  expect(canTransitionDeviation("closed","in_progress")).toBe(false);
  expect(canTransitionDeviation("closed","in_progress",true)).toBe(true);
  expect(canTransitionDeviation("open","closed")).toBe(false);
 });
 it("accepts only bounded storage references",()=>{
  expect(validDeviationEvidence(["vault://case/evidence","s3://bucket/path"])).toBe(true);
  expect(validDeviationEvidence([])).toBe(false);
  expect(validDeviationEvidence(["https://example.com/file"])).toBe(false);
  expect(validDeviationEvidence(["s3://bucket/../secret"])).toBe(false);
  expect(validDeviationEvidence(Array(21).fill("vault://a/b"))).toBe(false);
 });
 it("requires an independent verifier",()=>{
  expect(canVerifyDeviation("verification_pending","reporter","owner","reviewer")).toBe(true);
  expect(canVerifyDeviation("verification_pending","reporter","owner","owner")).toBe(false);
  expect(canVerifyDeviation("open","reporter","owner","reviewer")).toBe(false);
 });
});
