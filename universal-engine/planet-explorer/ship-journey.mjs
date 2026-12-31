import {advanceRoof,restoreRoof} from "./roof-protection.mjs";
import {entryPose,entryRate} from "./monitor-opening.mjs?v=left-glide-1";
import {guidedEntryPitchDeg} from "./ship-entry-landscape.mjs?v=20270101-departure-rescue";
import {ShipPowerPlant} from "./ship-power-plant.mjs";
import {isStationPort,isDockPort,canonicalStationId} from "./space-station.mjs?v=20261231-orbital-nav";
import {normalizeRadarRange} from "./ship-radar.mjs?v=20261223-defense-watch";
import {ShipAirlock,INNER_HATCH_Z,ROOF_INNER_Z,ROOF_OUTER_Z,ROOF_RAMP,roofAirlockNear} from "./ship-deck-operations.mjs?v=20261231-m01-utility";
import {restoreCarrierDocking,carrierDockingLabel,tickCarrierDocking} from "./carrier-docking.mjs?v=20261231-orbital-nav";
import {atHub} from "./hangar-carousel.mjs?v=20261222-walk-clearance";
import {SHIP_STERN,EXIT_RAMP,HATCH_SWITCH} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {bodyById,systemIdFor} from "./solar-system.mjs?v=20261112-warp";
import {SpaceVoyage} from "./space-voyage.mjs?v=20270101-bridge-five";
import {ShipInterior,SHIP_CREW,PILOT_SEAT_Z,PILOT_ACCESS_Z} from "./ship-interior.mjs?v=20270101-departure-rescue";
import {normalizeTurrets} from "./ship-turrets.mjs?v=20270101-bridge-five";
import {advanceManualRoute,advanceRouteMotion,routeIntercept,remainingRouteFraction} from "./ship-route-motion.mjs?v=20261110-brake";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=n=>Number.isFinite(n);
export const ESCAPE_ALTITUDE_M=12000;
const ease=n=>{const t=clamp(n,0,1);return t*t*(3-2*t);};
export function ascentControls(seconds){
 const t=Math.max(0,seconds);
 return {pitchDeg:70*ease((t-5)/17),volThrottle:1-ease((t-4)/9),throttle:ease((t-4)/10)};
}
export function departureReady(member,home){
 return !!member&&member.seated&&!member.moving&&!member.following&&!member.returning&&!member.securityManaged&&!member.monitorGuide&&member.deck===(home.deck||"upper")&&Math.hypot(member.x-home.x,member.z-home.z)<.45;
}

/** Shared 3D cabin and flight state. Landed => player stays inside until hatch egress. */
export class ShipJourney{
 constructor(data={}){
  if(!bodyById(data.originId)?.landable)throw Error("出発惑星を確認できません");
  this.schemaVersion=2;
  this.kind="surface-to-surface";
  this.originId=data.originId;
  this.destinationId=bodyById(data.destinationId)?.landable?data.destinationId:null;
  this.status=["docked","ascent","origin-orbit","cruise","approach","flyby","orbit","entry","atmosphere","vtol","touchdown","landed"].includes(data.status)?data.status:"docked";
  this.flightDays=finite(data.flightDays)&&data.flightDays>0?data.flightDays:1;
  this.launchDay=finite(data.launchDay)?data.launchDay:0;
  this.launchSite=data.launchSite&&finite(data.launchSite.lat)&&finite(data.launchSite.lon)?
   {bodyId:data.launchSite.bodyId||this.originId,lat:data.launchSite.lat,lon:data.launchSite.lon,yaw:finite(data.launchSite.yaw)?data.launchSite.yaw:0,...(finite(data.launchSite.padElevationM)?{padElevationM:data.launchSite.padElevationM}:{})}:null;
  // Pre-selected safe touchdown site stays fixed through atmospheric entry.
  const pad=data.landingSite;
  this.landingSite=pad&&pad.bodyId===(this.destinationId||this.originId)&&
   [pad.lat,pad.lon,pad.yaw,pad.padElevationM].every(finite)?
   {bodyId:pad.bodyId,lat:pad.lat,lon:pad.lon,yaw:pad.yaw,padElevationM:pad.padElevationM}:null;
  this.airAltitude=finite(data.airAltitude)?clamp(data.airAltitude,0,ESCAPE_ALTITUDE_M):700;
  this.airEast=finite(data.airEast)?data.airEast:0;this.airNorth=finite(data.airNorth)?data.airNorth:0;
  this.airSpeed=finite(data.airSpeed)?Math.max(0,data.airSpeed):0;
  this.airVerticalVelocity=finite(data.airVerticalVelocity)?data.airVerticalVelocity:0;
  this.turrets=normalizeTurrets(data.turrets);
  this.autoFire=Boolean(data.autoFire);this.radarHologram=data.radarHologram!==false;this.radarRange=normalizeRadarRange(data.radarRange);
  this.shipSystems=data.shipSystems||null;
  this.powerPlant=new ShipPowerPlant(data.shipSystems?.powerPlant);
  this.carrierDocking=this.canTranslate?restoreCarrierDocking(data.carrierDocking):null;
  this.navigationTarget=data.navigationTarget?.position?.length===3&&data.navigationTarget.position.every(finite)?
   {...data.navigationTarget,id:canonicalStationId(data.navigationTarget.id),position:[...data.navigationTarget.position]}:null;
  const pending=data.pendingDestination;
  this.pendingDestination=bodyById(pending?.id)?.landable&&finite(pending.flightDays)&&pending.flightDays>0?
   {id:pending.id,flightDays:pending.flightDays}:null;
  this.routeVertical=finite(data.routeVertical)?data.routeVertical:0;
  this.verticalVelocity=finite(data.verticalVelocity)?data.verticalVelocity:0;
  this.progress=clamp(data.progress??0,0,1);
  // Route-frame position/velocity are persisted independently from thrust.
  // Older saves remain loadable; cruising ships retain a modest prior speed.
  this.routeAlong=finite(data.routeAlong)?data.routeAlong:this.progress;
  this.crossTrack=finite(data.crossTrack)?data.crossTrack:0;
  this.routeVelocity={along:finite(data.routeVelocity?.along)?data.routeVelocity.along:
   (["cruise","approach"].includes(this.status)?this.progress>0?.018:0:0),
   cross:finite(data.routeVelocity?.cross)?data.routeVelocity.cross:0};
  this.roofProtection=restoreRoof(this,data.roofProtection);
  this.stageProgress=clamp(data.stageProgress??0,0,1);
  this.departurePending=this.isGrounded()&&data.departurePending===true;
  this.departureElapsed=this.departurePending?clamp(data.departureElapsed??0,0,60):0;
  this.ascentElapsed=Math.max(0,Number(data.ascentElapsed)||0);
  this.departedSurface=Boolean(data.departedSurface||this.status==="ascent");
  this.touchdownElapsed=finite(data.touchdownElapsed)?clamp(data.touchdownElapsed,0,1.7):0;
  this.elapsedSeconds=Math.max(0,finite(data.elapsedSeconds)?data.elapsedSeconds:0);
  this.heading=clamp(data.heading??0,-60,60);
  // Visual attitude is separate from the legacy ±60° course-error value.
  // Missing fields in old saves default to a level ship facing forward.
  this.attitudeYawDeg=Number.isFinite(data.attitudeYawDeg)?
   ((data.attitudeYawDeg+180)%360+360)%360-180:0;
  this.pitchDeg=this.status==="entry"?guidedEntryPitchDeg(this.stageProgress):
   Number.isFinite(data.pitchDeg)?((data.pitchDeg+180)%360+360)%360-180:0;
  // Bank is part of the ship attitude, separate from yaw and camera look.
  this.rollDeg=finite(data.rollDeg)?clamp(data.rollDeg,-30,30):0;
  this.fuel=clamp(data.fuel??100,0,100);
  this.throttle=clamp(data.throttle??.72,-1,1);
  this.autopilot=data.autopilot!==false;
  this.volThrottle=finite(data.volThrottle)?clamp(data.volThrottle,-1,1):0;
  this.horizon=Boolean(data.horizon);
  this.gearMode=["auto","down","up"].includes(data.gearMode)?data.gearMode:"auto";
  this.warpProgress=finite(data.warpProgress)?clamp(data.warpProgress,0,1):0;
  this.warpSpeed=finite(data.warpSpeed)?clamp(data.warpSpeed,0,.24):0;
  this.warpEngaged=data.warpEngaged===true;
  this.warpArrived=data.warpArrived===true;
  this.hatchOpen=data.hatchOpen??(this.status==="docked"||this.status==="landed");
  // Preserve legacy flight and save behavior unless the pilot explicitly switches off.
  this.powerOn=!this.isGrounded()||data.powerOn!==false;
  this.engineRunning=!this.isGrounded()||this.powerOn&&data.engineRunning!==false;
  this.airlock=new ShipAirlock(data.airlock,this.hatchOpen);
  this.roofHatchOpen=Boolean(data.roofHatchOpen)&&!this.inWarp&&!this.carrierDocking&&["docked","landed","origin-orbit","orbit","cruise","approach","flyby"].includes(this.status);
  this.roofAirlock=new ShipAirlock(data.roofAirlock,this.roofHatchOpen);
  this.hatchLocked=!this.hatchOpen&&Boolean(data.hatchLocked);
  this.autoLockOn=data.autoLockOn??(data.shipSystems?.fireControl===true);
  this.radioEnabled=data.radioEnabled!==false;
  this.radioFrequencyKHz=Number.isFinite(data.radioFrequencyKHz)?clamp(Math.round(data.radioFrequencyKHz/25)*25,118000,136975):121500;
  if(!this.engineRunning){this.throttle=0;this.volThrottle=0;this.autopilot=false;}
  this.seated=Boolean(data.seated);
  // A deployed orbital ramp is a tethered exterior work platform, not a planet exit.
  const orbitalSaved=this.orbitalAirlockAllowed()&&this.hatchOpen&&data.interior?.suitOn&&!this.airlock.inner&&this.airlock.pressure<=.01;
  this.interior=ShipInterior.fromSnapshot({...data.interior,
   schemaVersion:data.interior?.schemaVersion||1,innerHatchOpen:this.airlock.inner,roofInnerOpen:this.roofAirlock.inner,roofOuterOpen:this.roofHatchOpen,roofMounts:this.turrets,hatchPassable:this.hatchOpen&&(this.canOpenHatch()||orbitalSaved),orbitalExterior:Boolean(orbitalSaved)});
  this.syncAirlock();
  this.interior.mode=this.seated?"cockpit":"interior";
  this.interior.seated=this.seated;
  if(this.seated){this.interior.x=0;this.interior.z=PILOT_SEAT_Z;this.interior.deck="upper";}
  if(!this.canOpenHatch()&&!(orbitalSaved&&this.interior.deck==="lower"&&this.interior.z>INNER_HATCH_Z+.3))this.hatchOpen=false;
  this.airlockWalk=null;this.airlockSequence=null;this.airlockMessage="";
  // Restore the crew's ownership if an NPC was actually in the lock or slope
  // at save time, before permitting a competing return request.
  const transitCrew=this.interior.crew.find(m=>m.id===this.interior.security.activeId);
  this.securityTransit=!!transitCrew&&(transitCrew.deck==="roof-ramp"||transitCrew.deck==="upper"&&transitCrew.z>ROOF_INNER_Z+.28);
  this.syncAirlock();
  if(this.isCarrierDocked())this.interior.rampEndY=-2;
 }
 get active(){return true;}
 get flightBodyId(){return this.destinationId||this.originId;}
 get gravityMps2(){
  const body=bodyById(this.flightBodyId);
  return body.gravity*Math.pow(body.radiusM/(body.radiusM+this.airAltitude),2);
 }
 get canCancelDeparture(){return !this.carrierDocking&&!this.inWarp&&this.status==="origin-orbit"&&!this.launchSite;}
 get gearDown(){
  if(this.monitorBelly&&["entry","atmosphere","touchdown"].includes(this.status))return false;
  if(this.carrierDocking&&["align","berth","descend","docked","depart-rise","depart-align","depart-exit"].includes(this.carrierDocking.stage))return true;
  if(this.isGrounded()||["vtol","touchdown"].includes(this.status)||this.status==="ascent"&&this.airAltitude<25)return true;
  return this.gearMode==="down"||this.gearMode==="auto"&&this.status==="atmosphere"&&this.airAltitude<=25;
 }
 cycleGear(){
  if(!this.seated)return;
  this.gearMode={auto:"down",down:"up",up:"auto"}[this.gearMode];
 }
 get destinationSystemId(){return this.destinationId?systemIdFor(this.destinationId):null;}
 get interstellar(){return Boolean(this.destinationId&&systemIdFor(this.originId)!==systemIdFor(this.destinationId));}
 get inWarp(){return this.warpEngaged||this.warpSpeed>0;}
 setWarp(on){
  if(!on){this.warpEngaged=false;return {ok:true};}
  if(!this.powerPlant.available)return {ok:false,message:"発電機と予備電力を確認してください"};
  if(this.carrierDocking||this.roofHatchOpen||this.hatchOpen)return {ok:false,message:"着艦手続き中または外ハッチ開放中はワープできません"};
  if(!this.seated||!this.canTranslate||!this.destinationId||this.warpArrived||this.fuel<2)
   return {ok:false,message:"ワープには宇宙空間・着席・未到達の目的地・燃料2%以上が必要です"};
  if(!this.interstellar)this.warpProgress=Math.max(this.warpProgress,this.progress);
  this.warpEngaged=true;this.autopilot=false;this.navigationTarget=null;this.volThrottle=0;
  this.attitudeYawDeg=0;this.pitchDeg=0;
  return {ok:true,message:"ワープ開始"};
 }
 tickWarp(step){
  if(!this.seated||this.fuel<=0)this.warpEngaged=false;
  this.warpSpeed=clamp(this.warpSpeed+(this.warpEngaged?.18:-.48)*step,0,.24);
  const distance=Math.min(1-this.warpProgress,this.warpSpeed*step);
  this.warpProgress=Math.min(1,this.warpProgress+distance);
  this.fuel=Math.max(0,this.fuel-distance*8);
  if(!this.interstellar){this.routeAlong=Math.min(.96,this.warpProgress);this.progress=this.routeAlong;}
  if(this.warpProgress>=1){
   this.warpArrived=true;this.warpEngaged=false;this.warpSpeed=0;
   this.status="orbit";this.heading=0;this.routeAlong=.96;this.progress=.96;
   this.crossTrack=0;this.routeVertical=0;
   this.routeVelocity={along:0,cross:0};this.verticalVelocity=0;this.throttle=0;
  }
  this.elapsedSeconds+=step;
  return {days:distance*this.flightDays,advanced:0,status:this.status};
 }
 get canPreselectNavigation(){return !this.carrierDocking&&!this.inWarp&&["docked","landed","ascent","atmosphere","entry","vtol"].includes(this.status);}
 get canTranslate(){return ["origin-orbit","cruise","approach","flyby","orbit"].includes(this.status);}
 get planetOffset(){return [this.crossTrack,this.routeVertical,this.routeAlong-1];}
 get approachingPlanet(){
  return !this.carrierDocking&&!this.inWarp&&(!this.interstellar||this.warpArrived)&&this.destinationId&&["cruise","approach","flyby","origin-orbit","orbit"].includes(this.status);
 }
 get canDirectEntry(){
  return this.approachingPlanet&&this.seated&&!this.hatchOpen&&Math.hypot(...this.planetOffset)<=.030001;
 }
 capturePlanetApproach(previous){
  if(!this.approachingPlanet)return false;
  const offset=this.planetOffset;
  const radius=.03;
  const movement=offset.map((n,i)=>n-previous[i]);
  const a=movement.reduce((sum,n)=>sum+n*n,0);
  const b=previous.reduce((sum,n,i)=>sum+n*movement[i],0);
  const c=previous.reduce((sum,n)=>sum+n*n,0)-radius*radius;
  const discriminant=b*b-a*c;
  const hit=c<=0?0:a>0&&discriminant>=0?(-b-Math.sqrt(discriminant))/a:Infinity;
  if(hit<0||hit>1)return false;
  const [x,y,z]=previous.map((n,i)=>n+hit*movement[i]);
  this.crossTrack=x;this.routeVertical=y;this.routeAlong=1+z;
  this.progress=clamp(this.routeAlong,0,1);
  this.routeVelocity={along:0,cross:0};this.verticalVelocity=0;
  this.navigationTarget=null;this.status="approach";
  return true;
 }
 get readyToLand(){return !this.carrierDocking&&!this.inWarp&&this.seated&&((this.status==="orbit"&&Math.abs(this.heading)<=12)||this.canDirectEntry);}
 get phase(){
  if(this.carrierDocking)return carrierDockingLabel(this);
  if(this.inWarp)return this.warpEngaged?"ワープ航行":"ワープ減速";
  if(this.isGrounded()&&this.departurePending)return "離陸前点呼 "+this.departureCount+"/"+SHIP_CREW.length;
  if(this.status==="ascent")return this.ascentElapsed<5?"スラスター・垂直上昇":this.ascentElapsed<22?"アフターバーナー・上昇加速":"大気圏離脱・上昇70°";
  return {docked:"地表・停泊中",ascent:"離陸・大気圏上昇","origin-orbit":"出発惑星の周回軌道",
   cruise:"惑星間巡航",approach:"目的惑星へ接近",flyby:"目標軌道を通過・再接近中",orbit:"目的惑星の周回軌道",
   entry:"大気圏突入",atmosphere:"大気圏内航行",vtol:"VTOL垂直着陸",touchdown:"接地・エンジン停止",landed:"地表・着陸完了"}[this.status]||"航行中";
 }
 isNearHatch(){return !this.carrierDocking?.visitor&&this.interior.deck==="lower"&&(this.interior.distance({x:0,z:SHIP_STERN-1})<=2.9||this.interior.distance(HATCH_SWITCH)<=HATCH_SWITCH.reach);}
 isNearSeat(){return !this.carrierDocking?.visitor&&this.interior.nearHelm;}
 isCarrierDocked(){return this.carrierDocking?.stage==="docked";}
 canOpenHatch(){return this.isGrounded()||this.isCarrierDocked();}
 isGrounded(){return ["docked","landed"].includes(this.status);}
 setPower(on){
  if(!this.isGrounded())return {ok:false,message:"飛行中の主電源切断はできません"};
  this.powerOn=Boolean(on);
  if(!this.powerOn)this.setEngineRunning(false);
  return {ok:true,message:"主電源 "+(this.powerOn?"ON":"OFF")};
 }
 setEngineRunning(on){
  if(!this.isGrounded())return {ok:false,message:"飛行中のエンジン停止はできません"};
  if(on&&(!this.powerOn||!this.powerPlant.available||this.fuel<3))return {ok:false,message:"電源または燃料を確認してください"};
  this.engineRunning=Boolean(on);
  if(!this.engineRunning){this.throttle=0;this.volThrottle=0;this.autopilot=false;this.setWarp(false);}
  return {ok:true,message:"エンジン "+(this.engineRunning?"起動":"停止")};
 }
 setHatchLocked(on){
  if(this.hatchOpen||this.carrierDocking?.visitor||!this.canOpenHatch()&&!(this.orbitalAirlockAllowed()&&this.inChamber()&&!this.seated))return {ok:false,message:"着陸・着艦するか、減圧室内でハッチを閉じて操作してください"};
  this.hatchLocked=Boolean(on);
  return {ok:true,message:"ハッチロック "+(this.hatchLocked?"ON":"OFF")};
 }
 syncAirlock(){this.interior.innerHatchOpen=this.airlock.inner;this.interior.roofInnerOpen=this.roofAirlock.inner;this.interior.roofOuterOpen=this.roofHatchOpen;this.interior.roofMounts=this.turrets;
  const orbital=this.orbitalAirlockAllowed()&&this.hatchOpen&&this.interior.suitOn&&!this.airlock.inner&&this.airlock.pressure<=.01&&this.airlock.cycle===null;
  this.interior.orbitalExterior=Boolean(orbital);this.interior.hatchPassable=this.hatchOpen&&!this.airlock.inner&&(this.canOpenHatch()||orbital);
  if(orbital)this.interior.rampEndY=0;
 }
 roofAccessAllowed(){return !this.inWarp&&(!this.carrierDocking||this.isCarrierDocked()&&!this.carrierDocking.visitor)&&["docked","landed","origin-orbit","orbit","cruise","approach","flyby"].includes(this.status);}
 roofChamber(){const i=this.interior;return i.deck==="upper"&&i.z>ROOF_INNER_Z+.28&&i.z<ROOF_OUTER_Z-.28&&Math.abs(i.x)<=ROOF_RAMP.halfWidth-.27;}
 roofAirlockAction(action){
  const i=this.interior,a=this.roofAirlock;
  if(action==="cancel-walk")return this.cancelAirlockWalk();
  if(action==="auto-return")return this.requestRoofReturn();
  if(this.securityTransit&&action!=="suit")return {ok:false,message:"保安班が上部与圧室を使用中です"};
  if(action==="auto-exit")return this.requestAirlockExit("roof");
  if(action==="walk-out"||action==="walk-in")return this.startAirlockWalk("roof",action==="walk-out");
  if(!roofAirlockNear(i)||this.carrierDocking?.visitor)return {ok:false,message:"2階の与圧室へ移動してください"};
  if(action==="suit"){
   if(i.suitOn&&(i.deck!=="upper"||this.roofChamber()&&a.pressure<.99))return {ok:false,message:"与圧室の再与圧を完了してから宇宙服を外してください"};
   i.suitOn=!i.suitOn;return {ok:true,message:"宇宙服 "+(i.suitOn?"装着":"解除")};
  }
  let result;
  if(action==="inner"){
   if(i.deck!=="upper"||!this.roofChamber()&&Math.abs(i.z-ROOF_INNER_Z)>2.0)return {ok:false,message:"内ハッチの近くで操作してください"};
   result=a.toggleInner({outer:this.roofHatchOpen,ground:false,occupied:Math.abs(i.z-ROOF_INNER_Z)<.45});
  }else if(action==="depress"||action==="press"){
   if(!this.roofChamber()&&!(action==="press"&&i.deck==="upper"&&i.z<ROOF_INNER_Z-.28&&Math.abs(i.z-ROOF_INNER_Z)<2))return {ok:false,message:"与圧室内または内ハッチ前で操作してください"};
   result=a.startCycle(action==="depress"?0:1,{outer:this.roofHatchOpen,ground:false,suit:i.suitOn});
  }else if(action==="outer"){
   if(!this.roofAccessAllowed()||!i.suitOn||a.inner||a.pressure>.01||a.cycle!==null)
    return {ok:false,message:"安全な航行状態・宇宙服・内ハッチ閉・減圧完了を確認してください"};
   // Exterior panel: reopening a safely depressurized chamber is permitted.
   // Closing from outside is not permitted; occupants must be clear.
   const exterior=!this.roofHatchOpen&&["roof","roof-ramp"].includes(i.deck)&&roofAirlockNear(i);
   if(!exterior&&!this.roofChamber())return {ok:false,message:"外ハッチの近くで操作してください"};
   if(Math.abs(i.z-ROOF_OUTER_Z)<.45)return {ok:false,message:"ハッチの可動範囲から離れてください"};
   this.roofHatchOpen=!this.roofHatchOpen;result={ok:true,message:"上部甲板ハッチ "+(this.roofHatchOpen?"開":"閉")};
  }else return {ok:false,message:"操作不明"};
  this.syncAirlock();return result;
 }
 orbitalAirlockAllowed(){return !this.inWarp&&!this.carrierDocking&&["origin-orbit","orbit","cruise","approach","flyby"].includes(this.status);}
 inChamber(){return this.interior.deck==="lower"&&this.interior.z>INNER_HATCH_Z+.3&&this.interior.z<SHIP_STERN-.3&&Math.abs(this.interior.x)<=EXIT_RAMP.halfWidth-.27;}
 airlockAction(action,{occupied=false}={}){
  if(action==="cancel-walk")return this.cancelAirlockWalk();
  if(action==="auto-exit")return this.requestAirlockExit("hangar");
  if(action==="unlock")return this.setHatchLocked(false);
  if(action==="walk-out"||action==="walk-in")return this.startAirlockWalk("hangar",action==="walk-out");
  if(this.seated||this.interior.deck!=="lower"||Math.abs(this.interior.z-INNER_HATCH_Z)>5.4)return {ok:false,message:"減圧室の近くへ移動してください"};
  const ground=this.canOpenHatch();
  if(action==="suit"){
   if(this.interior.suitOn&&!ground&&this.interior.z>INNER_HATCH_Z+.3&&this.airlock.pressure<.99)return {ok:false,message:"再与圧まで宇宙服を外せません"};
   this.interior.suitOn=!this.interior.suitOn;return {ok:true,message:"宇宙服 "+(this.interior.suitOn?"装着":"解除")};
  }
  let r;
  if(action==="inner")r=this.airlock.toggleInner({outer:this.hatchOpen,ground,occupied:occupied||Boolean(this.interior.airlockGateOccupied?.())||Math.abs(this.interior.z-INNER_HATCH_Z)<.45});
  else if(action==="depress"||action==="press"){
   if(!ground&&!this.inChamber()&&!(action==="press"&&this.interior.z<INNER_HATCH_Z-.28&&Math.abs(this.interior.z-INNER_HATCH_Z)<2))return {ok:false,message:"減圧室内または内ハッチ前で操作してください"};
   r=this.airlock.startCycle(action==="depress"?0:1,{outer:this.hatchOpen,ground,suit:this.interior.suitOn});
  }else return {ok:false,message:"操作不明"};
  this.syncAirlock();return r;
 }
 airlockWalkAllowed(which,out){
  const i=this.interior;
  if(this.seated||i.buggyMounted||this.carrierDocking?.visitor||this.airlockWalk||this.airlockSequence)return false;
  if(which==="roof")return this.roofHatchOpen&&this.roofAccessAllowed()&&i.suitOn&&!this.roofAirlock.inner&&this.roofAirlock.pressure<=.01&&
   (out?this.roofChamber():roofAirlockNear(i)&&["roof","roof-ramp"].includes(i.deck));
  return this.hatchOpen&&i.deck==="lower"&&!this.airlock.inner&&(this.canOpenHatch()||this.interior.orbitalExterior)&&
   (out?this.inChamber():i.z>=SHIP_STERN-.1);
 }
 startAirlockWalk(which,out){
  if(!this.airlockWalkAllowed(which,out))return {ok:false,message:"外ハッチと宇宙服・減圧状態、現在位置を確認してください"};
  const i=this.interior,roof=which==="roof";
  const points=roof?(out?[[0,i.z],[0,ROOF_RAMP.end+.32],[1.65,ROOF_RAMP.end+.32]]:
   i.deck==="roof"?[[i.x,ROOF_RAMP.end+.32],[0,ROOF_RAMP.end+.32],[0,(ROOF_INNER_Z+ROOF_OUTER_Z)/2]]:[[0,i.z],[0,(ROOF_INNER_Z+ROOF_OUTER_Z)/2]]):
   [[0,i.z],[0,out?(i.orbitalExterior?EXIT_RAMP.end-.35:EXIT_RAMP.end):INNER_HATCH_Z+2.5]];
  this.airlockWalk={which,out,points};return {ok:true,message:out?"船外へ移動します":"減圧室へ戻ります"};
 }
 canRequestRoofReturn(){
  const i=this.interior;
  return !this.seated&&!i.buggyMounted&&!this.carrierDocking?.visitor&&!this.airlockSequence&&!this.airlockWalk&&this.roofAccessAllowed()&&i.suitOn&&["roof","roof-ramp"].includes(i.deck)&&roofAirlockNear(i);
 }
 requestRoofReturn(){
  if(!this.canRequestRoofReturn())return {ok:false,message:"宇宙服を装着し甲板後端の帰艦口へ移動してください"};
  this.airlockSequence={which:"roof",returning:true,phase:"prepare",center:(ROOF_INNER_Z+ROOF_OUTER_Z)/2};
  this.airlockMessage="帰艦手順を開始します";return {ok:true,message:this.airlockMessage};
 }
 advanceRoofReturn(job,dt){
  const i=this.interior,a=this.roofAirlock,exit=ROOF_RAMP.end+.32;
  const stop=message=>{this.airlockSequence=null;this.airlockMessage=message;};
  if(!i.suitOn||i.seated||i.buggyMounted||!this.roofAccessAllowed()){stop("宇宙服と航行状態を確認してください");return;}
  const go=(x,z)=>{const before=[i.x,i.z],r=this.moveAirlockPoint(x,z,dt);if(r===false||r===null&&Math.hypot(i.x-before[0],i.z-before[1])<1e-7)stop("通路に障害物があります。通路脇へ移動して再試行してください");return r;};
  if(job.phase==="prepare"){
   // A crew-owned transit must finish first. Wait beside the roof opening
   // rather than occupying its narrow centre path.
   if(this.securityTransit){
    this.airlockMessage="保安班の通過を待機中";
    if(i.deck==="roof-ramp"){go(0,exit);return;}
    if(i.deck==="roof"&&i.z<exit-.035){go(i.x,exit);return;}
    if(i.deck==="roof"&&Math.abs(i.x)<1.8){go(i.x<0?-2.2:2.2,exit);return;}
    return;
   }
   if(a.cycle!==null){this.airlockMessage="気圧調整中";return;}
   if(!this.roofHatchOpen){
    if(a.inner){const r=a.toggleInner({outer:false,ground:false});if(!r.ok){stop(r.message);return;}this.syncAirlock();}
    if(a.pressure>.01){const r=a.startCycle(0,{outer:false,ground:false,suit:i.suitOn});if(!r.ok){stop(r.message);return;}this.airlockMessage="帰艦前に減圧中";return;}
    this.roofHatchOpen=true;this.syncAirlock();
   }
   if(a.inner||a.pressure>.01){stop("減圧室の状態を確認してください");return;}
   job.points=i.deck==="roof"?[[i.x,exit],[0,exit],[0,job.center]]:[[0,i.z],[0,job.center]];
   job.phase="walk";this.airlockMessage="減圧室へ移動中";
  }
  if(job.phase==="walk"){
   if(!this.roofHatchOpen||a.inner||a.pressure>.01){stop("外ハッチの状態が変わりました");return;}
   const p=job.points[0];if(p){if(go(...p)===true)job.points.shift();return;}
   if(!this.roofChamber()){stop("減圧室内の位置を確認してください");return;}
   job.phase="seal";
  }
  if(job.phase==="seal"){
   if(!this.roofChamber()){stop("減圧室内の位置を確認してください");return;}
   if(this.roofHatchOpen){const r=this.roofAirlockAction("outer");if(!r.ok){stop(r.message);return;}}
   if(a.cycle!==null){this.airlockMessage="再与圧中";return;}
   if(a.pressure<.99){const r=this.roofAirlockAction("press");if(!r.ok){stop(r.message);return;}this.airlockMessage="再与圧中";return;}
   if(!a.inner){const r=this.roofAirlockAction("inner");if(!r.ok){stop(r.message);return;}}
   job.phase="exit";this.airlockMessage="艦内へ移動中";
  }
  if(job.phase==="exit"&&go(0,ROOF_INNER_Z-.85)===true)stop("帰艦完了・再与圧済み");
 }
 // The dedicated button completes the normal safe sequence from inside the
 // chamber; it never overrides a sealed door or moves the avatar through it.
 canRequestAirlockExit(which){
  const roof=which==="roof",i=this.interior,ground=this.canOpenHatch(),innerZ=roof?ROOF_INNER_Z:INNER_HATCH_Z,outer=roof?this.roofHatchOpen:this.hatchOpen;
  const chamber=roof?this.roofChamber():this.inChamber(),approach=!outer&&i.deck===(roof?"upper":"lower")&&i.z<=innerZ+.3&&i.z>=innerZ-1.95;
  return !this.seated&&!i.buggyMounted&&!this.carrierDocking?.visitor&&!this.airlockSequence&&!this.airlockWalk&&(chamber||approach)&&(roof?this.roofAccessAllowed():ground||this.orbitalAirlockAllowed());
 }
 requestAirlockExit(which){
  const roof=which==="roof",i=this.interior,ground=this.canOpenHatch();
  if(!this.canRequestAirlockExit(which))
   return {ok:false,message:"減圧室内へ移動し、安全な航行状態で操作してください"};
  this.airlockSequence={which,center:(roof?ROOF_INNER_Z+ROOF_OUTER_Z:INNER_HATCH_Z+SHIP_STERN)/2,enter:!(roof?this.roofChamber():this.inChamber())};
  this.airlockMessage="減圧室中央へ移動します";
  return {ok:true,message:"安全手順を開始します（必要な場合は宇宙服装着・減圧）"};
 }
 moveAirlockPoint(x,z,dt){
  const i=this.interior,dx=x-i.x,dz=z-i.z,d=Math.hypot(dx,dz);
  if(d<.035)return true;
  i.yaw=Math.atan2(dx,-dz);i.pitch=0;i.mode="interior";
  return i.walk(1,0,Math.min(dt,d/2.6))?null:false;
 }
 advanceAirlockSequence(dt){
  const job=this.airlockSequence;if(!job||!(dt>0))return;
  if(job.returning){this.advanceRoofReturn(job,dt);return;}
  const roof=job.which==="roof",i=this.interior,a=roof?this.roofAirlock:this.airlock,ground=!roof&&this.canOpenHatch();
  const stop=message=>{this.airlockSequence=null;this.airlockMessage=message;};
  if(i.seated||i.buggyMounted||!(roof?this.roofAccessAllowed():ground||this.orbitalAirlockAllowed())){stop("減圧室内の位置と航行状態を確認してください");return;}
  const outer=roof?this.roofHatchOpen:this.hatchOpen,innerZ=roof?ROOF_INNER_Z:INNER_HATCH_Z;
  if(job.enter){
   if(outer){stop("外ハッチを閉じてから入室してください");return;}
   if(!a.inner){
    const approach=this.moveAirlockPoint(0,innerZ-.65,dt);
    if(approach===false){stop("内ハッチ前の通路を確認してください");return;}
    if(approach===null)return;
    if(a.cycle!==null)return;
    if(!ground&&a.pressure<.99){const r=roof?this.roofAirlockAction("press"):this.airlockAction("press");if(!r.ok){stop(r.message);return;}this.airlockMessage="入室前に再与圧";return;}
    const r=roof?this.roofAirlockAction("inner"):this.airlockAction("inner");if(!r.ok){stop(r.message);return;}
   }
   if(Math.abs(i.x)>.035&&i.z<innerZ-.28){
    const aligned=this.moveAirlockPoint(0,i.z,dt);if(aligned===false){stop("内ハッチ前の通路を確認してください");return;}if(aligned===null)return;
   }
   const entered=this.moveAirlockPoint(0,job.center,dt);
   if(entered===false){stop("減圧室入口に障害物があります");return;}
   if(entered===null)return;
   job.enter=false;
  }
  if(!(roof?this.roofChamber():this.inChamber())){stop("減圧室内の位置を確認してください");return;}
  // If already open, leave without cycling unnecessarily.
  if(!outer){
   const centered=this.moveAirlockPoint(0,job.center,dt);
   if(centered===false){stop("減圧室中央への移動が障害物で止まりました");return;}
   if(centered===null)return;
   if(!ground&&!i.suitOn){i.suitOn=true;this.airlockMessage="宇宙服装着";}
   if(a.inner){const r=roof?this.roofAirlockAction("inner"):this.airlockAction("inner");if(!r.ok){stop(r.message);return;}this.airlockMessage="内ハッチ閉";}
   if(a.cycle!==null){this.airlockMessage="気圧調整中";return;}
   if(!ground&&a.pressure>.01){const r=roof?this.roofAirlockAction("depress"):this.airlockAction("depress");if(!r.ok){stop(r.message);return;}this.airlockMessage="減圧中";return;}
   if(!roof&&this.hatchLocked){const r=this.setHatchLocked(false);if(!r.ok){stop(r.message);return;}}
   const r=roof?this.roofAirlockAction("outer"):this.toggleHatch();
   if(!r.ok){stop(r.message);return;}
  }
  this.airlockSequence=null;
  const r=this.startAirlockWalk(job.which,true);this.airlockMessage=r.message;
 }
 cancelAirlockWalk(){this.airlockWalk=null;this.airlockSequence=null;this.airlockMessage="自動歩行を中止しました";return {ok:true,message:this.airlockMessage};}
 advanceAirlockWalk(dt){
  const job=this.airlockWalk,i=this.interior;if(!job||dt<=0)return;
  const open=job.which==="roof"?this.roofHatchOpen&&i.suitOn:this.hatchOpen&&i.hatchPassable;
  if(!open||i.seated||i.buggyMounted){this.airlockWalk=null;this.airlockMessage="ハッチまたは宇宙服の状態が変わりました";return;}
  const point=job.points[0];if(!point){this.airlockWalk=null;return;}
  const dx=point[0]-i.x,dz=point[1]-i.z,d=Math.hypot(dx,dz);
  if(d<.045){job.points.shift();if(!job.points.length)this.airlockWalk=null;return;}
  i.yaw=Math.atan2(dx,-dz);i.pitch=0;i.mode="interior";
  const moved=i.walk(1,0,Math.min(dt,d/2.6));
  if(!moved){this.airlockWalk=null;this.airlockMessage="通路に障害物があります。中央に寄って手動で進むか再試行してください";}
 }
 crewCargoGate(which,open){
  const member=this.interior.crew.find(c=>c.id==="security");
  if(!this.active||!this.isGrounded()||this.carrierDocking||!this.powerOn||member?.duty!=="panel")return {ok:false,message:"保安員・着陸・電源を確認してください"};
  if(this.hatchLocked)return {ok:false,message:"ハッチロックを解除してください"};
  if(which==="outer"){
   if(this.hatchOpen===open)return {ok:true,message:"外ハッチ操作済み"};
   return this.toggleHatch({crewControl:true});
  }
  if(which!=="inner")return {ok:false,message:"扉の指定が不正です"};
  if(this.airlock.inner===open)return {ok:true,message:"内ハッチ操作済み"};
  if(open&&this.airlock.pressure<.99)return {ok:false,message:"再与圧完了までお待ちください"};
  const occupied=Boolean(this.interior.airlockGateOccupied?.())||this.interior.deck==="lower"&&Math.abs(this.interior.z-INNER_HATCH_Z)<.45;
  const r=this.airlock.toggleInner({outer:this.hatchOpen,ground:true,occupied});this.syncAirlock();return r;
 }
 toggleHatch({remote=false,consoleControl=false,crewControl=false}={}){
  if(this.hatchLocked)return {ok:false,message:"ハッチロックを解除してください"};
  const ground=this.canOpenHatch();
  if(!ground){
   if(remote||this.seated||!this.orbitalAirlockAllowed()||!this.inChamber()||!this.interior.suitOn||this.airlock.inner||this.airlock.pressure>.01||this.airlock.cycle!==null)
    return {ok:false,message:"軌道上の減圧室で宇宙服、内ハッチ閉、減圧完了を確認してください"};
   this.hatchOpen=!this.hatchOpen;this.syncAirlock();
   return {ok:true,message:this.hatchOpen?"外ハッチ開：船外足場へ歩いて出られます":"外ハッチ閉：再与圧してください"};
  }
  if(this.carrierDocking?.visitor)return {ok:false,message:"自艦内で操作してください"};
  if(crewControl){
   if(!this.isGrounded()||this.carrierDocking||!this.powerOn||this.interior.crew.find(c=>c.id==="security")?.duty!=="panel")return {ok:false,message:"保安員の操作権限を確認してください"};
  }else if(remote){
   if(!this.seated)return {ok:false,message:"遠隔ハッチ操作は操縦席への着席が必要です"};
  }else{
   if(this.seated)return {ok:false,message:"立ち上がってハッチに近づいてください"};
   if(!this.isNearHatch()&&!this.inChamber()&&!(consoleControl&&this.interior.deck==="lower"&&atHub(this.interior)))return {ok:false,message:"船尾のハッチまで歩いてください"};
  }
  if(this.hatchOpen&&this.interior.deck==="lower"&&this.interior.z>SHIP_STERN-.2)return {ok:false,message:"ランプ上にいるためハッチを閉じられません"};
  if(!this.hatchOpen&&this.airlock.inner)return {ok:false,message:"先に内ハッチを閉じてください"};
  if(this.airlock.cycle!==null)return {ok:false,message:"気圧調整が完了するまでお待ちください"};
  this.hatchOpen=!this.hatchOpen;
  this.airlock.pressure=this.hatchOpen?0:1;
  this.syncAirlock();
  this.interior.hatchPassable=this.hatchOpen&&this.canOpenHatch();
  return {ok:true,message:(remote?"🕹️ 操縦席から遠隔操作：":"")+
   (this.hatchOpen?"🚪 ハッチを開きランプを展開しました":"🔒 ハッチを閉じ気密を確認しました")};
 }
 toggleCockpitHatch(){
  if(this.seated&&this.canOpenHatch()&&!this.hatchLocked&&!this.hatchOpen&&this.airlock.inner){this.airlock.inner=false;this.syncAirlock();}
  return this.toggleHatch({remote:true});
 }
 sit(){
  if(this.seated)return {ok:false,message:"すでに着席しています"};
  if(!this.isNearSeat())return {ok:false,message:"操縦席まで歩いてください"};
  if(this.interior.greetings.pair)return {ok:false,message:"乗員とのモーションが終わってから着席してください"};
  this.seated=true;this.interior.seated=true;this.interior.mode="cockpit";
  // Snap to the actual chair so both WebGL and Quest physical buttons sit
  // within arm's reach; an arbitrary nearby walking position is not a seat.
  this.interior.deck="upper";this.interior.x=0;this.interior.z=PILOT_SEAT_Z;this.interior.yaw=0;this.interior.pitch=0;
  return {ok:true,message:"🪑 操縦席に着席しました。航行システムを操作できます"};
 }
 stand(){
  if(this.status==="ascent")return {ok:false,message:"大気圏離脱までシートベルトを締めて着席してください"};
  if(this.departurePending)this.cancelDepartureCheck();
  if(this.carrierDocking&&this.carrierDocking.stage!=="docked")return {ok:false,message:"着艦・発艦が完了するまで着席してください"};
  if(!this.seated)return {ok:false,message:"すでに立っています"};
  this.seated=false;this.interior.seated=false;this.interior.mode="interior";
  this.interior.deck="upper";this.interior.x=0;this.interior.z=PILOT_ACCESS_Z;
  return {ok:true,message:"🚶 操縦席から立ち上がりました"};
 }
 canDisembark(){return !this.carrierDocking?.visitor&&!this.interior.buggyMounted&&this.canOpenHatch()&&!this.seated&&this.hatchOpen&&this.interior.deck==="lower"&&
  (this.isNearHatch()||this.interior.z>=EXIT_RAMP.end-.9);}
 get departureCount(){return SHIP_CREW.filter(h=>departureReady(this.interior.crew.find(m=>m.id===h.id),h)).length;}
 get departureReady(){return this.departurePending&&this.departureElapsed>=2&&this.seated&&this.departureCount===SHIP_CREW.length&&!this.interior.greetings.pair&&!this.interior.greetings.formal&&!this.interior.security.activeId&&!this.interior.security.outside(this.interior)&&!this.hatchOpen&&!this.roofHatchOpen&&this.airlock.cycle===null&&this.airlock.pressure>=.99&&this.roofAirlock.cycle===null&&this.roofAirlock.pressure>=.99;}
 cancelDepartureCheck(){
  this.departurePending=false;this.departureElapsed=0;
  for(const m of this.interior.crew){const h=SHIP_CREW.find(c=>c.id===m.id);if(h&&!h.seated)m.seated=false;}
  this.interior.security.request("auto");
 }
 advanceDepartureCheck(dt){
  if(!this.departurePending||!this.isGrounded())return;
  if(!this.seated){this.cancelDepartureCheck();return;}
  this.departureElapsed=Math.min(60,this.departureElapsed+dt);
  this.interior.security.request("recall");
  for(const [index,h] of SHIP_CREW.entries()){
   const m=this.interior.crew.find(c=>c.id===h.id);
   if(!m||m.securityManaged||m.monitorGuide||m.deck!==(h.deck||"upper"))continue;
   m.following=false;m.routineTarget=null;m.cabinOrder=null;
   if(Math.hypot(m.x-h.x,m.z-h.z)>=.45){m.seated=false;m.returning=true;continue;}
   if(this.departureElapsed>=.5+index*.10){m.seated=true;m.returning=false;m.moving=false;m.yaw=h.yaw;}
  }
 }
 launch(){
  if(!this.powerOn||!this.engineRunning||!this.powerPlant.available)return {ok:false,message:"主電源とエンジンを起動してください"};
  if(!["docked","landed"].includes(this.status))return {ok:false,message:"現在は地表から離陸できません"};
  if(!this.seated)return {ok:false,message:"操縦席に着席してください"};
  if(this.fuel<3)return {ok:false,message:"燃料が不足しています"};
  if(!this.departurePending){
   this.departurePending=true;this.departureElapsed=0;
   this.interior.security.request("recall");
   this.interior.routine.end(this.interior);
   return {ok:false,pending:true,started:true,message:"全乗員へ。出発準備、各自の持ち場に戻り着席して準備完了を報告してください。"};
  }
  if(!this.departureReady)return {ok:false,pending:true,message:"離陸待機：着席 "+this.departureCount+"/"+SHIP_CREW.length+"。帰艦・外ハッチ閉鎖・再与圧も確認してください。"};
  if(this.status==="landed"){
   this.originId=this.flightBodyId;this.destinationId=null;
   this.warpArrived=false;this.warpProgress=0;
   this.warpSpeed=0;this.warpEngaged=false;
   this.launchSite=this.landingSite;this.landingSite=null;
   this.routeAlong=0;this.crossTrack=0;this.routeVertical=0;this.progress=0;
  }
  this.stageProgress=0;this.status="ascent";this.interior.hatchPassable=false;
  this.departurePending=false;this.ascentElapsed=0;this.departedSurface=true;
  this.autopilot=false;this.horizon=false;this.pitchDeg=0;this.rollDeg=0;this.throttle=0;
  this.volThrottle=1;this.airAltitude=0;this.airSpeed=0;this.airVerticalVelocity=0;this.airEast=0;this.airNorth=0;
  return {ok:true,message:"全乗員着席・気密確認。離陸許可。垂直スラスター点火、上昇開始。"};
 }
 chooseDestination(id,flightDays,{fromStar=false}={}){
  if(this.carrierDocking)return {ok:false,message:"着艦手続き終了後に航路を設定してください"};
  if(!this.seated)return {ok:false,message:"航法設定には操縦席に着席してください"};
  if(this.canPreselectNavigation){
   const origin=this.flightBodyId;
   if(!bodyById(id)?.landable||id===origin||!finite(flightDays)||flightDays<=0)return {ok:false,message:"航行先を指定できません"};
   this.pendingDestination={id,flightDays};this.navigationTarget=null;
   return {ok:true,message:"🧭 目的地を予約しました："+bodyById(id).name+"／宇宙空間に到達後に航路を設定します"};
  }
  if(this.inWarp||this.status!=="origin-orbit"&&!(fromStar&&this.canTranslate))return {ok:false,message:"目的地は出発惑星の軌道上で設定してください"};
  const originId=fromStar&&this.warpArrived?this.destinationId:this.originId;
  if(!bodyById(id)?.landable||id===originId||!finite(flightDays)||flightDays<=0)
   return {ok:false,message:"航行先を指定できません"};
  if(this.destinationId!==id){this.warpArrived=false;this.warpProgress=0;}
  this.originId=originId;this.destinationId=id;this.flightDays=flightDays;this.progress=0;
  this.status="origin-orbit";this.navigationTarget=null;this.pendingDestination=null;
  this.routeAlong=0;this.crossTrack=0;this.routeVertical=0;
  this.routeVelocity={along:0,cross:0};this.verticalVelocity=0;
  return {ok:true,message:"🧭 航路設定完了："+bodyById(id).name+"／推定"+flightDays.toFixed(1)+"ゲーム日"};
 }
 applyPendingDestination(){
  const pending=this.pendingDestination;if(!pending||!this.seated)return;
  this.pendingDestination=null;
  // A climb from the destination returns to that body's orbit, never to the
  // previous departure body. Only now may the actual flight route change.
  this.originId=this.flightBodyId;this.destinationId=null;this.warpArrived=false;
  this.status="origin-orbit";this.chooseDestination(pending.id,pending.flightDays);
 }
 startTransfer(){
  if(this.carrierDocking)return {ok:false,message:"着艦手続き終了後に航行してください"};
  if(this.inWarp||this.status!=="origin-orbit")return {ok:false,message:"出発惑星の軌道から開始してください"};
  if(!this.destinationId)return {ok:false,message:"先に目的惑星を選択してください"};
  if(!this.seated)return {ok:false,message:"操縦席に着席してください"};
  if(this.fuel<2)return {ok:false,message:"燃料が不足しています"};
  if(this.interstellar)return {ok:false,message:"恒星間の移動にはワープギアを使用してください"};
  this.status="cruise";
  return {ok:true,message:"🛰️ "+bodyById(this.destinationId).name+"への惑星間巡航を開始"};
 }
 enterAtmosphere(){
  if(!this.readyToLand)return {ok:false,message:"目標の周回軌道上で着席し、進路偏差を±12°以内にしてください"};
  if(this.hatchOpen||this.roofHatchOpen)return {ok:false,message:"すべての外ハッチを閉じてください"};
  this.status="entry";this.stageProgress=0;this.pitchDeg=guidedEntryPitchDeg(0);this.interior.hatchPassable=false;
  return {ok:true,message:"🔥 大気圏突入開始。急角度で降下し、低高度で水平航行へ移行します"};
 }
 beginVTOL(){
  if(this.status!=="atmosphere"||!this.seated)return {ok:false,message:"大気圏内で操縦席に着席してください"};
  if(this.gearMode==="up")return {ok:false,message:"着陸脚を展開するかAUTOにしてください"};
  this.status="vtol";this.airSpeed=0;
  return {ok:true,message:"🛬 垂直着陸開始。降下用スラスターで減速します"};
 }
 setLandingSite(site){
  if(!this.canDirectEntry&&!["orbit","entry","atmosphere","vtol","touchdown","landed"].includes(this.status))return false;
  if(!site||site.bodyId!==this.flightBodyId||
     ![site.lat,site.lon,site.yaw,site.padElevationM].every(finite))return false;
  this.landingSite={bodyId:site.bodyId,lat:site.lat,lon:site.lon,
   yaw:site.yaw,padElevationM:site.padElevationM};
  return true;
 }
 selectNavigationTarget(target){
  if(this.carrierDocking)return false;
  if(!target||!Array.isArray(target.position)||target.position.length!==3||!target.position.every(finite))return false;
  if(this.canPreselectNavigation&&!isDockPort(target.id))return false;
  this.pendingDestination=null;
  this.navigationTarget={id:target.id,name:target.name,position:[...target.position],kind:isDockPort(target.id)?"charted-port":target.kind||"contact"};
  return true;
 }
 guideToTarget(step){
  const target=this.navigationTarget||{id:"planet",position:[0,0,12000]};
  const delta=[target.position[0]/12000-this.crossTrack,target.position[1]/12000-this.routeVertical,target.position[2]/12000-this.routeAlong];
  const distance=Math.hypot(...delta),stop=target.id==="planet"?0:(isStationPort(target.id)?650:isDockPort(target.id)?350:80)/12000;
  const speed=Math.min(.035,Math.max(0,distance-stop)*.35);
  if(target.id!=="planet"&&distance<=stop+10/12000&&Math.hypot(this.routeVelocity.cross,this.verticalVelocity,this.routeVelocity.along)<4/12000){
   this.routeVelocity={along:0,cross:0};this.verticalVelocity=0;this.throttle=0;this.autopilot=false;
   return {days:0,advanced:0,status:this.status};
  }
  const desired=delta.map(n=>n/(distance||1)*speed);
  const velocity=[this.routeVelocity.cross,this.verticalVelocity,this.routeVelocity.along];
  const change=desired.map((n,i)=>n-velocity[i]),magnitude=Math.hypot(...change);
  if(this.fuel>0){
   const factor=Math.min(1,.006*step/(magnitude||1));
   velocity.forEach((n,i)=>velocity[i]=n+change[i]*factor);
   const yaw=Math.atan2(delta[0],delta[2])*180/Math.PI;
   const pitch=Math.atan2(delta[1],Math.hypot(delta[0],delta[2]))*180/Math.PI;
   const turn=((yaw-this.attitudeYawDeg+540)%360)-180;
   this.attitudeYawDeg+=clamp(turn,-60*step,60*step);
   this.pitchDeg+=clamp(pitch-this.pitchDeg,-60*step,60*step);
   this.fuel=Math.max(0,this.fuel-step*.2);
  }
  const before=this.routeAlong;
  this.crossTrack+=velocity[0]*step;this.routeVertical+=velocity[1]*step;this.routeAlong+=velocity[2]*step;
  this.routeVelocity={cross:velocity[0],along:velocity[2]};this.verticalVelocity=velocity[1];
  this.progress=clamp(this.routeAlong,0,1);this.elapsedSeconds+=step;
  if(target.id==="planet")this.status=this.routeAlong>.82?"approach":"cruise";
  return {days:target.id==="planet"?Math.abs(this.routeAlong-before)*this.flightDays:0,advanced:this.routeAlong-before,status:this.status};
 }
 setAutopilot(on){if(!this.carrierDocking)this.autopilot=Boolean(on)&&this.engineRunning&&this.powerPlant.available;}
 setThrottle(n){
  if(this.carrierDocking&&(this.carrierDocking.stage!=="approach"||this.carrierDocking.assist))return;
  if(!finite(n))throw Error("Invalid throttle");
  this.setWarp(false);
  this.throttle=this.engineRunning&&this.powerPlant.available?clamp(n,-1,1):0;
  if(this.throttle<0)this.setAutopilot(false);
 }
 steer(n){
  if(this.carrierDocking&&(this.carrierDocking.stage!=="approach"||this.carrierDocking.assist))return;
  if(!finite(n))throw Error("Invalid heading");
  this.heading=clamp(this.heading+n,-60,60);
  this.attitudeYawDeg=((this.attitudeYawDeg+n+180)%360+360)%360-180;
  if(this.status==="atmosphere")this.rollDeg=clamp(this.rollDeg-n*2.2,-25,25);
 }
 pitch(n){
  if(this.carrierDocking&&(this.carrierDocking.stage!=="approach"||this.carrierDocking.assist))return this.pitchDeg;
  if(!finite(n))throw Error("Invalid pitch");
  // Entry is a guided sequence; free pitch control resumes in atmosphere.
  if(this.status==="entry"||this.status==="ascent")return this.pitchDeg;
  this.pitchDeg=((this.pitchDeg+n+180)%360+360)%360-180;
  return this.pitchDeg;
 }
 tickAirlock(dt){
  const step=clamp(dt,0,.12);this.airlock.tick(step);this.roofAirlock.tick(step);this.syncAirlock();this.advanceAirlockSequence(step);this.advanceAirlockWalk(step);
 }
 tick(dt,{strafe=0,lift=0,airlockDt=dt}={}){
  if(!finite(dt)||dt<0)throw Error("Invalid clock");
  const step=clamp(dt,0,.12);this.tickAirlock(airlockDt);
  advanceRoof(this,step);
  this.powerPlant.advance(step,this,{allowFault:!this.monitorIntro});
  if(!this.powerPlant.available){this.throttle=0;this.volThrottle=0;this.autopilot=false;this.setWarp(false);this.warpSpeed=0;strafe=0;lift=0;
   if(this.carrierDocking&&!this.isCarrierDocked())return {days:0,advanced:0,status:this.status};
  }
  this.advanceDepartureCheck(step);
  const docking=tickCarrierDocking(this,step);if(docking)return docking;
  // Return to wings-level when the pilot releases the stick. Autolevel
  // is stronger when horizon hold or autopilot is selected.
  if(!this.monitorBelly)this.rollDeg*=Math.exp(-step*(this.horizon||this.autopilot?4.2:1.55));
  if(Math.abs(this.rollDeg)<.025)this.rollDeg=0;
  if(this.inWarp&&this.canTranslate)return this.tickWarp(step);
  if(this.canTranslate&&this.pendingDestination)this.applyPendingDestination();
  // Scripted emergency glide and skid own altitude and velocity until the hull stops.
  if(this.monitorBelly&&this.status==="atmosphere"){
   this.elapsedSeconds+=step;return {days:0,advanced:0,status:this.status};
  }
  if(this.status==="atmosphere"){
   const volPower=Math.abs(this.volThrottle);
   if(this.horizon)this.pitchDeg*=Math.exp(-step*4);
   const engine=this.fuel>0&&this.powerPlant.available?(this.shipSystems?.parts?.engine??100)/100:0;
   const desired=Math.max(0,this.throttle)*180*engine;
   this.airSpeed+=(desired-this.airSpeed)*Math.min(1,step*.6);
   const braking=Math.min(this.airSpeed,Math.max(0,-this.throttle)*60*engine*step);
   // Extra roof drag on a nominal 320 t freighter. Scripted glide exits above.
   this.airSpeed=Math.max(0,this.airSpeed-braking-step*this.roofProtection.drag/320000);
   const yaw=this.attitudeYawDeg*Math.PI/180,pitch=this.pitchDeg*Math.PI/180;
   this.airEast+=Math.sin(yaw)*Math.cos(pitch)*this.airSpeed*step;
   this.airNorth+=Math.cos(yaw)*Math.cos(pitch)*this.airSpeed*step;
   // Lift/hover thrusters counter local gravity while the powered engine is healthy.
   // Damage or fuel loss leaves residual gravity acting on the ship.
   this.airVerticalVelocity+=(this.volThrottle*48*engine-this.gravityMps2*(1-clamp(engine,0,1)))*step;
   if(engine>0)this.airVerticalVelocity*=Math.exp(-engine*step*2);
   this.airAltitude=Math.max(2,this.airAltitude+(Math.sin(pitch)*this.airSpeed+this.airVerticalVelocity)*step);
   if(this.airAltitude<=2&&this.airVerticalVelocity<0)this.airVerticalVelocity=0;
   if(this.airAltitude>=ESCAPE_ALTITUDE_M){
    this.airAltitude=ESCAPE_ALTITUDE_M;this.airVerticalVelocity=0;this.volThrottle=0;
    this.status=this.destinationId?"orbit":"origin-orbit";
    if(this.destinationId){this.routeAlong=.96;this.crossTrack=0;this.routeVertical=0;this.progress=.96;}
    this.autopilot=false;
    this.routeVelocity={along:0,cross:0};this.verticalVelocity=0;
    this.applyPendingDestination();
   }
   this.fuel=Math.max(0,this.fuel-(step*(.03+Math.max(0,this.throttle)*.12+volPower*.08)+braking/500));
   this.elapsedSeconds+=step;
   return {days:0,advanced:0,status:this.status};
  }
  if(this.status==="vtol"){
   this.airAltitude=Math.max(0,this.airAltitude-step*Math.max(1.5,Math.min(65,this.airAltitude*.3)));
   this.elapsedSeconds+=step;
   if(this.airAltitude===0){this.status="touchdown";this.touchdownElapsed=0;}
   return {days:0,advanced:0,status:this.status};
  }
  if(this.status==="touchdown"){
   this.touchdownElapsed=clamp(this.touchdownElapsed+step,0,1.7);
   if(this.touchdownElapsed>=1.7)this.status="landed";
   return {days:0,advanced:0,status:this.status};
  }
  if(this.autopilot&&this.canTranslate&&(this.navigationTarget||["cruise","approach","flyby"].includes(this.status)&&this.destinationId))return this.guideToTarget(step);
  if(!this.autopilot&&this.canTranslate){
   const before=this.routeAlong;
   const holdingOrbit=this.status==="origin-orbit"||this.status==="orbit";
   const motion=advanceManualRoute({
    position:[this.crossTrack,this.routeVertical,this.routeAlong],
    velocity:[this.routeVelocity.cross,this.verticalVelocity,this.routeVelocity.along],
    yawDeg:this.attitudeYawDeg,pitchDeg:this.pitchDeg,throttle:this.throttle,
    strafe:this.seated?strafe:0,lift:this.seated?clamp(lift+this.volThrottle,-1,1):0,fuelAvailable:this.fuel>0&&this.powerPlant.available
   },step);
   [this.crossTrack,this.routeVertical,this.routeAlong]=motion.position;
   const [cross,vertical,along]=motion.velocity;
   this.routeVelocity={cross,along};this.verticalVelocity=vertical;
   this.fuel=Math.max(0,this.fuel-step*motion.thrust*.28);
   this.elapsedSeconds+=step;
   if(holdingOrbit)return {days:0,advanced:0,status:this.status};
   this.progress=clamp(this.routeAlong,0,1);
   const flyby=this.routeAlong>1.03||Math.hypot(this.crossTrack,this.routeVertical)>.22&&this.progress>.70;
   this.status=flyby?"flyby":this.routeAlong<.82?"cruise":"approach";
   const advanced=this.routeAlong-before;
   return {days:Math.abs(advanced)*this.flightDays,advanced,status:this.status};
  }
  if(!["ascent","cruise","approach","flyby","entry"].includes(this.status))return {days:0,advanced:0,status:this.status};
  this.elapsedSeconds+=step;
  if(this.autopilot)this.heading*=Math.exp(-step*2);
  const thr=this.fuel>0&&this.powerPlant.available?this.throttle:0;
  let days=0,advanced=0;
  if(this.status==="ascent"){
   if(!this.engineRunning||!this.powerPlant.available||this.fuel<=0){
    this.status="atmosphere";this.volThrottle=0;this.throttle=0;this.cancelDepartureCheck();
    return {days:0,advanced:0,status:this.status};
   }
   this.ascentElapsed+=step;
   Object.assign(this,ascentControls(this.ascentElapsed));
   const pitch=this.pitchDeg*Math.PI/180,yaw=this.attitudeYawDeg*Math.PI/180;
   const desired=this.throttle*480;
   this.airSpeed+=(desired-this.airSpeed)*Math.min(1,step*.35);
   this.airVerticalVelocity+=(this.volThrottle*52-this.airVerticalVelocity)*Math.min(1,step*.8);
   this.airAltitude=Math.min(ESCAPE_ALTITUDE_M,this.airAltitude+(this.airVerticalVelocity+Math.sin(pitch)*this.airSpeed)*step);
   this.airEast+=Math.sin(yaw)*Math.cos(pitch)*this.airSpeed*step;
   this.airNorth+=Math.cos(yaw)*Math.cos(pitch)*this.airSpeed*step;
   this.stageProgress=this.airAltitude/ESCAPE_ALTITUDE_M;
   this.fuel=Math.max(0,this.fuel-step*(.025+.028*this.throttle+.02*this.volThrottle));
   if(this.airAltitude>=ESCAPE_ALTITUDE_M){
    this.status="origin-orbit";this.stageProgress=0;this.volThrottle=0;this.throttle=0;
    const speed=this.airSpeed/12000;
    this.routeVelocity={along:Math.cos(pitch)*Math.cos(yaw)*speed,cross:Math.cos(pitch)*Math.sin(yaw)*speed};
    this.verticalVelocity=Math.sin(pitch)*speed;
    this.cancelDepartureCheck();this.applyPendingDestination();
   }
  }else if(this.status==="entry"){
   this.fuel=Math.max(0,this.fuel-step*Math.abs(thr)*.28);
   this.stageProgress=clamp(this.stageProgress+step*(this.monitorBelly?entryRate:.055+Math.max(0,thr)*.12),0,1);
   if(this.monitorBelly){
    Object.assign(this,entryPose(this.stageProgress));
    if(this.stageProgress>=1)this.status="atmosphere";
   }else{
    this.pitchDeg=guidedEntryPitchDeg(this.stageProgress);
    if(this.stageProgress>=1){this.status="atmosphere";this.stageProgress=1;this.airAltitude=700;this.airEast=0;this.airNorth=0;this.airSpeed=0;this.airVerticalVelocity=0;}
   }
  }else{
   const before=this.routeAlong;
   const motion=advanceRouteMotion({
    position:{along:this.routeAlong,cross:this.crossTrack},velocity:this.routeVelocity,
    throttle:thr*Math.cos(this.pitchDeg*Math.PI/180),yawDeg:this.attitudeYawDeg,autopilot:this.autopilot,fuelAvailable:this.fuel>0&&this.powerPlant.available
   },step);
   this.routeAlong=motion.position.along;this.crossTrack=motion.position.cross;
   this.routeVelocity=motion.velocity;
   this.verticalVelocity+=this.autopilot?
    clamp(-this.routeVertical*.15-this.verticalVelocity*.5,-.006,.006)*step:
    Math.sin(this.pitchDeg*Math.PI/180)*thr*.006*step;
   this.routeVertical+=this.verticalVelocity*step;
   this.progress=clamp(this.routeAlong,0,1);
   // Crossing backwards never rewinds the solar clock.
   advanced=this.routeAlong-before;
   days=Math.abs(advanced)*this.flightDays;
   this.fuel=Math.max(0,this.fuel-step*(this.autopilot?motion.thrustMagnitude:Math.abs(thr))*.28);
   if(this.autopilot&&routeIntercept(motion.position,motion.velocity)&&Math.abs(this.routeVertical)<.012&&Math.abs(this.heading)<=12){
    this.status="orbit";this.stageProgress=0;this.routeVelocity={along:0,cross:0};
   }else if(this.routeAlong>1.03||Math.abs(this.crossTrack)>.22&&this.progress>.70){
    this.status="flyby"; // no forced capture at high velocity
   }else this.status=this.routeAlong<.82?"cruise":"approach";
  }
  return {days,advanced,status:this.status};
 }
 snapshot(){
  return {schemaVersion:2,kind:this.kind,originId:this.originId,destinationId:this.destinationId,
   status:this.status,flightDays:this.flightDays,launchDay:this.launchDay,launchSite:this.launchSite,landingSite:this.landingSite,progress:this.progress,
   departurePending:this.departurePending,departureElapsed:this.departureElapsed,ascentElapsed:this.ascentElapsed,departedSurface:this.departedSurface,
   roofProtection:{...this.roofProtection},stageProgress:this.stageProgress,touchdownElapsed:this.touchdownElapsed,elapsedSeconds:this.elapsedSeconds,heading:this.heading,
   attitudeYawDeg:this.attitudeYawDeg,pitchDeg:this.pitchDeg,rollDeg:this.rollDeg,
   volThrottle:this.volThrottle,horizon:this.horizon,gearMode:this.gearMode,
   warpProgress:this.warpProgress,warpSpeed:this.warpSpeed,warpEngaged:this.warpEngaged,warpArrived:this.warpArrived,
   fuel:this.fuel,throttle:this.throttle,autopilot:this.autopilot,hatchOpen:this.hatchOpen,airlock:this.airlock.snapshot(),roofAirlock:this.roofAirlock.snapshot(),roofHatchOpen:this.roofHatchOpen,
   powerOn:this.powerOn,engineRunning:this.engineRunning,hatchLocked:this.hatchLocked,autoLockOn:this.autoLockOn,radioEnabled:this.radioEnabled,radioFrequencyKHz:this.radioFrequencyKHz,
   carrierDocking:this.carrierDocking?{...this.carrierDocking,carrier:[...this.carrierDocking.carrier]}:null,
   navigationTarget:this.navigationTarget,pendingDestination:this.pendingDestination,shipSystems:{...this.shipSystems,powerPlant:this.powerPlant.snapshot()},airAltitude:this.airAltitude,airEast:this.airEast,airNorth:this.airNorth,airSpeed:this.airSpeed,airVerticalVelocity:this.airVerticalVelocity,
   turrets:normalizeTurrets(this.turrets),autoFire:this.autoFire,radarHologram:this.radarHologram,radarRange:this.radarRange,routeVertical:this.routeVertical,verticalVelocity:this.verticalVelocity,
   routeAlong:this.routeAlong,crossTrack:this.crossTrack,routeVelocity:{...this.routeVelocity},
   seated:this.seated,interior:this.interior.snapshot()};
 }
 static fromSnapshot(data){
  if(data?.kind==="surface-to-surface"&&data.schemaVersion===2){
   try{return new ShipJourney(data);}catch{return null;}
  }
  const legacy=SpaceVoyage.fromSnapshot(data);
  if(!legacy)return null;
  const status={preflight:"origin-orbit","parking-orbit":"origin-orbit",launch:"cruise",
   descent:"entry",landed:"entry"}[legacy.status]||legacy.status;
  const transferring=["cruise","approach","flyby"].includes(status);
  return new ShipJourney({...legacy,status,interior:legacy.interior.snapshot(),
   seated:legacy.interior.seated||legacy.interior.mode==="cockpit",
   routeAlong:legacy.transferZ,crossTrack:legacy.transferX,routeVertical:legacy.transferY,
   routeVelocity:transferring?{along:legacy.transferVZ,cross:legacy.transferVX}:{along:0,cross:0},
   verticalVelocity:transferring?legacy.transferVY:0,
   stageProgress:status==="ascent"?legacy.ascentSeconds/8:status==="entry"?legacy.descentSeconds/9:0
  });
 }
}

