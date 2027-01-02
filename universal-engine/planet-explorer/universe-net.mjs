import {wakeKind} from "./mech-wake.mjs";
import {bodyById} from "./solar-system.mjs?v=20261112-warp";
import {safeWorld,worldState} from "./shared-flight.mjs?v=13";
import {geoLocal,geoOffset} from "./geo.mjs?v=wilds1";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {inertialToShip} from "./ship-space-visuals.mjs?v=20270101-departure-rescue";

const body=k=>typeof k==="string"&&bodyById(k)?.landable?k:null;
const token=k=>typeof k==="string"&&/^[a-f0-9]{16}$/.test(k)?k:null;
const num=(n,r=1e7)=>Number.isFinite(n)&&Math.abs(n)<=r?n:0;
const phases="ground docked landed ascent origin-orbit cruise approach flyby orbit entry atmosphere vtol touchdown".split(" ");
const quant=(n,f=100)=>Math.round(n*f)/f;
export const orbit=p=>p&&["origin-orbit","orbit"].includes(p.phase);
export const grounded=p=>p&&["docked","landed","ground"].includes(p.phase);
function site(p){
 if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)return null;
 return {lat:quant(p.lat,1e8),lon:quant(p.lon,1e8),yaw:quant(num(p.yaw),1e4),y:quant(num(p.y??p.padElevationM))};
}
export function safeNav(n){
 if(!token(n?.key)||!body(n.body)||!phases.includes(n.phase))return null;
 const m=n.mech;
 return {key:n.key,visit:token(n.visit),accept:n.accept===true,body:n.body,phase:n.phase,
  from:body(n.from),to:body(n.to),along:num(n.along,100),side:num(n.side,100),up:num(n.up,100),
  yaw:num(n.yaw,36000),pitch:num(n.pitch,36000),warp:!!n.warp,open:!!n.open,
  pad:site(n.pad),ground:site(n.ground),mech:m&&["M01","M02"].includes(m.frame)?
   {frame:m.frame,space:!!m.space,x:num(m.x),y:num(m.y),z:num(m.z),yaw:num(m.yaw),moving:!!m.moving,...(m.wake===1||m.wake===2?{wake:m.wake}:{})}:null,
  world:n.world?safeWorld(n.world):undefined};
}
// Send the interior only to occupants of that hull. Keep unrelated inventories out of the packet.
export function forViewer(list,id){
 const visit=list.find(a=>a.id===id)?.nav?.visit;
 return list.map(m=>m.nav?{...m,nav:{...m.nav,world:visit===m.nav.key&&m.nav.accept?m.nav.world:undefined}}:m);
}
export function sampleNav(c,key,accept,subscribed){
 const {v,ship,b,sys,ctl,planet}=c;
 if(!sys||!ctl||!planet||v?.isCrewTest)return null;
 const active=v?.kind==="surface-to-surface",phase=active?v.status:"ground";
 const atOrigin=["docked","origin-orbit","ascent"].includes(phase);
 const body=active?(atOrigin?v.originId:v.flightBodyId):sys.currentId;
 const m=b?.fleet,unit=m?.get(m.activeId),drive=unit?.kind==="mech"&&(m.surfaceActive||v?.interior?.mechEVA)?m.drive:null;
 let pad=ship?.present(body)?ship:null;
 if(active){
  const base=atOrigin?v.launchSite:v.landingSite;
  if(["ascent","entry","atmosphere","vtol","touchdown"].includes(phase)&&base){
   const point=geoOffset(base.lat,base.lon,v.airEast||0,v.airNorth||0,bodyById(body).radiusM);
   pad={...point,y:(base.padElevationM||0)+(v.airAltitude||0),yaw:v.attitudeYawDeg*Math.PI/180};
  }else if(!v.isGrounded())pad=null;
 }
 const ground=drive&&!drive.space?ctl.locationAt(drive.x,drive.z):!active&&ctl.altitudeM<=12?{lat:ctl.lat,lon:ctl.lon}:null;
 return safeNav({key,accept:accept&&!v?.carrierDocking,body,phase,pad,ground,
  from:v?.originId,to:v?.destinationId,along:v?.inWarp?v.warpProgress:v?.routeAlong,
  side:v?.crossTrack,up:v?.routeVertical,yaw:v?.attitudeYawDeg,pitch:v?.pitchDeg,warp:v?.inWarp,
  open:active?v.hatchOpen:ship?.hatchOpen,
  mech:drive&&{wake:wakeKind(drive),frame:drive.spec?.frame==="M02"?"M02":"M01",space:!!drive.space,x:drive.x,y:drive.y,z:drive.z,yaw:drive.yaw,moving:Math.abs(drive.speed||0)>.2},
  world:active&&accept&&subscribed?worldState(v,b,planet.timeDays):null});
}
export function ramp(pad,radius){
 if(!pad)return null;
 const r=EXIT_RAMP.end+1.7;
 return geoOffset(pad.lat,pad.lon,Math.sin(pad.yaw)*r,Math.cos(pad.yaw)*r,radius);
}
export function localPoint(c,p){
 if(!p)return null;
 const q=geoLocal(c.ctl.origin.lat,c.ctl.origin.lon,p.lat,p.lon,c.planet.radiusM);
 const x=q.eastM,z=q.northM,d=Math.hypot(x-c.ctl.x,z-c.ctl.z);
 return Number.isFinite(d)?{x,z,d}:null;
}
// Each independent save has its own ship-centred orbit camera. Use stable formation
// berths around a body. In transit, use actual differences along the same route.
export function relativeShip(a,b,i,j){
 if(!a||!b||a.warp||b.warp||grounded(a)||grounded(b))return null;
 const berth=k=>[Math.cos(k*Math.PI/4)*148,Math.sin(k*Math.PI/4)*148];
 const [ax,az]=berth(i),[bx,bz]=berth(j);
 let x=bx-ax,y=0,z=bz-az;
 if(orbit(a)&&orbit(b)){
  if(a.body!==b.body)return null;
 }else{
  if(!a.to||a.from!==b.from||a.to!==b.to||![a,b].every(n=>["cruise","approach","flyby","orbit","origin-orbit"].includes(n.phase)))return null;
  x+=(b.side-a.side)*12000;y+=(b.up-a.up)*12000;z-=(b.along-a.along)*12000;
 }
 return inertialToShip([x,y,z],a.yaw,a.pitch);
}
export function canBoard(c,own,other){
 if(!own||!other||!other.accept||other.visit||own.visit||own.mech||own.key===other.key||own.body!==other.body)return false;
 if(orbit(own)&&orbit(other))return !own.warp&&!other.warp&&!c.v?.seated&&!c.v?.carrierDocking;
 if(!grounded(other)||!other.open||!other.pad||c.v?.active||c.driving||c.ctl.altitudeM>12||c.ctl.travelMode!=="walk")return false;
 return localPoint(c,ramp(other.pad,c.planet.radiusM))?.d<=12;
}
export function cabinRoster(list,id){
 const self=list.find(m=>m.id===id)?.nav,deck=self?.visit||self?.key;
 return list.map(m=>{
  const other=m.nav;
  if(!self||!other)return {...m,pose:null};
  if(m.pose?.zone?.startsWith("ship:"))return (other.visit||other.key)===deck?m:{...m,pose:null};
  return self.visit||other.visit||other.mech||self.body!==other.body?{...m,pose:null}:m;
 });
}
export function routeTo(c,n){
 const {v,sys}=c;
 const dest=n.to&&!grounded(n)&&!orbit(n)?n.to:n.body;
 if(!body(dest))return "目的地を取得できません";
 if(!v?.active)return "自船に乗り、操縦席で航路を設定してください";
 if(!v.seated||v.isCrewTest)return "自船の操縦席に着席してください";
 if(v.inWarp||v.carrierDocking)return "ワープ・着艦中は航路を変更できません";
 if(v.flightBodyId===dest&&v.status==="orbit")return "同じ軌道です。着陸操作で合流できます";
 if(v.status==="origin-orbit"&&v.originId===dest)return "同じ天体の軌道です";
 const origin=v.canPreselectNavigation?v.flightBodyId:v.originId;
 const plan=sys.travelPlan(dest,origin);if(!plan.ok)return plan.message;
 const result=v.chooseDestination(dest,plan.flightDays);
 if(!result.ok||v.canPreselectNavigation)return result.message;
 if(v.interstellar)return v.setWarp(true).message;
 const start=v.startTransfer();if(start.ok)v.setAutopilot(true);return start.message;
}
export function formationPad(terrain,site,evaluate,slot){
 if(!site||!terrain?.planet)return null;
 for(const distance of [110,160,240,350,500,750,1100]){
  for(let i=0;i<12;i++){
   const angle=(i+slot)*Math.PI/6;
   const p=geoOffset(site.lat,site.lon,distance*Math.cos(angle),distance*Math.sin(angle),terrain.planet.radiusM);
   const pad=evaluate(terrain,p.lat,p.lon,site.yaw||0);
   if(pad?.safe)return {...pad,bodyId:terrain.planet.id};
  }
 }
 return null;
}

// Save the player's own mechs alongside the voyage. Match the existing workshop
// ledger by serial number; never import ownership, spare parts or carried cargo.
export function savedMechs(fleet){
 return fleet?.snapshot().filter(v=>v.kind==="mech").map(({id,bay,kind,frame,gear,alternateGear,mechSystems,surfacePose})=>
  ({id,bay,kind,frame,gear,alternateGear,mechSystems,surfacePose}));
}
export function restoreMechs(fleet,rows){
 if(!fleet||!Array.isArray(rows)||!rows.length||fleet.drive)return 0;
 const own=rows.filter(r=>r?.kind==="mech"&&fleet.get(r.id)?.kind==="mech");
 let restored;
 try{restored=new fleet.constructor(own.map(r=>({...r,bay:fleet.get(r.id).bay}))).vehicles;}
 catch{return 0;}
 for(const r of restored){
  const item=fleet.get(r.id);
  for(const k of ["frame","spec","gear","alternateGear","mechSystems","surfacePose"])item[k]=r[k];
 }
 return restored.length;
}
