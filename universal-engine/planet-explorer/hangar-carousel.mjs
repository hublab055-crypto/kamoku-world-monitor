// Ship coordinates: +Z aft. Slot A starts at the hatch, D opposite.
export const STERN_Z=24.5;
// Metres: enlarge the stationary hub and move all six pads outward together.
export const CAROUSEL=Object.freeze({x:0,z:8.5,radius:9.3,orbit:6.35,padRadius:2.85,hub:3.4,speed:Math.PI/4});
export const SLOT_NAMES="ABCDEF", STEP=2*Math.PI/SLOT_NAMES.length;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function carouselSlot(index,angle=0){
 const a=index*STEP+angle,x=-Math.sin(a)*CAROUSEL.orbit,z=CAROUSEL.z+Math.cos(a)*CAROUSEL.orbit;
 return {x,z,y:0,yaw:Math.atan2(-x,z-STERN_Z)};
}
export const CAROUSEL_SLOTS=Object.freeze(Array.from(SLOT_NAMES,(_,i)=>Object.freeze(carouselSlot(i))));
export const inCarousel=(p,margin=0)=>!!p&&Math.hypot(p.x-CAROUSEL.x,p.z-CAROUSEL.z)<=CAROUSEL.radius+margin;
export const atHub=p=>!!p&&Math.hypot(p.x-CAROUSEL.x,p.z-CAROUSEL.z)<=CAROUSEL.hub-.35;
export function carouselClear({avatar,otherVehicle,driving=false,childMoving=false}={}){
 return !driving&&!childMoving&&(atHub(avatar)||!inCarousel(avatar,.35))&&!inCarousel(otherVehicle,1.45);
}
export class HangarCarousel{
 constructor(angle=0){this.angle=Number.isFinite(angle)?wrap(Math.round(angle/STEP)*STEP):0;this.motion=null;}
 get currentAngle(){const m=this.motion;if(!m)return this.angle;const t=Math.min(1,m.elapsed/m.duration);return wrap(m.start+m.delta*t*t*(3-2*t));}
 slot(i){return carouselSlot(i,this.currentAngle);}
 snapshot(){return {angle:this.angle};}
 rotate(direction){return [1,-1].includes(direction)&&this.start(direction*STEP);}
 align(index){return !this.motion&&this.start(wrap(-index*STEP-this.angle));}
 start(delta){
  if(this.motion||!Number.isFinite(delta))return false;
  if(Math.abs(delta)<1e-7)return true;
  this.motion={start:this.angle,delta,elapsed:0,duration:Math.abs(delta)/CAROUSEL.speed};
  this.angle=wrap(this.angle+delta);return true;
 }
 tick(dt,blocked){if(blocked||!Number.isFinite(dt)||dt<=0||!this.motion)return;
  this.motion.elapsed+=Math.min(.1,dt);if(this.motion.elapsed>=this.motion.duration)this.motion=null;}
 get moving(){return !!this.motion;}
}
