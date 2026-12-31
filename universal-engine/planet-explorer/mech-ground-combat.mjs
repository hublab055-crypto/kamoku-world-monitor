// Shared game-world contact adapter. Patrol points use exactly the same local
// transform and height as the terrain renderer, including the longitude seam.
import {shipLocalToWorld} from "./shipboard.mjs?v=0.8n-crew-walking";
import {encounterAltitude} from "./surface-security.mjs?v=20261231-personal-combat";
export const MECH_ENGAGEMENT_RADIUS=200,MECH_ENGAGEMENT_HEIGHT=150;
export function mechConquestRetain(p,distance,active){
 return !!(active&&p&&Number.isFinite(distance)&&distance<=MECH_ENGAGEMENT_RADIUS&&(p.lift??0)<=MECH_ENGAGEMENT_HEIGHT);
}
export function collectMechGroundContacts({frame,patrols=[],patrolGround,ground,enemies=[],assault=null}={}){
 const out=[];
 if(frame)for(const u of patrols){
  if(u.hp<=0||u.faction!=="hostile")continue;
  const q=shipLocalToWorld(frame.x,frame.z,frame.yaw,u.x,u.z),height=patrolGround?.(u);
  if(!Number.isFinite(height))continue;
  const flying=encounterAltitude(u.kind)>0,robot=u.kind==="mech";
  out.push({...q,id:"patrol:"+u.id,y:height+encounterAltitude(u.kind)+(flying?0:robot?2.45:1),radius:robot?1.75:u.kind==="armor"?1.65:u.kind==="ship"?2.5:1,hp:u.hp,maxHp:u.maxHp,faction:"hostile",patrol:u,name:u.name});
 }
 for(const e of enemies){
  if(e.hp<=0||e.surrendered||["friendly","neutral","unknown"].includes(e.faction))continue;
  if(e.conquestAssault&&(!assault||e.conquestAssault!==assault.id||!assault.units.some(u=>u.id===e.conquestUnit&&u.hp>0)))continue;
  const height=ground?.(e.x,e.z);if(!Number.isFinite(height))continue;
  out.push({id:(e.conquestAssault?"conquest:":"battle:")+e.id,x:e.x,z:e.z,y:height+(e.height??2)*.55,radius:e.type==="mech"?1.75:Math.max(.85,e.radius??.85),hp:e.hp,maxHp:e.maxHp,faction:"hostile",enemy:e,name:e.name});
 }
 return out;
}
