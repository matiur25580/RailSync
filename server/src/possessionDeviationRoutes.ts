import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import mongoose, { Schema, Types } from "mongoose";
import { z } from "zod";
import { env } from "./config/env.js";
import { canTransitionDeviation, canVerifyDeviation, deviationCategories, deviationSeverities, deviationStatuses, validDeviationEvidence } from "./possessionDeviation.js";

const User = mongoose.model<any>("RailUser");
const Execution = mongoose.model<any>("RailPossessionExecution");
const Audit = mongoose.model<any>("RailAudit");
const Deviation: mongoose.Model<any> = (mongoose.models.RailPossessionDeviation as mongoose.Model<any>) || mongoose.model<any>("RailPossessionDeviation", new Schema({
 organizationId:{type:Schema.Types.ObjectId,required:true,immutable:true,index:true},
 possessionId:{type:Schema.Types.ObjectId,required:true,immutable:true,ref:"RailInfrastructurePossession"},
 executionId:{type:Schema.Types.ObjectId,required:true,immutable:true,ref:"RailPossessionExecution"},
 reference:{type:String,required:true,trim:true,uppercase:true,immutable:true},
 category:{type:String,enum:deviationCategories,required:true,immutable:true},
 severity:{type:String,enum:deviationSeverities,required:true,immutable:true},
 observedAt:{type:Date,required:true,immutable:true},
 summary:{type:String,required:true,trim:true,immutable:true},
 description:{type:String,required:true,trim:true,immutable:true},
 reportedBy:{type:Schema.Types.ObjectId,required:true,immutable:true},
 actionOwnerId:{type:Schema.Types.ObjectId,required:true,immutable:true},
 dueAt:{type:Date,required:true,immutable:true},
 actionPlan:{type:String,required:true,trim:true,immutable:true},
 status:{type:String,enum:deviationStatuses,default:"open"},
 resolutionSummary:{type:String,trim:true,maxlength:3000},
 evidenceReferences:{type:[{type:String,trim:true,maxlength:500}],default:[]},
 verifierId:Schema.Types.ObjectId,verifiedAt:Date,verificationNote:{type:String,trim:true,maxlength:1000},
 events:{type:[{status:{type:String,required:true},note:{type:String,required:true,trim:true,maxlength:1000},actorId:{type:Schema.Types.ObjectId,required:true},at:{type:Date,default:Date.now}}],default:[]}
},{timestamps:true,optimisticConcurrency:true}).index({organizationId:1,reference:1},{unique:true}).index({organizationId:1,status:1,createdAt:-1}).index({organizationId:1,actionOwnerId:1,status:1,dueAt:1}));

type Session={userId:string;organizationId:string;role:string};type Authed=Request&{session?:Session};
const router=Router(),reviewRoles=["owner","admin","division_controller","station_manager"];
const fail=(res:Response,status:number,code:string,message:string)=>res.status(status).json({error:{code,message}});
const asyncRoute=(fn:(req:Authed,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{void fn(req as Authed,res,next).catch(next);};
router.use(asyncRoute(async(req,res,next)=>{
 const raw=req.header("authorization")?.replace(/^Bearer /,"");if(!raw)return fail(res,401,"UNAUTHENTICATED","Sign in is required");
 const [payload,signature]=raw.split(".");if(!payload||!signature)return fail(res,401,"INVALID_TOKEN","Access token is invalid");
 const expected=createHmac("sha256",env.JWT_SECRET).update(payload).digest(),actual=Buffer.from(signature,"base64url");
 if(actual.length!==expected.length||!timingSafeEqual(expected,actual))return fail(res,401,"INVALID_TOKEN","Access token is invalid");
 let claims:{sub:string;exp:number};try{claims=JSON.parse(Buffer.from(payload,"base64url").toString()) as {sub:string;exp:number};}catch{return fail(res,401,"INVALID_TOKEN","Access token is invalid");}
 if(!claims.sub||claims.exp<Date.now())return fail(res,401,"TOKEN_EXPIRED","Access token has expired");
 const user=await User.findOne({_id:claims.sub,active:true}).select("organizationId role");if(!user)return fail(res,401,"SESSION_REVOKED","Account is inactive or unavailable");
 req.session={userId:String(user._id),organizationId:String(user.organizationId),role:user.role};next();
}));
const evidence=z.string().trim().max(500).regex(/^(vault|s3|gs):\/\/[A-Za-z0-9._\-/]+$/).refine(v=>!v.includes(".."));
router.get("/infrastructure/deviations/context",asyncRoute(async(req,res)=>{ const org=req.session!.organizationId; const [executions,members]=await Promise.all([Execution.find({organizationId:org,status:{$in:["submitted","accepted","rework_required"]}}).sort({createdAt:-1}).limit(100).select("possessionId status actualStartedAt actualEndedAt").populate("possessionId","reference title"),User.find({organizationId:org,active:true}).sort({name:1}).limit(100).select("name email role")]); res.json({executions,members}); }));
router.get("/infrastructure/deviations",asyncRoute(async(req,res)=>{
 const page=Math.max(1,Math.min(10000,Number(req.query.page)||1)),limit=Math.max(1,Math.min(100,Number(req.query.limit)||25));
 const filter:Record<string,unknown>={organizationId:req.session!.organizationId};
 if(typeof req.query.status==="string"&&deviationStatuses.includes(req.query.status as any))filter.status=req.query.status;
 if(typeof req.query.severity==="string"&&deviationSeverities.includes(req.query.severity as any))filter.severity=req.query.severity;
 if(typeof req.query.category==="string"&&deviationCategories.includes(req.query.category as any))filter.category=req.query.category;
 const [data,total]=await Promise.all([Deviation.find(filter).sort({createdAt:-1,_id:-1}).skip((page-1)*limit).limit(limit).populate("executionId","status actualStartedAt actualEndedAt").populate("actionOwnerId","name email"),Deviation.countDocuments(filter)]);
 res.json({data,pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
}));
const createInput=z.object({
 executionId:z.string().regex(/^[a-f\d]{24}$/i),reference:z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/),
 category:z.enum(deviationCategories),severity:z.enum(deviationSeverities),observedAt:z.string().datetime(),
 summary:z.string().trim().min(8).max(180),description:z.string().trim().min(20).max(3000),
 actionOwnerId:z.string().regex(/^[a-f\d]{24}$/i),dueAt:z.string().datetime(),actionPlan:z.string().trim().min(20).max(3000)
});
router.post("/infrastructure/deviations",asyncRoute(async(req,res)=>{
 if(!reviewRoles.includes(req.session!.role))return fail(res,403,"FORBIDDEN","Your role cannot create or assign corrective actions");
 const parsed=createInput.safeParse(req.body);if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","Provide a complete deviation, same-organization action owner and corrective plan");
 const org=req.session!.organizationId,execution=await Execution.findOne({_id:parsed.data.executionId,organizationId:org});
 if(!execution)return fail(res,404,"EXECUTION_NOT_FOUND","Possession execution was not found in this organization");
 const owner=await User.findOne({_id:parsed.data.actionOwnerId,organizationId:org,active:true}).select("_id");
 if(!owner)return fail(res,400,"ACTION_OWNER_SCOPE_INVALID","Action owner must be an active member of this organization");
 if(new Date(parsed.data.dueAt)<new Date(parsed.data.observedAt))return fail(res,400,"INVALID_DUE_DATE","Corrective action due date cannot precede observation time");
 const item=await Deviation.create({organizationId:org,possessionId:execution.possessionId,executionId:execution._id,reference:parsed.data.reference.toUpperCase(),category:parsed.data.category,severity:parsed.data.severity,observedAt:new Date(parsed.data.observedAt),summary:parsed.data.summary,description:parsed.data.description,reportedBy:req.session!.userId,actionOwnerId:owner._id,dueAt:new Date(parsed.data.dueAt),actionPlan:parsed.data.actionPlan,status:"open",events:[{status:"open",note:"Deviation recorded and corrective action assigned",actorId:req.session!.userId}]});
 await Audit.create({organizationId:org,actorId:req.session!.userId,action:"infrastructure.deviation_created",resourceType:"infrastructure_deviation",resourceId:item._id,details:{reference:item.reference,severity:item.severity,executionId:String(execution._id)}});
 res.status(201).json({data:item});
}));
router.patch("/infrastructure/deviations/:id/status",asyncRoute(async(req,res)=>{
 if(!Types.ObjectId.isValid(String(req.params.id)))return fail(res,400,"INVALID_ID","Deviation id is invalid");
 const parsed=z.object({status:z.enum(["in_progress","verification_pending"]),note:z.string().trim().min(10).max(1000),resolutionSummary:z.string().trim().min(20).max(3000).optional(),evidenceReferences:z.array(evidence).max(20).default([])}).safeParse(req.body);
 if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","A supported status and meaningful rationale are required");
 const org=req.session!.organizationId,item=await Deviation.findOne({_id:req.params.id,organizationId:org});
 if(!item)return fail(res,404,"DEVIATION_NOT_FOUND","Deviation not found");
 if(!["open","in_progress","verification_pending","closed"].includes(item.status))return fail(res,409,"INVALID_STATE","Deviation state is invalid");
 const canManage=String(item.actionOwnerId)===req.session!.userId||reviewRoles.includes(req.session!.role); if(!canManage)return fail(res,403,"FORBIDDEN","Only the assigned action owner or an authorized operations reviewer may update this corrective action");
 if(!canTransitionDeviation(item.status,parsed.data.status,item.status==="closed"&&parsed.data.note.trim().length>=10))return fail(res,409,"INVALID_TRANSITION","Corrective action transition is not allowed");
 if(parsed.data.status==="verification_pending"&&(!parsed.data.resolutionSummary||parsed.data.resolutionSummary.trim().length<20||!validDeviationEvidence(parsed.data.evidenceReferences)))return fail(res,400,"RESOLUTION_REQUIRED","Submit a meaningful resolution summary and valid evidence references before verification");
 const update:Record<string,unknown>={$set:{status:parsed.data.status},$push:{events:{status:parsed.data.status,note:parsed.data.note,actorId:req.session!.userId,at:new Date()}},$inc:{__v:1}};
 if(parsed.data.status==="verification_pending"){(update.$set as any).resolutionSummary=parsed.data.resolutionSummary;(update.$set as any).evidenceReferences=parsed.data.evidenceReferences;}
 if(item.status==="closed"){(update.$set as any).verifierId=null;(update.$set as any).verifiedAt=null;(update.$set as any).verificationNote=null;}
 const saved=await Deviation.findOneAndUpdate({_id:item._id,organizationId:org,status:item.status,__v:item.__v},update,{new:true,runValidators:true});
 if(!saved)return fail(res,409,"UPDATE_CONFLICT","Deviation changed before the update could be saved");
 await Audit.create({organizationId:org,actorId:req.session!.userId,action:"infrastructure.deviation_status_changed",resourceType:"infrastructure_deviation",resourceId:item._id,details:{status:saved.status}});
 res.json({data:saved});
}));
router.patch("/infrastructure/deviations/:id/verify",asyncRoute(async(req,res)=>{
 if(!Types.ObjectId.isValid(String(req.params.id)))return fail(res,400,"INVALID_ID","Deviation id is invalid");
 if(!reviewRoles.includes(req.session!.role))return fail(res,403,"FORBIDDEN","Your role cannot verify corrective action");
 const parsed=z.object({decision:z.enum(["closed","in_progress"]),note:z.string().trim().min(10).max(1000)}).safeParse(req.body);
 if(!parsed.success)return fail(res,400,"VALIDATION_ERROR","A verification decision and rationale are required");
 const org=req.session!.organizationId,item=await Deviation.findOne({_id:req.params.id,organizationId:org});
 if(!item)return fail(res,404,"DEVIATION_NOT_FOUND","Deviation not found");
 if(!canVerifyDeviation(item.status,String(item.reportedBy),String(item.actionOwnerId),req.session!.userId))return fail(res,403,"SEGREGATION_OF_DUTIES","Verifier must be independent from reporter and action owner");
 const status=parsed.data.decision==="closed"?"closed":"in_progress";
 const saved=await Deviation.findOneAndUpdate({_id:item._id,organizationId:org,status:"verification_pending",__v:item.__v},{$set:{status,verifierId:req.session!.userId,verifiedAt:new Date(),verificationNote:parsed.data.note},$push:{events:{status,note:parsed.data.note,actorId:req.session!.userId,at:new Date()}},$inc:{__v:1}},{new:true,runValidators:true});
 if(!saved)return fail(res,409,"UPDATE_CONFLICT","Deviation changed before verification could be saved");
 await Audit.create({organizationId:org,actorId:req.session!.userId,action:"infrastructure.deviation_verified",resourceType:"infrastructure_deviation",resourceId:item._id,details:{decision:status}});
 res.json({data:saved});
}));
export const possessionDeviationRouter=router;
