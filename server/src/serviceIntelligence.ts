export type PunctualityObservation = { scheduledAt: Date; actualAt: Date };
export function delayMinutes({scheduledAt,actualAt}:PunctualityObservation) {
  const scheduled=scheduledAt.getTime(),actual=actualAt.getTime();
  if(!Number.isFinite(scheduled)||!Number.isFinite(actual)) throw new Error("Observation timestamps must be valid dates");
  return Math.round((actual-scheduled)/60000);
}
export function summarizeReliability(records:Array<{serviceId:string;varianceMinutes:number}>) {
  const byService=new Map<string,{serviceId:string;observations:number;onTime:number;delayed:number;early:number;totalDelayMinutes:number}>();
  for(const item of records){
    if(!Number.isInteger(item.varianceMinutes)) throw new Error("Variance must be an integer");
    const row=byService.get(item.serviceId)||{serviceId:item.serviceId,observations:0,onTime:0,delayed:0,early:0,totalDelayMinutes:0};
    row.observations++;row.totalDelayMinutes+=Math.max(0,item.varianceMinutes);
    if(item.varianceMinutes>5)row.delayed++;else if(item.varianceMinutes< -5)row.early++;else row.onTime++;
    byService.set(item.serviceId,row);
  }
  return [...byService.values()].map(row=>({...row,onTimePercent:row.observations?Math.round(row.onTime/row.observations*1000)/10:0,averagePositiveDelayMinutes:row.observations?Math.round(row.totalDelayMinutes/row.observations*10)/10:0})).sort((a,b)=>a.serviceId.localeCompare(b.serviceId));
}
export type WorkOrderStatus="planned"|"in_progress"|"completed"|"cancelled";
const workOrderTransitions:Record<WorkOrderStatus,WorkOrderStatus[]>={planned:["in_progress","cancelled"],in_progress:["completed","cancelled"],completed:[],cancelled:[]};
export const canTransitionWorkOrder=(from:WorkOrderStatus,to:WorkOrderStatus)=>workOrderTransitions[from]?.includes(to)??false;
export function maintenanceSlaHours(priority:"critical"|"high"|"normal"|"low"){return ({critical:4,high:24,normal:72,low:120})[priority];}
