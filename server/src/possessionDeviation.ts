export const deviationCategories = ["schedule_deviation","worksite_condition","resource_shortfall","evidence_gap","handback_followup"] as const;
export const deviationSeverities = ["low","medium","high","critical"] as const;
export const deviationStatuses = ["open","in_progress","verification_pending","closed"] as const;
export type DeviationStatus = typeof deviationStatuses[number];
export function canTransitionDeviation(current: DeviationStatus, next: DeviationStatus, hasRationale = false) {
  if (current === "open" && next === "in_progress") return true;
  if (current === "in_progress" && next === "verification_pending") return true;
  if (current === "closed" && next === "in_progress") return hasRationale;
  return false;
}
export function validDeviationEvidence(refs: string[]) {
  return refs.length >= 1 && refs.length <= 20 && refs.every((ref) => /^(vault|s3|gs):\/\/[A-Za-z0-9._\-/]+$/.test(ref) && !ref.includes(".."));
}
export function canVerifyDeviation(status: DeviationStatus, reporterId: string, ownerId: string, verifierId: string) {
  return status === "verification_pending" && reporterId !== verifierId && ownerId !== verifierId;
}
