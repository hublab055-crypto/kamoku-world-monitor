import {shipLocalToWorld,shipWorldToLocal} from "./shipboard.mjs?v=0.8n-crew-walking";
import {EXIT_RAMP,SHIP_STERN,SHIP_NOSE} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {surfaceHullBlocked,SURFACE_HANDOFF_Z} from "./buggy-surface-drive.mjs?v=20270101-bridge-five";
import {footprint} from "./buggy-drive.mjs?v=20270101-bridge-five";
import {advanceMechGait} from "./mech-motion.mjs?v=20261230-mech-navigation";
export const MECH_RETURN_RANGE=180;
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function planMechReturn(p,frame){
 if(!frame||!p||p.space||p.lift>.05||p.hull<=0||Math.hypot(p.x-frame.x,p.z-frame.z)>MECH_RETURN_RANGE)return null;
 const local=shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z),side=(local.x<0?-1:1)*(SHIP_HALF_WIDTH+p.spec.halfWidth+2),rear=EXIT_RAMP.end+5;
 const path=[];
 if(local.z<rear){
  if(local.z>=EXIT_RAMP.end+(p.spec.halfLength??1.6)-.05)path.push({x:local.x,z:rear,retreat:true});
  else {path.push({x:side,z:local.z},{x:side,z:rear});}
 }
 path.push({x:0,z:Math.max(rear,local.z>=rear?local.z:rear)},{x:0,z:SURFACE_HANDOFF_Z});
 return {frame:{...frame},path:path.map(q=>({...shipLocalToWorld(frame.x,frame.z,frame.yaw,q.x,q.z),retreat:q.retreat===true})),index:0};
}
export function advanceMechReturn(p,job,dt,{ground,blocked=()=>false}){
 const d=Math.max(0,Math.min(.05,dt)),target=job.path[job.index],final=job.index===job.path.length-1;
 if(!target||p.hull<=0||p.lift>.05)return {pose:p,failed:true};
 const dx=target.x-p.x,dz=target.z-p.z,len=Math.hypot(dx,dz),goal=target.retreat?p.yaw:len>.04?Math.atan2(dx,-dz):-job.frame.yaw;
 const turn=angle(p.yaw,goal),yaw=p.yaw+Math.max(-1.6*d,Math.min(1.6*d,turn));
 if(len<.04&&(!final||Math.abs(turn)<.04)){
  if(final)return {pose:{...p,x:target.x,z:target.z,yaw:-job.frame.yaw,speed:0,vx:0,vz:0,vy:0,gaitBlend:0},done:true};
  job.index++;return {pose:p};
 }
 const step=Math.abs(turn)>.18?0:Math.min(len,d*4.2),x=p.x+(len?dx/len*step:0),z=p.z+(len?dz/len*step:0),y=ground(x,z);
 const q={...p,x,y,z,yaw,speed:d?step/d:0,vx:d?(x-p.x)/d:0,vz:d?(z-p.z)/d:0,vy:0,flightEngaged:false,boostMode:false,thrust:false,lift:0,actionTime:Math.max(0,(p.actionTime??0)-d),ejectTime:Math.max(0,(p.ejectTime??0)-d),mechStance:1,spec:{...p.spec,eyeHeight:4.42},...advanceMechGait(p,{forward:step>0?1:0,side:0,speed:d?step/d:0,running:false,air:false,dt:d})};
 if(!Number.isFinite(y)||Math.abs(y-p.y)>.45||footprint(q).some(([x,z])=>!Number.isFinite(ground(x,z)))||surfaceHullBlocked(q,job.frame)&&!(target.retreat&&surfaceHullBlocked(p,job.frame))||blocked(p,q))return {pose:{...p,speed:0,vx:0,vz:0},failed:true};
 return {pose:q};
}
export function mechTelemetry(p,contacts,home,yaw=p.yaw){
 const horizontal=Number.isFinite(p.vx)&&Number.isFinite(p.vz)?Math.hypot(p.vx,p.vz):Math.abs(p.speed??0),vertical=p.vy??0;
 const point=t=>{const dx=t.x-p.x,dz=t.z-p.z,dy=(t.y??p.y)-p.y,bearing=Math.atan2(dx,-dz),relative=angle(yaw,bearing);return {distance:Math.hypot(dx,dz,dy),bearing:(bearing*180/Math.PI+360)%360,relative,vertical:dy};};
 return {speedKmh:Math.hypot(horizontal,vertical)*3.6,altitude:p.space?p.y:p.y??0,agl:p.lift??0,climb:Math.atan2(vertical,horizontal)*180/Math.PI,vertical,heading:(yaw*180/Math.PI+360)%360,home:home?point(home):null,contacts:contacts.slice(0,12).map(t=>({...point(t),id:t.id}))};
}
