/**
 * Deterministic streamed scenery for the Planet Explorer.
 * All world coordinates are metres from the current landing origin. Visual props
 * are not save-game structures and must not be exposed as interactive huts.
 */
import {habitatAt} from "./surface-ecology.mjs";
import {choosePlant,plantSpec,growthScale,planetHasFlora} from "./plant-catalog.mjs?v=ecology1";
import {settlementLayout} from "./settlements.mjs?v=0.8w-alpine-horizon";
import {stationById} from "./railway.mjs?v=0.8z-crossing";
import {keepResidentOffRail} from "./railway-security.mjs?v=0.8z-crossing";

export const VILLAGE_SITES = Object.freeze([
  {type:"lodge",x:54,z:44,angle:.12},
  {type:"cabin",x:104,z:28,angle:-.25},
  {type:"cabin",x:46,z:102,angle:.18},
  {type:"cabin",x:-68,z:83,angle:-.34},
  {type:"cabin",x:-114,z:-76,angle:.33},
  {type:"barn",x:133,z:-62,angle:.23},
  {type:"workshop",x:85,z:-122,angle:-.18},
  {type:"watchtower",x:-115,z:-115,angle:0},
  {type:"granary",x:-42,z:144,angle:.10},
  {type:"well",x:12,z:78,angle:0},
  {type:"market",x:7,z:-98,angle:-.2},
  {type:"stable",x:173,z:91,angle:.1}
]);
const frac=n=>n-Math.floor(n);
export function sceneryHash(ix,iz,seed=0){
  // Hashing fixed integer cell IDs keeps scenery stationary across LOD changes.
  return frac(Math.sin(ix*127.1+iz*311.7+seed*19.19)*43758.5453);
}
function clearOfBuildings(x,z,sites=VILLAGE_SITES,clearing=0){
  if(Math.hypot(x,z)<(clearing?Math.min(clearing,155):14))return false; // roads and town square
  if(!clearing&&x>0&&x<57&&Math.abs(z-x*.55)<6)return false; // pioneer path
  for(const site of sites){
    const half=site.type==="barn"||site.type==="stable"||site.type==="lodge"?18:12;
    if(Math.abs(x-site.x)<half&&Math.abs(z-site.z)<half)return false;
  }
  return true;
}
/** Height on the actual rendered ground patch, not the unsampled noise surface. */
export function patchSceneryHeight(patch,x,z){
  if(!patch?.vertices||!patch.resolution||!patch.radiusM)return 0;
  const n=patch.resolution,r=patch.radiusM;
  const u=Math.max(0,Math.min(n,(x+r)*n/(2*r)));
  const v=Math.max(0,Math.min(n,(r-z)*n/(2*r)));
  const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v));
  const tx=u-i,tz=v-j,w=n+1,h=(ii,jj)=>patch.vertices[(jj*w+ii)*3+1];
  return h(i,j)*(1-tx)*(1-tz)+h(i+1,j)*tx*(1-tz)+h(i,j+1)*(1-tx)*tz+h(i+1,j+1)*tx*tz;
}
const cell=17; // Fixed grid size retains the existing vegetation IDs.
const submerged=s=>s.water||s.river||s.lake||
  (Number.isFinite(s.waterLevelM)&&s.elevationM<=s.waterLevelM);
const canopy={forest:.89,meadow:.10,steppe:.07,desert:.035,coast:.29,
  alpine:.20,wetland:.42,tundra:.08,alien:.56,ice:.56,barren:.56};
const groundCover={forest:1,meadow:1,steppe:.47,desert:.045,coast:.32,
  alpine:.28,wetland:1,tundra:.16,alien:.78};
const stoneNames={boulder:"岩",pebble:"小石","iron-deposit":"鉄鉱床","clay-bed":"粘土層"};

/** Lay bands of exposed ore in gaps between groves. A vein has its own
 * persistent IDs so a previously mined tree-grid rock cannot respawn as ore. */
function outcropRow(trees,ix,iz,seed,planetId,habitat,cx,cz,reach,allowed,biomeAt,groundAt){
  const clay=habitat.id==="wetland";
  const chance=clay?.15:Math.max(0,habitat.rockiness-.46)*.13;
  if(sceneryHash(ix+381,iz-231,seed)>=chance)return;
  const type=clay?"clay-bed":"iron-deposit";
  const yaw=sceneryHash(ix+222,iz+87,seed)*Math.PI,c=Math.cos(yaw),s=Math.sin(yaw);
  const row=planetId+":"+seed+":"+type+":"+ix+":"+iz;
  for(let i=-2;i<=2;i++){
    const u=sceneryHash(ix*13+i,iz+102,seed),v=sceneryHash(ix-121,iz*31+i,seed);
    const along=i*2.9+(u-.5)*.4,across=(v-.5)*2.4;
    const x=(ix+.5)*cell+c*along+s*across,z=(iz+.5)*cell-s*along+c*across;
    const localX=x-cx,localZ=z-cz;
    if(localX*localX+localZ*localZ>reach*reach||!allowed(x,z))continue;
    const surface=biomeAt(x,z);
    if(submerged(surface)||clay&&habitatAt(surface,planetId,seed).id!=="wetland")continue;
    trees.push({id:row+":"+i,type,kind:"stone",name:stoneNames[type],x,z,localX,localZ,
      elevationM:groundAt(localX,localZ),scale:.72+u*.47,rotation:yaw+(v-.5)*.4});
  }
}

export function planWorldScenery({seed=77,cx=0,cz=0,radius=450,
    groundAt=()=>300, biomeAt=()=>({water:false,river:false,category:"forest",elevationM:300}),
    settlementId="pioneer",barren=false,planetId="terra",day=20}={}){
  const trees=[],grass=[],buildings=[],people=[];
  barren=barren||!planetHasFlora(planetId);
  const alien=!barren&&["aster-vale","lyra-haven"].includes(planetId);
  const layout=settlementLayout(settlementId);
  const sites=settlementId==="pioneer"?VILLAGE_SITES:layout.buildings;
  const railStation=stationById(settlementId);
  const allowed=(x,z)=>clearOfBuildings(x,z,sites,layout.clearing)&&
   !(railStation&&Math.abs(x-railStation.site.x)<15&&Math.abs(z-railStation.site.z)<380);
  if(radius>4100)return {trees,grass,buildings,people,landmark:null};
  const reach=Math.min(radius*.87,850);
  // A consistent cell grid: no popping/random reshuffle when panning.
  const densityBoost=11; // Parent + 10 more in near field; >=10x after clearing paths.
  const xMin=Math.floor((cx-reach)/cell),xMax=Math.ceil((cx+reach)/cell);
  const zMin=Math.floor((cz-reach)/cell),zMax=Math.ceil((cz+reach)/cell);
  // One fixed 17 m habitat sample serves the whole clump, including the
  // dense grass layer. Only shoreline cells need individual water probes.
  const cache=new Map(),strideCells=xMax-xMin+3;
  const cellAt=(ix,iz)=>{
    const key=(iz-zMin+1)*strideCells+ix-xMin+1;
    let tile=cache.get(key);
    if(tile)return tile;
    const jitter=sceneryHash(ix,iz,seed),choice=sceneryHash(ix+31,iz-17,seed);
    const ax=(ix+.15+jitter*.7)*cell,az=(iz+.15+choice*.7)*cell;
    const biome=biomeAt(ax,az),wet=submerged(biome);
    const habitat=wet?null:habitatAt(biome,planetId,seed);
    tile={jitter,choice,ax,az,biome,wet,habitat};
    cache.set(key,tile);
    return tile;
  };
  const shore=(ix,iz,tile)=>{
    if(tile.shore!==undefined)return tile.shore;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)
      if(cellAt(ix+i,iz+j).wet)return tile.shore=true;
    return tile.shore=false;
  };
  for(let iz=zMin;iz<=zMax;iz++)for(let ix=xMin;ix<=xMax;ix++){
    const roll=sceneryHash(ix-11,iz+29,seed);
    // Reject distant LOD before probing geography.
    const dx=(ix+.5)*cell-cx,dz=(iz+.5)*cell-cz;
    if(dx*dx+dz*dz>(Math.min(reach,roll>.09?430:850)+cell)**2)continue;
    const tile=cellAt(ix,iz);
    if(tile.wet)continue;
    const {jitter,choice,ax,az,biome,habitat}=tile;
    const distance=Math.hypot(ax-cx,az-cz);
    const density=(barren||alien)?.56:canopy[habitat.id]||0;
    if(roll>density){
      if(distance<=430)outcropRow(trees,ix,iz,seed,planetId,habitat,cx,cz,reach,allowed,biomeAt,groundAt);
      continue;
    }
    if(distance>reach||!allowed(ax,az)||distance>430&&roll>density*.09)continue;
    const checkShore=distance<=430&&(habitat.id==="wetland"||shore(ix,iz,tile));
    const variation=sceneryHash(ix+97,iz-63,seed);
    // Mature evergreen, autumn deciduous and understorey distributions.
    // Original slot zero keeps legacy IDs; new slots add variety.
    const parentType=variation<.075?"boulder":variation<.16?"flowering":variation<.54?"pine":"broadleaf";
    // Preserve original coordinates as slot zero. Extra slots use a stable
    // 4x3 subcell lattice so a forest becomes dense without random clumping.
    const slots=distance<=430?(barren?3:densityBoost):1;
    for(let slot=0;slot<slots;slot++){
      const gx=slot?slot-1:0,noiseA=sceneryHash(ix*13+slot*17,iz*7-slot,seed),
        noiseB=sceneryHash(ix*5-slot*11,iz*19+slot*3,seed);
      const wx=slot?(ix+((gx%4)+.18+noiseA*.64)/4)*cell:ax;
      const wz=slot?(iz+(Math.floor(gx/4)+.18+noiseB*.64)/3)*cell:az;
      if(slot&&!allowed(wx,wz))continue;
      if(slot&&checkShore&&submerged(biomeAt(wx,wz)))continue;
      const lx=wx-cx,lz=wz-cz;
      if(lx*lx+lz*lz>reach*reach)continue;
      const v=slot?sceneryHash(ix*23+slot*13,iz*17-slot*7,seed):variation;
      let type=(barren||alien&&slot<3)?(v<.27?"pebble":v<.7?"boulder":"iron-deposit"):!slot?parentType:
        v<.022?"pebble":v<.070?"iron-deposit":v<.133?"boulder":
        v<.23?"shrub":v<.27?"large-oak":
        v<.39?"maple-red":v<.51?"maple-orange":
        v<.61?"oak-yellow":v<.69?"birch":
        v<.78?"flowering":v<.90?"pine":"broadleaf";
      // Preserve stone identities, including the first three legacy
      // slots of inhabited extrasolar planets, whatever the vegetation does.
      const stone=Object.hasOwn(stoneNames,type);
      if(!stone){
        if(biome.elevationM>2800)continue;
        if(slot||habitat.id!=="forest")
          type=choosePlant(biome,planetId,noiseA,noiseB,habitat)||type;
      }
      const species=plantSpec(type),id="vegetation-"+ix+"-"+iz+(slot?"-"+slot:"");
      trees.push({id,type,floraKey:seed+":"+id,growth:species?growthScale(day,noiseB):1,
        kind:stone?"stone":"wood",name:species?.name||stoneNames[type],
        x:wx,z:wz,localX:lx,localZ:lz,elevationM:groundAt(lx,lz),
        scale: (type==="pebble"?.27:type==="iron-deposit"?1.12:type==="large-oak"?1.5:type==="boulder"?.68:.75)+(slot?noiseA:jitter)*.62,
        rotation:(slot?noiseB:choice)*6.28318});
    }
  }
  // Meadow clumps use a denser mesh but only nearby; high-altitude views
  // show the terrain's vertex colors without generating unnecessary blades.
  if(radius<=900&&!barren){ // grass blades become subpixel beyond this ground LOD
    const stride=5.5; // Fixed world-space grass grid; no zoom-dependent reshuffle
    for(let iz=Math.floor((cz-reach)/stride);iz<=Math.ceil((cz+reach)/stride);iz++)
      for(let ix=Math.floor((cx-reach)/stride);ix<=Math.ceil((cx+reach)/stride);ix++){
        const a=sceneryHash(ix+1103,iz-771,seed),b=sceneryHash(ix-321,iz+613,seed);
        if(a>.86)continue;
        const ax=(ix+.14+a*.70)*stride,az=(iz+.14+b*.70)*stride,x=ax-cx,z=az-cz;
        if(x*x+z*z>reach*reach||!allowed(ax,az))continue;
        const distance=Math.hypot(x,z);
        if(distance>430&&a>.10)continue;
        const tx=Math.floor(ax/cell),tz=Math.floor(az/cell),tile=cellAt(tx,tz);
        // Leave a strip of bare silt at the waterline. Subcells are only
        // 5.5 m wide, well inside the one-tile buffer.
        if(tile.wet||shore(tx,tz,tile))continue;
        const {id,moisture,fertility}=tile.habitat;
        if(a>.86*(groundCover[id]||0))continue;
        const y=groundAt(x,z);
        if(y<.15||y>2800)continue;
        const height=.55+.65*fertility,tone=(.5-moisture)*1.6;
        const tint=Math.min(1,Math.max(0,sceneryHash(ix+21,iz+81,seed)+tone));
        grass.push({x,z,y,scale:(.30+.66*a)*height,rotation:b*6.28318,tint});
        // Additional blades occupy their own deterministic subcells; their
        // GPU geometry is shared via instancing rather than rebuilt per blade.
        if(distance<=430)for(let slot=1;slot<densityBoost;slot++){
          const q=slot-1,h=sceneryHash(ix*7+slot*13,iz*11-slot*3,seed),
            v=sceneryHash(ix*17-slot*19,iz*3+slot*5,seed);
          const wx=(ix+((q%4)+.20+h*.60)/4)*stride;
          const wz=(iz+(Math.floor(q/4)+.20+v*.60)/3)*stride;
          const lx=wx-cx,lz=wz-cz;
          if(lx*lx+lz*lz>reach*reach||!allowed(wx,wz))continue;
          const bladeY=groundAt(lx,lz);
          if(bladeY<.15||bladeY>2800)continue;
          grass.push({x:lx,z:lz,y:bladeY,scale:(.24+.64*h)*height,
            rotation:v*6.28318,tint:Math.min(1,Math.max(0,sceneryHash(ix+slot*3,iz-slot*5,seed)+tone))});
        }
      }
  }
  for(const [index,site] of sites.entries()){
    const x=site.x-cx,z=site.z-cz;
    if(Math.abs(x)>radius*.96||Math.abs(z)>radius*.96)continue;
    const y=groundAt(x,z);
    if(y<5||y>2800)continue;
    if(settlementId!=="pioneer"){
      const ground=biomeAt(site.x,site.z);
      if(ground.water||ground.river)continue;
    }
    buildings.push({...site,id:"village-"+index,localX:x,localZ:z,elevationM:y});
  }
  for(const resident of layout.residents){
    const safe=keepResidentOffRail(settlementId,resident.x,resident.z);
    const x=safe.x-cx,z=safe.z-cz;
    if(Math.abs(x)>radius*.95||Math.abs(z)>radius*.95)continue;
    const ground=biomeAt(safe.x,safe.z);
    if(ground.water||ground.river)continue;
    people.push({...resident,x:safe.x,z:safe.z,localX:x,localZ:z,elevationM:groundAt(x,z)});
  }
  const marker=layout.landmark;
  const landmark=marker&&Math.abs(marker.x-cx)<radius*.9&&Math.abs(marker.z-cz)<radius*.9&&
    !biomeAt(marker.x,marker.z).water?{
    localX:marker.x-cx,localZ:marker.z-cz,
    elevationM:groundAt(marker.x-cx,marker.z-cz)}:null;
  return {trees,grass,buildings,people,landmark};
}
