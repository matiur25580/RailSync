export type ChangeConflict = { code: string; message: string; relatedId?: string };
export type TimetableStop = { stationId: string; sequence: number; platformNumber: number; arrivalAt?: Date; departureAt?: Date };
export function validTimetableChangeWindow(start: Date, end: Date) {
  return Number.isFinite(start.getTime()) && Number.isFinite(end.getTime()) && start < end;
}
export function platformWindow(stop: TimetableStop, index: number, lastIndex: number, runStart: Date, runEnd: Date) {
  const startsAt = stop.arrivalAt ?? (stop.departureAt ? new Date(stop.departureAt.getTime() - 5 * 60_000) : undefined);
  const endsAt = stop.departureAt ?? (stop.arrivalAt ? new Date(stop.arrivalAt.getTime() + 5 * 60_000) : undefined);
  if (!startsAt || !endsAt || !validTimetableChangeWindow(startsAt, endsAt)) return null;
  return { stationId: stop.stationId, platformNumber: stop.platformNumber, startsAt: index === 0 && !stop.arrivalAt ? new Date(Math.max(startsAt.getTime(), runStart.getTime() - 5 * 60_000)) : startsAt, endsAt: index === lastIndex && !stop.departureAt ? new Date(Math.min(endsAt.getTime(), runEnd.getTime() + 5 * 60_000)) : endsAt };
}
export function validStopTimeline(stops: TimetableStop[], start: Date, end: Date) {
  if (stops.length < 2 || !validTimetableChangeWindow(start, end)) return false;
  let previous = start.getTime();
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    if (!stop || (!stop.arrivalAt && !stop.departureAt)) return false;
    if (i > 0 && i < stops.length - 1 && (!stop.arrivalAt || !stop.departureAt)) return false;
    if (stop.arrivalAt && stop.departureAt && stop.arrivalAt > stop.departureAt) return false;
    const event = stop.arrivalAt ?? stop.departureAt;
    if (!event || event.getTime() < previous || event < start || event > end) return false;
    previous = (stop.departureAt ?? stop.arrivalAt)!.getTime();
  }
  return stops[0]?.departureAt?.getTime() === start.getTime() && stops[stops.length - 1]?.arrivalAt?.getTime() === end.getTime();
}
export function canDecideTimetableChange(status: string, decision: string, requesterId: string, reviewerId: string) {
  return status === "submitted" && requesterId !== reviewerId && (decision === "approved" || decision === "revision_required");
}
