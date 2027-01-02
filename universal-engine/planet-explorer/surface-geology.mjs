import {hash3,noise3,normalAt} from "../planet/planet-core.mjs";
import {habitatAt} from "./surface-ecology.mjs";

function smooth(a,b,value){
 const t=Math.min(1,Math.max(0,(value-a)/(b-a)));
 return t*t*(3-2*t);
}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

// All features are evaluated in metres on the sphere, never in patch coordinates.
// A crater fits inside a seeded cubic cell. Slicing its bowl and ejecta rim
// with the sphere produces circular craters without any neighbour searches.
function impact(x,y,z,spacing,seed){
 const u=x/spacing,v=y/spacing,w=z/spacing;
 const i=Math.floor(u),j=Math.floor(v),k=Math.floor(w);
 const dx=u-i-.38-.24*hash3(i,j,k,seed);
 const dy=v-j-.38-.24*hash3(i,j,k,seed+1);
 const dz=w-k-.38-.24*hash3(i,j,k,seed+2);
 const radius=.17+.20*hash3(i,j,k,seed+3);
 const r=Math.sqrt(dx*dx+dy*dy+dz*dz)/radius;
 if(r>=1)return 0;
 const bowl=1-smooth(.05,.78,r);
 const rim=smooth(.55,.78,r)*(1-smooth(.78,1,r));
 return spacing*radius*(.046*rim-.116*bowl);
}

export function geologicalRelief(planet,n,elevationM){
 const {id,radiusM,seed}=planet;
 // Keep the authored valley, safe settlement clearings and river beds
 // at their original heights. Only sculpt the high ridges above them.
 if(id==="terra"&&elevationM<=1750)return 0;
 const x=n[0]*radiusM,y=n[1]*radiusM,z=n[2]*radiusM;
 if(id==="selene"){
  return impact(x,y,z,2300,seed+1261)+impact(x,y,z,420,seed+1271);
 }
 const seam=noise3(x/970,y/970,z/970,seed+1281);
 if(id==="nix"){
  // Fracture troughs bounded by shoulders of raised ice.
  const fault=Math.abs(seam+.08*noise3(x/210,y/210,z/210,seed+1291));
  return -21*(1-smooth(0,.10,fault))+5*(1-smooth(.10,.20,fault));
 }
 if(id==="cinder"){
  const dunes=Math.cos((x+.48*y-.27*z)/38+5*seam);
  const mesa=70*smooth(-.28,.33,noise3(x/2200,y/2200,z/2200,seed+1301));
  return mesa-35+4.8*dunes-1.1*(2*dunes*dunes-1);
 }
 if(id==="terra"){
  // Broad anticlines crossed by smaller drainage channels erode into spurs.
  const fold=noise3(x/2700,y/2700,z/2700,seed+1311);
  const ridge=1-smooth(0,.68,Math.abs(fold+.12*seam));
  const channel=1-smooth(0,.18,Math.abs(seam));
  return smooth(1750,2650,elevationM)*(175*ridge-58-42*channel);
 }
 return 0;
}

const palette={
 coast:[.78,.70,.48],wetland:[.32,.48,.26],forest:[.16,.38,.21],
 meadow:[.45,.59,.27],steppe:[.64,.57,.31],desert:[.81,.63,.39],
 alpine:[.49,.48,.44],tundra:[.56,.59,.45]
};
const snow=[.86,.91,.94];

/** Shared land albedo for distant orbit, approach, panorama and walking.
 * Only the ground patch adds metre-scale mottling and exposed strata. */
export function surfaceAlbedo(s,planet){
 if(s.water)return [.075,.30,.52];
 if(s.river||s.lake)return [.12,.39,.57];
 if(planet.id!=="terra"){
  // Planet-scale mineral and ice deposits remain legible from high orbit.
  const n=normalAt(s.latitude??0,s.longitude??0);
  const rock=noise3(n.x*6,n.y*6,n.z*6,planet.seed+1461);
  const deposit=smooth(-.5,.55,rock+(s.elevationM-660)*.00026);
  switch(planet.id){
   case "cinder":return mix([.73,.40,.24],[.48,.22,.13],deposit);
   case "nix":return mix([.48,.71,.84],[.84,.93,.98],deposit);
   case "selene":return mix([.32,.33,.37],[.61,.60,.58],deposit);
   case "aster-vale":return mix([.18,.45,.45],[.48,.36,.57],deposit);
   case "lyra-haven":return mix([.19,.48,.34],[.63,.60,.33],deposit);
  }
 }
 const h=habitatAt(s,planet.id,planet.seed);
 let color=palette[h.id]||palette.meadow;
 if(s.landform==="canyon")color=mix(color,[.62,.38,.24],.55);
 if(s.landform==="lakeshore")color=mix(color,palette.coast,.65);
 // Soil shows through sparse vegetation. Snowline descends toward the poles.
 const rock=Math.max(smooth(1300,2260,s.elevationM),.32*h.rockiness);
 color=mix(color,palette.alpine,rock);
 const ice=Math.max(1-smooth(-12,0,h.temperatureC),smooth(2280,3030,s.elevationM));
 return mix(color,snow,ice);
}

export function groundAlbedo(s,planet,spacingM){
 const base=surfaceAlbedo(s,planet);
 if(s.water||s.river||s.lake||spacingM>=320||!Number.isFinite(s.latitude)||!Number.isFinite(s.longitude))return base;
 const lat=s.latitude*Math.PI/180,lon=s.longitude*Math.PI/180;
 const r=planet.radiusM,x=r*Math.cos(lat)*Math.cos(lon),y=r*Math.sin(lat),z=r*Math.cos(lat)*Math.sin(lon);
 // Filter small features as the terrain grid becomes coarser.
 const broad=spacingM<320?(1-smooth(90,320,spacingM))*noise3(x/165,y/165,z/165,planet.seed+1341):0;
 const fine=spacingM<58?(1-smooth(14,58,spacingM))*noise3(x/31,y/31,z/31,planet.seed+1351):0;
 const flecks=.075*broad+.054*fine;
 return base.map(v=>Math.min(1,Math.max(0,v+flecks)));
}

// Expose warm sedimentary strata in the gorge and darker bedrock under
// mountain snow using the already-computed normal, without more samples.
export function exposeRock(colors,index,canyon,elevationM,slopeSquared){
 const amount=.93*smooth(.24,.91,Math.sqrt(slopeSquared));
 const rock=canyon?[.58,.35,.23]:[.44,.42,.39];
 const strata=Math.sin(elevationM*.49)*.048;
 for(let k=0;k<3;k++){
  const i=index*3+k;
  colors[i]+=amount*(rock[k]+strata-colors[i]);
 }
}
