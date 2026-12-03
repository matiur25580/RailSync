export type ReinstatementCheck={key:string;passed:boolean;note:string};
export type CloseoutStatus="submitted"|"accepted"|"rework_required";
export const requiredReinstatementChecks=["worksite_cleared","materials_removed","station_assets_inspected","operational_handover_recorded"] as const;
export function validateReinstatementChecks(checks:ReinstatementCheck[]){
 const byKey=new Map(checks.map(c=>[c.key,c]));
 return requiredReinstatementChecks.every(key=>{const item=byKey.get(key);return !!item&&item.passed&&item.note.trim().length>=5;})&&checks.length===requiredReinstatementChecks.length;
}
export function canDecideCloseout(status:CloseoutStatus,next:Exclude<CloseoutStatus,"submitted">){return status==="submitted"&&(next==="accepted"||next==="rework_required");}
export function validEvidenceReferences(refs:string[]){return refs.length<=20&&refs.every(ref=>/^(vault|s3|gs):\/\/[A-Za-z0-9._\-/]+$/.test(ref)&&!ref.includes(".."));}
