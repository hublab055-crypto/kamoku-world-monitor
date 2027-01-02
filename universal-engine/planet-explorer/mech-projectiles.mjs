import {gunMount} from "./m01-mount.mjs?v=m01-water7";
import {mechFlightPoint} from "./mech-motion.mjs?v=m01-water7";
import {clearMechDefenseEffects} from "./mech-defense.mjs?v=20261228-mech-arsenal";
// Fictional game projectile/particle simulation in scene coordinates.
const SPEED={cannon:55,missile:36,autocannon:76,shotgun:49};
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const direction=(yaw,pitch)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
const add=(a,b,s=1)=>a.map((x,i)=>x+b[i]*s);
const center=t=>[t.x,t.y,t.z];
// Far intersection of the reticle ray and the sphere centred on the muzzle.
// This preserves the weapon's full travel even for a displaced chase camera.
function reticlePoint(from,{eye,direction},range){
 const ray=norm(direction),offset=from.map((v,i)=>v-eye[i]);
 const along=offset.reduce((sum,v,i)=>sum+v*ray[i],0);
 const side=add(offset,ray,-along);
 const depth=along+Math.sqrt(Math.max(0,range*range-side.reduce((sum,v)=>sum+v*v,0)));
 return add(eye,ray,depth);
}
export function launchMechShot(p,gear,yaw,pitch,target,launchIndex=0,launchCount=1){
 const id=gear.id,aim=direction(yaw,pitch);
 const lateral=id==="missile"?((launchIndex%4)-1.5)*.25:0,vertical=id==="missile"?Math.floor(launchIndex/4)*.28:0;
 const from=gear.slot==="shoulder"?mechFlightPoint(p,[-1.03+lateral,(id==="missile"?4.51:4.44)+vertical,id==="missile"?-.465:-.305])
  :gunMount(p,gear.slot,yaw,pitch).muzzle;
 const hand=gear.slot==="hand"||gear.slot==="left";
 const pilot=[p.x,p.y+(p.spec?.eyeHeight??4.42),p.z];
 const sightPoint=hand&&gear.sightCamera?reticlePoint(from,gear.sightCamera,gear.range)
  :hand?add(pilot,aim,gear.range):null;
 const point=target?center(target):sightPoint;
 const delta=point?.map((x,i)=>x-from[i]);
 const aimDistance=delta?Math.hypot(...delta):gear.range;
 const dir=delta?norm(delta):aim;
 p.shotSerial=(p.shotSerial??0)+1;
 const shot={id:p.shotSerial,kind:id,slot:gear.slot,origin:from,aimDistance,position:from,previous:from,dir,speed:SPEED[id]??50,remaining:hand&&!target?aimDistance:gear.range,damage:gear.damage,target:id==="missile"?target?.id:null,trail:[from]};
 p.shots=[...(p.shots??[]),shot].slice(-48);
 p.flashes=[...(p.flashes??[]),{id:shot.id,slot:gear.slot,position:from,life:.13}].slice(-24);
 return shot;
}
export function launchMechCase(p,slot,yaw){
 const side=slot==="shoulder"?-.68:slot==="left"?-1.14:1.14;
 const position=[p.x+Math.cos(yaw)*side,p.y+(slot==="shoulder"?4.3:3.55),p.z+Math.sin(yaw)*side];
 p.caseSerial=(p.caseSerial??0)+1;
 p.cases=[...(p.cases??[]),{id:p.caseSerial,position,velocity:[Math.cos(yaw)*2.8,1.9,Math.sin(yaw)*2.8],life:1.4,spin:0}].slice(-40);
}
// Earliest intersection of a moving point and a target sphere.
function contactTime(a,b,t){
 const d=b.map((x,i)=>x-a[i]),m=a.map((x,i)=>x-center(t)[i]),r=t.radius??.85;
 const A=d.reduce((sum,x)=>sum+x*x,0),B=m.reduce((sum,x,i)=>sum+x*d[i],0),C=m.reduce((sum,x)=>sum+x*x,0)-r*r;
 if(C<=0)return 0;if(!A||B>0||B*B<A*C)return Infinity;
 const u=(-B-Math.sqrt(B*B-A*C))/A;return u>=0&&u<=1?u:Infinity;
}
export function advanceMechShots(p,dt,contacts,hit,ground){
 const step=Math.min(.16,Math.max(0,dt));if(!step)return;
 p.flashes=(p.flashes??[]).map(f=>({...f,life:f.life-step})).filter(f=>f.life>0);
 const live=contacts.filter(t=>t.faction==="hostile"&&t.hp>0&&Number.isFinite(t.y)),dead=new Set(),next=[];
 for(const s of p.shots??[]){
  if(s.remaining<=0)continue; // Last swept segment was visible for one frame.
  const target=s.kind==="missile"&&s.target!=null&&live.find(t=>t.id===s.target&&!dead.has(t.id));
  if(target){const d=norm(center(target).map((x,i)=>x-s.position[i]));s.dir=norm(add(s.dir,d,step*8));}
  const length=Math.min(s.remaining,s.speed*step),end=add(s.position,s.dir,length);
  let enemy=null,time=Infinity;for(const t of live){if(dead.has(t.id))continue;const u=contactTime(s.position,end,t);if(u<time){time=u;enemy=t;}}
  let groundTime=Infinity;if(ground)for(let i=1;i<=8;i++){const u=i/8,at=add(s.position,end.map((x,j)=>x-s.position[j]),u),h=ground(at[0],at[2]);if(Number.isFinite(h)&&at[1]<=h){groundTime=u;break;}}
  if(enemy&&time<=groundTime){const at=add(s.position,s.dir,length*time);const result=hit(enemy,s.damage);if(result===false||enemy.patrol?.hp<=0||enemy.enemy?.hp<=0||enemy.contact?.hp<=0)dead.add(enemy.id);p.flashes.push({id:s.id,position:at,life:.28,impact:true});}
  else if(groundTime!==Infinity)p.flashes.push({id:s.id,position:add(s.position,s.dir,length*groundTime),life:.22,impact:true});
  else if(s.remaining>length||s.kind==="autocannon"||s.kind==="shotgun")next.push({...s,previous:s.position,position:end,remaining:s.remaining-length,trail:s.kind==="missile"?[...(s.trail??[]),end].slice(-8):[]});
 }
 p.shots=next;
 p.cases=(p.cases??[]).map(c=>{const position=add(c.position,c.velocity,step),velocity=[c.velocity[0],c.velocity[1]-(p.space?0:9.8)*step,c.velocity[2]],h=ground?.(position[0],position[2]);if(Number.isFinite(h)&&position[1]<h+.07){position[1]=h+.07;velocity.fill(0);}return {...c,position,velocity,life:c.life-step,spin:c.spin+step*8};}).filter(c=>c.life>0);
}
export function clearMechEffects(p){p.shots=[];p.flashes=[];p.cases=[];clearMechDefenseEffects(p);}
