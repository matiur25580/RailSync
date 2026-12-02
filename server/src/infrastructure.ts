export type PossessionStatus="proposed"|"approved"|"active"|"completed"|"cancelled"|"rejected";
const transitions:Record<PossessionStatus,PossessionStatus[]>={proposed:["approved","rejected","cancelled"],approved:["active","cancelled"],active:["completed","cancelled"],completed:[],cancelled:[],rejected:[]};
export const canTransitionPossession=(from:PossessionStatus,to:PossessionStatus)=>transitions[from]?.includes(to)??false;
export function intervalsOverlap(aStart:Date,aEnd:Date,bStart:Date,bEnd:Date){const a=aStart.getTime(),b=aEnd.getTime(),c=bStart.getTime(),d=bEnd.getTime();if(![a,b,c,d].every(Number.isFinite)||a>=b||c>=d)return false;return a<d&&c<b;}
export type PossessionImpactInput={possessionId:string;stationIds:string[];startsAt:Date;endsAt:Date;status:string};
export type RunStopInput={stationId:string;sequence:number;arrivalAt?:Date;departureAt?:Date};
export function findPossessionConflicts(possessions:PossessionImpactInput[],runs:Array<{id:string;serviceNumber:string;serviceDate:string;status:string;departureAt:Date;arrivalAt:Date;stops:RunStopInput[]}>){
 const conflicts:Array<{possessionId:string;runId:string;serviceNumber:string;serviceDate:string;stationId:string;stopSequence:number;overlapStart:Date;overlapEnd:Date}>=[];
 for(const possession of possessions){if(!["approved","active"].includes(possession.status))continue;const stations=new Set(possession.stationIds);
  for(const run of runs){if(["cancelled","arrived"].includes(run.status))continue;for(const stop of run.stops){if(!stations.has(stop.stationId))continue;const start=stop.arrivalAt??run.departureAt,end=stop.departureAt??stop.arrivalAt??run.arrivalAt;if(!intervalsOverlap(possession.startsAt,possession.endsAt,start,end))continue;const overlapStart=new Date(Math.max(possession.startsAt.getTime(),start.getTime())),overlapEnd=new Date(Math.min(possession.endsAt.getTime(),end.getTime()));conflicts.push({possessionId:possession.possessionId,runId:run.id,serviceNumber:run.serviceNumber,serviceDate:run.serviceDate,stationId:stop.stationId,stopSequence:stop.sequence,overlapStart,overlapEnd});}}
 }
 return conflicts.sort((a,b)=>a.overlapStart.getTime()-b.overlapStart.getTime()||a.serviceNumber.localeCompare(b.serviceNumber));
}
export function summarizePossessionImpact(conflicts:Array<{possessionId:string;runId:string;serviceNumber:string;stationId:string}>){return {conflictCount:conflicts.length,affectedRunCount:new Set(conflicts.map(x=>x.runId)).size,affectedServiceCount:new Set(conflicts.map(x=>x.serviceNumber)).size,affectedStationCount:new Set(conflicts.map(x=>x.stationId)).size,byPossession:Object.fromEntries([...new Set(conflicts.map(x=>x.possessionId))].map(id=>[id,conflicts.filter(x=>x.possessionId===id).length]))};}
