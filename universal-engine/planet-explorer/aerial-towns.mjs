import {destinationById, settlementLayout} from "./settlements.mjs?v=ecology1";
import {VILLAGE_SITES} from "./world-scenery.mjs?v=ecology1";
import {WHARVES} from "./harbor-geometry.mjs?v=0.8y-harbor";

// Site coordinates and roof dimensions follow the walkable scene. All sizes
// below are metres, rectangles use half-extents. Cache only immutable layouts,
// never positions, terrain samples or the camera's current tangent plane.
const sites=new Map();
const timber=[.47,.34,.22],roof=[.30,.27,.26],stone=[.48,.48,.45],canvas=[.66,.42,.24];
const red=[.91,.24,.15],white=[.92,.91,.85],iron=[.28,.36,.41];
const road=[.69,.59,.45],square=[.74,.67,.53];
const rect=(x,z,w,d)=>[[x-w,z-d],[x-w,z+d],[x+w,z+d],[x+w,z-d]];
const at=(points,y)=>points.map(([x,z])=>[x,y,z]);

/** One opaque, indexed, draw-ready batch per visible town. +Z is north.
 * heightAt accepts coordinates relative to the same origin as x,z, and
 * returns absolute elevation on the visible terrain mesh, including curvature.
 */
export function aerialTown(id,{x=0,z=0,heightAt=()=>0,level=0}={}){
 const m={positions:[],normals:[],colors:[],indices:[]};
 const destination=destinationById(id);
 if(!destination)return m;
 if(!sites.has(id)){
  const layout=settlementLayout(id);
  if(id==="pioneer"){layout.buildings=VILLAGE_SITES;layout.clearing=154;}
  sites.set(id,layout);
 }
 const {buildings,landmark,clearing}=sites.get(id);
 function point(p,n,c){
  const k=m.positions.length/3;
  m.positions.push(p[0]+x,p[1],p[2]+z);m.normals.push(...n);m.colors.push(...c);
  return k;
 }
 function face(color,a,b,c,d){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
  const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  const length=Math.hypot(nx,ny,nz)||1,n=[nx/length,ny/length,nz/length];
  const k=point(a,n,color);point(b,n,color);point(c,n,color);
  m.indices.push(k,k+1,k+2);
  if(d){point(d,n,color);m.indices.push(k,k+2,k+3);}
 }
 const ground=(u,v)=>heightAt(x+u,z+v);
 // Pavement hugs the sampled mesh at every corner, rather than sitting
 // at the centre's elevation over a sloping village.
 function drape(u,v,w,d,color,lift=.09){
  face(color,...rect(u,v,w,d).map(([a,b])=>[a,ground(a,b)+lift,b]));
 }
 function sides(low,high,color){
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   face(color,low[i],low[j],high[j],high[i]);
  }
 }
 function block(u,v,w,d,base,top,color,cap=color){
  const outline=rect(u,v,w,d),upper=at(outline,top);
  sides(at(outline,base),upper,color);face(cap,...upper);
 }
 function house({x:u,z:v,type}){
  const h=ground(u,v),large=["lodge","barn","stable","workshop"].includes(type);
  const [w,d,eave,rise]=type==="watchtower"?[3.1,3.1,9.85,1.85]:
   type==="well"?[1.8,1.6,2.75,.85]:type==="market"?[3.65,2.75,2.40,1.05]:
   large?[6.6,5.15,3.73,2.45]:[4.15,3.62,2.53,1.97];
  const tile=type==="market"?canvas:roof;
  if(level===1){
   // Eight shared wall vertices plus a four-vertex flat roof.
   const footprint=rect(u,v,w+.55,d+.55),k=m.positions.length/3,top=h+eave+rise*.6;
   for(const [a,b] of footprint){
    const side=[Math.sign(a-u)*Math.SQRT1_2,0,Math.sign(b-v)*Math.SQRT1_2];
    point([a,h-w-1,b],side,timber);
    point([a,top,b],side,timber);
   }
   for(let i=0;i<4;i++){
    const p=k+2*i,q=k+2*((i+1)%4);
    m.indices.push(p,q,q+1,p,q+1,p+1);
   }
   face(tile,...at(footprint,top));
   return;
  }
  const outline=rect(u,v,w,d),y=h+eave;
  // Embed foundations below the lower corners, even on steep terrain.
  const base=outline.map(([a,b])=>[a,Math.min(h-1.25,ground(a,b)-.5),b]);
  sides(base,at(outline,y),type==="barn"?[.45,.29,.19]:timber);
  const [sw,nw,ne,se]=at(rect(u,v,w+.28,d+.28),y);
  const south=[u,y+rise,v-d-.28],north=[u,y+rise,v+d+.28];
  face(tile,sw,nw,north,south);face(tile,south,north,ne,se);
  face(timber,nw,ne,north);face(timber,se,sw,south);
  if(type==="lodge"||type==="cabin")block(u+w*.68,v-d*.5,.55,.58,y-.3,y+2.22,stone);
 }

 if(level>=2){
  // At orbital pixel sizes represent contiguous neighbourhoods instead of
  // individual subpixel houses. Alternating roofs and paving preserve the
  // street pattern. The central strip runs through the genuine town origin.
  const city=destination.kind==="city",r=clearing*(city?1.19:1.35);
  const cell=r/3,avenue=cell*.23;
  const colors=id==="forest"?[[.39,.37,.29],[.53,.46,.35]]:
   id==="meadow"?[[.64,.52,.33],[.76,.64,.38]]:
   id==="mountain"?[[.43,.39,.33],[.60,.58,.53]]:
   [[.39,.35,.32],[.60,.52,.45]];
  // A single grid (including the two roads) shares all 64 ground
  // samples and prevents coplanar layers fighting in the depth buffer.
  const ticks=[-r,-2*cell,-cell,-avenue,avenue,cell,2*cell,r];
  const grid=ticks.map(u=>ticks.map(v=>[u,ground(u,v)+.2,v]));
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
   if(!city&&Math.abs(i-3)+Math.abs(j-3)>5)continue;
   const color=i===3&&j===3?square:i===3||j===3?road:colors[(i+3*j+(i*j%3===0?1:0))&1];
   face(color,grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]);
  }
 }else{
  const city=destination.kind==="city",w=city?5:id==="pioneer"?2.2:3.5;
  const n=Math.ceil((clearing-13)/(level?28:13)),span=(clearing-13)/n;
  drape(0,0,13,13,square);
  for(let i=0;i<n;i++)for(const sign of [-1,1]){
   const f=sign*(13+(i+.5)*span);
   drape(f,0,span/2,w,road);
   drape(0,f,w,span/2,road);
  }
  for(const building of buildings)house(building);
 }

 if(landmark){
  // Luminous Tower's 108 m red/white truss, matching the two decks,
  // tapered base and north-of-centre position of observationTowerGeometry.
  const {x:u,z:v}=landmark,h=ground(u,v);
  const widths=level>=2?[[0,22],[60,7],[85,4],[108,.5]]:
   [[0,22],[12,20],[24,16],[36,12],[48,9],[60,7],[72,5],[84,3.8],[94,2.5],[102,1.1],[108,.4]];
  for(let i=1;i<widths.length;i++){
   const [y0,w0]=widths[i-1],[y1,w1]=widths[i],color=i%3===2?white:red;
   if(level===0){
    for(const sx of [-1,1])for(const sz of [-1,1]){
     const r=y0<60?1.25:.52;
     const a=u+sx*w0,b=v+sz*w0;
     const start=y0===0?Math.min(ground(a,b),h)-1:h+y0;
     sides(at(rect(a,b,r,r),start),at(rect(u+sx*w1,v+sz*w1,r,r),h+y1),color);
    }
    if(y0===0)block(u,v,w0,w0,h-.6,h+.05,stone);
    else if(y0<84)for(const sign of [-1,1]){
     block(u+sign*w0,v,.42,w0,h+y0-.38,h+y0+.38,color);
     block(u,v+sign*w0,w0,.42,h+y0-.38,h+y0+.38,color);
    }
   }else sides(at(rect(u,v,w0,w0),h+y0-(i===1?3:0)),at(rect(u,v,w1,w1),h+y1),color);
  }
  for(const [dy,w] of [[60,8.5],[85,5.5]])block(u,v,w,w,h+dy,h+dy+3.4,iron,white);
 }
 if(id==="port"){
  // The harbour has two long piers. Its second lighthouse stands east of
  // the town grid. Keep both visible on approach from the open sea.
  for(const dock of WHARVES){
   const end=dock.z+20;
   const h=ground(dock.x,end);
   block(dock.x,(110+end)/2,level===2?9:5,(end-110)/2,h-1,h+2.5,timber);
  }
  const h=ground(650,126);
  block(650,126,6,6,h-2,h+25,white);
  block(650,126,7.5,7.5,h+25,h+30.8,red,iron);
  const warehouse=ground(-120,78);
  block(-120,78,18,13,warehouse-2,warehouse+9,timber,roof);
  if(level<2){
   const n=level?18:48;
   for(let i=0;i<n;i++)drape(-280+980*(i+.5)/n,121,490/n,8,stone,.19);
  }
 }
 return m;
}
