import {geoLocal,geoOffset,terrainSurface} from "./geo.mjs?v=ecology1";
import {riverCenterX,riverHalfWidth} from "./landscape-relief.mjs";
import {regionalLake} from "./regional-landforms.mjs";
import {hash3,noise3} from "../planet/planet-core.mjs";
import {habitatAt} from "./surface-ecology.mjs";
import {planetHasFlora} from "./plant-catalog.mjs?v=ecology1";

// Occupancy, crown colour and the fraction of a distant cell covered by trees.
// A steppe has scattered groves, not a forest of giant trees.
const habitats={
 forest:[.88,[.19,.43,.21],.57],
 meadow:[.19,[.30,.49,.19],.34],
 steppe:[.16,[.31,.45,.19],.31],
 coast:[.40,[.22,.50,.29],.35],
 wetland:[.53,[.25,.52,.36],.42],
 alpine:[.28,[.14,.36,.30],.31],
 alien:[.68,[.21,.55,.55],.47]
};
const bark=[.28,.19,.11];
const tau=2*Math.PI;
const vertexLimit=28000;
const sampleLimit=1500;

// Narrow channels can run through a whole canopy between two dry terrain
// samples. Use the authored shore curves directly without more terrain probes.
function bankClearance(terrain,point){
 const anchor=terrain.landscapeAnchor;
 if(!anchor||terrain.planet.id!=="terra"||Math.abs(anchor.lat-point.lat)>.1)return Infinity;
 const {eastM:x,northM:z}=geoLocal(anchor.lat,anchor.lon,point.lat,point.lon,terrain.planet.radiusM);
 const lake=regionalLake;
 const bank=(Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz)-.96)*Math.min(lake.rx,lake.rz);
 // The maximum slope of the meandering river centreline is below 0.3.
 const river=(Math.abs(x-riverCenterX(z))-riverHalfWidth(z)-1)*.94;
 return Math.min(bank,Math.max(river,z-2000,-2780-z));
}

function vertex(mesh,x,y,z,nx,ny,nz,color,shade){
 const index=mesh.positions.length/3;
 mesh.positions.push(x,y,z);
 mesh.normals.push(nx,ny,nz);
 mesh.colors.push(color[0]*shade,color[1]*shade,color[2]*shade);
 return index;
}

// One trunk and a faceted crown. The lit peak, shaded skirt and underside
// keep the shape legible from above as well as against the horizon.
function tree(mesh,x,y,z,h,w,angle,color,light){
 const base=vertex(mesh,x,y+h*.27,z,0,-1,0,color,light*.55);
 const top=vertex(mesh,x,y+h,z,0,1,0,color,light*1.28);
 for(let i=0;i<4;i++){
  const a=angle+i*tau/4,c=Math.cos(a),s=Math.sin(a);
  const b=vertex(mesh,x+c*w,y+h*(.54+.10*Math.cos(angle)),z+s*w,c*.8,.6,s*.8,color,light*(.86+.12*(i%2)));
  const next=base+2+(i+1)%4;
  mesh.indices.push(b,top,next,b,next,base);
 }
 for(let i=0;i<3;i++){
  const a=angle+i*tau/3;
  const b=vertex(mesh,x+.19*Math.cos(a),y-.35,z+.19*Math.sin(a),0,1,0,bark,1);
  mesh.indices.push(b,base,base+6+(i+1)%3);
 }
}

// A broad canopy follows the same curved mesh as the ground. Two irregular
// rings of vertices represent many crowns rather than enlarging a single tree.
function grove(mesh,x,z,h,w,angle,color,light,heightAt,sides){
 const top=vertex(mesh,x,heightAt(x,z)+h,z,0,1,0,color,light*1.16);
 for(let i=0;i<sides;i++){
  const a=angle+i*tau/sides,c=Math.cos(a),s=Math.sin(a);
  const r=w*(.82+.18*Math.cos(3*a+angle)),dx=c*r,dz=s*r*.85;
  const b=vertex(mesh,x+dx,heightAt(x+dx,z+dz)-1,z+dz,c*.8,.6,s*.8,color,light*.59);
  const px=x+dx*.64,pz=z+dz*.64;
  vertex(mesh,px,heightAt(px,pz)+h*(.84+.22*Math.sin(5*a)),pz,c*.6,.8,s*.6,color,light*(.9+.16*(i%2)));
  const next=top+1+2*((i+1)%sides);
  mesh.indices.push(b,b+1,next,next,b+1,next+1,b+1,top,next+1);
 }
}

/** Native metres relative to a tangent-plane centre. cx/cz are the absolute
 * coordinates of that centre in the landing grid. Geometry is for display only.
 * Call when the aerial tile changes, never for each frame of flight. */
export function aerialForest(terrain,{lat,lon,cx=0,cz=0,radius=6000,inner=0,quality=0,towns=[],heightAt}={}){
 const mesh={positions:[],normals:[],colors:[],indices:[]};
 const {id="terra",seed=77,radiusM}=terrain.planet;
 if(!planetHasFlora(id)||!(radius>0)||inner>=radius)return mesh;
 const q=quality>=2?2:quality>=1?1:0;
 const span=[6.65,5.5,4.3][q];
 const clearings=towns.map(t=>({...t,r:t.id==="capital"||t.id==="tower"?225:
  t.id==="pioneer"||t.id==="port"?190:115}));
 let samples=0;
 // Each doubling covers four times the area with the same number of cells.
 // The cell identity is world-locked and does not depend on camera position.
 for(let step=17,near=0;near<radius;near=step*span,step*=2){
  const far=Math.min(radius,step*span);
  if(far<=inner)continue;
  const minX=Math.floor((cx-far)/step),maxX=Math.floor((cx+far)/step);
  const minZ=Math.floor((cz-far)/step),maxZ=Math.floor((cz+far)/step);
  for(let j=minZ;j<=maxZ;j++)for(let i=minX;i<=maxX;i++){
   const random=k=>hash3(i,j,step+k,seed);
   const x=(i+.15+.7*random(1))*step-cx,z=(j+.15+.7*random(2))*step-cz;
   const d=Math.hypot(x,z);
   if(d<Math.max(near,inner)||d>=far)continue;
   let room=Math.min(radius-d,inner>0?d-inner:radius);
   for(const t of clearings)room=Math.min(room,Math.hypot(t.x-x,t.z-z)-t.r);
   if(room<2.5)continue;
   if(samples++>=sampleLimit||mesh.positions.length/3+45>vertexLimit)return mesh;
   const point=geoOffset(lat,lon,x,z,radiusM);
   const land=terrainSurface(terrain,point.lat,point.lon);
   if(land.water||land.river||land.lake||land.elevationM>2800||
      Number.isFinite(land.waterLevelM)&&land.elevationM<=land.waterLevelM)continue;
   const habitat=habitatAt(land,id,seed),profile=habitats[habitat.id];
   if(!profile)continue;
   const [density,leaf,width]=profile;
   const scale=Math.max(180,step*2.4);
   const band=noise3((x+cx)/scale,(z+cz)/scale,1.73,seed+670);
   if(random(3)>density*(1+.76*band))continue;
   room=Math.min(room,bankClearance(terrain,point));
   if(room<2.5)continue;
   const h=(6+random(4)*6)*(.85+.43*habitat.fertility);
   const color=habitat.id==="alien"&&random(5)<.4?[.46,.34,.60]:
    habitat.id==="forest"&&random(5)<.09?[.66,.44,.15]:leaf;
   const angle=random(6)*tau,light=.78+.31*random(7);
   // A bank or coastal strip cannot support a kilometre-wide canopy.
   const bank=land.riverbank||habitat.id==="coast"||land.landform==="lakeshore";
   const w=Math.min(room,bank?12:Infinity,step*width*(.77+.23*random(8)));
   // Through the last kilometre of approach every crown is a separate
   // tree. Distant foliage fills in between crowns gradually, low to the
   // ground, and never inflates a crown to the width of a whole hillside.
   const extent=Math.min(18,w,(d-1100)/35);
   if(extent>4)grove(mesh,x,z,h*.74,extent,angle,color,light,heightAt,7-q);
   if(d<1750){
    const count=Math.max(1,(d<240?3:d<1100?5:3)-q);
    for(let n=0;n<count;n++){
     const a=angle+n*2.4;
     const r=n?Math.min(room-2.45,step*.41,(7+random(30+n)*16),bank?5:Infinity):0;
     if(n&&r<2.5)break;
     const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
     const height=h*(.87+random(10+n)*.37);
     tree(mesh,px,heightAt(px,pz),pz,height,1.5+.92*random(20+n),a,color,light);
    }
   }
  }
 }
 return mesh;
}
