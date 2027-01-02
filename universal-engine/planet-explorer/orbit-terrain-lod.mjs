import {regionalLake} from "./regional-landforms.mjs";
import {riverCenterX,riverHalfWidth} from "./landscape-relief.mjs";
import {groundAlbedo} from "./surface-geology.mjs";
import {geoNormal,geoOffset,geoLocal,terrainSurface} from "./geo.mjs?v=ecology1";

/** Only keep a high-resolution tile around the visible landing neighbourhood.
 * Collision always uses native terrainSurface heights, without shell offsets.
 */
export function orbitalTerrainTier(altitudeM){
 if(!Number.isFinite(altitudeM)||altitudeM<0)throw new RangeError("Invalid orbital altitude");
 if(altitudeM>450000)return null;
 if(altitudeM>170000)return {radiusM:470000,resolution:52};
 if(altitudeM>65000)return {radiusM:245000,resolution:60};
 if(altitudeM>38000)return {radiusM:90000,resolution:80};
 return {radiusM:56000,resolution:96};
}

// Concentrate the existing vertex budget at the point of interest. At the
// last orbital tier, triangles span ~110 m in the centre and ~3 km at the rim.
function gridAxis(radiusM,resolution){
 const axis=new Float64Array(resolution+1);
 for(let i=0;i<=resolution;i++){
  const t=i/resolution*2-1;
  axis[i]=radiusM*(resolution<16?t:t*(.095+.905*t*t));
 }
 return axis;
}

function interval(axis,value){
 let a=0,b=axis.length-1;
 while(a+1<b){
  const m=(a+b)>>1;
  if(value<axis[m])b=m;else a=m;
 }
 return a;
}

// Sample the two actual facets (a,c,b) and (b,c,d), not a bilinear saddle.
// Result is altitude in metres before projection onto the curved globe.
function contactHeight(axis,heights){
 const stride=axis.length,r=axis[stride-1];
 return (eastM,northM)=>{
  if(!Number.isFinite(eastM)||!Number.isFinite(northM)||
     Math.abs(eastM)>r||Math.abs(northM)>r)return null;
  const i=interval(axis,eastM),j=interval(axis,northM);
  const x=(eastM-axis[i])/(axis[i+1]-axis[i]);
  const z=(northM-axis[j])/(axis[j+1]-axis[j]);
  const a=j*stride+i,b=a+1,c=a+stride,d=c+1;
  return x+z<=1?heights[a]*(1-x-z)+heights[b]*x+heights[c]*z:
   heights[d]*(x+z-1)+heights[b]*(1-z)+heights[c]*(1-x);
 };
}

export function townRadiusM(id){
 return id==="capital"||id==="tower"?220:id==="port"||id==="pioneer"?175:125;
}

// Use the mesh tangent directions to follow mountain slopes in sunlight.
function surfaceNormals(positions,resolution){
 const normals=[],stride=resolution+1;
 for(let j=0;j<=resolution;j++)for(let i=0;i<=resolution;i++){
  const k=(j*stride+i)*3;
  const l=i?k-3:k,r=i<resolution?k+3:k,s=j?k-3*stride:k,n=j<resolution?k+3*stride:k;
  const ax=positions[n]-positions[s],ay=positions[n+1]-positions[s+1],az=positions[n+2]-positions[s+2];
  const bx=positions[r]-positions[l],by=positions[r+1]-positions[l+1],bz=positions[r+2]-positions[l+2];
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
  const inv=1/Math.hypot(x,y,z);
  normals.push(x*inv,y*inv,z*inv);
 }
 return normals;
}

// A narrow signed colour ramp lets the fragment stage resolve the shoreline
// between vertices, even when the grid is several kilometres across.
function shoreline(color,s,spacing,planetRadius,anchor,east,north){
 let shore;
 if(Number.isFinite(s.continent)&&s.water===(s.continent<=0)&&s.category!=="island"){
  const distance=s.continent*planetRadius/4;
  if(Math.abs(distance)<spacing)shore=distance/spacing;
 }
 if(anchor&&spacing<1300){
  const x=east-anchor.eastM,z=north-anchor.northM,lake=regionalLake;
  const bank=(Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz)-.96)*lake.rx;
  if(Math.abs(bank)<spacing)shore=bank/spacing;
  if(spacing<270&&z>-2550&&z<1650){
   const dist=Math.abs(x-riverCenterX(z))-riverHalfWidth(z);
   if(dist<spacing)shore=Math.min(shore??1,dist/spacing-.32);
  }
 }
 if(shore===undefined)return;
 const wet=Math.max(0,Math.min(1,.5-.5*shore));
 const weight=Math.min(1,2*(1-Math.abs(shore)));
 color[0]+=weight*(.72-.645*wet-color[0]);
 color[1]+=weight*(.64-.34*wet-color[1]);
 color[2]+=weight*(.45+.07*wet-color[2]);
}

export function buildOrbitalTerrainTile(terrain,{lat,lon,renderRadius=600,radiusM=112000,resolution=64,towns=[]}={}){
 if(!terrain?.planet||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||
  !Number.isFinite(renderRadius)||renderRadius<=0||!(radiusM>=1000&&radiusM<=500000)||
  !Number.isInteger(resolution)||resolution<4||resolution>96)
  throw new RangeError("Invalid orbital terrain tile");
 const positions=[],colors=[],indices=[],planetRadius=terrain.planet.radiusM;
 const axis=gridAxis(radiusM,resolution),heights=new Float64Array((resolution+1)**2);
 const den=renderRadius/planetRadius;
 const shellM=Math.min(3400,Math.max(520,radiusM*.009));
 const step=i=>(axis[Math.min(resolution,i+1)]-axis[Math.max(0,i-1)])/(i&&i<resolution?2:1);
 const sites=[];
 const valley=terrain.planet.id==="terra"&&terrain.landscapeAnchor;
 const anchor=valley?geoLocal(lat,lon,valley.lat,valley.lon,planetRadius):null;
 if(terrain.planet.id==="terra")for(const town of towns??[]){
  if(!Number.isFinite(town?.lat)||!Number.isFinite(town?.lon))continue;
  const {eastM,northM}=geoLocal(lat,lon,town.lat,town.lon,planetRadius);
  if(Math.max(Math.abs(eastM),Math.abs(northM))<radiusM+400){
   sites.push({eastM,northM,r:townRadiusM(town.id)});
  }
 }
 for(let j=0;j<=resolution;j++){
  const north=axis[j];
  for(let i=0;i<=resolution;i++){
   const east=axis[i];
   const geo=geoOffset(lat,lon,east,north,planetRadius);
   const surface=terrainSurface(terrain,geo.lat,geo.lon);
   const n=geoNormal(geo.lat,geo.lon);
   const wet=surface.river||surface.lake;
   const h=surface.water?0:Math.max(0,wet?(surface.waterLevelM??surface.elevationM):surface.elevationM);
   // Keep peaks below the camera and the local cloud deck. A smaller
   // bias close to the ground limits the jump at the 23 km handoff.
   const altitude=Math.min(11500,shellM+h);
   heights[j*(resolution+1)+i]=altitude;
   const rad=renderRadius+altitude*den;
   positions.push(n[0]*rad,n[1]*rad,n[2]*rad);
   const spacing=Math.max(step(i),step(j));
   // A named canyon or ridge should not paint a hard rectangular border
   // around an entire region. The slope normals and snowline show its shape.
   const broadLand=resolution>=16&&(surface.landform==="canyon"||surface.landform==="mountain-range");
   const color=groundAlbedo(broadLand?{...surface,landform:surface.category}:surface,
    terrain.planet,spacing);
   if(terrain.planet.id==="terra"&&resolution>=16)
    shoreline(color,surface,spacing,planetRadius,anchor,east,north);
   // Colour the actual street footprint only on grids that resolve it.
   // At higher altitudes the shader integrates lights into screen pixels.
   if(spacing<480&&!surface.water&&!surface.river&&!surface.lake)for(const site of sites){
    const distance=Math.hypot(east-site.eastM,north-site.northM);
    const weight=.76*Math.max(0,1-distance/(site.r*1.35));
    color[0]+=(.62-color[0])*weight;
    color[1]+=(.54-color[1])*weight;
    color[2]+=(.41-color[2])*weight;
   }
   colors.push(...color);
  }
 }
 for(let j=0;j<resolution;j++)for(let i=0;i<resolution;i++){
  const a=j*(resolution+1)+i,b=a+1,c=a+resolution+1,d=c+1;
  indices.push(a,c,b,b,c,d);
 }
 return {positions,normals:surfaceNormals(positions,resolution),colors,indices,
  center:{lat,lon},radiusM,resolution,vertexCount:positions.length/3,
  heightAt:contactHeight(axis,heights)};
}
