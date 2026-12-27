import {mesh,box} from "./shipyard-geometry.mjs?v=20261225-large-ship";
import {CITY_BUILDINGS,CITY_ENTRY_Z,CITY_MIN_Z,CITY_DOOR_HALF,CITY_PLAZA,cityWalls} from "./station-city.mjs?v=20261227-city-expansion";
export function stationCityGeometry(){
 const g=mesh(),floor=12,edge=[.27,.35,.41],roof=[.36,.47,.55],walk=[.59,.63,.61],street=[.22,.30,.35],white=[.88,.91,.84],blue=[.28,.68,.92],green=[.20,.51,.28];
 const mid=(CITY_MIN_Z+CITY_ENTRY_Z)/2,depth=(CITY_ENTRY_Z-CITY_MIN_Z)/2;
 box(g,0,5,mid,64,7,depth,edge);
 box(g,0,floor-.05,mid,62,.05,depth,walk);
 box(g,0,floor+.02,mid,7,.04,depth,street);
 for(const x of [-7.5,7.5])box(g,x,floor+.045,mid,.18,.05,depth,[.68,.79,.80]);
 box(g,0,39,mid,64,3,depth,roof);
 for(const side of [-1,1]){
  box(g,side*63,floor,mid,1,27,depth,edge);
  for(let z=-185;z>CITY_MIN_Z+2;z-=14){
   box(g,side*61.7,31,z,.25,5,5,blue);
   box(g,side*10,37,z,.35,.3,4,white);
   box(g,side*60,12,z,1.1,9,.8,roof);
  }
  box(g,side*(64+CITY_DOOR_HALF)/2,floor,CITY_ENTRY_Z-.25,(64-CITY_DOOR_HALF)/2,27,.7,edge);
 }
 box(g,0,floor,CITY_MIN_Z-1,64,27,1,edge);
 box(g,0,19,CITY_ENTRY_Z-.3,CITY_DOOR_HALF,20,.7,roof);
 box(g,0,18,CITY_ENTRY_Z-1,CITY_DOOR_HALF,.5,.25,blue);
 const walls=cityWalls();
 // Build each facade from the same wall/counter rectangles used by collision.
 for(const b of CITY_BUILDINGS){
  const h=b.kind==="home"?15:b.kind==="shop"?8:10;
  box(g,b.x,floor+h,b.z,16.5,.65,15.5,b.color);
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
 box(g,CITY_PLAZA.x,floor+.065,CITY_PLAZA.z,3,.045,9,[.34,.58,.60]);
 return g;
}
