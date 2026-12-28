import {mesh,box} from "./shipyard-geometry.mjs?v=20261225-large-ship";
import {CITY_BUILDINGS,CITY_ENTRY_Z,CITY_MIN_Z,CITY_DOOR_HALF,CITY_PLAZA,cityWalls} from "./station-city.mjs?v=20261227-city-expansion";
function roofTriangle(g,a,b,c,color){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,k=g.positions.length/3;
 g.positions.push(...a,...b,...c);g.normals.push(...n.map(v=>v/l),...n.map(v=>v/l),...n.map(v=>v/l));g.colors.push(...color,...color,...color);g.indices.push(k,k+1,k+2);
}
function pitchedRoof(g,x,y,z,rx,rz,h,color){
 const a=[x-rx,y,z-rz],b=[x+rx,y,z-rz],c=[x+rx,y,z+rz],d=[x-rx,y,z+rz],e=[x,y+h,z-rz],f=[x,y+h,z+rz];
 for(const p of [[a,e,d],[d,e,f],[e,b,f],[b,c,f],[a,b,e],[d,f,c]])roofTriangle(g,...p,color);
}
export function stationCityGeometry({openSky=false,terraced=false,loop=false}={}){
 const g=mesh(),floor=12,edge=[.27,.35,.41],roof=[.36,.47,.55],walk=[.59,.63,.61],street=[.22,.30,.35],white=[.88,.91,.84],blue=[.28,.68,.92],green=[.20,.51,.28];
 const mid=(CITY_MIN_Z+CITY_ENTRY_Z)/2,depth=(CITY_ENTRY_Z-CITY_MIN_Z)/2;
 if(openSky&&!terraced){
  // Tessellate the long slabs before curving them: no single chord can cut
  // across the concave walking floor, and the opposite skyline stays visible.
  const tile=(x0,x1,y,z0,z1,col)=>{
   const a=[x0,y,z0],b=[x0,y,z1],c=[x1,y,z1],d=[x1,y,z0];
   roofTriangle(g,a,b,c,col);roofTriangle(g,a,c,d,col);
  };
  for(let z=CITY_MIN_Z;z<CITY_ENTRY_Z;z+=4){
   const end=Math.min(CITY_ENTRY_Z,z+4);
   // Subdivide on both axes: a 124 m wide chord would intersect the player's
   // eyes at the equator even if circumferential subdivisions were accurate.
   for(let x=-62;x<62;x+=6)tile(x,Math.min(62,x+6),floor,z,end,walk);
   for(let x=-7;x<7;x+=3.5)tile(x,x+3.5,floor+.02,z,end,street);
   for(const x of [-7.5,7.5])tile(x-.18,x+.18,floor+.045,z,end,[.68,.79,.80]);
  }
 }else if(!openSky){
  box(g,0,5,mid,64,7,depth,edge);
  box(g,0,floor-.05,mid,62,.05,depth,walk);
  box(g,0,floor+.02,mid,7,.04,depth,street);
  for(const x of [-7.5,7.5])box(g,x,floor+.045,mid,.18,.05,depth,[.68,.79,.80]);
  box(g,0,39,mid,64,3,depth,roof);
 }
 for(const side of [-1,1]){
  if(openSky&&!loop){for(let z=CITY_MIN_Z;z<CITY_ENTRY_Z;z+=8){const d=Math.min(8,CITY_ENTRY_Z-z);box(g,side*63,floor,z+d/2,.5,1.2,d/2,edge);}}else if(!openSky)box(g,side*63,floor,mid,1,27,depth,edge);
  for(let z=-185;z>CITY_MIN_Z+2;z-=14){
   if(!openSky){box(g,side*61.7,31,z,.25,5,5,blue);box(g,side*10,37,z,.35,.3,4,white);}
   box(g,side*(loop?61.8:60),12,z,loop?.13:1.1,openSky?1.2:9,loop?.13:.8,roof);
  }
  if(!loop)box(g,side*(64+CITY_DOOR_HALF)/2,floor,CITY_ENTRY_Z-.25,(64-CITY_DOOR_HALF)/2,openSky?2.5:27,.7,edge);
 }
 if(!loop)box(g,0,floor,CITY_MIN_Z-1,64,openSky?1.2:27,1,edge);
 if(openSky){box(g,0,15.5,CITY_ENTRY_Z-.3,CITY_DOOR_HALF,.6,.7,roof);for(const s of [-1,1])box(g,s*4.8,floor,CITY_ENTRY_Z-.3,.2,3.6,.7,blue);}else{box(g,0,19,CITY_ENTRY_Z-.3,CITY_DOOR_HALF,20,.7,roof);box(g,0,18,CITY_ENTRY_Z-1,CITY_DOOR_HALF,.5,.25,blue);}
 const walls=cityWalls();
 // Build each facade from the same wall/counter rectangles used by collision.
 for(const b of CITY_BUILDINGS){
  const oldH=b.kind==="home"?15:b.kind==="shop"?8:10;
  const h=openSky?(b.kind==="home"?19+(Math.abs(b.z)%4)*4:b.kind==="shop"?8:13):oldH;
  box(g,b.x,floor+h,b.z,16.5,.65,15.5,b.color);
  if(openSky&&b.kind==="shop"){
   // Distinct low-rise shopping roofs and street-facing awnings.
   pitchedRoof(g,b.x,floor+h+.65,b.z,17.1,15.8,3.4,[.26,.29,.32]);
   box(g,b.side*15.2,floor+3.4,b.z,1.8,.25,7,[.74,.37,.26]);
  }
  if(openSky&&b.kind!=="shop"){
   // Apartment/office facades with repeated window bays and roof parapets.
   for(let y=floor+5;y<floor+h-2;y+=3.6)for(let dz=-12;dz<=12;dz+=6){
    box(g,b.side*16.38,y,b.z+dz,.18,1.5,1.8,blue);
   }
   box(g,b.x,floor+h+.65,b.z,16.5,.65,15.5,white);
  }
  const contained=walls.filter(w=>w.x0>=b.x-16.6&&w.x1<=b.x+16.6&&w.z0>=b.z-15.6&&w.z1<=b.z+15.6);
  for(const w of contained){
   const counter=Math.min(w.x1-w.x0,w.z1-w.z0)>2;
   box(g,(w.x0+w.x1)/2,floor,(w.z0+w.z1)/2,(w.x1-w.x0)/2,counter?1.15:h,(w.z1-w.z0)/2,counter?[.31,.38,.40]:b.color);
  }
  const x=b.side*16.7;
  box(g,x,floor+3.65,b.z,.40,h-3.65,3.25,b.color);
  box(g,x,floor+3.3,b.z,.52,.30,3.45,white);
  for(const dz of [-10,10]){box(g,b.side*16.5,floor+1.5,b.z+dz,.12,2.2,3.2,blue);
   if(h>10)box(g,b.side*16.5,floor+7,b.z+dz,.12,2.2,3.2,blue);}
  box(g,b.side*16.3,floor+4.3,b.z,.22,1.15,5,b.kind==="shop"?[.93,.74,.44]:white);
  // Shop shelves and indoor floor; actual stock is authoritative in ledger.
  box(g,b.x,floor+.025,b.z,15.5,.045,14.6,[.43,.47,.44]);
  if(b.kind==="shop")for(let z=b.z-8;z<=b.z+8;z+=4)box(g,b.side*43,floor+1.15,z,2,.42,.9,b.color);
 }
 for(const s of [-1,1]){
  box(g,s*10,floor,-294,3,.85,8,[.43,.48,.44]);
  box(g,s*10,floor+.85,-294,2.7,.15,7.6,green);
  for(const z of [-300,-294,-288]){
   box(g,s*10,floor+1,z,.22,3.6,.22,[.44,.31,.21]);
   box(g,s*10,floor+3.1,z,1.6,2.3,1.6,green);
  }
  for(let z=-184;z>=CITY_MIN_Z+7;z-=22){box(g,s*13,floor,z,.12,4,.12,edge);box(g,s*13,floor+4,z,.5,.25,.5,white);}
 }
 if(terraced){
  // Arcade gateways over the elevated rear lanes. Posts sit against existing
  // building walls or outside the walking boundary; the passage stays open.
  for(const b of CITY_BUILDINGS){
   const s=b.side,z=b.z-11,c=[.70,.62,.49];
   box(g,s*49,floor,z,.25,4.5,.45,c);box(g,s*62.4,floor,z,.35,4.5,.45,c);
   box(g,s*56,floor+4.5,z,6.7,.55,.60,c);
   box(g,s*56,floor+5.05,z,6.9,.18,.8,[.38,.39,.40]);
  }
 }
 box(g,CITY_PLAZA.x,floor+.065,CITY_PLAZA.z,3,.045,9,[.34,.58,.60]);
 return g;
}
