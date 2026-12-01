export type IncidentStatus = "open" | "triaged" | "recovery_in_progress" | "resolved" | "closed";
export const incidentTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  open: ["triaged"],
  triaged: ["recovery_in_progress", "resolved"],
  recovery_in_progress: ["resolved"],
  resolved: ["closed"],
  closed: []
};
export const canTransitionIncident = (from: IncidentStatus, to: IncidentStatus) => incidentTransitions[from].includes(to);
export type RecoveryStatus = "proposed" | "approved" | "in_progress" | "completed" | "rejected";
export const recoveryTransitions: Record<RecoveryStatus, RecoveryStatus[]> = {
  proposed: ["approved", "rejected"],
  approved: ["in_progress"],
  in_progress: ["completed"],
  completed: [],
  rejected: []
};
export const canTransitionRecovery = (from: RecoveryStatus, to: RecoveryStatus) => recoveryTransitions[from].includes(to);
export type AdvisoryStatus = "draft" | "approved" | "published" | "withdrawn";
export const advisoryTransitions: Record<AdvisoryStatus, AdvisoryStatus[]> = {
  draft: ["approved", "withdrawn"],
  approved: ["published", "withdrawn"],
  published: ["withdrawn"],
  withdrawn: []
};
export const canTransitionAdvisory = (from: AdvisoryStatus, to: AdvisoryStatus) => advisoryTransitions[from].includes(to);
export function summarizeDisruption(input: {
  incidents: Array<{ status: string; severity: string; createdAt: Date; resolvedAt?: Date }>;
  actions: Array<{ status: string }>;
  advisories: Array<{ status: string; channel: string }>;
  runs: Array<{ status: string }>;
}) {
  const openIncidents = input.incidents.filter(x => !["resolved", "closed"].includes(x.status)).length;
  const criticalIncidents = input.incidents.filter(x => x.severity === "critical" && !["resolved", "closed"].includes(x.status)).length;
  const resolved = input.incidents.filter(x => x.resolvedAt instanceof Date && Number.isFinite(x.resolvedAt.getTime()));
  const averageResolutionMinutes = resolved.length
    ? Math.round(resolved.reduce((sum, x) => sum + Math.max(0, x.resolvedAt!.getTime() - x.createdAt.getTime()) / 60000, 0) / resolved.length)
    : null;
  const counts = (values: string[]) => Object.fromEntries([...new Set(values)].map(key => [key, values.filter(value => value === key).length]));
  return {
    totalIncidents: input.incidents.length,
    openIncidents,
    criticalIncidents,
    averageResolutionMinutes,
    incidentsByStatus: counts(input.incidents.map(x => x.status)),
    incidentsBySeverity: counts(input.incidents.map(x => x.severity)),
    recoveryActionsByStatus: counts(input.actions.map(x => x.status)),
    advisoriesByStatus: counts(input.advisories.map(x => x.status)),
    advisoriesByChannel: counts(input.advisories.map(x => x.channel)),
    cancelledRuns: input.runs.filter(x => x.status === "cancelled").length,
    totalRuns: input.runs.length
  };
}
