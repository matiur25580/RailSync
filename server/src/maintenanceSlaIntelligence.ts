export type MaintenancePriority = "critical" | "high" | "normal" | "low";
export type MaintenanceOrderStatus = "planned" | "in_progress" | "completed" | "cancelled";
export type MaintenanceSlaState = "overdue" | "at_risk" | "on_track" | "completed" | "cancelled" | "untracked";

const slaHours: Record<MaintenancePriority, number> = {
  critical: 4,
  high: 24,
  normal: 72,
  low: 120
};

export function classifyMaintenanceSla(input: {
  priority: MaintenancePriority;
  status: MaintenanceOrderStatus;
  reportedAt?: Date;
  targetAt?: Date;
  completedAt?: Date;
}, now = new Date()): { state: MaintenanceSlaState; slaHours: number | null; dueAt: Date | null; remainingMinutes: number | null } {
  if (input.status === "completed") return { state: "completed", slaHours: slaHours[input.priority], dueAt: input.targetAt ?? null, remainingMinutes: null };
  if (input.status === "cancelled") return { state: "cancelled", slaHours: slaHours[input.priority], dueAt: input.targetAt ?? null, remainingMinutes: null };
  if (!input.targetAt || !Number.isFinite(input.targetAt.getTime())) return { state: "untracked", slaHours: null, dueAt: null, remainingMinutes: null };
  if (!Number.isFinite(now.getTime())) throw new Error("Current time must be valid");
  const remainingMs = input.targetAt.getTime() - now.getTime();
  const remainingMinutes = Math.ceil(remainingMs / 60000);
  if (remainingMs <= 0) return { state: "overdue", slaHours: slaHours[input.priority], dueAt: input.targetAt, remainingMinutes };
  const riskWindowMs = Math.min(2 * 60 * 60 * 1000, slaHours[input.priority] * 60 * 60 * 1000 * 0.2);
  return {
    state: remainingMs <= riskWindowMs ? "at_risk" : "on_track",
    slaHours: slaHours[input.priority],
    dueAt: input.targetAt,
    remainingMinutes
  };
}

export function summarizeMaintenanceSla(rows: Array<{ priority: MaintenancePriority; status: MaintenanceOrderStatus; reportedAt?: Date; targetAt?: Date; completedAt?: Date }>, now = new Date()) {
  const summary = { total: rows.length, overdue: 0, atRisk: 0, onTrack: 0, completed: 0, cancelled: 0, untracked: 0 };
  for (const row of rows) {
    const state = classifyMaintenanceSla(row, now).state;
    if (state === "at_risk") summary.atRisk += 1;
    else if (state === "on_track") summary.onTrack += 1;
    else summary[state] += 1;
  }
  return summary;
}
