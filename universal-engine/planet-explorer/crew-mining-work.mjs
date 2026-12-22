// NPC excavator work uses the physical bucket reach and the same cargo ledger
// as manual operation. These helpers choose reachable arm poses, they do not
// mint resources or bypass any excavation validation.
import {ARM_LIMITS,bucketWorldPoint,bucketOverBed,cargoMass,BED_LIMIT_KG} from "./excavator-work.mjs";
const candidates=(lo,hi,step)=>Array.from({length:Math.floor((hi-lo)/step)+1},(_,i)=>lo+i*step);
const arms=(slews,booms,sticks,buckets,visit)=>{
 for(const slew of slews)for(const boom of booms)for(const stick of sticks)for(const bucket of buckets)visit({slew,boom,stick,bucket,dump:0});
};
export function scoopArm(p,target,ground){
 let best=null,score=Infinity;
 const bearing=Math.atan2(target.x-p.x,p.z-target.z)-p.yaw;
 const center=-bearing*180/Math.PI;
 const slews=candidates(-36,36,9).map(d=>((center+d+540)%360)-180);
 arms(slews,candidates(0,36,6),candidates(-95,-15,8),[-80,-65,-50,-35,-20,0,20],a=>{
  const q=bucketWorldPoint(p,a),d=Math.hypot(q.x-target.x,q.z-target.z);
  if(d>.85||d>=score)return;
  const g=ground(q.x,q.z),h=q.y-g;if(!Number.isFinite(g)||h<-.25||h>.78)return;
  const s=d+Math.abs(h-.2)*.2;if(s<score){score=s;best=a;}
 });return best;
}
export function loadArm(p){
 let found=null;
 // Most combinations are rejected by the bed envelope; stop at the first valid one.
 arms(candidates(-180,180,15),[36,30,24,18,12,6,0],candidates(-95,-15,8),[45,35,25,20],a=>{if(!found&&bucketOverBed(p,a))found=a;});
 return found;
}
export function approachArm(current,goal,dt){
 const arm={...current};let ready=true;
 for(const [k,[lo,hi,rate]] of Object.entries(ARM_LIMITS)){
  const currentValue=Number.isFinite(arm[k])?arm[k]:0;
  const diff=goal[k]-currentValue,step=Math.min(Math.abs(diff),Math.max(0,dt)*rate);
  arm[k]=Math.max(lo,Math.min(hi,currentValue+Math.sign(diff)*step));
  if(Math.abs(arm[k]-goal[k])>1e-5)ready=false;
 }
 return {arm,ready};
}
export function miningWorkDecision(cargo,hasTarget){
 const bucket=cargoMass(cargo.bucket),bed=cargoMass(cargo.bed);
 if(bed>0&&(bed>=400||bucket+bed>BED_LIMIT_KG||(!bucket&&!hasTarget)))return "haul";
 if(bucket>0)return "load";
 return hasTarget?"scoop":"search";
}
