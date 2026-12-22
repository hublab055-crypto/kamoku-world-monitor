// Local game simulation for the manually operated and conquest deck guns.
// Coordinates are ship-local (ground) or encounter-space (space); runtime only.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,f)=>a.map((n,k)=>n+(b[k]-n)*f);
const distance=(a,b)=>Math.hypot(...a.map((n,k)=>n-b[k]));
export function turretMuzzle(mount,yaw=0,pitch=0,side=0){
 const d=[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
 const length=mount.weapon==="missile"?1.88:2.65;
 return {direction:d,origin:[mount.x+Math.cos(yaw)*side+d[0]*length,mount.y+.63+d[1]*length,mount.z-Math.sin(yaw)*side+d[2]*length]};
}
export function aimedContact(origin,direction,contacts,range){
 return contacts.map(t=>{const p=t.local.map((n,k)=>n-origin[k]),r=Math.hypot(...p);return {t,r,dot:p.reduce((a,n,k)=>a+n*direction[k],0)/Math.max(1,r)};})
  .filter(q=>q.r<=range&&q.dot>.995&&q.t.hp>0).sort((a,b)=>a.r-b.r)[0]?.t||null;
}
export function groundFlightEnd(origin,end,height){
 if(!height)return {end,ground:false};
 const span=distance(origin,end),steps=Math.max(1,Math.ceil(span/3));
 let last=origin;
 for(let k=1;k<=steps;k++){
  const p=lerp(origin,end,k/steps),h=height(p[0],p[2]);
  if(Number.isFinite(h)&&p[1]<=h){
   let a=last,b=p;
   for(let n=0;n<8;n++){const mid=lerp(a,b,.5),y=height(mid[0],mid[2]);if(Number.isFinite(y)&&mid[1]<=y)b=mid;else a=mid;}
   return {end:b,ground:true};
  }
  last=p;
 }
 return {end,ground:false};
}
export function flightPoint(shot,f=1-shot.remaining/shot.duration){return lerp(shot.origin,shot.end,clamp(f,0,1));}
export class TurretFlights{
 constructor(){this.shots=[];this.impacts=[];this.sequence=0;this.lastManual=null;this.track=false;}
 launch({scene,origin,end,weapon="pulse",targetId=null,damage=25,ground=false,manual=false,mountId=null}){
  if(![origin,end].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))return null;
  const duration=clamp(distance(origin,end)/(scene==="ground"?150:600),.28,2.5);
  const shot={id:++this.sequence,scene,origin:[...origin],end:[...end],duration,remaining:duration,weapon,targetId,damage,ground,manual,mountId};
  this.shots.push(shot);if(manual)this.lastManual=shot.id;return shot;
 }
 advance(scene,dt,resolve,before){
  const step=clamp(Number.isFinite(dt)?dt:0,0,.12);if(!step)return;
  for(const e of this.impacts)if(e.scene===scene)e.remaining-=step;
  this.impacts=this.impacts.filter(e=>e.remaining>0);
  const keep=[];
  for(const shot of this.shots){
   if(shot.scene!==scene){keep.push(shot);continue;}
   before?.(shot);
   shot.remaining=Math.max(0,shot.remaining-step);
   if(shot.remaining>1e-8){keep.push(shot);continue;}
   const hit=shot.targetId!=null&&Boolean(resolve?.(shot));
   const kind=hit?"hit":shot.impactKind|| (shot.ground?"ground":"range");
   this.impacts.push({id:shot.id,scene,position:[...shot.end],kind,remaining:.65,duration:.65,manual:shot.manual,mountId:shot.mountId});
  }
  this.shots=keep;
 }
 clear(scene){this.shots=this.shots.filter(s=>s.scene!==scene);this.impacts=this.impacts.filter(e=>e.scene!==scene);}
 tracked(scene){
  if(!this.track||this.lastManual===null)return null;
  const shot=this.shots.find(s=>s.id===this.lastManual&&s.scene===scene);
  if(shot)return {position:flightPoint(shot),end:shot.end,origin:shot.origin,impact:false};
  const effect=this.impacts.find(e=>e.id===this.lastManual&&e.scene===scene);
  return effect?{position:effect.position,end:effect.position,impact:true}:null;
 }
}
