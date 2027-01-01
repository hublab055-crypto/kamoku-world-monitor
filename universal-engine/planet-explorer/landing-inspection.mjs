import {advanceSortie} from "./landing-m01.mjs?v=m01-walk-1";
import {skidMotion,skidDuration} from "./monitor-opening.mjs?v=skid-1";
import {geoLocal} from "./geo.mjs?v=0.8y-harbor";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20270101-forward";

const length=-skidMotion(0).north;
export function recordSkid(story,site){
 if(!site||story.skidTime==null||!story.opening||story.scar)return;
 // The scripted approach has a fixed zero heading, independent of later ship poses.
 story.scar={bodyId:site.bodyId,lat:site.lat,lon:site.lon};
}
export function scarUniform(story,planet,origin,cx=0,cz=0){
 const mark=story?.scar;
 if(!mark||mark.bodyId!==planet.id||!origin)return [0,0,0,0];
 const pos=origin.lat===mark.lat&&origin.lon===mark.lon?{eastM:0,northM:0}:geoLocal(origin.lat,origin.lon,mark.lat,mark.lon,planet.radiusM);
 const start=story.stage==="reentry"?-skidMotion(story.skidTime??skidDuration).north:0;
 return [pos.eastM-cx,pos.northM-cz,start,length];
}

// Two dedicated mechanics staged in the stern lock. The same path is used
// in reverse on recall. Stay clear of the vehicle lane when inspecting.
const path=[[0,.76,EXIT_RAMP.start-2.4],[.55,.76,EXIT_RAMP.start-2.4],
 [5.2,.76,EXIT_RAMP.end+1.25],[6.6,4,EXIT_RAMP.end+1.25],
 [10.6,5.8,EXIT_RAMP.start+.76]];
export const outsideAt=path.at(-1)[0]+.25;
export function inspectorPose(time,side,returning=false){
 const t=Math.max(0,time-(side>0 ? .25:0));
 const next=path.findIndex(p=>p[0]>t);
 if(next<0){
  const sweep=Math.sin((t-10.6)*2.7);
  return {x:side*5.8,z:path.at(-1)[2],yaw:Math.PI,moving:false,checking:true,sweep};
 }
 const [a,x,z]=path[next-1],[b,tx,tz]=path[next],p=(t-a)/(b-a);
 return {x:side*(x+p*(tx-x)),z:z+p*(tz-z),yaw:Math.atan2(side*(tx-x),tz-z)+(returning?Math.PI:0),
  moving:t>.55,checking:false,sweep:0};
}
export function inspectionStep(l,v,ship,dt){
 if(!l.scar||!ship||ship.bodyId!==l.scar.bodyId)return;
 if(l.stage==="crash"&&v?.isGrounded()&&v.seated&&l.inspection==null){
  if(v.airlock.inner){
   if(!v.airlock.toggleInner({outer:v.hatchOpen,ground:true}).ok)return;
   v.syncAirlock();
  }
  if(v.hatchLocked)v.setHatchLocked(false);
  if(!v.hatchOpen&&!v.toggleHatch({remote:true}).ok)return;
  ship.hatchOpen=true;l.inspection={time:0,returning:false};
 }
 const team=l.inspection;
 if(!team||team.done)return;
 if(l.stage==="collect"||l.stage==="return")team.returning=true;
 advanceSortie(team,v,ship,dt);
 if(team.returning){
  if(!ship.hatchOpen||v?.interior?.buggyMounted)return;
  team.time=Math.max(0,Math.min(outsideAt,team.time)-dt);
  if(team.time===0&&!team.launch)team.done=true;
 }else{
  team.time+=dt;
  if(l.stage==="crash"&&team.time>5.55&&v?.seated&&v.hatchOpen&&v.toggleHatch({remote:true}).ok){
   ship.hatchOpen=false;
   if(!v.airlock.inner){v.airlock.toggleInner({outer:false,ground:true});v.syncAirlock();}
  }
 }
}
