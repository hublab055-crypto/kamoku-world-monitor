// Lower deck indexing table. Child pads are small vehicle turntables, with a
// separate oversize berth for the excavator's non-detached drawbar trailer.
export const CAROUSEL=Object.freeze({x:-1.8,z:10.5,radius:4.5,orbit:2.55,padRadius:1.9,speed:Math.PI/4});
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const slot=(i)=>{const a=-Math.PI*2/3+i*Math.PI*2/3;return Object.freeze({x:CAROUSEL.x+Math.sin(a)*CAROUSEL.orbit,z:CAROUSEL.z+Math.cos(a)*CAROUSEL.orbit,y:0,yaw:Math.PI});};
// Slot 0 = existing modular buggy; 1 & 2 = other compact vehicles.
export const CAROUSEL_SLOTS=Object.freeze([0,1,2].map(slot));
export const OVERSIZE_BERTH=Object.freeze({x:-4.75,z:18.0,y:0,yaw:Math.PI});
export const inCarousel=(p,margin=0)=>!!p&&Math.hypot(p.x-CAROUSEL.x,p.z-CAROUSEL.z)<=CAROUSEL.radius+margin;
export function carouselTransform(p,angle){
 const x=p.x-CAROUSEL.x,z=p.z-CAROUSEL.z,c=Math.cos(angle),s=Math.sin(angle);
 return {...p,x:CAROUSEL.x+c*x-s*z,z:CAROUSEL.z+s*x+c*z,yaw:wrap((p.yaw??0)+angle)};
}
export function carouselSlot(index,angle=0){return carouselTransform(CAROUSEL_SLOTS[index],angle);}
export function carouselClear({avatar,otherVehicle,driving=false,childMoving=false}={}){
 return !driving&&!childMoving&&!inCarousel(avatar,.35)&&!inCarousel(otherVehicle,1.45);
}
export class HangarCarousel{
 constructor(angle=0,children=[]){this.angle=Number.isFinite(angle)?wrap(angle):0;this.childAngles=Array.from({length:3},(_,i)=>Number.isFinite(children?.[i])?wrap(children[i]):0);this.motion=null;this.childMotion=null;}
 get currentAngle(){const m=this.motion;if(!m)return this.angle;const t=Math.min(1,m.elapsed/m.duration);return wrap(m.start+m.delta*t*t*(3-2*t));}
 childAngle(i){const m=this.childMotion;if(m?.index!==i)return this.childAngles[i]??0;const t=Math.min(1,m.elapsed/m.duration);return wrap(m.start+m.delta*t*t*(3-2*t));}
 slot(i){const p=carouselSlot(i,this.currentAngle);return {...p,yaw:wrap(p.yaw+this.childAngle(i))};}
 snapshot(){return {angle:this.angle,children:[...this.childAngles]};}
 rotate(direction){if(this.motion||this.childMotion||![1,-1].includes(direction))return false;const delta=direction*Math.PI*2/3;this.motion={start:this.angle,delta,elapsed:0,duration:Math.abs(delta)/CAROUSEL.speed};this.angle=wrap(this.angle+delta);return true;}
 rotateChild(index,direction){if(this.motion||this.childMotion||![0,1,2].includes(index)||![1,-1].includes(direction))return false;const start=this.childAngles[index],delta=direction*Math.PI/2;this.childMotion={index,start,delta,elapsed:0,duration:1.2};this.childAngles[index]=wrap(start+delta);return true;}
 tick(dt,blocked){if(blocked||!Number.isFinite(dt)||dt<=0)return;for(const key of ["motion","childMotion"]){const m=this[key];if(!m)continue;m.elapsed+=Math.min(.1,dt);if(m.elapsed>=m.duration)this[key]=null;}}
 get moving(){return !!(this.motion||this.childMotion);}
}
