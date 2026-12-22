import {INNER_HATCH_Z} from "./ship-deck-operations.mjs?v=20261222-spherical-radar";
import {rampContactHeight} from "./ship-ramp-ground.mjs?v=20261222-walk-clearance";
import {driveSpec} from "./buggy-spec.mjs?v=20261220-free-bike";
import {DECK_RAMP,EXIT_RAMP,PARKING,SERVICE_BAY,SHIP_STERN,BUGGY_PARTS_RACK,ENGINE_SERVICE_BENCH} from "./ship-hangar-layout.mjs?v=20261222-walk-clearance";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DRIVE=Object.freeze({wheelRadius:.32,wheelbase:1.52,primaryRatio:3,chainRatio:3,mass:260,maxRPM:6000,idleRPM:900,maxSteer:.55,range:100});
export function drivePose(position,spec){const p=position==="service"?SERVICE_BAY:PARKING;return {x:p.x,z:p.z,y:0,yaw:Math.PI/2,speed:0,rpm:0,wheelAngle:0,steer:0,engine:false,spec:driveSpec(spec)};}
// Heading is clockwise from -Z, matching the avatar camera. Mesh yaw is its negative.
export function vehiclePoint(p,x,z){const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [p.x+c*x-s*z,p.z+s*x+c*z];}
export function footprint(p){const {halfWidth:w,halfLength:l}=p.spec??driveSpec();if(Number.isFinite(p.trailerAngle)){
 const c=Math.cos(p.trailerAngle),s=Math.sin(p.trailerAngle),hitch=.16;
 const trailer=[[-.86,.16],[.86,.16],[-.86,2.18],[.86,2.18]].map(([x,z])=>[c*x+s*(z-hitch),hitch-s*x+c*(z-hitch)]);
 return [[-w,-l],[w,-l],[-w,.16],[w,.16],...trailer].map(([x,z])=>vehiclePoint(p,x,z));
 }return [[-w,-l],[w,-l],[-w,l],[w,l]].map(([x,z])=>vehiclePoint(p,x,z));}
export function steeringInput(x){x=clamp(Number(x)||0,-1,1);return Math.abs(x)<=.12?0:Math.sign(x)*(Math.abs(x)-.12)/.88;}
// Vehicle steering is screen-relative and does not use the deliberately
// mirrored avatar strafe axis. Positive means the driver's right.
export function driverSteeringInput(stickX=0,right=false,left=false){
 return steeringInput((Number(stickX)||0)+Number(!!right)-Number(!!left));
}
export function drivingSurface(p,{hatch=false,ground=null,surface=false,innerHatch=true}={}){
 const corners=footprint(p);
 if(surface){
  if(!ground||corners.some(([x,z])=>!Number.isFinite(ground(x,z))))return null;
  const y=ground(p.x,p.z);return Number.isFinite(y)?y:null;
 }
 const xs=corners.map(q=>q[0]),zs=corners.map(q=>q[1]);
 // The rack can be narrower than the vehicle, so a corner-only test misses
 // a rack entirely inside the vehicle envelope. Check all fixture overlap.
 for(const b of [ENGINE_SERVICE_BENCH,BUGGY_PARTS_RACK]){
  if(Math.min(...xs)<b.x+b.width/2&&Math.max(...xs)>b.x-b.width/2&&Math.min(...zs)<b.z+b.depth/2&&Math.max(...zs)>b.z-b.depth/2)return null;
 }
 if(Math.min(...zs)<INNER_HATCH_Z+.14&&Math.max(...zs)>INNER_HATCH_Z-.14){
  if(!innerHatch)return null;
  // Only the footprint intersecting the gate slab matters, not corners far from it.
  const crossing=corners.filter(([,z])=>Math.abs(z-INNER_HATCH_Z)<=.14).map(([x])=>x);
  for(const [x,z] of corners)for(const [xx,zz] of corners)for(const gate of [INNER_HATCH_Z-.14,INNER_HATCH_Z+.14])
   if((z-gate)*(zz-gate)<0)crossing.push(x+(xx-x)*(gate-z)/(zz-z));
  if(crossing.some(x=>Math.abs(x)>EXIT_RAMP.halfWidth-.08))return null;
 }
 for(const [x,z] of corners){
  if(z<=SHIP_STERN){if(Math.abs(x)>SHIP_HALF_WIDTH-.3||z< -12.6)return null;
   if(z>DECK_RAMP.descentStart&&z<DECK_RAMP.end&&Math.abs(x-DECK_RAMP.x)<DECK_RAMP.halfWidth)return null;
   if(x>2&&z<2.15&&z>-5.4)return null;
  }else if(z<=EXIT_RAMP.end){if(!hatch||Math.abs(x)>EXIT_RAMP.halfWidth-.08)return null;}
  else if(!hatch||!ground||Math.hypot(x,z)>DRIVE.range||!Number.isFinite(ground(x,z)))return null;
 }
 return rampContactHeight(p.x,p.z,ground);
}
export function stepDrive(p,input,dt,world){
 if(!Number.isFinite(dt)||dt<=0)return p;
 dt=Math.min(dt,.05);const spec=p.spec??driveSpec();
 const throttle=clamp(Number(input.throttle)||0,0,1),brake=clamp(Number(input.brake)||0,0,1),dir=input.reverse?-1:1;
 let steer=clamp(Number(input.steer)||0,-1,1)*spec.maxSteer;
 const ratio=spec.ratio;
 const rpm=p.engine?Math.min(spec.maxRPM,Math.max(spec.idleRPM,Math.abs(p.speed)/spec.wheelRadius*ratio*60/(2*Math.PI),spec.idleRPM+throttle*1400)):0;
 const torque=p.engine?throttle*spec.torque*ratio*.85:0;
 let speed=p.speed+dir*torque*(1-brake)/spec.wheelRadius/spec.mass*dt;
 const drag=(.25+brake*7)*dt;speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-drag);
 const limit=world?.surface?spec.maxSpeed:p.z<SHIP_STERN-2?4.5:p.z<EXIT_RAMP.end+1.3?3.6:spec.maxSpeed;
 speed=clamp(speed,-Math.min(spec.twoWheeler?1.2:3.2,limit,spec.maxSpeed),Math.min(limit,spec.maxSpeed));
 let bank=0;
 if(spec.twoWheeler){
  const steerLimit=Math.atan2(6.5*spec.wheelbase,speed*speed);
  steer=clamp(steer,-steerLimit,steerLimit);
  const target=speed>1?clamp(Math.atan2(speed*speed*Math.tan(steer)/spec.wheelbase,9.81),-.58,.58):0;
  bank=(p.bank??0)+(target-(p.bank??0))*(1-Math.exp(-8*dt));
 }
 const yaw=p.yaw+speed*Math.tan(steer)/spec.wheelbase*dt;
 const q={...p,x:p.x+Math.sin(yaw)*speed*dt,z:p.z-Math.cos(yaw)*speed*dt,yaw,speed,rpm,steer,wheelAngle:(p.wheelAngle+speed/spec.wheelRadius*dt)%(2*Math.PI)};
 const y=drivingSurface(q,world);
 // Two axle contact points derive the chassis attitude, instead of floating
 // the level body above the ramp or burying its front wheels.
 const [fx,fz]=vehiclePoint(q,0,-spec.wheelbase/2),[bx,bz]=vehiclePoint(q,0,spec.wheelbase/2);
 const height=world?.surface?world.ground:(x,z)=>rampContactHeight(x,z,world?.ground);
 const fy=height?.(fx,fz),by=height?.(bx,bz);
 const pitch=Number.isFinite(fy)&&Number.isFinite(by)?Math.atan2(fy-by,spec.wheelbase):0;
 if(y===null||Math.abs(y-p.y)>Math.max(.08,spec.suspensionTravel)||world?.surface&&Math.abs(pitch)>Math.PI/5)return {...p,speed:0,rpm,steer,...(spec.twoWheeler?{bank:0}:{})};
 return {...q,y,pitch,...(spec.twoWheeler?{bank}:{})};
}
