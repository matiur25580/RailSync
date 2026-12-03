export const requiredHandbackChecks = ["worksite_clear", "materials_removed", "staff_accounted_for", "handover_recorded"] as const;
export type HandbackCheck = { key: string; passed: boolean; note: string };
export function validExecutionWindow(approvedStart: Date, approvedEnd: Date, actualStart: Date, actualEnd: Date, exceptionReason?: string) {
  const values = [approvedStart, approvedEnd, actualStart, actualEnd].map((value) => value.getTime());
  if (!values.every(Number.isFinite) || values[0] >= values[1] || values[2] >= values[3]) return false;
  const outside = values[2] < values[0] || values[3] > values[1];
  return !outside || (typeof exceptionReason === "string" && exceptionReason.trim().length >= 12 && exceptionReason.trim().length <= 1000);
}
export function completeHandbackChecklist(checks: HandbackCheck[]) {
  if (checks.length !== requiredHandbackChecks.length) return false;
  const byKey = new Map(checks.map((check) => [check.key, check]));
  return requiredHandbackChecks.every((key) => {
    const check = byKey.get(key);
    return Boolean(check && check.passed && check.note.trim().length >= 5);
  });
}
export function canReviewExecution(submittedBy: string, reviewerId: string, status: string, decision: string) {
  return submittedBy !== reviewerId && status === "submitted" && ["accepted", "rework_required"].includes(decision);
}
