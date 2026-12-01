export type RunStatus = "planned" | "confirmed" | "boarding" | "departed" | "arrived" | "cancelled";
export const runTransitions: Record<RunStatus, RunStatus[]> = {
  planned: ["confirmed", "cancelled"],
  confirmed: ["boarding", "cancelled"],
  boarding: ["departed", "cancelled"],
  departed: ["arrived"],
  arrived: [],
  cancelled: []
};
export const canTransitionRun = (from: RunStatus, to: RunStatus) => runTransitions[from].includes(to);
export function hasValidInterval(start: Date, end: Date) {
  return Number.isFinite(start.getTime()) && Number.isFinite(end.getTime()) && start < end;
}
export function hasNoOverlap(existing: Array<{ startsAt: Date; endsAt: Date }>, proposed: { startsAt: Date; endsAt: Date }) {
  if (!hasValidInterval(proposed.startsAt, proposed.endsAt)) return false;
  return existing.every(item => !hasValidInterval(item.startsAt, item.endsAt) || item.startsAt >= proposed.endsAt || item.endsAt <= proposed.startsAt);
}
export function isValidStopSequence(routeStationIds: string[], stopStationIds: string[]) {
  return routeStationIds.length >= 2 && routeStationIds.length === stopStationIds.length && routeStationIds.every((id, index) => id === stopStationIds[index]) && new Set(stopStationIds).size === stopStationIds.length;
}
