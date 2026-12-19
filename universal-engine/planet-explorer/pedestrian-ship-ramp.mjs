import {EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20261219-carousel-salvage";
import {shipWorldToLocal,shipLocalToWorld} from "./shipboard.mjs";
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Ship interior forward is -Z; the planet controller's forward is +north.
export const walkingShipYaw=(worldYaw,shipYaw)=>wrap(Math.PI-worldYaw+shipYaw);
export const walkingWorldYaw=(localYaw,shipYaw)=>wrap(Math.PI-localYaw+shipYaw);
export const RAMP_TOE=EXIT_RAMP.end;
export function pedestrianRampEntry(previous,next,frame,open){
 if(!open||!previous||!next||!frame||![previous.x,previous.z,next.x,next.z,frame.x,frame.z,frame.yaw].every(Number.isFinite))return null;
 const from=shipWorldToLocal(frame.x,frame.z,frame.yaw,previous.x,previous.z),to=shipWorldToLocal(frame.x,frame.z,frame.yaw,next.x,next.z);
 if(from.z<RAMP_TOE-.03||to.z>=RAMP_TOE||to.z>=from.z)return null;
 const f=(from.z-RAMP_TOE)/(from.z-to.z),x=from.x+(to.x-from.x)*Math.max(0,Math.min(1,f));
 if(Math.abs(x)>EXIT_RAMP.halfWidth-.30||Math.abs(to.x)>EXIT_RAMP.halfWidth-.30)return null;
 return {x:to.x,z:Math.max(EXIT_RAMP.start+.1,Math.min(RAMP_TOE-.10,to.z))};
}
export function pedestrianRampExit(frame,local,yaw){
 const p=shipLocalToWorld(frame.x,frame.z,frame.yaw,local.x,RAMP_TOE+.15);
 return {...p,yaw:walkingWorldYaw(yaw,frame.yaw)};
}
