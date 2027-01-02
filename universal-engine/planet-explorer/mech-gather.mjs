import {HARVEST_TYPES} from "./resource-harvest.mjs?v=ecology1";
import {plantSpec} from "./plant-catalog.mjs?v=ecology1";
export const GATHER_MODES={ore:"鉱物",organic:"有機物",both:"鉱物＋有機物"};
const RADIUS=60;
export function gatherJob(p,mode){
 return {x:p.x,z:p.z,mode,skip:new Set(),wait:0,stuck:0,status:"探索中"};
}
export function gatherTool(node){
 if(plantSpec(node.type)?.fruit)return node.fruitStage==="ripe"?"fruit":null;
 return HARVEST_TYPES[node.type]?.tool;
}
function choose(p,item,job,world){
 let best=null,nearest=Infinity;
 for(const raw of world.nodes){
  if(job.skip.has(raw.id)||Math.hypot(raw.x-job.x,raw.z-job.z)>RADIUS)continue;
  const d=Math.hypot(raw.x-p.x,raw.z-p.z);
  if(d>=nearest)continue;
  const node=world.harvest.visual(raw,world.day);
  if(!node)continue;
  const tool=gatherTool(node),ore=tool==="mine";
  if(!tool||job.mode!=="both"&&job.mode!==(ore?"ore":"organic"))continue;
  const hand=["hand","left"].find(slot=>{
   const id=item.gear[slot],unit=item.mechSystems.equipment[id];
   return unit?.condition>0&&!unit.jam&&(ore?["drill","hammer","grapple"].includes(id):id==="grapple"||tool==="axe"&&id==="axe");
  });
  if(!hand)continue;
  const y=world.ground(node.x,node.z);
  if(!Number.isFinite(y))continue;
  best={node,hand,tool,y};nearest=d;
 }
 return best;
}
// Keep the search fixed on its starting position. Steering goes through the
// normal walking collision test, and a blocked approach times out.
export function gatherStep(p,item,world,dt,work){
 const job=p.autoGather;
 if(!job||!(dt>0))return {};
 job.wait=Math.max(0,job.wait-dt);
 if(!job.target)job.target=choose(p,item,job,world);
 const target=job.target;
 if(!target){p.autoGather=null;return {done:true};}
 const {node,hand,tool,y}=target;
 const dx=node.x-p.x,dz=node.z-p.z,d=Math.hypot(dx,dz);
 const angle=Math.atan2(dx,-dz)-p.yaw,error=Math.atan2(Math.sin(angle),Math.cos(angle));
 const turn=Math.max(-1,Math.min(1,error/(1.6*dt)));
 job.status=(node.name||node.type)+" "+Math.round(d)+"m";
 if(Math.abs(error)>.09)return {turn};
 if(d>2.8){
  job.stuck=job.last!=null&&d>=job.last-.002?job.stuck+dt:0;
  job.last=d;
  if(job.stuck<2.5&&Math.hypot(p.x-job.x,p.z-job.z)<=RADIUS+1)return {forward:Math.min(1,(d-2.5)/1.4),turn};
 }else if(Math.abs(p.y-y)<2.5){
  if(job.wait>0)return {};
  const r=work(node,hand,tool);
  job.wait=.75;
  if(r?.ok){
   p.actionSlot=hand;p.actionTime=.45;
   if(!["fruit","collected"].includes(r.stage))return {};
  }
 }
 job.skip.add(node.id);job.target=null;job.last=null;job.stuck=0;
 return {};
}
