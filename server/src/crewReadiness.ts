export type QualificationStatus="active"|"suspended"|"revoked";
export type CrewDuty="driver"|"guard"|"conductor"|"technician"|"station_supervisor";
export function qualificationIsCurrent(input:{status:QualificationStatus;issuedAt:Date;expiresAt:Date},at=new Date()){return input.status==="active"&&input.issuedAt.getTime()<=at.getTime()&&input.expiresAt.getTime()>at.getTime();}
export function calculateDutyExposure(assignments:Array<{startsAt:Date;endsAt:Date;status:string}>,at=new Date()){
 const windowStart=at.getTime()-24*60*60*1000,now=at.getTime();
 const relevant=assignments.filter(x=>["assigned","confirmed","completed"].includes(x.status)&&x.startsAt.getTime()<now&&x.endsAt.getTime()>windowStart);
 const intervals=relevant.map(x=>({start:Math.max(windowStart,x.startsAt.getTime()),end:Math.min(now,x.endsAt.getTime())})).sort((a,b)=>a.start-b.start);
 let total=0,cursor=windowStart;for(const item of intervals){const start=Math.max(item.start,cursor);if(item.end>start)total+=item.end-start;cursor=Math.max(cursor,item.end);}
 const previous=assignments.filter(x=>["assigned","confirmed","completed"].includes(x.status)&&x.endsAt.getTime()<=now).sort((a,b)=>b.endsAt.getTime()-a.endsAt.getTime())[0];
 const restHours=previous?Math.max(0,(now-previous.endsAt.getTime())/3600000):null;
 const dutyHoursLast24h=Math.round(total/3600000*100)/100;
 return {dutyHoursLast24h,restHoursSinceLastDuty:restHours===null?null:Math.round(restHours*100)/100,flags:[...(dutyHoursLast24h>12?["DUTY_EXPOSURE_OVER_12H"]:[]),...(restHours!==null&&restHours<10?["REST_GAP_UNDER_10H"]:[])]};
}
