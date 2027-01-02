/** Ship approach scenery. All local distances are metres; no planet-sized mesh
 * is used after entry. Rendering only: flight physics/save formats are unchanged. */
import {patchContactHeight} from "./monitor-tutorial.mjs";
import {groundCloudGeometry,cloudWind} from "./ground-clouds.mjs?v=ecology1";
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
/** Guided demo descent: steep nose-down entry, then smooth flare to level
 * flight. This is cinematic flight guidance, not a real orbital aerodynamics model. */
export function guidedEntryPitchDeg(progress=0){
 const p=clamp(Number.isFinite(progress)?progress:0);
 const t=clamp((p-.24)/.76);
 const ease=t*t*(3-2*t);
 return t===1?0:-78*(1-ease);
}
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function landscapePhase(voyage,escapeAltitude=12000){
 const status=voyage?.status||"docked",p=clamp(Number(voyage?.stageProgress)||0);
 const local=["entry","atmosphere","vtol"].includes(status);
 const grounded=["docked","landed","touchdown"].includes(status);
 const near=grounded||status==="ascent"||local;
 const lift=status==="ascent"?Math.max(0,Number(voyage.airAltitude)||0):status==="entry"?
  voyage.monitorBelly&&Number.isFinite(voyage.airAltitude)?voyage.airAltitude:700+(1-p)**2*6300:
  local?Math.max(0,Number.isFinite(voyage.airAltitude)?voyage.airAltitude:700):0;
 // In the ordinary journey crossfade from the orbit globe over the first
 // few seconds. The scripted opening has already faded before entry begins.
 const groundBlend=status==="ascent"?1-smooth((lift-8500)/3500):status==="entry"&&!voyage.monitorBelly?smooth(p/.20):grounded||local?1:0;
 const sky=grounded||status==="vtol"?1:status==="ascent"?clamp(1-lift/escapeAltitude):local?
  clamp((escapeAltitude-lift)/(escapeAltitude-700))*groundBlend:0;
 return {near,lift,sky,groundBlend,showGround:grounded||local||(status==="ascent"&&groundBlend>0),
  showGlobe:!grounded&&(status==="ascent"?groundBlend<1:!local||groundBlend<1),airborneLandscape:local||status==="ascent"||status==="touchdown"};
}
/** Start the local landscape during the recovery/fall, before the entry state. */
export function openingLandscapePhase(phase,opening,pose){
 if(opening?.phase!=="recovery"||!pose)return phase;
 const groundBlend=smooth((opening.time-2)/4),lift=pose.airAltitude;
 return {...phase,lift,groundBlend,sky:clamp((12000-lift)/(12000-700))*groundBlend,
  showGround:groundBlend>0,showGlobe:groundBlend<1,airborneLandscape:groundBlend>0};
}
// Each nested grid's radius is aligned to its coarser grid. A fine border
// interpolates the coarse vertices, then the overlapping coarse cells are
// omitted. It is one continuous surface, not a flat tile on top of a sphere.
const TERRAIN_TIERS=[[32000,32],[6000,24],[1000,40],[250,32]];
export function airborneTerrainGeometry(sample,planetRadiusM,{wide=false}={}){
 // A wider outer tier prevents empty corners on landscape screens near 23 km.
 const tiers=wide?[[96000,48],...TERRAIN_TIERS]:TERRAIN_TIERS;
 const patches=tiers.map(([r,n])=>sample(r,n));
 const out={positions:[],normals:[],colors:[],indices:[]};
 const grids=[];
 for(let k=0;k<patches.length;k++){
  const patch=patches[k], [radius,n]=tiers[k], next=tiers[k+1]?.[0]??0;
  const pos=patch.vertices??patch.positions,offset=out.positions.length/3;
  const parent=patches[k-1],parentSpec=tiers[k-1];
  grids.unshift({radiusM:radius,resolution:n,offset:3*offset});
  const interpolate=(array,component,x,z)=>{
   const [r,res]=parentSpec,d=2*r/res;
   const u=clamp((x+r)/d,0,res),v=clamp((r-z)/d,0,res);
   const i=Math.min(res-1,Math.floor(u)),j=Math.min(res-1,Math.floor(v));
   const a=u-i,b=v-j,at=(ii,jj)=>array[3*(jj*(res+1)+ii)+component];
   return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
  };
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const ix=(j*(n+1)+i)*3,x=pos[ix],z=pos[ix+2];
   let y=pos[ix+1],normal=Array.from(patch.normals.slice(ix,ix+3)),color=Array.from(patch.colors.slice(ix,ix+3));
   if(parent&&(i===0||j===0||i===n||j===n)){
    y=interpolate(parent.vertices??parent.positions,1,x,z);
    normal=normal.map((_,c)=>interpolate(parent.normals,c,x,z));
    color=color.map((_,c)=>interpolate(parent.colors,c,x,z));
   }
   // Stable spherical sag, measured from the landing tangent plane. No sag
   // at the actual touchdown point; the local hills still come from terrain.
   const r=Number.isFinite(planetRadiusM)&&planetRadiusM>0?planetRadiusM:Infinity;
   if(Number.isFinite(r)){
    const d2=Math.min(x*x+z*z,.95*r*r);
    y-=d2/(r+Math.sqrt(r*r-d2));
    normal[0]+=x/r*normal[1];normal[2]+=z/r*normal[1];
   }
   const len=Math.hypot(...normal)||1;
   out.positions.push(x,y,z);out.normals.push(...normal.map(v=>v/len));out.colors.push(...color);
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const d=2*radius/n,x=-radius+(i+.5)*d,z=radius-(j+.5)*d;
   if(next&&Math.abs(x)<next&&Math.abs(z)<next)continue;
   const a=offset+j*(n+1)+i,b=a+1,c=a+n+1,e=c+1;
   out.indices.push(a,c,b,b,c,e);
  }
 }
 // Sample the rendered triangles (including border stitching and curvature),
 // rather than planting roofs and trees on a different resolution of terrain.
 const heights=Float32Array.from(out.positions);
 for(const g of grids)g.vertices=heights.subarray(g.offset,g.offset+3*(g.resolution+1)**2);
 out.heightAt=(x,z)=>{
  const r=Math.max(Math.abs(x),Math.abs(z));
  return patchContactHeight(grids.find(g=>r<=g.radiusM),x,z);
 };
 return out;
}
// A low deck and two broader, elevated cloud banks. They occupy real
// world-space heights, rather than growing or scaling with entry progress.
const CLOUD_TIERS=[
 {height:430,scale:2.8,vertical:1.1},
 {height:2450,scale:5.4,vertical:2.7},
 {height:5100,scale:8.0,vertical:3.4}
];
export function flightCloudLayers({pressure=1,weather={},seed=77,centerEast=0,centerNorth=0,latitude=0,timeDays=0}={}){
 const cover=clamp(Number.isFinite(weather?.cloudCover)?weather.cloudCover:.32);
 if(pressure<.05||cover<.04)return [];
 const wind=cloudWind({...weather,cloudCover:cover},latitude,timeDays);
 return CLOUD_TIERS.map(({height,scale,vertical},i)=>{
  const geometry=groundCloudGeometry({seed:(Number(seed)||77)+i*173,cx:centerEast/scale,
   cz:centerNorth/scale,radius:4000,baseElevation:0,cloudCover:cover,precipitation:weather.precipitation});
  // Storm clouds have a lower base. Centre both kinds of cloud around
  // the same flight altitude used by the crossing haze.
  const storm=weather.precipitation&&weather.precipitation!=="none";
  const centre=storm?370:468;
  const thickness=vertical*(storm?1:.90);
  for(let k=0;k<geometry.positions.length;k+=3){
   geometry.positions[k]*=scale;geometry.positions[k+2]*=scale;
   geometry.positions[k+1]=height+(geometry.positions[k+1]-centre)*thickness;
   const x=geometry.normals[k]/scale,y=geometry.normals[k+1]/thickness,z=geometry.normals[k+2]/scale,l=Math.hypot(x,y,z)||1;
   geometry.normals[k]=x/l;geometry.normals[k+1]=y/l;geometry.normals[k+2]=z/l;
  }
  return {height,halfThickness:150*vertical,opacity:wind.opacity*(i===0?.82:.9),geometry};
 }).filter(layer=>layer.geometry.indices.length>0);
}
export function cloudCrossingHaze(layers,altitude){
 return clamp(Math.max(0,...layers.map(l=>l.opacity*Math.max(0,1-Math.abs(l.height-altitude)/l.halfThickness))),0,.72);
}
