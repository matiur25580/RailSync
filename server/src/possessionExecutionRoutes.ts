import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import mongoose, { Schema, Types } from "mongoose";
import { z } from "zod";
import { env } from "./config/env.js";
import { canReviewExecution, completeHandbackChecklist, requiredHandbackChecks, validExecutionWindow } from "./possessionExecution.js";

const User = mongoose.model<any>("RailUser");
const Possession = mongoose.model<any>("RailInfrastructurePossession");
const Audit = mongoose.model<any>("RailAudit");
const Execution: mongoose.Model<any> = (mongoose.models.RailPossessionExecution as mongoose.Model<any>) || mongoose.model<any>("RailPossessionExecution", new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, immutable: true, index: true },
  possessionId: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: "RailInfrastructurePossession" },
  approvedWindow: { startsAt: { type: Date, required: true, immutable: true }, endsAt: { type: Date, required: true, immutable: true } },
  submittedBy: { type: Schema.Types.ObjectId, required: true, immutable: true },
  possessionLeadId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  workPartyReferences: { type: [{ type: String, trim: true, maxlength: 120 }], default: [], immutable: true },
  actualStartedAt: { type: Date, required: true, immutable: true },
  actualEndedAt: { type: Date, required: true, immutable: true },
  windowExceptionReason: { type: String, trim: true, maxlength: 1000, immutable: true },
  milestoneObservations: { type: [{ milestone: { type: String, required: true, trim: true, maxlength: 100 }, observedAt: { type: Date, required: true }, note: { type: String, required: true, trim: true, maxlength: 500 } }], default: [], immutable: true },
  workSummary: { type: String, required: true, trim: true, maxlength: 3000, immutable: true },
  clearanceChecks: { type: [{ key: { type: String, required: true }, passed: { type: Boolean, required: true }, note: { type: String, required: true, trim: true, maxlength: 500 } }], required: true, immutable: true },
  evidenceReferences: { type: [{ type: String, trim: true, maxlength: 500 }], default: [], immutable: true },
  status: { type: String, enum: ["submitted", "accepted", "rework_required"], default: "submitted" },
  reviewerId: Schema.Types.ObjectId,
  reviewedAt: Date,
  decisionRationale: { type: String, trim: true, maxlength: 1000 },
  events: { type: [{ status: { type: String, required: true }, note: { type: String, required: true, maxlength: 1000 }, actorId: { type: Schema.Types.ObjectId, required: true }, at: { type: Date, default: Date.now } }], default: [] }
}, { timestamps: true, optimisticConcurrency: true }).index({ organizationId: 1, possessionId: 1 }, { unique: true }).index({ organizationId: 1, status: 1, createdAt: -1 }));

type Session = { userId: string; organizationId: string; role: string };
type Authed = Request & { session?: Session };
const router = Router(), reviewerRoles = ["owner", "admin", "division_controller", "station_manager"];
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
router.get("/infrastructure/executions", asyncRoute(async (req, res) => {
  const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1)), limit = Math.max(1, Math.min(100, Number(req.query.limit) || 25));
  const filter: Record<string, unknown> = { organizationId: req.session!.organizationId };
  if (typeof req.query.status === "string" && ["submitted", "accepted", "rework_required"].includes(req.query.status)) filter.status = req.query.status;
  const [data, total] = await Promise.all([Execution.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).populate("possessionId", "reference title status startsAt endsAt"), Execution.countDocuments(filter)]);
  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));
const evidence = z.string().trim().max(500).regex(/^(vault|s3|gs):\/\/[A-Za-z0-9._\-/]+$/).refine((value) => !value.includes(".."));
const createInput = z.object({
  workPartyReferences: z.array(z.string().trim().min(2).max(120)).max(50).default([]),
  actualStartedAt: z.string().datetime(), actualEndedAt: z.string().datetime(),
  windowExceptionReason: z.string().trim().max(1000).optional(),
  workSummary: z.string().trim().min(20).max(3000),
  milestoneObservations: z.array(z.object({ milestone: z.string().trim().min(2).max(100), observedAt: z.string().datetime(), note: z.string().trim().min(5).max(500) })).min(1).max(50),
  clearanceChecks: z.array(z.object({ key: z.enum(requiredHandbackChecks), passed: z.boolean(), note: z.string().trim().min(5).max(500) })).length(4),
  evidenceReferences: z.array(evidence).max(20).default([])
});
router.post("/infrastructure/possessions/:id/executions", asyncRoute(async (req, res) => {
  if (!reviewerRoles.includes(req.session!.role)) return fail(res, 403, "FORBIDDEN", "Your role cannot submit possession execution records");
  if (!Types.ObjectId.isValid(String(req.params.id))) return fail(res, 400, "INVALID_ID", "Possession id is invalid");
  const parsed = createInput.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, "VALIDATION_ERROR", "Provide a complete execution record and all four clearance checks");
  if (!completeHandbackChecklist(parsed.data.clearanceChecks)) return fail(res, 400, "HANDBACK_INCOMPLETE", "Every required worksite handback check must pass with a meaningful note");
  const org = req.session!.organizationId, possession = await Possession.findOne({ _id: req.params.id, organizationId: org, status: "approved" });
  if (!possession) return fail(res, 404, "APPROVED_POSSESSION_NOT_FOUND", "An approved possession in this organization is required");
  const outside = parsed.data.windowExceptionReason?.trim();
  if (!validExecutionWindow(possession.startsAt, possession.endsAt, new Date(parsed.data.actualStartedAt), new Date(parsed.data.actualEndedAt), outside)) return fail(res, 409, "OUTSIDE_APPROVED_WINDOW", "Actual execution must fit the approved window or include a documented exception reason");
  if (outside && !["owner", "admin", "division_controller"].includes(req.session!.role)) return fail(res, 403, "WINDOW_EXCEPTION_ROLE_REQUIRED", "Only an owner, admin or division controller may record a window exception");
  const milestones = parsed.data.milestoneObservations.map((item) => ({ ...item, observedAt: new Date(item.observedAt) }));
  if (milestones.some((item) => item.observedAt < new Date(parsed.data.actualStartedAt) || item.observedAt > new Date(parsed.data.actualEndedAt))) return fail(res, 400, "MILESTONE_OUTSIDE_EXECUTION", "Milestone observations must fall within the recorded execution window");
  const item = await Execution.create({ organizationId: org, possessionId: possession._id, approvedWindow: { startsAt: possession.startsAt, endsAt: possession.endsAt }, submittedBy: req.session!.userId, ...parsed.data, possessionLeadId: req.session!.userId, actualStartedAt: new Date(parsed.data.actualStartedAt), actualEndedAt: new Date(parsed.data.actualEndedAt), milestoneObservations: milestones, status: "submitted", events: [{ status: "submitted", note: "Execution and handback evidence submitted for independent review", actorId: req.session!.userId }] });
  await Audit.create({ organizationId: org, actorId: req.session!.userId, action: "infrastructure.execution_submitted", resourceType: "infrastructure_execution", resourceId: item._id, details: { possessionId: String(possession._id), windowException: Boolean(outside), evidenceCount: item.evidenceReferences.length } });
  res.status(201).json({ data: item });
}));
router.patch("/infrastructure/executions/:id/decision", asyncRoute(async (req, res) => {
  if (!Types.ObjectId.isValid(String(req.params.id))) return fail(res, 400, "INVALID_ID", "Execution id is invalid");
  const parsed = z.object({ decision: z.enum(["accepted", "rework_required"]), rationale: z.string().trim().min(10).max(1000) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, "VALIDATION_ERROR", "A supported handback decision and rationale are required");
  if (!reviewerRoles.includes(req.session!.role)) return fail(res, 403, "FORBIDDEN", "Your role cannot review possession handback evidence");
  const org = req.session!.organizationId, item = await Execution.findOne({ _id: req.params.id, organizationId: org });
  if (!item) return fail(res, 404, "EXECUTION_NOT_FOUND", "Possession execution not found");
  if (!canReviewExecution(String(item.submittedBy), String(item.possessionLeadId), req.session!.userId, item.status, parsed.data.decision)) return fail(res, 403, "SEGREGATION_OF_DUTIES", "The submitter and possession lead cannot independently review this execution");
  const updated = await Execution.findOneAndUpdate({ _id: item._id, organizationId: org, status: "submitted", submittedBy: { $ne: req.session!.userId }, possessionLeadId: { $ne: req.session!.userId } }, { $set: { status: parsed.data.decision, reviewerId: req.session!.userId, reviewedAt: new Date(), decisionRationale: parsed.data.rationale }, $push: { events: { status: parsed.data.decision, note: parsed.data.rationale, actorId: req.session!.userId, at: new Date() } }, $inc: { __v: 1 } }, { new: true, runValidators: true });
  if (!updated) return fail(res, 409, "DECISION_CONFLICT", "The execution was already reviewed; refresh before retrying");
  await Audit.create({ organizationId: org, actorId: req.session!.userId, action: "infrastructure.execution_decided", resourceType: "infrastructure_execution", resourceId: item._id, details: { decision: parsed.data.decision } });
  res.json({ data: updated });
}));
export const possessionExecutionRouter = router;
