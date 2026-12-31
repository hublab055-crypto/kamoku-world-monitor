// Scheduled company traffic uses the stellar catalogue, not camera-relative
// random spawns. Real AU positions determine the direction of each compressed
// local departure/arrival leg; the middle of an interstellar leg is off-scene.
import {STAR_SYSTEMS,orbitalPosition,systemIdFor,bodyById} from "./solar-system.mjs?v=20261112-warp";
const vec=p=>[p.x,p.y,p.z];
export const STARWAY_ROUTES=Object.freeze([
 Object.freeze({id:"helios-aster",from:"terra",to:"aster-vale",period:240}),
 Object.freeze({id:"helios-lyra",from:"terra",to:"lyra-haven",period:300}),
 Object.freeze({id:"aster-lyra",from:"aster-vale",to:"lyra-haven",period:340})
]);
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const normalize=v=>{const d=Math.hypot(...v)||1;return v.map(n=>n/d);};
export function routeDirection(from,to,day=0){
 const a=orbitalPosition(from,day),b=orbitalPosition(to,day);
 if(!a||!b||from===to)return [0,0,-1];
 return normalize(vec(b).map((n,k)=>n-vec(a)[k]));
}
export function routeLegPose(from,to,body,progress,anchor,{day=0,lane=0,speed=150,distance=6000}={}){
 if(!valid(anchor)||!bodyById(from)||!bodyById(to)||!Number.isFinite(progress))return null;
 const t=Math.max(0,Math.min(1,progress)),direction=routeDirection(from,to,day);
 let offset,heading=1;
 if(from===to&&body===from){offset=180+Math.sin(Math.PI*t)*distance;heading=Math.cos(Math.PI*t);}
 else if(body===from&&t<.35)offset=180+t/.35*distance;
 else if(body===to&&t>.65)offset=-(180+(1-t)/.35*distance);
 else return null;
 const sideways=normalize([direction[2],0,-direction[0]]);
 return {position:anchor.map((n,k)=>n+direction[k]*offset+sideways[k]*lane),
  velocity:direction.map(n=>n*speed*heading),route:{from,to,progress:t}};
}
export function scheduledStarwayContacts(body,anchor,seconds,day=0){
 if(!valid(anchor)||!bodyById(body)||!Number.isFinite(seconds))return [];
 const system=systemIdFor(body),contacts=[];
 for(const [i,r] of STARWAY_ROUTES.entries()){
  for(let leg=0;leg<2;leg++){
   const from=leg?r.to:r.from,to=leg?r.from:r.to;
   // A schedule is deterministically staggered across services/directions.
   const t=(((seconds/r.period+(leg*.5)+i*.21+.10)%1)+1)%1;
   const local=systemIdFor(from)===system?from:systemIdFor(to)===system?to:null;
   if(!local)continue;
   const pose=routeLegPose(from,to,local,t,anchor,{day,lane:(i*2+leg-2)*110,speed:6000/(r.period*.35)});
   if(!pose)continue;
   const name=id=>STAR_SYSTEMS.find(s=>s.id===systemIdFor(id))?.name;
   contacts.push({id:"starway-liner-"+r.id+"-"+leg,name:"スターウェイ貨物船 "+name(from)+" → "+name(to),type:"ship",hull:"cargo",
    faction:"friendly",monitorFixed:true,...pose,hp:100,maxHp:100,shield:100});
  }
 }
 return contacts;
}
