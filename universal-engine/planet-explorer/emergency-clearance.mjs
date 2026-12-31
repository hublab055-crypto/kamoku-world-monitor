// The demo approach runs in a fixed north-positive terrain tangent frame.
// Sample the hull footprint, then build a continuous, anticipatory altitude
// envelope from the same terrain queried by the renderer.
import {geoOffset,terrainSurface} from "./geo.mjs";
import {entryPose,entryRate,glidePose,glideDuration,skidMotion,skidDuration} from "./monitor-opening.mjs";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs";
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const approachDuration=1/entryRate+glideDuration;
const footprint=[[0,0],[-SHIP_HALF_WIDTH-4,0],[SHIP_HALF_WIDTH+4,0],[0,-17],[0,20],[-SHIP_HALF_WIDTH,12],[SHIP_HALF_WIDTH,12]];
export function hullTerrainHeight(terrain,site,pose){
 const yaw=(pose.attitudeYawDeg||0)*Math.PI/180,co=Math.cos(yaw),si=Math.sin(yaw);
 let max=-Infinity;
 for(const [x,z] of footprint){
  const point=geoOffset(site.lat,site.lon,(pose.airEast||0)+x*co-z*si,-(pose.airNorth||0)+x*si+z*co,terrain.planet.radiusM);
  const g=terrainSurface(terrain,point.lat,point.lon);
  const h=g.water?0:g.elevationM;
  if(Number.isFinite(h))max=Math.max(max,h);
 }
 return Number.isFinite(max)?max:site.padElevationM;
}
export function approachPoseAt(seconds){
 return seconds<=1/entryRate?entryPose(clamp(seconds*entryRate,0,1)):glidePose(clamp(seconds-1/entryRate,0,glideDuration));
}
export function buildEmergencyClearance(terrain,site){
 const count=Math.ceil(approachDuration/.15),step=approachDuration/count;
 const values=Array.from({length:count+1},(_,i)=>{
  const t=i*step,p=approachPoseAt(t),remaining=approachDuration-t;
  const margin=(5+20*Math.abs(Math.sin(p.pitchDeg*Math.PI/180)))*smooth(remaining/2);
  return Math.max(0,hullTerrainHeight(terrain,site,p)-site.padElevationM+margin-p.airAltitude);
 });
 // Start rising well before an obstruction and ease out beyond it. Using
 // compact smooth bumps avoids a one-frame altitude clamp at a ridge.
 const spread=Math.ceil(2.4/step),envelope=values.map((_,i)=>{
  let lift=0;
  for(let j=Math.max(0,i-spread);j<=Math.min(count,i+spread);j++)
   lift=Math.max(lift,values[j]*smooth(1-Math.abs(i-j)/spread));
  return lift;
 });
 return {step,envelope};
}
export function clearanceAt(profile,seconds){
 if(!profile)return 0;
 const x=clamp(seconds/profile.step,0,profile.envelope.length-1),i=Math.floor(x);
 const a=profile.envelope[i],b=profile.envelope[Math.min(i+1,profile.envelope.length-1)];
 return a+(b-a)*smooth(x-i);
}
export function applyEmergencyClearance(v,story,terrain,site,profile){
 if(!v?.monitorBelly||!terrain||!site)return;
 if(v.status==="entry"){
  const pose=entryPose(v.stageProgress);
  v.airAltitude=pose.airAltitude+clearanceAt(profile,v.stageProgress/entryRate);
 }else if(v.status==="atmosphere"&&story?.opening){
  if(story.skidTime!=null){
   const p=skidMotion(story.skidTime);
   // Follow the surveyed terrain only during the intentional belly skid.
   const ground=hullTerrainHeight(terrain,site,{airNorth:p.north,airEast:0,attitudeYawDeg:0});
   v.airAltitude=Math.max(0,ground-site.padElevationM);
  }else{
   const t=clamp(story.glideTime||0,0,glideDuration);
   v.airAltitude=glidePose(t).airAltitude+clearanceAt(profile,1/entryRate+t);
  }
 }
}
