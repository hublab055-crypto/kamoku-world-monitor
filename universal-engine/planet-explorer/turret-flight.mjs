import {pivot} from "./hull-clearance.mjs";
// Local game simulation for the manually operated and conquest deck guns.
// Coordinates are ship-local (ground) or encounter-space (space); runtime only.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,f)=>a.map((n,k)=>n+(b[k]-n)*f);
const distance=(a,b)=>Math.hypot(...a.map((n,k)=>n-b[k]));
export function turretMuzzle(mount,yaw=0,pitch=0,side=0){
 const d=[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
 const length=mount.weapon==="missile"?1.88:mount.weapon==="machinegun"?1.95:2.65;
 return {direction:d,origin:[mount.x+Math.cos(yaw)*side+d[0]*length,pivot(mount)[1]+d[1]*length,mount.z-Math.sin(yaw)*side+d[2]*length]};
}
export function aimedContact(origin,direction,contacts,range){
 return contacts.map(t=>{const p=t.local.map((n,k)=>n-origin[k]),r=Math.hypot(...p);return {t,r,dot:p.reduce((a,n,k)=>a+n*direction[k],0)/Math.max(1,r)};})
  .filter(q=>q.r<=range&&q.dot>.995&&q.t.hp>0).sort((a,b)=>a.r-b.r)[0]?.t||null;
}
export function groundFlightEnd(origin,end,height){
 if(!height)return {end,ground:false};
 const span=distance(origin,end),steps=Math.max(1,Math.min(30,Math.ceil(span/3)));
 // A missing/temporarily unavailable terrain sample must never swallow a shot.
 const sample=(x,z)=>{try{return height(x,z);}catch(_){return null;}};
 let last=origin;
 for(let k=1;k<=steps;k++){
  const p=lerp(origin,end,k/steps),h=sample(p[0],p[2]);
  if(Number.isFinite(h)&&p[1]<=h){
   let a=last,b=p;
   for(let n=0;n<8;n++){const mid=lerp(a,b,.5),y=sample(mid[0],mid[2]);if(Number.isFinite(y)&&mid[1]<=y)b=mid;else a=mid;}
   return {end:b,ground:true};
  }
  last=p;
 }
 return {end,ground:false};
}
export function flightPoint(shot,f=1-shot.remaining/shot.duration){return lerp(shot.origin,shot.end,clamp(f,0,1));}
export function validFlight({origin,end}){
 return [origin,end].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
}
// Render the initial muzzle burst from the same live flight as the shell.
// The flight age advances only on visual frames, so frame stalls cannot consume
// the entire flash before it has been displayed.
export function deckFlightVisuals(shot){
 const age=shot.age??Math.max(0,shot.duration-shot.remaining),progress=1-shot.remaining/shot.duration,r=shot.weapon==="missile"?.85:shot.weapon==="machinegun"?.22:.48;
 const dots=[];
 const flash=shot.weapon==="machinegun"?.18:.22;
 if(age<flash){
  const a=Math.max(.15,1-age/flash),scale=shot.weapon==="machinegun"?.55:1;
  dots.push({position:shot.origin,radius:(.65+.65*a)*scale,color:[1,.55,.12],alpha:a,kind:"muzzle"});
  dots.push({position:shot.origin,radius:(.3+.3*a)*scale,color:[1,.98,.72],alpha:1,kind:"muzzle-core"});
 }
 if(shot.weapon==="missile"){
  const head=flightPoint(shot),delta=shot.end.map((n,k)=>n-shot.origin[k]),len=Math.hypot(...delta)||1,dir=delta.map(n=>n/len);
  // Engine plume is attached to the moving game model on every frame.
  for(let k=9;k>=1;k--){const f=k/9,p=head.map((n,i)=>n-dir[i]*(.65+5*f));dots.push({position:p,radius:.27+f*.5,color:f<.36?[.55,.88,1]:[1,.54,.13],alpha:(1-f*.82),kind:"exhaust"});}
  for(let k=12;k>=1;k--){const f=progress-k*.28/12/shot.duration;if(f<0)continue;dots.push({position:flightPoint(shot,f),radius:.55+k*.065,color:[.67,.71,.75],alpha:(1-k/13)*.28,kind:"smoke"});}
 }else for(let k=12;k>=1;k--){
  const f=progress-k*.14/12/shot.duration;if(f<0)continue;
  dots.push({position:flightPoint(shot,f),radius:r*(1.25-k*.06),color:[1,.64,.16],alpha:1-k*.064,kind:"trail"});
 }
 dots.push({position:flightPoint(shot),radius:r,color:[1,.96,.62],alpha:1,kind:"shell"});
 return dots;
}
export class TurretFlights{
 constructor(){this.shots=[];this.impacts=[];this.sequence=0;this.lastManual=null;this.track=true;}
 launch({scene,origin,end,weapon="pulse",targetId=null,damage=25,ground=false,manual=false,mountId=null,guided=false}){
  if(!validFlight({origin,end}))return null;
  const duration=clamp(distance(origin,end)/(scene==="ground"?150:600),.28,2.5);
  const shot={id:++this.sequence,scene,origin:[...origin],end:[...end],duration,remaining:duration,age:0,weapon,targetId,damage,ground,manual,mountId,guided};
  this.shots.push(shot);if(manual&&(weapon!=="machinegun"||!this.shots.some(s=>s.id===this.lastManual&&s.mountId===mountId)))this.lastManual=shot.id;return shot;
 }
 advance(scene,dt,resolve,before,collision){
  const step=clamp(Number.isFinite(dt)?dt:0,0,.12);if(!step)return;
  for(const e of this.impacts)if(e.scene===scene)e.remaining-=step;
  this.impacts=this.impacts.filter(e=>e.remaining>0);
  const keep=[];
  for(const shot of this.shots){
   if(shot.scene!==scene){keep.push(shot);continue;}
   before?.(shot);
   const from=flightPoint(shot);
   shot.age+=step;
   shot.remaining=Math.max(0,shot.remaining-step);
   const to=flightPoint(shot);
   const event=collision?.(shot,from,to);
   if(event){shot.end=[...event.point];shot.targetId=event.targetId??null;shot.ground=!!event.ground;shot.remaining=0;}
   if(shot.remaining>1e-8){keep.push(shot);continue;}
   const hit=shot.targetId!=null&&(!collision||!!event?.targetId)&&Boolean(resolve?.(shot));
   const kind=hit?"hit":shot.impactKind|| (shot.ground?"ground":"range");
   this.impacts.push({id:shot.id,scene,position:[...shot.end],kind,weapon:shot.weapon,remaining:.65,duration:.65,manual:shot.manual,mountId:shot.mountId});
  }
  this.shots=keep;
 }
 clear(scene){this.shots=this.shots.filter(s=>s.scene!==scene);this.impacts=this.impacts.filter(e=>e.scene!==scene);}
 tracked(scene){
  if(!this.track||this.lastManual===null)return null;
  const shot=this.shots.find(s=>s.id===this.lastManual&&s.scene===scene);
  if(shot)return {position:flightPoint(shot),end:shot.end,origin:shot.origin,mountId:shot.mountId,impact:false};
  const effect=this.impacts.find(e=>e.id===this.lastManual&&e.scene===scene);
  return effect?{position:effect.position,end:effect.position,mountId:effect.mountId,impact:true}:null;
 }
}
