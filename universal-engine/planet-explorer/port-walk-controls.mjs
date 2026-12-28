// The port shares the game's keyboard, MOVE stick, CAMERA stick and viewport gestures.
import {rotatingHabitat} from "./rotating-habitat.mjs?v=20261228-terraces";
import {ringRay,ringDeltaZ,ringRideHeight} from "./station-rings.mjs?v=20261228-station-greenery";
import {isCity} from "./station-city.mjs?v=20261228-station-greenery";
import {walkCarrier} from "./carrier-port.mjs?v=20261228-station-greenery";

export const PORT_EYE_HEIGHT=1.62;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const axis=n=>Number.isFinite(n)?clamp(n,-1,1):0;
export function lookPort(person,dx,dy){
 if(!person||!Number.isFinite(dx)||!Number.isFinite(dy))return false;
 person.yaw+=dx*.006;person.pitch=clamp(person.pitch-dy*.006,-1.4,1.4);return true;
}
// World-space floor point from precisely the same 75-degree perspective as the deck renderer.
export function portFloorPoint(person,u,v,aspect,portId){
 if(!person||![u,v,aspect,person.yaw,person.pitch].every(Number.isFinite)||aspect<=0||u<0||u>1||v<0||v>1)return null;
 const sy=Math.sin(person.yaw),cy=Math.cos(person.yaw),sp=Math.sin(person.pitch),cp=Math.cos(person.pitch);
 const k=Math.tan(75*Math.PI/360),a=(2*u-1)*aspect*k,b=(1-2*v)*k;
 const rayX=sy*cp+a*cy-b*sy*sp,rayY=sp+b*cp,rayZ=-cy*cp+a*sy+b*cy*sp;
 if(rotatingHabitat(portId)&&isCity(person))return person.ringTransfer||person.ringRide?null:ringRay(person,[rayX,rayY,rayZ],ringRideHeight(person));
 if(rayY>=-.025)return null;
 const t=-PORT_EYE_HEIGHT/rayY;
 if(t*Math.hypot(rayX,rayZ)>120)return null;
 return {x:person.x+t*rayX,z:person.z+t*rayZ};
}
export class PortWalkControls{
 constructor(){this.person=null;this.target=null;this.blockedFor=0;}
 bind(person){if(this.person!==person){this.cancel();this.person=person;}}
 cancel(){this.target=null;this.blockedFor=0;}
 aim(point){if(!point||![point.x,point.z].every(Number.isFinite))return false;this.target={...point};this.blockedFor=0;return true;}
 update(d,dt,input={},paused=false){
  const p=d?.visitor;this.bind(p);if(!p)return 0;
  if(paused||p.ringTransfer){this.cancel();return walkCarrier(d,dt);}
  if(p.ringRide){this.cancel();return walkCarrier(d,dt,input);}
  const axes={forward:axis(input.forward),strafe:axis(input.strafe),turn:axis(input.turn),pitch:axis(input.pitch)};
  if(Math.abs(axes.forward)+Math.abs(axes.strafe)+Math.abs(axes.turn)>.05)this.cancel();
  if(!this.target)return walkCarrier(d,dt,axes);
  const looping=rotatingHabitat(d.portId)&&isCity(p),deltaZ=z=>looping&&isCity(p)?ringDeltaZ(z,p.z):z-p.z;
  const dx=this.target.x-p.x,dz=deltaZ(this.target.z),distance=Math.hypot(dx,dz);
  if(distance<.12){this.cancel();return walkCarrier(d,dt,axes);}
  // Select direction relative to current view: looking around never teleports or bypasses a gate.
  const step=Math.min(.12,Math.max(0,dt)),speed=Math.min(1,distance/Math.max(.001,6*step));
  const moved=walkCarrier(d,dt,{forward:(dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw))/distance*speed,strafe:(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/distance*speed});
  if(step>0){this.blockedFor=moved<.002?this.blockedFor+step:0;if(this.blockedFor>.35||Math.hypot(this.target.x-p.x,deltaZ(this.target.z))<.12)this.cancel();}
  return moved;
 }
}
