import {mesh,box} from "./shipyard-geometry.mjs?v=20261225-large-ship";
import {HABITAT_RADIUS as R,HABITAT_CENTER as C,HABITAT_ENTRY as ENTRY,HABITAT_FLOOR as F,curveHabitatGeometry} from "./rotating-habitat.mjs?v=20261228-terraces";
import {terraceGrid,terraceCellHeight} from "./station-terraces.mjs?v=20261228-terraces";
import {CITY_MIN_Z} from "./station-city.mjs?v=20261228-station-greenery";
import {RING_END,RING_LENGTH,STOP_DISTANCE,RING_HALF,RING_WALK_X,RING_WALK_INNER,RING_IDS,RING_STOPS,ringOffset,ringElevation,ringBuildings,ringStop} from "./station-rings.mjs?v=20261228-water-core";
const TAU=2*Math.PI;
function tri(g,a,b,c,col){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<1e-8)return;const k=g.positions.length/3;g.positions.push(...a,...b,...c);g.colors.push(...col,...col,...col);g.normals.push(...n.map(v=>v/l),...n.map(v=>v/l),...n.map(v=>v/l));g.indices.push(k,k+1,k+2);}
const quad=(g,a,b,c,d,col)=>{tri(g,a,b,c,col);tri(g,a,c,d,col);};
export function curveRingGeometry(g,id){const offset=ringOffset(id);return curveHabitatGeometry({...g,positions:g.positions.map((v,i)=>i%3===0?v+offset:v)});}
const xs=[-100,-98,-92,-84,-76,-70,-62,-61,-55,-49,-40,-30,-22,-15,-10,-7,-4.5,-2.1,0,2.1,4.5,7,10,15,22,30,40,49,55,61,62,70,76,84,92,98,100];
const color=(x,i)=>Math.abs(x)>98?[.32,.43,.46]:Math.abs(x)>RING_WALK_INNER?[.66,.62,.51]:Math.abs(x)<4.5?[.23,.27,.29]:Math.abs(x)<7?[.49,.52,.51]:Math.abs(x)<16?[.56,.55,.51]:i%6===0?[.30,.47,.31]:[.45,.48,.43];
const point=(id,x,z,raise=0)=>[x,F+ringElevation(id,x,z)+raise,z];
function tile(g,id,x0,x1,z0,z1,col,raise=0){quad(g,point(id,x0,z0,raise),point(id,x0,z1,raise),point(id,x1,z1,raise),point(id,x1,z0,raise),col);}
export function ringStreetGeometry(id){
 const chunks=[],start=id===0?CITY_MIN_Z:ENTRY;let g=mesh(),i=0;
 // Across the original district, only the new side wings are meshed here.
 const zs=new Set([RING_END,start,ENTRY]);
 for(let z=RING_END;z<start;z+=10)zs.add(z);
 for(let k=0;k<=RING_STOPS;k++)for(const d of [-32,0,32]){const z=ENTRY-k*STOP_DISTANCE+d;if(z>RING_END&&z<start)zs.add(z);}
 if(id===0){zs.add(RING_END+64);zs.add(CITY_MIN_Z-64);for(const z of terraceGrid().zs)zs.add(z);}
 const rows=[...zs].sort((a,b)=>a-b).filter((z,i,a)=>i===0||z-a[i-1]>1e-7);
 // Wings alongside the existing stairs retain each tread's sampled elevation.
 const at=(x,z,sample,raise=0)=>[x,F+terraceCellHeight(x,z,x,sample)+3.6*Math.max(0,Math.min(1,(Math.abs(x)-62)/8))*Math.max(0,Math.min(1,(ENTRY-z)/24))+raise,z];
 for(let j=1;j<rows.length;j++){const z=rows[j-1],end=rows[j],wing=id===0&&z>=start-1e-7,sample=(z+end)/2;
 const add=(x0,x1,col,raise=0)=>{if(!wing){tile(g,id,x0,x1,z,end,col,raise);return;}quad(g,at(x0,z,sample,raise),at(x0,end,sample,raise),at(x1,end,sample,raise),at(x1,z,sample,raise),col);
 if(j>1&&rows[j-2]>=start){const prev=(rows[j-2]+z)/2;quad(g,at(x0,z,prev,raise),at(x1,z,prev,raise),at(x1,z,sample,raise),at(x0,z,sample,raise),[.47,.47,.43]);}};
 for(let k=1;k<xs.length;k++){if(wing&&xs[k-1]>=-62&&xs[k]<=62)continue;add(xs[k-1],xs[k],color((xs[k-1]+xs[k])/2,i));}
 for(const x of [-RING_WALK_X,RING_WALK_X])add(x-.13,x+.13,[.87,.77,.37],.035);
 if(++i%120===0){chunks.push(curveRingGeometry(g,id));g=mesh();}
 }
 if(g.indices.length)chunks.push(curveRingGeometry(g,id));
 g=mesh();i=0;for(let z=RING_END;z<ENTRY-1e-7;z+=3){const end=Math.min(z+3,ENTRY);for(const x of [-2.5,-.8])tile(g,id,x-.075,x+.075,z,end,[.74,.80,.79],.052);if(i%4===0)tile(g,id,1.7,1.84,z,Math.min(z+1.8,end),[.85,.77,.35],.055);if(++i%900===0){chunks.push(curveRingGeometry(g,id));g=mesh();}}
 if(g.indices.length)chunks.push(curveRingGeometry(g,id));return chunks;
}
const facades=[[.76,.69,.54],[.57,.66,.70],[.68,.55,.42],[.54,.60,.53]],dark=[.25,.32,.36],glass=[.32,.61,.67],amber=[.90,.65,.22];
export function ringNeighborhoodGeometry(id){
 const chunks=[];let g=mesh();const flush=()=>{if(g.positions.length){chunks.push(curveRingGeometry(g,id));g=mesh();}};
 for(const b of ringBuildings(id)){const {x,z,rx,rz,h,type,side}=b,y=F+ringElevation(id,x,z);box(g,x,y,z,rx,h,rz,facades[type]);box(g,x,y+h,z,rx+.4,.45,rz+.4,dark);if(h>23){box(g,x,y+h+.45,z,rx*.64,3+(type%3),rz*.66,facades[(type+1)%4]);box(g,x,y+h+3.45+(type%3),z,rx*.71,.45,rz*.7,dark);}for(let yy=3;yy<h-1;yy+=3.2)for(const sign of [-1,1])box(g,x+sign*(rx+.035),y+yy,z,.075,1.15,rz*.7,glass);box(g,x-side*(rx+.18),y+1.1,z,.2,2,2.4,dark);if(g.positions.length/3>48000)flush();}
 for(let i=0;i<RING_STOPS;i++){const z=ringStop(i),x=5,y=F+ringElevation(id,x,z);box(g,x,y+.08,z,1.65,.22,6,[.53,.57,.57]);box(g,x+1.3,y+.28,z,.11,2.9,.11,dark);box(g,x+1.3,y+2.85,z,.22,.4,2.1,amber);box(g,x+1.3,y+1.35,z,.18,.8,.8,glass);if(g.positions.length/3>48000)flush();}
 for(let z=ENTRY-10;z>RING_END;z-=30)for(const s of [-1,1]){const x=s*(RING_HALF-.5),y=F+ringElevation(id,x,z);box(g,x,y,z,.15,.9,.15,dark);box(g,x,y+.88,z,.22,.14,.22,amber);if(g.positions.length/3>48000)flush();}
 flush();return chunks;
}
const outerR=R+20,axialLimit=outerR*Math.cos(.145);
function shellPoint(a,x,radius=outerR){const r=Math.sqrt(Math.max(0,radius*radius-x*x));return [C[0]+r*Math.sin(a),C[1]-r*Math.cos(a),C[2]+x];}
function shellBand(x0,x1,col,moving=false){const g=mesh(),m=Math.max(1,Math.ceil((x1-x0)/16)),n=96;for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=TAU*i/n,b=TAU*(i+1)/n,x=x0+(x1-x0)*j/m,y=x0+(x1-x0)*(j+1)/m,shade=(i+j)%9===0?.75:1;quad(g,shellPoint(a,x),shellPoint(b,x),shellPoint(b,y),shellPoint(a,y),moving && (j===3||j===9) ? (i%12===0?[.12,.77,1]:i%4?[1,.78,.38]:[.09,.19,.24]) : col.map(v=>v*shade));}return g;}
export const ringShellGeometry=id=>shellBand(ringOffset(id)-RING_HALF,ringOffset(id)+RING_HALF,id===0?[.59,.68,.76]:[.44,.57,.67],true);
// Fixed shell panels follow the polar caps' non-spinning transform.
// Leave viewing bays above each rotating residential belt.
function starwayFrame(id){
 const g=mesh(),x=ringOffset(id),n=144;
 const point=(i,z)=>shellPoint(TAU*i/n,x+z,R+36);
 for(let i=0;i<n;i++){
  const rib=i%18===0;
  for(let j=-5;j<5;j++){
   if(!rib && Math.abs(j+.5)<3)continue;
   const a=j*20.8,b=(j+1)*20.8;
   const color=rib?[.32,.43,.51]:i%18===1&&j===3?[.15,.8,1]:Math.abs(j+.5)>4?[.23,.31,.38]:[.79,.83,.86];
   quad(g,point(i,a),point(i+1,a),point(i+1,b),point(i,b),color);
  }
 }
 return g;
}
export const polarCapGeometry=()=>{const lo=ringOffset(RING_IDS[0])-RING_HALF,hi=ringOffset(RING_IDS.at(-1))+RING_HALF;return [...RING_IDS.map(starwayFrame),shellBand(-axialLimit,lo,[.40,.48,.54]),shellBand(hi,axialLimit,[.40,.48,.54]),...RING_IDS.slice(0,-1).map(id=>shellBand(ringOffset(id)+RING_HALF,ringOffset(id+1)-RING_HALF,[.23,.32,.42]))];};
export function ringTramGeometry(){const g=mesh();box(g,0,.05,0,1.32,.48,6,dark);for(const side of [-1,1]){box(g,side*1.2,.53,0,.10,.7,5.8,[.32,.66,.74]);for(const z of [-4,-1,2,4])box(g,side*.77,.53,z,.44,.48,.58,[.52,.61,.66]);}box(g,0,.53,5.7,1.25,.85,.2,[.63,.75,.78]);box(g,0,.53,-5.7,1.25,.6,.2,[.63,.75,.78]);box(g,0,.6,-5.95,1,.22,.06,amber);return g;}
export function ringEVGeometry(){const g=mesh();box(g,0,.15,0,.88,.45,1.8,[.29,.63,.58]);for(const side of [-1,1])for(const z of [-1.05,1.05])box(g,side*.91,.05,z,.21,.53,.38,dark);box(g,0,.60,.35,.6,.38,.65,dark);box(g,0,.60,-1.28,.8,.36,.3,[.43,.68,.72]);return g;}
export function ringTransferGeometry(){const g=mesh(),steel=[.40,.56,.64];box(g,0,-.24,0,2.3,.25,3.5,steel);for(const side of [-1,1]){box(g,side*2.25,.0,0,.08,.95,3.5,[.37,.64,.73]);for(const z of [-3.3,0,3.3])box(g,side*2.26,.02,z,.13,1.5,.13,steel);box(g,side*2.25,1.4,0,.12,.12,3.5,amber);}return g;}
