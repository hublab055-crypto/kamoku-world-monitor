import {CARRIER_DECK_Y,CARRIER_GATE} from "./carrier-docking.mjs";
/** Dedicated 360 m carrier hull (local -Z bow). A clear central deck
 * is bounded by independent outboard propulsion and service structures. */
const mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
function tri(g,a,b,c,col){
 const u=sub(b,a),v=sub(c,a),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,k=g.positions.length/3;
 g.positions.push(...a,...b,...c);g.normals.push(...n.map(x=>x/l),...n.map(x=>x/l),...n.map(x=>x/l));g.colors.push(...col,...col,...col);g.indices.push(k,k+1,k+2);
}
const quad=(g,a,b,c,d,col)=>{tri(g,a,b,c,col);tri(g,a,c,d,col);};
function prism(g,rings,col){
 for(let j=1;j<rings.length;j++)for(let i=0;i<rings[j].length;i++){const k=(i+1)%rings[j].length;quad(g,rings[j-1][i],rings[j][i],rings[j][k],rings[j-1][k],col);}
 for(let i=1;i<rings[0].length-1;i++){tri(g,rings[0][0],rings[0][i+1],rings[0][i],col);const e=rings.at(-1);tri(g,e[0],e[i],e[i+1],col);}
}
function section(x,y,z,w,h){
 return [[x-w*.78,y-h,z],[x+w*.78,y-h,z],[x+w,y-h*.58,z],[x+w,y+h*.58,z],[x+w*.78,y+h,z],[x-w*.78,y+h,z],[x-w,y+h*.58,z],[x-w,y-h*.58,z]];
}
const box=(g,x,y,z,rx,h,rz,col)=>{const face=z=>[[x-rx,y,z],[x+rx,y,z],[x+rx,y+h,z],[x-rx,y+h,z]];prism(g,[face(z-rz),face(z+rz)],col);};
function ring(g,x,y,z,r,depth,outer,inner){
 const segments=20;
 for(let i=0;i<segments;i++){
  const p=(i,rr,zz)=>[x+Math.cos(i*2*Math.PI/segments)*rr,y+Math.sin(i*2*Math.PI/segments)*rr,zz];
  quad(g,p(i,r,z-depth),p(i+1,r,z-depth),p(i+1,r,z),p(i,r,z),outer);
  quad(g,p(i,r,z),p(i+1,r,z),p(i+1,r*.69,z),p(i,r*.69,z),outer);
  tri(g,[x,y,z-.1],p(i,r*.69,z-.1),p(i+1,r*.69,z-.1),inner);
 }
}
export function carrierGeometry(){
 const g=mesh(),hull=[.46,.54,.60],armor=[.28,.37,.43],dark=[.085,.14,.19],deck=[.24,.31,.36],metal=[.65,.72,.75],blue=[.13,.69,1],amber=[1,.69,.16],red=[1,.28,.12],green=[.25,1,.58];
 // Central tapered keel, full-width flat landing deck above it.
 prism(g,[section(0,-8,-180,19,7),section(0,-8,-135,46,15),section(0,-8,120,52,15),section(0,-8,180,37,12)],hull);
 box(g,0,6,15,45,CARRIER_DECK_Y-6,157,deck);
 // Paired long engine pods, connection shoulders and elevated service decks.
 for(const s of [-1,1]){
  prism(g,[section(s*73,-2,-170,11,10),section(s*80,-2,-110,25,23),section(s*80,-2,115,25,23),section(s*77,-2,180,22,19)],armor);
  box(g,s*55,-8,-82,20,15,38,hull);box(g,s*55,-8,86,20,15,41,hull);
  box(g,s*78,20,-58,17,9,47,metal);
  box(g,s*78,29,-85,12,9,19,armor);
  // Windows, light strips and articulated rear engine nozzles.
  for(let z=-101;z<=105;z+=13){box(g,s*97,8,z,.8,2,3,blue);box(g,s*64,22,z,1.0,1.7,4,dark);}
  for(const y of [-9,10])ring(g,s*77,y,181,11,7,metal,red);
  ring(g,s*73,-2,-171,7,-5,metal,blue);
  box(g,s*43,CARRIER_DECK_Y+.04,12,.45,.12,137,amber);
  for(let z=-125;z<=142;z+=13)box(g,s*40,CARRIER_DECK_Y+.08,z,.8,.15,1.8,green);
 }
 // Landing rectangle, centerline and large threshold chevrons.
 for(const x of [-15,15])box(g,x,CARRIER_DECK_Y+.04,0,.34,.12,25,metal);
 for(const z of [-25,25])box(g,0,CARRIER_DECK_Y+.04,z,15,.12,.34,metal);
 for(let z=-115;z<=133;z+=15)box(g,0,CARRIER_DECK_Y+.04,z,.25,.1,3,metal);
 for(const x of [-5,5])box(g,x,CARRIER_DECK_Y+.04,0,3.5,.1,.45,amber);
 return g;
}
/** Floating gate visible from the stern at the exact guidance coordinates. */
export function carrierGateGeometry(){
 const g=mesh(),c=[.23,1,.59],y=CARRIER_GATE[1],z=-CARRIER_GATE[2];
 for(const x of [-24,24]){box(g,x,y-24,z,.8,48,.8,c);box(g,x*.75,y-24,z,6,.8,.8,c);box(g,x*.75,y+24,z,6,.8,.8,c);}
 return g;
}
