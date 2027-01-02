import {appendPlant} from "./plant-geometry.mjs?v=flora2";
import {CITY_GREENERY} from "./station-city.mjs?v=20261228-station-greenery";
import {cityElevation} from "./station-terraces.mjs?v=20261228-terraces";
import {HABITAT_ENTRY,HABITAT_FLOOR,curveHabitatGeometry} from "./rotating-habitat.mjs?v=20261228-terraces";
import {ringGreenery,ringElevation,ringDistance,RING_LENGTH,RING_STOPS,ringOffset} from "./station-rings.mjs?v=20261228-water-core";
const mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
function tri(g,a,b,c,col){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
 if(l<1e-8)return;
 const k=g.positions.length/3;g.positions.push(...a,...b,...c);g.colors.push(...col,...col,...col);g.normals.push(...n.map(v=>v/l),...n.map(v=>v/l),...n.map(v=>v/l));g.indices.push(k,k+1,k+2);
}
const quad=(g,a,b,c,d,col)=>{tri(g,a,b,c,col);tri(g,a,c,d,col);};
function box(g,x,y,z,rx,h,rz,col){
 const a=[x-rx,y,z-rz],b=[x+rx,y,z-rz],c=[x+rx,y,z+rz],d=[x-rx,y,z+rz],e=[x-rx,y+h,z-rz],f=[x+rx,y+h,z-rz],j=[x+rx,y+h,z+rz],k=[x-rx,y+h,z+rz];
 for(const side of [[a,b,f,e],[b,c,j,f],[c,d,k,j],[d,a,e,k],[a,d,c,b],[e,k,j,f]])quad(g,...side,col);
}
function appendBed(g,b,y,lod){
 const {x,z,rx,rz,height:h}=b,rim=b.kind==="pot"?.09:.15,wall=b.kind==="pot"?[.46,.39,.32]:[.47,.54,.50],soil=[.23,.33,.19];
 box(g,x,y,z,rx,h-.12,rz,wall);
 box(g,x,y+h-.12,z,rx-rim,.07,rz-rim,soil);
 for(const s of [-1,1]){
  box(g,x+s*(rx-rim/2),y+h-.12,z,rim/2,.12,rz,wall);
  box(g,x,y+h-.12,z+s*(rz-rim/2),rx-rim,.12,rim/2,wall);
 }
 // A station "near" mesh covers a whole district, baked into 16-bit
 // batches. Reserve individual leaf geometry for camera-tracked plants.
 const plantLod=lod==="near"?"mid":lod;
 for(const p of b.plants)appendPlant(tri,g,p.type,{lod:plantLod,stage:"ripe",x:p.x,y:y+h-.05,z:p.z,scale:p.scale,rotation:p.rotation});
}
function build(beds,floor,lod,transform){
 const result=[];let g=mesh();
 const flush=()=>{if(g.indices.length)result.push(transform(g));g=mesh();};
 for(const b of beds){if(g.positions.length/3>44000)flush();appendBed(g,b,floor(b),lod);}
 flush();return result;
}
export function cityGreeneryGeometry(curved=false,lod="near"){
 return build(CITY_GREENERY,b=>HABITAT_FLOOR+(curved?cityElevation(b.x,b.z):0)+(b.kind==="pot"?.07:0),lod,curved?curveHabitatGeometry:g=>g);
}
export const GREENERY_SECTOR_LENGTH=RING_LENGTH/RING_STOPS;
export function ringGreenerySector(id,sector,lod="far"){
 const lo=sector*GREENERY_SECTOR_LENGTH,hi=lo+GREENERY_SECTOR_LENGTH;
 const beds=ringGreenery(id).filter(b=>{const d=ringDistance(b.z);return d>=lo&&d<hi;});
 return build(beds,b=>HABITAT_FLOOR+ringElevation(id,b.x,b.z),lod,g=>curveHabitatGeometry({...g,positions:g.positions.map((v,i)=>i%3===0?v+ringOffset(id):v)}));
}
export const greenerySectorCenter=sector=>HABITAT_ENTRY-(sector+.5)*GREENERY_SECTOR_LENGTH;
