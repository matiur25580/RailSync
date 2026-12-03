import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import mongoose, { Schema, Types } from "mongoose";
import { z } from "zod";
import { env } from "./config/env.js";
import { canDecideTimetableChange, platformWindow, validStopTimeline } from "./timetableChangeControl.js";

const User = mongoose.model<any>("RailUser");
const ServiceRun = mongoose.model<any>("RailServiceRun");
const RailRoute = mongoose.model<any>("RailRoute");
const TrainService = mongoose.model<any>("TrainService");
const Station = mongoose.model<any>("RailStation");
const PlatformReservation = mongoose.model<any>("RailPlatformReservation");
const CrewAssignment = mongoose.model<any>("RailCrewAssignment");
const RollingStockAssignment = mongoose.model<any>("RailStockAssignment");
const MaintenanceWindow = mongoose.model<any>("RailMaintenanceWindow");
const Possession = mongoose.model<any>("RailInfrastructurePossession");
const Audit = mongoose.model<any>("RailAudit");
const Proposal: mongoose.Model<any> = (mongoose.models.RailTimetableChangeProposal as mongoose.Model<any>) || mongoose.model<any>("RailTimetableChangeProposal", new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, immutable: true, index: true },
  runId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: "RailServiceRun" },
  sourceRevision: { type: Number, required: true, immutable: true },
  sourceSnapshot: { departureAt: { type: Date, required: true }, arrivalAt: { type: Date, required: true }, serviceDate: { type: String, required: true }, stops: [{ stationId: Schema.Types.ObjectId, sequence: Number, platformNumber: Number, arrivalAt: Date, departureAt: Date }] },
  proposedSnapshot: { departureAt: { type: Date, required: true }, arrivalAt: { type: Date, required: true }, serviceDate: { type: String, required: true }, stops: [{ stationId: Schema.Types.ObjectId, sequence: Number, platformNumber: Number, arrivalAt: Date, departureAt: Date }] },
  reason: { type: String, required: true, trim: true, maxlength: 2000, immutable: true },
  evidenceReferences: { type: [{ type: String, maxlength: 500 }], default: [], immutable: true },
  requesterId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  evaluation: { evaluatedAt: { type: Date, required: true }, conflicts: [{ code: String, severity: String, message: String, relatedId: Schema.Types.ObjectId }] },
  status: { type: String, enum: ["submitted", "approved", "revision_required"], default: "submitted" },
  reviewerId: Schema.Types.ObjectId,
  reviewedAt: Date,
  decisionRationale: { type: String, trim: true, maxlength: 1000 },
  events: [{ status: { type: String, required: true }, note: { type: String, required: true, maxlength: 1000 }, actorId: { type: Schema.Types.ObjectId, required: true }, at: { type: Date, default: Date.now } }]
}, { timestamps: true, optimisticConcurrency: true }).index({ organizationId: 1, status: 1, createdAt: -1 }).index({ organizationId: 1, runId: 1, createdAt: -1 }));

type Session = { userId: string; organizationId: string; role: string };
type Authed = Request & { session?: Session };
type Stop = { stationId: string; sequence: number; platformNumber: number; arrivalAt?: Date; departureAt?: Date };
type Snapshot = { departureAt: Date; arrivalAt: Date; serviceDate: string; stops: Stop[] };
type Conflict = { code: string; severity: "blocking"; message: string; relatedId?: Types.ObjectId };
const router = Router(), schedulingRoles = ["owner", "admin", "division_controller", "station_manager"], reviewerRoles = ["owner", "admin", "division_controller"];
const fail = (res: Response, status: number, code: string, message: string) => res.status(status).json({ error: { code, message } });
const asyncRoute = (fn: (req: Authed, res: Response, next: NextFunction) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => { void fn(req as Authed, res, next).catch(next); };
router.use(asyncRoute(async (req, res, next) => {
  const raw = req.header("authorization")?.replace(/^Bearer /, "");
  if (!raw) return fail(res, 401, "UNAUTHENTICATED", "Sign in is required");
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return fail(res, 401, "INVALID_TOKEN", "Access token is invalid");
  const expected = createHmac("sha256", env.JWT_SECRET).update(payload).digest(), actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(expected, actual)) return fail(res, 401, "INVALID_TOKEN", "Access token is invalid");
  let claims: { sub: string; exp: number };
  try { claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub: string; exp: number }; } catch { return fail(res, 401, "INVALID_TOKEN", "Access token is invalid"); }
  if (!claims.sub || claims.exp < Date.now()) return fail(res, 401, "TOKEN_EXPIRED", "Access token has expired");
  const user = await User.findOne({ _id: claims.sub, active: true }).select("organizationId role");
  if (!user) return fail(res, 401, "SESSION_REVOKED", "Account is inactive or unavailable");
  req.session = { userId: String(user._id), organizationId: String(user.organizationId), role: user.role };
  next();
}));

const proposalInput = z.object({
  departureAt: z.coerce.date(), arrivalAt: z.coerce.date(),
  stops: z.array(z.object({ stationId: z.string().regex(/^[a-f\d]{24}$/i), platformNumber: z.number().int().min(1).max(100), arrivalAt: z.coerce.date().optional(), departureAt: z.coerce.date().optional() })).min(2).max(50),
  reason: z.string().trim().min(20).max(2000),
  evidenceReferences: z.array(z.string().trim().max(500).regex(/^(vault|s3|gs):\/\/[A-Za-z0-9._\-/]+$/).refine((value) => !value.includes(".."))).max(20).default([])
});
function serviceDateAt(date: Date, timezone: string) {
  const weekdayName = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(date);
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekdayName);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { weekday, serviceDate: String(values.year) + "-" + String(values.month) + "-" + String(values.day) };
}
async function evaluate(organizationId: string, run: any, snapshot: Snapshot): Promise<{ conflicts: Conflict[]; reservations: Array<{ stationId: Types.ObjectId; platformNumber: number; startsAt: Date; endsAt: Date }> }> {
  const conflicts: Conflict[] = [], stationIds = snapshot.stops.map((stop) => stop.stationId);
  const route = await RailRoute.findOne({ _id: run.routeId, organizationId, status: "active" });
  if (!route) conflicts.push({ code: "ACTIVE_ROUTE_REQUIRED", severity: "blocking", message: "The train run route is not active" });
  else {
    const routeIds = [String(route.originStationId), ...route.viaStationIds.map((id: Types.ObjectId) => String(id)), String(route.destinationStationId)];
    if (routeIds.length !== stationIds.length || routeIds.some((id: string, index: number) => id !== stationIds[index])) conflicts.push({ code: "ROUTE_SEQUENCE_CHANGED", severity: "blocking", message: "Proposed stops no longer match the configured route order" });
  }
  if (!validStopTimeline(snapshot.stops, snapshot.departureAt, snapshot.arrivalAt)) conflicts.push({ code: "INVALID_STOP_TIMELINE", severity: "blocking", message: "Stop timestamps must be chronological and match the run endpoints" });
  const stations = await Station.find({ _id: { $in: stationIds }, organizationId, status: "active" });
  if (stations.length !== stationIds.length) conflicts.push({ code: "STATION_SCOPE_INVALID", severity: "blocking", message: "Every proposed station must remain active in this organization" });
  const origin = stations.find((station: any) => String(station._id) === stationIds[0]);
  let derivedDate = snapshot.serviceDate;
  if (origin) {
    try {
      const local = serviceDateAt(snapshot.departureAt, origin.timezone);
      derivedDate = local.serviceDate;
      const service = await TrainService.findOne({ _id: run.serviceId, organizationId, status: { $in: ["scheduled", "active"] } });
      if (!service || !service.operatingDays.includes(local.weekday)) conflicts.push({ code: "SERVICE_NOT_OPERATING", severity: "blocking", message: "The service does not operate on the proposed origin-station local weekday" });
    } catch { conflicts.push({ code: "INVALID_STATION_TIMEZONE", severity: "blocking", message: "The origin station timezone is invalid; local service date cannot be verified" }); }
  }
  const reservations: Array<{ stationId: Types.ObjectId; platformNumber: number; startsAt: Date; endsAt: Date }> = [];
  for (let index = 0; index < snapshot.stops.length; index++) {
    const stop = snapshot.stops[index]!;
    const station = stations.find((item: any) => String(item._id) === stop.stationId);
    const platform = station?.platforms.find((item: any) => item.number === stop.platformNumber && item.status === "available");
    if (!station || !platform) { conflicts.push({ code: "PLATFORM_UNAVAILABLE", severity: "blocking", message: "Selected platform " + stop.platformNumber + " is unavailable at a proposed station" }); continue; }
    const window = platformWindow(stop, index, snapshot.stops.length - 1, snapshot.departureAt, snapshot.arrivalAt);
    if (!window) { conflicts.push({ code: "INVALID_PLATFORM_WINDOW", severity: "blocking", message: "A platform reservation window is invalid" }); continue; }
    const stationObjectId = station._id as Types.ObjectId;
    const conflict = await PlatformReservation.findOne({ organizationId, runId: { $ne: run._id }, stationId: stationObjectId, platformNumber: stop.platformNumber, status: "reserved", startsAt: { $lt: window.endsAt }, endsAt: { $gt: window.startsAt } }).select("_id runId");
    if (conflict) conflicts.push({ code: "PLATFORM_CONFLICT", severity: "blocking", message: "Platform " + stop.platformNumber + " at " + station.name + " is reserved by another train run", relatedId: conflict.runId });
    reservations.push({ stationId: stationObjectId, platformNumber: stop.platformNumber, startsAt: window.startsAt, endsAt: window.endsAt });
  }
  const possession = await Possession.findOne({ organizationId, status: { $in: ["approved", "active"] }, stationIds: { $in: stationIds }, startsAt: { $lt: snapshot.arrivalAt }, endsAt: { $gt: snapshot.departureAt } }).select("_id reference title");
  if (possession) conflicts.push({ code: "POSSESSION_OVERLAP", severity: "blocking", message: "The proposed run overlaps an approved or active infrastructure possession", relatedId: possession._id });
  const crew = await CrewAssignment.find({ organizationId, runId: run._id, status: { $in: ["assigned", "confirmed"] } });
  for (const assignment of crew) {
    if (assignment.startsAt > snapshot.departureAt || assignment.endsAt < snapshot.arrivalAt) conflicts.push({ code: "CREW_WINDOW_MISMATCH", severity: "blocking", message: "An assigned crew duty does not cover the proposed run window", relatedId: assignment._id });
    const overlap = await CrewAssignment.findOne({ organizationId, runId: { $ne: run._id }, memberId: assignment.memberId, status: { $in: ["assigned", "confirmed"] }, startsAt: { $lt: snapshot.arrivalAt }, endsAt: { $gt: snapshot.departureAt } }).select("_id");
    if (overlap) conflicts.push({ code: "CREW_CONFLICT", severity: "blocking", message: "An assigned crew member has another overlapping duty", relatedId: overlap._id });
  }
  const stockAssignment = await RollingStockAssignment.findOne({ organizationId, runId: run._id, status: "assigned" });
  if (stockAssignment) {
    const maintenance = await MaintenanceWindow.findOne({ organizationId, rollingStockId: stockAssignment.rollingStockId, status: { $in: ["scheduled", "in_progress"] }, startsAt: { $lt: snapshot.arrivalAt }, endsAt: { $gt: snapshot.departureAt } }).select("_id");
    if (maintenance) conflicts.push({ code: "STOCK_MAINTENANCE_CONFLICT", severity: "blocking", message: "The assigned rolling stock has an overlapping maintenance window", relatedId: maintenance._id });
    const overlap = await RollingStockAssignment.findOne({ organizationId, runId: { $ne: run._id }, rollingStockId: stockAssignment.rollingStockId, status: "assigned", startsAt: { $lt: snapshot.arrivalAt }, endsAt: { $gt: snapshot.departureAt } }).select("_id");
    if (overlap) conflicts.push({ code: "ROLLING_STOCK_CONFLICT", severity: "blocking", message: "The assigned rolling stock is allocated to another overlapping run", relatedId: overlap._id });
  }
  snapshot.serviceDate = derivedDate;
  return { conflicts, reservations };
}
function snapshotFromProposal(value: any): Snapshot {
  return { departureAt: new Date(value.departureAt), arrivalAt: new Date(value.arrivalAt), serviceDate: value.serviceDate, stops: value.stops.map((stop: any) => ({ stationId: String(stop.stationId), sequence: stop.sequence, platformNumber: stop.platformNumber, ...(stop.arrivalAt ? { arrivalAt: new Date(stop.arrivalAt) } : {}), ...(stop.departureAt ? { departureAt: new Date(stop.departureAt) } : {}) })) };
}
function snapshotFromRun(run: any): Snapshot {
  return { departureAt: new Date(run.departureAt), arrivalAt: new Date(run.arrivalAt), serviceDate: run.serviceDate, stops: run.stops.map((stop: any) => ({ stationId: String(stop.stationId), sequence: stop.sequence, platformNumber: stop.platformNumber, ...(stop.arrivalAt ? { arrivalAt: new Date(stop.arrivalAt) } : {}), ...(stop.departureAt ? { departureAt: new Date(stop.departureAt) } : {}) })) };
}
router.get("/timetable/change-proposals", asyncRoute(async (req, res) => {
  const filter: Record<string, unknown> = { organizationId: req.session!.organizationId };
  if (typeof req.query.status === "string" && ["submitted", "approved", "revision_required"].includes(req.query.status)) filter.status = req.query.status;
  const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1)), limit = Math.max(1, Math.min(100, Number(req.query.limit) || 25));
  const [data, total] = await Promise.all([Proposal.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).populate("runId", "serviceDate departureAt arrivalAt status"), Proposal.countDocuments(filter)]);
  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));
router.post("/runs/:id/change-proposals", asyncRoute(async (req, res) => {
  if (!schedulingRoles.includes(req.session!.role)) return fail(res, 403, "FORBIDDEN", "Your role cannot submit timetable changes");
  if (!Types.ObjectId.isValid(String(req.params.id))) return fail(res, 400, "INVALID_ID", "Run id is invalid");
  const parsed = proposalInput.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, "VALIDATION_ERROR", "Provide a valid run window, route stop list, reason and safe evidence references");
  const organizationId = req.session!.organizationId;
  const run = await ServiceRun.findOne({ _id: req.params.id, organizationId, status: { $in: ["planned", "confirmed"] } });
  if (!run) return fail(res, 404, "SCHEDULABLE_RUN_NOT_FOUND", "Only planned or confirmed runs in your organization can receive a change proposal");
  const source = snapshotFromRun(run), proposed: Snapshot = { departureAt: parsed.data.departureAt, arrivalAt: parsed.data.arrivalAt, serviceDate: source.serviceDate, stops: parsed.data.stops.map((stop, index) => ({ stationId: stop.stationId, sequence: index + 1, platformNumber: stop.platformNumber, ...(stop.arrivalAt ? { arrivalAt: stop.arrivalAt } : {}), ...(stop.departureAt ? { departureAt: stop.departureAt } : {}) })) };
  if (proposed.stops.length !== source.stops.length || proposed.stops.some((stop, index) => stop.stationId !== source.stops[index]?.stationId)) return fail(res, 400, "ROUTE_IMMUTABLE", "M14 changes timetable times and platform assignments only; service route and station order cannot be changed");
  const evaluation = await evaluate(organizationId, run, proposed);
  const item = await Proposal.create({ organizationId, runId: run._id, sourceRevision: run.__v ?? 0, sourceSnapshot: source, proposedSnapshot: proposed, reason: parsed.data.reason, evidenceReferences: parsed.data.evidenceReferences, requesterId: req.session!.userId, evaluation: { evaluatedAt: new Date(), conflicts: evaluation.conflicts }, status: "submitted", events: [{ status: "submitted", note: "Timetable change proposal submitted for independent review", actorId: req.session!.userId }] });
  await Audit.create({ organizationId, actorId: req.session!.userId, action: "timetable.change_proposal_submitted", resourceType: "timetable_change_proposal", resourceId: item._id, details: { runId: String(run._id), conflictCount: evaluation.conflicts.length } });
  res.status(201).json({ data: item });
}));
router.patch("/timetable/change-proposals/:id/decision", asyncRoute(async (req, res) => {
  if (!reviewerRoles.includes(req.session!.role)) return fail(res, 403, "FORBIDDEN", "Only an owner, admin or division controller may review timetable changes");
  const parsed = z.object({ decision: z.enum(["approved", "revision_required"]), rationale: z.string().trim().min(10).max(1000) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, "VALIDATION_ERROR", "A supported decision and meaningful rationale are required");
  const organizationId = req.session!.organizationId, proposal = await Proposal.findOne({ _id: req.params.id, organizationId, status: "submitted" });
  if (!proposal) return fail(res, 404, "SUBMITTED_PROPOSAL_NOT_FOUND", "Submitted timetable change proposal not found");
  if (!canDecideTimetableChange(proposal.status, parsed.data.decision, String(proposal.requesterId), req.session!.userId)) return fail(res, 403, "SEGREGATION_OF_DUTIES", "The requester cannot review their own timetable change proposal");
  if (parsed.data.decision === "revision_required") {
    const updated = await Proposal.findOneAndUpdate({ _id: proposal._id, organizationId, status: "submitted" }, { $set: { status: "revision_required", reviewerId: req.session!.userId, reviewedAt: new Date(), decisionRationale: parsed.data.rationale }, $push: { events: { status: "revision_required", note: parsed.data.rationale, actorId: req.session!.userId, at: new Date() } } }, { new: true, runValidators: true });
    if (!updated) return fail(res, 409, "DECISION_CONFLICT", "Proposal changed before the review could be recorded");
    await Audit.create({ organizationId, actorId: req.session!.userId, action: "timetable.change_proposal_revision_required", resourceType: "timetable_change_proposal", resourceId: proposal._id, details: {} });
    return res.json({ data: updated });
  }
  const run = await ServiceRun.findOne({ _id: proposal.runId, organizationId, __v: proposal.sourceRevision, status: { $in: ["planned", "confirmed"] } });
  if (!run) return fail(res, 409, "STALE_RUN_REVISION", "The train run changed after this proposal was submitted; create a new proposal from the current timetable");
  const proposed = snapshotFromProposal(proposal.proposedSnapshot), evaluation = await evaluate(organizationId, run, proposed);
  if (evaluation.conflicts.length) return fail(res, 409, "OPERATIONAL_CONFLICTS", "Approval is blocked by " + evaluation.conflicts.length + " current operational conflict(s); refresh the proposal and resolve them first");
  const oldReservations = await PlatformReservation.find({ organizationId, runId: run._id, status: "reserved" }).lean();
  const updatedRun = await ServiceRun.findOneAndUpdate({ _id: run._id, organizationId, __v: proposal.sourceRevision, status: { $in: ["planned", "confirmed"] } }, { $set: { departureAt: proposed.departureAt, arrivalAt: proposed.arrivalAt, serviceDate: proposed.serviceDate, stops: proposed.stops }, $inc: { __v: 1 } }, { new: true, runValidators: true });
  if (!updatedRun) return fail(res, 409, "STALE_RUN_REVISION", "The train run changed during approval; no timetable change was applied");
  try {
    await PlatformReservation.updateMany({ organizationId, runId: run._id, status: "reserved" }, { $set: { status: "cancelled" } });
    await PlatformReservation.insertMany(evaluation.reservations.map((reservation) => ({ ...reservation, organizationId, runId: run._id, status: "reserved" })));
    await CrewAssignment.updateMany({ organizationId, runId: run._id, status: { $in: ["assigned", "confirmed"] } }, { $set: { startsAt: proposed.departureAt, endsAt: proposed.arrivalAt } });
    await RollingStockAssignment.updateMany({ organizationId, runId: run._id, status: "assigned" }, { $set: { startsAt: proposed.departureAt, endsAt: proposed.arrivalAt } });
  } catch (error) {
    await PlatformReservation.updateMany({ organizationId, runId: run._id, status: "reserved" }, { $set: { status: "cancelled" } });
    if (oldReservations.length) await PlatformReservation.updateMany({ _id: { $in: oldReservations.map((item: any) => item._id) }, organizationId, runId: run._id }, { $set: { status: "reserved" } });
    await ServiceRun.findOneAndUpdate({ _id: run._id, organizationId, __v: proposal.sourceRevision + 1 }, { $set: { departureAt: proposal.sourceSnapshot.departureAt, arrivalAt: proposal.sourceSnapshot.arrivalAt, serviceDate: proposal.sourceSnapshot.serviceDate, stops: proposal.sourceSnapshot.stops }, $inc: { __v: 1 } });
    throw error;
  }
  const decided = await Proposal.findOneAndUpdate({ _id: proposal._id, organizationId, status: "submitted" }, { $set: { status: "approved", reviewerId: req.session!.userId, reviewedAt: new Date(), decisionRationale: parsed.data.rationale, "evaluation.evaluatedAt": new Date(), "evaluation.conflicts": [] }, $push: { events: { status: "approved", note: parsed.data.rationale, actorId: req.session!.userId, at: new Date() } } }, { new: true, runValidators: true });
  if (!decided) return fail(res, 409, "DECISION_CONFLICT", "The proposal status changed after the schedule update; inspect the run audit before retrying");
  await Audit.create({ organizationId, actorId: req.session!.userId, action: "timetable.change_proposal_approved", resourceType: "timetable_change_proposal", resourceId: proposal._id, details: { runId: String(run._id), sourceRevision: proposal.sourceRevision, appliedRevision: updatedRun.__v } });
  await Audit.create({ organizationId, actorId: req.session!.userId, action: "service_run.timetable_changed", resourceType: "service_run", resourceId: run._id, details: { proposalId: String(proposal._id), departureAt: proposed.departureAt, arrivalAt: proposed.arrivalAt } });
  res.json({ data: decided, run: updatedRun });
}));
export const timetableChangeControlRouter = router;
