import {geoLocal,eastNorthUp} from "./geo.mjs?v=ecology1";
import {townRadiusM} from "./orbit-terrain-lod.mjs?v=approach2";
import {aerialForest} from "./aerial-forest.mjs";
import {aerialTown} from "./aerial-towns.mjs";

// The camera and every instance use the same column-major clip transform.
// A box crossing the near plane must stay visible even if its centre is behind us.
export function inView(m,b){
 for(let i=0;i<3;i++)for(let sign=-1;sign<=1;sign+=2){
  const x=m[3]+sign*m[i],y=m[7]+sign*m[i+4],z=m[11]+sign*m[i+8];
  if(x*(x>=0?b.x1:b.x0)+y*(y>=0?b.y1:b.y0)+z*(z>=0?b.z1:b.z0)+m[15]+sign*m[i+12]<0)return false;
 }
 return true;
}
function bounds(){
 return {x0:Infinity,y0:Infinity,z0:Infinity,x1:-Infinity,y1:-Infinity,z1:-Infinity};
}
function include(b,x,y,z){
 b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);
 b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y);
 b.z0=Math.min(b.z0,z);b.z1=Math.max(b.z1,z);
}

// Reorder indices once, keeping the vertex buffers shared. A quadrant near
// the viewer is subdivided further than one on the horizon. No copies of
// vertices or new buffers are required when the camera turns.
export function splitSectors(geometry){
 const {positions:p,indices}=geometry,groups=new Map();
 for(let i=0;i<indices.length;i+=3){
  const k=indices[i]*3,x=p[k],z=p[k+2],d=Math.max(Math.abs(x),Math.abs(z));
  const band=d<256?0:d<1024?1:d<4096?2:d<16384?3:4,step=128*4**band;
  const key=band*16+(Math.floor(x/step)+2)*4+Math.floor(z/step)+2;
  let group=groups.get(key);
  if(!group){group={...bounds(),ids:[]};groups.set(key,group);}
  for(let j=i;j<i+3;j++){
   const id=indices[j],a=id*3;
   include(group,p[a],p[a+1],p[a+2]);group.ids.push(id);
  }
 }
 const sectors=[];let offset=0;
 for(const {ids,...box} of groups.values()){
  sectors.push({...box,offset,count:ids.length});
  for(const id of ids)indices[offset++]=id;
 }
 return sectors;
}
export function visibleRanges(sectors,vp,out=[]){
 out.length=0;
 for(const s of sectors){
  if(!inView(vp,s))continue;
  const i=out.length;
  if(i&&out[i-2]+out[i-1]===s.offset)out[i-1]+=s.count;
  else out.push(s.offset,s.count);
 }
 return out;
}

// Use the same great-circle coordinates as the terrain patch. Never bring a
// nearby-looking settlement around from the far side of a planet or the last world.
export function nearbyTowns(locations,center,radiusM,planetRadius){
 const result=[];
 for(const {id,lat,lon} of locations||[]){
  const p=geoLocal(center.lat,center.lon,lat,lon,planetRadius);
  if(Math.hypot(p.eastM,p.northM)<radiusM+(id==="port"?800:330))
    result.push({id,x:p.eastM,z:p.northM});
 }
 return result;
}

// Tangent east/up/north coordinates in metres to the rendered globe.
// The tile's interpolated height includes its render bias but not curvature.
export function orbitFrame(center,R,renderRadius,light){
 const {east,up,north}=eastNorthUp(center.lat,center.lon),k=renderRadius/R;
 const column=v=>v.map(c=>c*k);
 const project=v=>v[0]*light[0]+v[1]*light[1]+v[2]*light[2];
 return {matrix:[...column(east),0,...column(up),0,...column(north),0,...up.map(c=>c*renderRadius),1],
  light:[project(east),project(up),project(north)]};
}

// Keep tiers stable as the observer moves. Key by rendered terrain identity,
// not by frame time, eye or yaw. The same buffers serve cockpit, chase and XR.
export class AerialScene {
 constructor(createMesh){
  this.createMesh=createMesh;this.layers=[];this.triangles=0;this.submitted=0;
 }
 clear(){
  for(const layer of this.layers)layer.mesh.destroy();
  this.layers=[];this.source=null;this.triangles=0;this.submitted=0;
 }
 update(source,{terrain,center,locations,cx=0,cz=0,radius,inner=0,height,quality,excludeId,heightAt,orbital=false}){
  const tier=height>=12000?2:height>=3200?1:0;
  const key=[tier,quality,inner,excludeId,orbital,locations?.length,height>125000].join("/");
  if(this.source===source&&key===this.key)return;
  this.clear();this.source=source;this.key=key;
  const R=terrain.planet.radiusM;
  const ground=orbital?(x,z)=>heightAt(x,z)-(x*x+z*z)/(2*R):heightAt;
  const towns=nearbyTowns(locations,center,radius,R);
  const closest=towns.reduce((a,t)=>!a||t.x*t.x+t.z*t.z<a.x*a.x+a.z*a.z?t:a,null);
  this.district=closest&&terrain.planet.id==="terra"?[closest.x,closest.z,townRadiusM(closest.id)]:[0,0,0];
  const add=(data,kind)=>{
   if(!data.indices.length)return;
   const sectors=splitSectors(data),mesh=this.createMesh(data);
   this.layers.push({mesh,sectors,kind,ranges:[]});
   this.triangles+=data.indices.length/3;
  };
  // Switch to filtered canopy shading once individual crowns are below a
  // pixel. Do not enlarge a tree to represent a whole hillside from orbit.
  if(tier===0&&!orbital){
   const reach=Math.min(radius,3600);
   add(aerialForest(terrain,{lat:center.lat,lon:center.lon,cx,cz,radius:reach,inner,
    quality,towns,heightAt:ground}),"forest");
  }
  for(const t of towns){
   if(t.id===excludeId)continue;
   const d=Math.max(Math.hypot(t.x,t.z),height);
   if(d>125000)continue;
   const level=d>=12000?2:d>=3200?1:0;
   add(aerialTown(t.id,{...t,heightAt:ground,level}),t.id);
  }
 }
 draw(renderer,vp,light,alpha=1,ambient=.58){
  this.submitted=0;
  if(alpha<=0)return;
  for(const {mesh,sectors,ranges} of this.layers){
   visibleRanges(sectors,vp,ranges);
   if(!ranges.length)continue;
   for(let i=1;i<ranges.length;i+=2)this.submitted+=ranges[i]/3;
   renderer.drawMesh(mesh,vp,light,alpha,ambient,undefined,null,ranges);
  }
 }
}

// The original presentation curves are weights, not an opaque white sheet.
// No artificial fog in vacuum, while in a ship, or in a clear sky with fog off.
export function descentOpacity(state,cover,pressure,mech,ship,fogMode){
 const air=ship||pressure<.05?0:Math.min(1,pressure);
 const cloud=air*Math.min(1,Math.max(0,cover));
 return {fog:fogMode==="off"?0:state.fog*(.04*air+.15*cloud)*(mech?.45:1),
  clouds:state.clouds*cloud*(mech?.18:.50),
  atmosphere:state.atmosphere*air*(mech?.22:.48),glow:state.glow*air*(mech?0:1)};
}

// Fixed plants can be ordered spatially. Keep animated NPC buffers untouched.
// Ranges address the 6-float instance stream, never the prototype vertices.
export function plantSectors(transforms,geometry){
 let r=0,low=0,high=0;
 const p=geometry.positions;
 for(let i=0;i<p.length;i+=3){
  r=Math.max(r,Math.hypot(p[i],p[i+2]));low=Math.min(low,p[i+1]);high=Math.max(high,p[i+1]);
 }
 const cells=new Map();
 for(let i=0;i<transforms.length;i+=6){
  const x=transforms[i],y=transforms[i+1],z=transforms[i+2],k=transforms[i+3];
  const key=Math.floor(z/96)*128+Math.floor(x/96);
  let bin=cells.get(key);
  if(!bin){bin={...bounds(),ids:[]};cells.set(key,bin);}
  const margin=k*r+1; // include branch sway
  include(bin,x-margin,y+low*k,z-margin);include(bin,x+margin,y+high*k,z+margin);
  bin.ids.push(i);
 }
 const ordered=new Float32Array(transforms.length),sectors=[];
 let offset=0;
 for(const key of [...cells.keys()].sort((a,b)=>a-b)){
  const {ids,...box}=cells.get(key);
  sectors.push({...box,offset,count:ids.length});
  for(const i of ids){
   for(let j=0;j<6;j++)ordered[offset*6+j]=transforms[i+j];
   offset++;
  }
 }
 return {ordered,sectors};
}
