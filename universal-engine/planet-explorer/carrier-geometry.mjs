import {PORT_BERTHS,portServices,PORT_ACCESS_Z,officerFor} from "./carrier-port.mjs?v=20261228-station-greenery";
import {CARRIER_DECK_Y,CARRIER_GATE} from "./carrier-docking.mjs?v=20261228-station-greenery";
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
export function carrierGeometry(station=false,portId="orbital-station"){
 const g=mesh(),hull=[.46,.54,.60],armor=[.28,.37,.43],dark=[.085,.14,.19],deck=[.24,.31,.36],metal=[.65,.72,.75],blue=[.13,.69,1],amber=[1,.69,.16],red=[1,.28,.12],green=[.25,1,.58];
 // Central tapered keel, full-width flat landing deck above it.
 if(station){
  // Station habitat and machinery below the sealed dock; no propulsion nacelles.
  box(g,0,-27,0,64,33,174,armor);
  for(const side of [-1,1]){
   box(g,side*98,4,0,32,26,128,hull);
   box(g,side*98,30,0,32,4,128,metal);
   for(let z=-112;z<=112;z+=16){box(g,side*98,20,z,29,2,4,blue);}
   // Truss and four blue photovoltaic wings, below the 65m approach clearance.
   box(g,side*150,-9,0,24,4,6,metal);
   box(g,side*179,-9,0,5,4,119,armor);
   for(const z of [-85,-30,30,85]){
    box(g,side*179,-7,z,57,1,23,dark);
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)
     box(g,side*179+i*21,-5.9,z+j*14,10,.35,6.5,[.10,.27,.65]);
   }
  }
  box(g,0,47,-45,18,9,28,metal);
  box(g,0,56,-45,12,2,15,blue);
 }else prism(g,[section(0,-8,-180,19,7),section(0,-8,-135,46,15),section(0,-8,120,52,15),section(0,-8,180,37,12)],hull);
 box(g,0,6,0,65,CARRIER_DECK_Y-6,174,deck);
 // Enclosed pressurised flight hangar. Rear aperture is 48 m wide.
 box(g,0,43,0,66,4,174,armor);
 for(const side of [-1,1]){
  box(g,side*65,12,0,2,31,174,hull);
  box(g,side*45,12,173,21,31,2,hull);
  if(!station){box(g,side*90,18,-45,20,10,70,metal);
  prism(g,[section(side*88,-2,-170,11,10),section(side*93,-2,-110,23,23),section(side*93,-2,115,23,23),section(side*91,-2,180,21,19)],armor);
  for(const y of [-9,10])ring(g,side*91,y,181,11,7,metal,red);}
  for(let z=-125;z<=160;z+=15){box(g,side*17,12.05,z,.35,.1,3,amber);box(g,side*63,35,z,.6,.3,4,blue);}
  box(g,side*35,12,PORT_ACCESS_Z,30,31,.7,dark);
 }
 if(station){for(const side of [-1,1])box(g,side*35,12,-173,30,31,2,hull);box(g,0,19,-173,5,24,2,hull);}
 else box(g,0,12,-173,65,31,2,hull);
 box(g,0,37,173,24,6,2,hull);
 // Six independent docking rectangles and taxi-lane illumination.
 for(const b of PORT_BERTHS){
  for(const x of [-15,15])box(g,b.x+x,12.04,b.z,.35,.10,32,metal);
  for(const z of [-32,32])box(g,b.x,12.04,b.z+z,15,.10,.35,metal);
  for(const x of [-13,13])for(const z of [-28,28])box(g,b.x+x,12.10,b.z+z,.7,.18,.7,green);
  const o=officerFor({berthId:b.id});box(g,o.x,12,o.z,1.3,.95,.65,dark);box(g,o.x,12.95,o.z,.8,.12,.45,blue);
 }
 for(let z=-124;z<=168;z+=13)box(g,0,12.03,z,.24,.09,3,metal);
 for(const service of portServices({portId:station?portId:"fleet-carrier"})){
  box(g,service.x,12,service.z-2,9,1.15,1.6,dark);
  box(g,service.x,13.15,service.z-2,9,.15,1.6,service.id==="market"?green:service.id==="shipyard"?amber:blue);
  box(g,service.x,17,service.z-5,8,.9,.25,service.id==="market"?green:service.id==="shipyard"?amber:blue);
 }
 return g;
}
/** Floating gate visible from the stern at the exact guidance coordinates. */
export function stationGeometry(portId="orbital-station"){return carrierGeometry(true,portId);}
export function carrierGateGeometry(){
 const g=mesh(),c=[.23,1,.59],y=CARRIER_GATE[1],z=-CARRIER_GATE[2];
 for(const x of [-24,24]){box(g,x,y-24,z,.8,48,.8,c);box(g,x*.75,y-24,z,6,.8,.8,c);box(g,x*.75,y+24,z,6,.8,.8,c);}
 return g;
}

export function carrierOfficerGeometry(){const g=mesh();box(g,0,0,0,.30,1.25,.19,[.12,.29,.45]);box(g,0,1.25,0,.22,.4,.2,[.85,.72,.58]);box(g,0,1.61,0,.26,.13,.23,[.14,.24,.34]);return g;}
