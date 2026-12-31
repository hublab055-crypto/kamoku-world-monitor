// Seam between the ship's -Z nose / metre frame and planetary east/north.
import {geoLocal,terrainSurface} from "./geo.mjs?v=0.8y-harbor";
import {shipLocalToWorld,shipWorldToLocal} from "./shipboard.mjs?v=0.8n-crew-walking";
import {footprint,drivePose,stepDrive} from "./buggy-drive.mjs?v=20261231-bridge-decisions";
import {EXIT_RAMP,SHIP_STERN,SHIP_NOSE} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const SURFACE_HANDOFF_Z=EXIT_RAMP.end+2;
export function shipFrame(controller,site){
 if(!controller?.origin||!site||![site.lat,site.lon,site.yaw].every(Number.isFinite))return null;
 const at=geoLocal(controller.origin.lat,controller.origin.lon,site.lat,site.lon,controller.terrain.planet.radiusM);
 return {x:at.eastM,z:at.northM,yaw:site.yaw};
}
export function shipToSurfacePose(p,frame,ground){
 const pos=shipLocalToWorld(frame.x,frame.z,frame.yaw,p.x,p.z);
 const y=ground(pos.x,pos.z);
 return Number.isFinite(y)?{...p,...pos,y,yaw:wrap(p.yaw-frame.yaw)}:null;
}
export function surfaceToShipPose(p,frame,ground){
 const pos=shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z);
 const y=ground(pos.x,pos.z);
 return Number.isFinite(y)?{...p,...pos,y,yaw:wrap(p.yaw+frame.yaw)}:null;
}
export function canExitRamp(p){return !!p&&p.z>=SURFACE_HANDOFF_Z&&footprint(p).every(([,z])=>z>=EXIT_RAMP.end);}
export function canEnterRamp(p,frame,hatch){
 if(!hatch||!frame)return false;
 const local=shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z);
 return local.z<=Math.max(SURFACE_HANDOFF_Z,EXIT_RAMP.end+(p.spec?.halfLength??1.1)+1.2)&&local.z>=EXIT_RAMP.end&&footprint(p).every(([x,z])=>{
  const q=shipWorldToLocal(frame.x,frame.z,frame.yaw,x,z);return q.z>=EXIT_RAMP.end-.1&&Math.abs(q.x)<EXIT_RAMP.halfWidth-.08;
 });
}
export function approachingRamp(p,previous,frame,hatch){
 if(!canEnterRamp(p,frame,hatch)||!previous)return false;
 const a=shipWorldToLocal(frame.x,frame.z,frame.yaw,previous.x,previous.z),b=shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z);
 // Wheeled vehicles may reverse across the seam; only M-01 requires forward alignment.
 return b.z<a.z-1e-6&&(!p.spec?.mech||Math.abs(wrap(p.yaw+frame.yaw))<.35);
}
export function surfaceHullBlocked(p,frame){
 if(!frame)return false;
 return footprint(p).some(([x,z])=>{
  const q=shipWorldToLocal(frame.x,frame.z,frame.yaw,x,z);
  // The ramp belongs to the ship scene; enter only through its far end.
  return Math.abs(q.x)<=SHIP_HALF_WIDTH+.25&&q.z>=SHIP_NOSE-.3&&q.z<=SHIP_STERN+.15||
   Math.abs(q.x)<=EXIT_RAMP.halfWidth+.10&&q.z>SHIP_STERN&&q.z<EXIT_RAMP.end;
 });
}
export function surfaceHeight(controller,x,z){
 if(!controller?.terrain)return null;
 const at=controller.locationAt(x,z),g=terrainSurface(controller.terrain,at.lat,at.lon);
 return g.water||g.river||g.lake||!Number.isFinite(g.elevationM)?null:g.elevationM;
}
export function surfacePoseSnapshot(p,controller,bodyId){
 const g=controller.locationAt(p.x,p.z);return {bodyId,lat:g.lat,lon:g.lon,yaw:wrap(p.yaw),wheelAngle:p.wheelAngle??0};
}
export function restoreSurfacePose(data){
 return data&&typeof data.bodyId==="string"&&[data.lat,data.lon,data.yaw].every(Number.isFinite)&&Math.abs(data.lat)<=90&&Math.abs(data.lon)<=180?
 {bodyId:data.bodyId,lat:data.lat,lon:data.lon,yaw:wrap(data.yaw),wheelAngle:Number.isFinite(data.wheelAngle)?data.wheelAngle:0}:null;
}
export function parkedSurfacePose(saved,controller,bodyId,spec){
 if(!saved||saved.bodyId!==bodyId||!controller)return null;
 const at=geoLocal(controller.origin.lat,controller.origin.lon,saved.lat,saved.lon,controller.terrain.planet.radiusM);
 const y=surfaceHeight(controller,at.eastM,at.northM);
 return Number.isFinite(y)?{...drivePose("parking",spec),x:at.eastM,z:at.northM,y,yaw:saved.yaw,wheelAngle:saved.wheelAngle??0}:null;
}
export function stepSurfaceDrive(p,input,dt,{ground,blocked=()=>false}){
 // No distance/radius gate. It is the same vehicle powertrain on streamed
 // planetary land, retaining tyre/gear/steering simulation.
 const q=stepDrive(p,input,dt,{surface:true,ground});
 return blocked(p,q)?{...p,speed:0,rpm:q.rpm,steer:q.steer}:q;
}
