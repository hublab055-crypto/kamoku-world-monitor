import {hash3} from "../planet/planet-core.mjs";
import {terrainSurface} from "./geo.mjs?v=ecology1";
import {habitatAt} from "./surface-ecology.mjs";
import {planetHasFlora} from "./plant-catalog.mjs?v=ecology1";

// Observation-only wildlife. The village animals and their equipment have a
// separate lifetime, so exploring a planet never grows the save or moves a pet.
export const HERD_SPECIES=Object.freeze({
 stag:{name:"シラホシジカ",ancestor:"枝角と白い斑点が特徴。林縁や水辺で草を食べる",icon:"🦌",speed:9.8},
 ibex:{name:"イワツノヤギ",ancestor:"背に沿って湾曲した角をもつ。寒冷な岩場に群れる",icon:"🐐",speed:7.4},
 oryx:{name:"スナレイヨウ",ancestor:"細長い角と黒い面模様が特徴。乾燥した草原にすむ",icon:"🦌",speed:11.2},
 lumen:{name:"ルミナ獣",ancestor:"青緑の背びれと対の触角が特徴。異星の植物を食べる",icon:"✨",speed:8.6}
});
const inhabitants=Object.freeze({
 forest:"stag",wetland:"stag",coast:"stag",meadow:"stag",
 steppe:"oryx",desert:"oryx",alpine:"ibex",tundra:"ibex",alien:"lumen"
});
const CELL=172,MAX_HERDS=3;
const dry=s=>!s.water&&!s.river&&!s.lake&&s.elevationM>=0&&s.elevationM<2800;

function spawn(candidate,actor,context,passable){
 const {planet,terrain}=context,{x,z,id,roll}=candidate;
 const geo=actor.locationAt(x,z),surface=terrainSurface(terrain,geo.lat,geo.lon);
 if(!dry(surface))return null;
 const habitat=habitatAt(surface,planet.id,planet.seed);
 const kind=inhabitants[habitat.id];
 if(!kind)return null;
 const herd={id,x,z,phase:roll(2)*Math.PI*2,members:[],fleeFor:0};
 const count=roll(3)<.45?2:3;
 for(let i=0;i<count;i++){
  const phase=herd.phase+i*2.4,r=i===0?0:4+roll(4+i)*3;
  const hx=x+Math.cos(phase)*r,hz=z+Math.sin(phase)*r;
  if(i){
   const coord=actor.locationAt(hx,hz),s=terrainSurface(terrain,coord.lat,coord.lon);
   if(!dry(s)||Math.abs(s.elevationM-surface.elevationM)>r*.55)continue;
  }
  if(!passable(hx,hz,hx+.6,hz)||!passable(hx,hz,hx,hz+.6))continue;
  herd.members.push({id:id+"-"+i,kind,phase,homeX:hx,homeZ:hz,x:hx,z:hz,
   yaw:herd.phase,gear:{},hunger:60+20*roll(8+i),tame:false,
   ambient:true,habitat:habitat.name,activity:"周囲を見ています"});
 }
 return herd.members.length>=2?herd:null;
}

export class WildlifeHerds {
 constructor(){this.groups=[];this.members=[];}
 // Stable cells anchored to the landing site. Keep the outer band until it
 // leaves view, so crossing a grid line never replaces a nearby group.
 stream(actor,context,passable){
  const {planet}=context;
  const active=planetHasFlora(planet.id)&&!(actor.altitudeM>450);
  const lat=actor.origin?.lat??0,lon=actor.origin?.lon??0;
  const key=[planet.id,planet.seed,lat,lon,active].join(":");
  if(key!==this.key){
   this.key=key;this.groups=[];this.members=[];this.lastX=null;
  }
  if(!active||this.lastX!==null&&Math.hypot(actor.x-this.lastX,actor.z-this.lastZ)<24)return;
  this.lastX=actor.x;this.lastZ=actor.z;
  const dist=p=>Math.hypot(actor.x-p.x,actor.z-p.z);
  this.groups=this.groups.filter(g=>dist(g)<268||g.members.some(a=>dist(a)<232));
  if(this.groups.length<MAX_HERDS){
   const seed=planet.seed^Math.round(lat*1e5)^Math.imul(Math.round(lon*1e5),131);
   const cx=Math.floor(actor.x/CELL),cz=Math.floor(actor.z/CELL),candidates=[];
   for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
    const roll=k=>hash3(i,j,k,seed);
    const x=(i+.18+.64*roll(0))*CELL,z=(j+.18+.64*roll(1))*CELL;
    const id="herd-"+seed+"-"+i+"-"+j;
    if(Math.hypot(x,z)<100||Math.hypot(x-actor.x,z-actor.z)>216||this.groups.some(g=>g.id===id))continue;
    candidates.push({x,z,id,roll});
   }
   candidates.sort((a,b)=>dist(a)-dist(b));
   for(const c of candidates){
    const group=spawn(c,actor,context,passable);
    if(group)this.groups.push(group);
    if(this.groups.length>=MAX_HERDS)break;
   }
  }
  this.members=this.groups.flatMap(g=>g.members);
 }

 advance(dt,elapsed,actor,vehicle,context,step){
  const {planet,weather}=context;
  const driving=vehicle&&Number.isFinite(vehicle.x)&&Number.isFinite(vehicle.z);
  for(const group of this.groups){
   // Sample local weather at most once a second per herd.
   if(!(group.nextWeather>elapsed)){
    const geo=actor.locationAt(group.x,group.z);
    const surface=terrainSurface(context.terrain,geo.lat,geo.lon);
    const sky=weather?.sample(geo.lat,geo.lon,surface.elevationM);
    group.squall=sky?.precipitationIntensity>.40;
    group.night=planet.illumination?.(geo.lat,geo.lon)<=.02;
    group.nextWeather=elapsed+1;
   }
   // A single sentinel seeing the buggy startles the entire herd.
   const threat=driving?vehicle:actor;
   const alert=driving?Math.min(68,16+Math.abs(vehicle.speed||0)*1.6):actor.moving?13:7;
   const range=Math.min(...group.members.map(a=>Math.hypot(a.x-threat.x,a.z-threat.z)));
   if((driving||!(actor.altitudeM>12))&&range<alert){
    group.threatX=threat.x;group.threatZ=threat.z;group.fleeFor=driving?3.3:1.8;
   }else group.fleeFor=Math.max(0,group.fleeFor-dt);
   const angle=group.phase+elapsed*.074;
   const rest=group.squall||group.night;
   const spread=rest?.50:1,drift=rest?0:8;
   for(const a of group.members){
    a.grazing=false;a.moving=false;a.fleeing=group.fleeFor>0;
    if(a.fleeing){
     const heading=Math.atan2(a.x-group.threatX,a.z-group.threatZ);
     a.activity="群れで逃げています";
     for(const offset of [0,.45,-.45,1.1,-1.1]){
      if(step(a,Math.sin(heading+offset),Math.cos(heading+offset),HERD_SPECIES[a.kind].speed*dt))break;
     }
     continue;
    }
    if(!(actor.altitudeM>12)&&range<24){
     a.activity="こちらを警戒しています";
     const turn=Math.atan2(threat.x-a.x,threat.z-a.z)-a.yaw;
     a.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*3);
     continue;
    }
    // A common moving centre with separate offsets keeps the herd together
    // without forcing every animal to graze or turn in lockstep.
    const dx=group.x+(a.homeX-group.x)*spread+drift*Math.sin(angle)-a.x;
    const dz=group.z+(a.homeZ-group.z)*spread+drift*Math.cos(angle)-a.z;
    const distance=Math.hypot(dx,dz);
    if(!rest&&distance<12&&Math.sin(elapsed*.54+a.phase)>.08){
     a.grazing=true;a.activity="草を食べています";
    }else if(distance>.65){
     a.activity=rest?"群れに集まっています":"移動中";
     step(a,dx,dz,Math.min(distance,dt*(distance>12?2.2:.95)));
    }else a.activity=group.squall?"身を寄せて雨雪をしのいでいます":group.night?"夜の休息中":"周囲を見ています";
   }
  }
 }
}
