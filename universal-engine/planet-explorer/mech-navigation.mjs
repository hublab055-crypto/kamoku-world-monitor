// Game-world destination guidance; no teleport or bypass of the vehicle controller.
import {MECH_EVA_RADIUS} from "./mech-mission.mjs?v=m01-water7";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20270101-forward";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finitePoint=t=>!!t&&[t.x,t.y,t.z].every(Number.isFinite);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const speedOf=p=>Math.hypot(p.vx??0,p.vy??0,p.vz??0);
export const MECH_NAV_SURVEY=300;
export function mechNavigationCandidates(p,points,selected=null){
 if(!p||!finitePoint(p))return [];
 const seen=new Set(),out=[];
 for(const t of points??[]){
  if(!finitePoint(t)||typeof t.id!=="string"||seen.has(t.id)||t.faction==="hostile")continue;
  const goal=finitePoint(t.approach)?t.approach:{x:t.x,y:t.y,z:t.z};
  const radius=clamp(Number.isFinite(t.radius)?t.radius:3,.35,150);
  const distance=dist(p,goal);
  if(p.space?Math.hypot(goal.x,goal.y,goal.z)>MECH_EVA_RADIUS-2:(!t.home&&!t.waypoint&&Math.hypot(goal.x-p.x,goal.z-p.z)>MECH_NAV_SURVEY))continue;
  seen.add(t.id);out.push({...t,goal,radius,distance});
 }
 return out.sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||Number(!!b.home)-Number(!!a.home)||Number(!!b.waypoint)-Number(!!a.waypoint)||a.distance-b.distance).slice(0,12);
}
// Check the actual guarded ship hull bounds, with clearance for the mech's body.
const hull={min:[-13,-4.3,-18],max:[13,14.3,EXIT_RAMP.end-.65]};
function crossesHull(a,b){
 let lo=0,hi=1;
 for(let i=0;i<3;i++){
  const k=["x","y","z"][i],d=b[k]-a[k],mn=hull.min[i],mx=hull.max[i];
  if(Math.abs(d)<1e-8){if(a[k]<mn||a[k]>mx)return false;continue;}
  const x=(mn-a[k])/d,y=(mx-a[k])/d;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));
  if(lo>hi)return false;
 }
 return hi>=0&&lo<=1;
}
// Use an exterior bypass above the hull when a destination is on the other side.
function spaceWaypoint(p,goal){
 if(!crossesHull(p,goal))return goal;
 if(p.y<hull.min[1]&&Math.abs(p.x)<hull.max[0]&&p.z>hull.min[2]&&p.z<hull.max[2])
  return {x:p.x<0?-16:16,y:p.y,z:p.z};
 const clearY=17;
 if(p.y<clearY-.5)return {x:p.x,y:clearY,z:p.z};
 return {x:goal.x,y:clearY,z:goal.z};
}
export function mechNavManual(input){
 return ["forward","side","turn","look"].some(k=>Math.abs(input[k]??0)>.16)||!!(input.up||input.down);
}
export function mechNavigationInput(p,target,{ground,waypoint,carrying=false,cruiseY=null,throttle=1,dash=false}={}){
 const idle={forward:0,side:0,turn:0,look:0,up:false,down:false,dash:false};
 if(!target||!finitePoint(target.goal)||!finitePoint(p)||(p.hull??200)<=0||!p.engine)return {failed:true,input:idle};
 const goal=target.goal;
 if(p.space){
  if(p.evaLaunchRemaining>0)return {input:idle};
  const fuel=p.fuel??p.charge??200;
  if(fuel<=0&&!target.home)return {failed:true,input:idle};
  const via=spaceWaypoint(p,goal),detour=via!==goal,d=dist(p,via),remaining=Math.max(0,d-(detour?.4:target.radius));
  if(!detour&&remaining<=.25)return {arrived:true,input:{...idle,navFlight:true,navigation:{x:0,y:0,z:0}}};
  const dx=via.x-p.x,dy=via.y-p.y,dz=via.z-p.z;
  const yaw=Math.hypot(dx,dz)>.05?Math.atan2(dx,-dz):p.yaw,look=Math.atan2(dy,Math.hypot(dx,dz)),limit=(fuel>0?24:4)*(carrying?.65:1);
  const gain=Math.min(1,remaining/(limit*.55))/Math.max(.001,d);
  return {input:{...idle,navFlight:fuel>0,dash:dash&&remaining>35,navLimit:Math.sqrt(1000*remaining),navigation:{x:dx*gain,y:dy*gain,z:dz*gain},turn:clamp(angle(p.yaw,yaw)*2,-1,1),look:clamp((look-(p.aimPitch??0))*2,-1,1)}};
 }
 if(p.landingRemaining>0||p.lift>.05&&!p.flightEngaged)return {input:idle,waiting:true};
 const flight=p.flightEngaged&&p.lift>.05;
 if(flight&&(p.fuel??p.charge??0)<=0)return {failed:true,input:idle};
 const via=!flight&&finitePoint(waypoint)?waypoint:goal,detour=via!==goal;
 const dx=via.x-p.x,dz=via.z-p.z,h=Math.hypot(dx,dz),remaining=Math.max(0,h-(detour?.25:target.radius));
 if(flight&&Number.isFinite(cruiseY)){
  const speed=Math.hypot(p.vx??0,p.vz??0);
  const bearing=h>.2?Math.atan2(dx,-dz):p.yaw,error=angle(p.yaw,bearing);
  let altitude=cruiseY;
  for(const distance of [0,35,100,220,420]){
   const t=Math.min(1,distance/Math.max(h,.01));
   const floor=ground?.(p.x+t*dx,p.z+t*dz);
   if(Number.isFinite(floor))altitude=Math.max(altitude,floor+12);
   if(t===1)break;
  }
  const dy=altitude-p.y;
  if(remaining<.5&&speed<1.5&&Math.abs(dy)<1&&Math.abs(p.vy??0)<1.5)
   return {arrived:true,input:{...idle,levelFlight:true,vertical:0}};
  const rate=Math.min(dash?650:220*throttle,Math.sqrt(100*remaining),remaining*2,dy>10?40:650);
  return {input:{...idle,levelFlight:true,turn:clamp(error*2,-1,1),
   forward:Math.cos(error),side:Math.sin(error),travelSpeed:rate,
   vertical:clamp(dy*1.6,-35,55),up:dy>.1,down:dy<-.1}};
 }
 const currentGround=ground?.(p.x,p.z),goalY=flight?Math.max(goal.y+5,Number.isFinite(currentGround)?currentGround+3:goal.y+5):goal.y;
 const dy=goalY-p.y;
 const reached=remaining<=.3,verticalOK=!flight||Math.abs(dy)<1.25&&Math.abs(p.vy??0)<1.3;
 if(reached&&verticalOK&&(!flight||speedOf(p)<1.5))return detour?{waypointReached:true,input:idle}:{arrived:true,input:idle};
 // Preserve automatic braking even while the pilot holds acceleration.
 const yaw=h>.1?Math.atan2(dx,-dz):p.yaw,gain=Math.min(1,remaining/(flight?12:3))/Math.max(.001,h);
 return {input:{...idle,dash:dash&&!flight&&remaining>4,...(dash&&flight?{travelSpeed:Math.min(320,Math.sqrt(100*remaining)),vertical:clamp(dy*1.6,-35,55),levelFlight:true}:{}),forward:(dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw))*gain,side:(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))*gain,
  turn:h>.4?clamp(angle(p.yaw,yaw)*2,-1,1):0,up:flight&&dy>1.1+Math.max(0,p.vy??0)*.25,down:flight&&dy< -1.1-Math.max(0,-(p.vy??0))*.25}};
}
