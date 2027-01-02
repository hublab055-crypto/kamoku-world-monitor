import {INNER_HATCH_Z} from "./ship-deck-operations.mjs?v=20261231-m01-utility";
import {monitorDismountSpot} from "./monitor-guide.mjs?v=20261231-polish";
import {departurePedals,monitorDriveInput,monitorReturnAligned} from "./monitor-story.mjs?v=detail27";
import {pedalInput,speedLabel,equipmentExtended} from "./vehicle-drive-controls.mjs?v=20261227-mech";
import {EngineService,ENGINE_STAND,engineServiceBenchVisuals} from "./engine-service.mjs?v=20270101-bridge-five";
import {installEngineServiceUI} from "./engine-service-ui.mjs?v=20270101-bridge-five";
import {autoEntryReady,entryReady,beginParking,advanceParking} from "./hangar-parking.mjs?v=m01-fall3";
import {installCarouselUI} from "./hangar-carousel-ui.mjs?v=m02-1";
import {HangarCarousel,CAROUSEL,carouselClear,inCarousel} from "./hangar-carousel.mjs?v=20261222-walk-clearance";
import {hangarShutterPlacement} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {installUCMarket} from "./uc-market-ui.mjs?v=20270101-bridge-five";
import {restoreSurfacePose,parkedSurfacePose,surfacePoseSnapshot,surfaceHeight,stepSurfaceDrive,shipFrame,shipToSurfacePose,surfaceToShipPose,canExitRamp,approachingRamp,surfaceHullBlocked} from "./buggy-surface-drive.mjs?v=20270101-bridge-five";
import {restoredFasteners,restoredFastenerTypes,FASTENER_TYPES,rackPose,partsRackVisuals,removalPose,boltRemovalPose,fastenerMeshes,pickMaintenanceTarget,craneDragPoint,snapCraneTarget} from "./buggy-maintenance-gestures.mjs?v=20270101-bridge-five";
import {installFactoryUI} from "./factory-ui.mjs?v=20270101-bridge-five";
import {HangarHandling,installHandling,craneHeadPosition} from "./hangar-handling.mjs?v=20270101-bridge-five";
import {VehicleFleet,collides,vehicleVisual,ensureMiningVehicle,ensureMotorcycle,ensureMech,ensureSecondMech} from "./vehicle-fleet.mjs?v=mech-shield1-ops1";
import {installVehicleFleet} from "./vehicle-fleet-ui.mjs?v=mech-shield1-cosmos13-ops1";
import {FloorFabrication,engineVisual,frameVisual} from "./floor-fabrication.mjs?v=20261222-walk-clearance";
import {installFloorFabrication} from "./floor-fabrication-ui.mjs?v=20261222-walk-clearance";
import {platePreview,exchangeBuggyPlate,DRIVE_PART_SLOTS,drivePartPreview,exchangeBuggyDrivePart} from "./buggy-workpiece.mjs?v=20261222-walk-clearance";
import {restoreBuggySpec,validateBuggySpec,changedSlots,driveSpec,SPEC_LIMITS,SPEED_UPGRADE_PRESET,monitorBuggySpec,MONITOR_BUGGY_LAYOUT} from "./buggy-spec.mjs?v=20261230-follow";
import {drivePose,stepDrive,drivingSurface,footprint,vehiclePoint,DRIVE} from "./buggy-drive.mjs?v=20270101-bridge-five";
import {SERVICE_BAY,PARKING,SHIP_STERN,BUGGY_TURNTABLE,HATCH_SWITCH,ENGINE_SERVICE_BENCH} from "./ship-hangar-layout.mjs?v=20270101-forward";
const part=(id,name,shape,x,y,z,w,h,d,boltCount,color,axis="y")=>({id,name,shape,x,y,z,w,h,d,boltCount,color,axis});
const steel=[.46,.52,.56],black=[.09,.12,.14],orange=[.87,.46,.13];
export const BUGGY_PARTS=Object.freeze([
 part("frame","躯体・フレーム","cube",0,.36,0,1.14,.16,1.95,0,orange),
 part("mountPlate","エンジン取付プレート","cube",0,.51,.20,.10,.025,.10,4,steel),
 part("engine","単気筒エンジン","cube",0,.54,.20,.43,.36,.46,4,steel),
 part("driveSprocket","駆動スプロケット","cylinder",-.30,.41,.18,.060,.012,.060,2,steel,"x"),
 part("drivenSprocket","従動スプロケット","cylinder",-.30,.32,.76,.115,.014,.115,4,steel,"x"),
 part("shaftCoupling","軸継手","cylinder",-.27,.32,.76,.050,.055,.050,2,steel,"x"),
 part("chain","チェーン駆動","cube",-.30,.41,.46,.065,.16,.72,2,black),
 part("frontAxle","前車軸","cylinder",-.70,.32,-.76,.095,1.40,.095,4,steel,"x"),
 part("rearAxle","後車軸","cylinder",-.70,.32,.76,.095,1.40,.095,4,steel,"x"),
 ...[-1,1].flatMap((s,i)=>[-.76,.76].map((z,j)=>part("wheel"+i+j,["左","右"][i]+["前","後"][j]+"車輪","cylinder",s*.70,.32,z,.64,.30,.64,4,black,"x"))),
 part("steering","ハンドル／ステアリング","cube",0,1.07,-.53,.85,.085,.12,2,steel),
 part("column","ステアリングコラム","cube",0,.52,-.53,.09,.55,.09,2,steel),
 part("seat","シート","cube",0,.94,.35,.49,.14,.63,4,black),
 part("brake","ブレーキレバー","cube",-.30,1.14,-.53,.18,.045,.085,2,steel),
 part("throttle","アクセルグリップ","cylinder",.30,1.10,-.53,.10,.17,.10,2,black,"x")
]);
// Compound visual meshes belong to the original logical part, not separate inventory items.
// Local coordinates are metres relative to the part anchor; horizontal cylinders start at x.
export function buggyDetails(p){
 const list=[],dark=[.13,.16,.18],rubber=[.065,.078,.085],rim=[.65,.70,.73],silver=[.57,.63,.67];
 const box=(x,y,z,w,h,d,color,extra={})=>list.push({shape:"cube",x,y,z,w,h,d,color,...extra});
 const tube=(x,y,z,w,h,d,color,extra={})=>list.push({shape:"cylinder",x,y,z,w,h,d,color,...extra});
 if(p.cadMesh)return null;
 if(p.id.startsWith("wheel")){
  const r=p.w/2,t=p.h;
  tube(-t*.43,0,0,p.w*.96,t*.86,p.d*.96,rubber,{axis:"x"});
  tube(-t/2,0,0,p.w*.54,t,p.d*.54,rim,{axis:"x"});
  for(const side of [-1,1])tube(side<0?-t/2:t*.42,0,0,p.w*.25,t*.08,p.d*.25,dark,{axis:"x"});
  for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=r*.95;box(0,rr*Math.cos(a),rr*Math.sin(a),t*.88,r*.09,r*.23,dark,{rx:a,center:true});}
 }else if(p.id==="frame"){
  for(const side of [-1,1]){
   box(side*.28,0,0,.075,.12,1.90,orange);
   box(side*.35,.035,-.06,.20,.035,.58,dark);
   box(side*.24,.12,.38,.07,.46,.08,steel);
   box(side*.24,.12,.70,.07,.46,.08,steel);
  }
  for(const z of [-.86,0,.86])box(0,0,z,.63,.12,.075,steel);
  box(0,.12,-.22,.48,.055,.55,orange);
  box(0,.12,.53,.53,.045,.68,orange);
  box(0,.12,-.77,.60,.13,.22,orange);
 }else if(p.id==="engine"){
  box(0,0,0,.38,.14,.42,dark);
  tube(-.235,.085,.05,.17,.10,.17,silver,{axis:"x"});
  box(0,.13,-.045,.25,.17,.24,steel);
  for(let i=0;i<5;i++)box(0,.14+i*.032,-.045,.36,.014,.31,silver);
  box(0,.305,-.045,.31,.055,.28,dark);
 }else if(p.id==="steering"){
  tube(-.425,.052,0,.045,.85,.045,silver,{axis:"x"});
  box(0,0,0,.15,.09,.13,dark);
  for(const side of [-1,1])tube(side<0?-.425:.255,.052,0,.085,.17,.085,rubber,{axis:"x"});
 }else if(p.id==="column"){
  tube(0,0,0,.065,.55,.065,steel);
  tube(0,0,0,.12,.09,.12,dark);
 }else if(p.id==="seat"){
  box(0,0,0,.43,.055,.56,dark);
  box(0,.055,0,.49,.085,.63,rubber);
  box(0,.10,.245,.49,.09,.14,dark);
 }else if(p.id==="chain"){
  for(const y of [-.085,.035])box(0,y,0,.045,.035,.62,dark,{rx:.15,center:true});
 }else return null;
 return list;
}
const ids=BUGGY_PARTS.filter(p=>p.boltCount).map(p=>p.id);
const copy=v=>JSON.parse(JSON.stringify(v));
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const turnProgress=m=>Math.max(0,Math.min(1,m.elapsed/m.duration));
const turnEase=m=>{const t=turnProgress(m);return t*t*(3-2*t);};
const turnPose=(p,angle,t=BUGGY_TURNTABLE)=>{const dx=p.x-t.x,dz=p.z-t.z,c=Math.cos(angle),s=Math.sin(angle);return {x:t.x+c*dx-s*dz,z:t.z+s*dx+c*dz,y:0,yaw:wrapAngle(p.yaw+angle)};};
export function buggyOnTurntable(p,t=BUGGY_TURNTABLE){
 return !!p&&Math.hypot(p.x-t.x,p.z-t.z)<=t.captureRadius&&footprint(p).every(([x,z])=>Math.hypot(x-t.x,z-t.z)<=t.radius-.05);
}
export class HangarBuggy{
 constructor(saved={}){
  this.carousel=new HangarCarousel(saved.carousel?.angle);
  try{this.floor=new FloorFabrication(saved.floor??{});}catch(e){this.floor=new FloorFabrication();this.floorError=e.message;this.rawFloor=copy(saved.floor);}
  try{this.fleet=new VehicleFleet(saved.fleet??[],this.carousel);const owned=new Set([...this.floor.parts,...(this.floor.frame?.parts??[]),...(this.floor.engine?.parts??[])].map(p=>p.id));if(this.fleet.vehicles.some(v=>[...v.parts,...v.engine.parts,...(v.mechCargo?[v.mechCargo.part]:[])].some(p=>owned.has(p.id))))throw Error("床上と車両の個体重複");}catch(e){this.fleet=new VehicleFleet([],this.carousel);this.fleetError=e.message;this.rawFleet=copy(saved.fleet);}
  this.surfacePose=restoreSurfacePose(saved.surfacePose);this.surfaceActive=false;this.handling=new HangarHandling(saved.handling);this.removalMotion=null;this.boltMotions=new Map();
  this.position=saved.position==="service"?"service":"parking";this.drive=null;this.spec=restoreBuggySpec(saved.spec);this.monitorTwoSeats=!!this.spec.monitorTwoSeats;this.parkedPose=null;this.parkedOnCarousel=!!saved.parkedOnCarousel;this.turntableMotion=null;this.platformYaw=Number.isFinite(saved.platformYaw)?wrapAngle(saved.platformYaw):0;const parked=saved.parkedOnCarousel?null:saved.parkedPose;if(this.position==="parking"&&parked&&[parked.x,parked.z,parked.yaw].every(Number.isFinite)&&drivingSurface({...parked,spec:driveSpec(this.spec)},{hatch:false})===0){this.parkedPose={x:parked.x,z:parked.z,yaw:parked.yaw,y:0};if(!saved.carousel&&Math.hypot(parked.x+3.8,parked.z-7.5)<.45){this.parkedPose={...PARKING,yaw:BUGGY_TURNTABLE.yaw,y:0};this.parkedOnCarousel=true;}else if(buggyOnTurntable({...this.parkedPose,spec:driveSpec(this.spec)})){if(!saved.carousel)this.parkedPose={...turnPose(this.parkedPose,wrapAngle(BUGGY_TURNTABLE.yaw-this.parkedPose.yaw)),yaw:BUGGY_TURNTABLE.yaw};this.parkedOnCarousel=true;}}this.customPlate=saved.customPlate?.stock?.individualId?copy(saved.customPlate):null;this.plateMesh=null;if(this.customPlate){try{this.plateMesh=platePreview(this.customPlate.stock);}catch{}}
  this.customDriveParts={};this.drivePartMeshes={};for(const slot of Object.keys(DRIVE_PART_SLOTS)){const item=saved.customDriveParts?.[slot];if(item?.stock?.individualId){this.customDriveParts[slot]=copy(item);try{this.drivePartMeshes[slot]=drivePartPreview(slot,item.stock);}catch{}}}
  this.parts=Object.fromEntries(ids.map(id=>{
   const p=BUGGY_PARTS.find(p=>p.id===id),s=saved.parts?.[id],count=Number.isInteger(s?.bolts)?Math.max(0,Math.min(p.boltCount,s.bolts)):p.boltCount;
   return [id,{bolts:count,fasteners:restoredFasteners(s,p.boltCount),fastenerTypes:restoredFastenerTypes(s?.fastenerTypes,id,p.boltCount),detached:count===0&&s?.detached===true}];
  }));
  this.engineService=new EngineService(saved.engineService);
  // Bench ownership requires the original, detached standard engine.
  if(!this.parts.engine.detached||this.floor.engine?.location==="mounted")this.engineService.loaded=false;
 }
 snapshot(){return {version:12,engineService:this.engineService.snapshot(),carousel:this.carousel.snapshot(),parkedOnCarousel:this.parkedOnCarousel,surfacePose:copy(this.surfacePose),platformYaw:this.platformYaw,parkedPose:copy(this.parkedPose),handling:this.handling.snapshot(),fleet:this.fleetError?copy(this.rawFleet):this.fleet.snapshot(),floor:this.floorError?copy(this.rawFloor):this.floor.snapshot(),position:this.position,parts:copy(this.parts),spec:copy(this.spec),customPlate:copy(this.customPlate),customDriveParts:copy(this.customDriveParts)};}
 configure(values){if(this.removalMotion||this.drive||this.position!=="service")return {ok:false,message:"整備床で変更してください"};try{const next=validateBuggySpec({...this.spec,...values}),slots=changedSlots(this.spec,next);if(this.floor.engine?.location==="mounted"&&["displacement","torque","maxRPM"].some(k=>next[k]!==this.spec[k]))return {ok:false,message:"自作エンジンの仕様は床上で再製造してください"};if(slots.some(id=>!this.parts[id]?.detached))return {ok:false,message:"対象部品をボルト分解してから変更: "+slots.filter(id=>!this.parts[id]?.detached).map(id=>BUGGY_PARTS.find(p=>p.id===id)?.name).join("・")};this.spec=next;return {ok:true};}catch(e){return {ok:false,message:e.message};}}
 get complete(){return !this.removalMotion&&!this.handling.cargo&&!this.handling.transit&&!this.fleetError&&!this.floorError&&(!this.customPlate||!!this.plateMesh)&&Object.keys(this.customDriveParts).every(slot=>!!this.drivePartMeshes[slot])&&ids.every(id=>{const p=BUGGY_PARTS.find(p=>p.id===id),s=this.parts[id];return s.bolts===p.boltCount&&!s.detached;});}
 moveTo(position){if(this.surfacePose||this.drive||this.turntableMotion||this.carousel.moving||!["service","parking"].includes(position)||!this.complete)return false;this.position=position;this.parkedPose=null;this.parkedOnCarousel=false;this.boltMotions.clear();return true;}
 bolt(id,direction,slot=null){
  if(this.removalMotion||this.drive||this.position!=="service"||![1,-1].includes(direction)||!this.parts[id])return false;
  const p=BUGGY_PARTS.find(p=>p.id===id),s=this.parts[id];if(s.detached)return false;
  const n=s.bolts+direction;if(n<0||n>p.boltCount)return false;
  const i=slot??s.fasteners.findIndex(v=>v===(direction<0));if(!Number.isInteger(i)||i<0||i>=s.fasteners.length||s.fasteners[i]!== (direction<0))return false;
  const part=this.buggyVisuals().find(q=>q.id===id);
  const current=fastenerMeshes(part,s.fasteners,ids.indexOf(id),s.fastenerTypes)[i],running=this.boltMotions.get(current.id),before=running?boltRemovalPose(running):current;
  s.fasteners[i]=direction>0;const after=fastenerMeshes(part,s.fasteners,ids.indexOf(id),s.fastenerTypes)[i];
  this.boltMotions.set(current.id,{id:current.id,partId:id,from:before,to:after,elapsed:0,duration:.95,tightening:direction>0});
  s.bolts=n;return true;
 }
 hasBoltMotion(id=null){return id?[...this.boltMotions.values()].some(m=>m.partId===id):this.boltMotions.size>0;}
 setFastenerType(id,slot,type){
  const s=this.parts[id];if(!s||this.drive||this.removalMotion||this.position!=="service"||!Number.isInteger(slot)||slot<0||slot>=s.fasteners.length||s.fasteners[slot]||this.hasBoltMotion(id)||!Object.hasOwn(FASTENER_TYPES,type))return false;
  s.fastenerTypes[slot]=type;return true;
 }
 detach(id){const s=this.parts[id];if(this.removalMotion||this.drive||this.position!=="service"||!s||s.bolts!==0||s.detached)return false;for(const [key,m] of this.boltMotions)if(m.partId===id)this.boltMotions.delete(key);s.detached=true;return true;}
 fit(id){const s=this.parts[id];if(this.removalMotion||this.drive||this.position!=="service"||!s?.detached||id==="engine"&&(this.engineService.loaded||!this.engineService.complete))return false;s.detached=false;return true;}
 // UI removal is animated in the existing ship scene. Commit the final pose
 // at the start so a reload never loses the removed individual.
 startRemoval(id){
  const s=this.parts[id],p=this.buggyVisuals().find(q=>q.id===id);
  if(!p||!s||this.removalMotion||this.fleet.drive||(this.handling.hook||this.handling.cargo)||s.bolts||s.detached||this.hasBoltMotion(id)||this.position!=="service")return false;
  const crane=id==="engine";
  // Seat and chain obstruct a vertical lift of this sample engine.
  if(crane&&(!this.parts.seat.detached||!this.parts.chain.detached||!this.handling.aligned(p.x,p.z)))return false;
  const from={x:p.x,y:p.y,z:p.z,yaw:p.yaw??0},to=rackPose(p);
  if(!this.detach(id))return false;
  if(crane)this.handling.moveHead(to.x,to.z);
  this.removalMotion={id,from,to,crane,height:p.h,clearance:Math.max(.55,p.w/2+.18),duration:crane?4.5:1.15,elapsed:0};return true;
 }
 canTransferEngine(load){
  if(typeof load!=="boolean"||this.drive||this.fleet.drive||this.removalMotion||(this.handling.hook||this.handling.cargo)||this.position!=="service"||!this.parts.engine.detached||this.floor.engine?.location==="mounted"||this.floorError||this.engineService.busy||this.engineService.loaded===load)return false;
  if(!load&&!this.engineService.complete)return false;
  const origin=load?rackPose(BUGGY_PARTS.find(p=>p.id==="engine")):ENGINE_STAND;
  return this.handling.aligned(origin.x,origin.z);
 }
 transferEngine(load){
  if(!this.canTransferEngine(load))return false;
  const p=BUGGY_PARTS.find(p=>p.id==="engine"),rack=rackPose(p),from=load?rack:ENGINE_STAND,to=load?ENGINE_STAND:rack;
  this.engineService.loaded=load;
  this.handling.moveHead(to.x,to.z);
  this.removalMotion={id:"engine",benchTransfer:true,from,to,crane:true,height:p.h,duration:3.2,elapsed:0};
  return true;
 }
 tickRemoval(dt){if(!Number.isFinite(dt)||dt<=0)return;
  const m=this.removalMotion;if(m){m.elapsed=Math.min(m.duration,m.elapsed+Math.min(dt,.1));if(m.elapsed>=m.duration)this.removalMotion=null;}
  for(const [key,b] of this.boltMotions){b.elapsed=Math.min(b.duration,b.elapsed+Math.min(dt,.1));if(b.elapsed>=b.duration)this.boltMotions.delete(key);}
 }
 get turntable(){
  return {...BUGGY_TURNTABLE,...this.carousel.slot(0)};
 }
 enableMonitorTwoSeats(){this.monitorTwoSeats=true;this.spec=monitorBuggySpec(this.spec);if(this.drive)this.drive.spec=driveSpec(this.spec);}
 get parkedLocation(){
  if(this.position==="service")return SERVICE_BAY;
  const m=this.turntableMotion;if(m)return turnPose(m.from,m.delta*turnEase(m),this.turntable);
  if(this.parkedPose&&!this.parkedOnCarousel)return this.parkedPose;
  return this.carousel.slot(0);
 }
 get turntableAngle(){return -(this.turntableMotion?this.parkedLocation.yaw:this.turntable.yaw);}
 get onTurntable(){return buggyOnTurntable(this.drive??{...this.parkedLocation,spec:driveSpec(this.spec)},this.turntable);}
 get nearTurntable(){const p=this.drive??this.parkedLocation,t=this.turntable;return Math.hypot(p.x-t.x,p.z-t.z)<=t.radius;}
 mount(){if(this.online?.cars.has(-1)||this.online?.passenger||this.fleet.npcId||this.surfacePose||this.fleet.drive||this.drive||this.turntableMotion||this.carousel.moving||!this.complete||this.position!=="parking")return false;this.drive={...drivePose(this.position,this.spec),...this.parkedLocation};return true;}
 // Store the final position in the child's unrotated coordinate frame.
 parkOnTurntable(p){
  const t=this.turntable,delta=wrapAngle(t.yaw-p.yaw),from={x:p.x,z:p.z,y:0,yaw:p.yaw};

  this.parkedPose=null;
  this.parkedOnCarousel=true;
  this.turntableMotion=Math.abs(delta)>.001?{from,delta,floorFrom:this.platformYaw,elapsed:0,duration:Math.max(.35,Math.abs(delta)/BUGGY_TURNTABLE.angularSpeed)}:null;
  this.platformYaw=wrapAngle(this.platformYaw-delta);
 }
 canIndex(avatar,crew=false){
  if(!crew&&(this.fleet.npcId||this.fleet.vehicles.some(v=>v.hangarPose)))return false;
  if(this.floor.visualParts().some(q=>inCarousel(q,Math.hypot(q.w,q.d)/2)))return false;
  const offPad=this.position==="parking"&&!this.surfacePose&&this.parkedPose&&!this.parkedOnCarousel?this.parkedLocation:null;
  return carouselClear({avatar,otherVehicle:offPad,driving:!!(this.drive||this.fleet.drive),childMoving:!!this.turntableMotion});
 }
 tickTurntable(dt,blocked=false){
  const m=this.turntableMotion;if(!m||blocked||!Number.isFinite(dt)||dt<=0)return;
  m.elapsed=Math.min(m.duration,m.elapsed+Math.min(dt,.1));
  if(m.elapsed>=m.duration)this.turntableMotion=null;
 }
 dismount(canOccupy){
  const p=this.drive;if(!p||Math.abs(p.speed)>.1||drivingSurface(p,{hatch:false})!==0)return null;
  const t=this.turntable,onPad=buggyOnTurntable(p,t);if(this.nearTurntable&&!onPad)return null;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),side=p.spec.halfWidth+.45;
  // Step outside the swept area before the disk starts rotating, regardless of arrival heading.
  const spot=onPad?[p.yaw,p.yaw+Math.PI,p.yaw+Math.PI/2,p.yaw-Math.PI/2].map(a=>({x:t.x+Math.cos(a)*(t.radius+.45),z:t.z-Math.sin(a)*(t.radius+.45)})).find(q=>canOccupy(q.x,q.z)):
   [1,-1].map(k=>({x:p.x+k*c*side,z:p.z+k*s*side})).find(q=>canOccupy(q.x,q.z));
  if(!spot)return null;
  if(onPad)this.parkOnTurntable(p);else {this.parkedPose={x:p.x,z:p.z,yaw:p.yaw,y:0};this.parkedOnCarousel=false;}
  this.drive=null;return spot;
 }
 park(){const p=this.drive;if(!p||Math.abs(p.speed)>.1||!buggyOnTurntable(p,this.turntable)||drivingSurface(p,{hatch:false})!==0)return false;this.parkOnTurntable(p);this.drive=null;return true;}
 tick(input,dt,world){let remaining=Math.min(.16,Math.max(0,Number(dt)||0));while(this.drive&&remaining>1e-6){const step=Math.min(.025,remaining),p=this.drive,q=stepDrive(p,input,step,world);this.drive=collides(q,this.fleet.obstacles(null))?{...p,speed:0,rpm:q.rpm,steer:q.steer}:q;remaining-=step;}}
 buggyVisuals(pose=null){
  const pos=pose??this.drive??this.parkedLocation,wide=!!this.monitorTwoSeats,track=driveSpec(this.spec).track,layout=MONITOR_BUGGY_LAYOUT;
  const visual=BUGGY_PARTS.map(original=>{const p={...original,...(original.id==="mountPlate"&&this.plateMesh?this.plateMesh:this.drivePartMeshes[original.id]??{})},r=this.spec.wheelDiameter/2,dy=r-.32;if(p.id.startsWith("wheel")){p.w=p.d=2*r;p.x=(p.id[5]==="0"?-1:1)*track/2;}else if(p.id.endsWith("Axle")){p.x=-track/2;p.h=track;}if(p.id==="driveSprocket"&&!p.cadMesh)p.w=p.d=.060*this.spec.driveTeeth/15;if(p.id==="drivenSprocket"&&!p.cadMesh)p.w=p.d=Math.min(.12,.115*this.spec.drivenTeeth/45);p.y+=dy;
   if(wide){if(p.id==="frame")p.w=layout.bodyWidth;if(["steering","column","brake","throttle"].includes(p.id))p.x-=layout.seatOffset;if(p.id==="seat"){p.x=-layout.seatOffset;p.w=layout.seatWidth;}}
   const details=buggyDetails(p);if(details)p.details=wide&&p.id==="frame"?details.map(q=>({...q,x:q.x*1.85,w:q.w*1.85})):wide&&p.id==="seat"?details.map(q=>({...q,x:q.x*layout.seatWidth/.49,w:q.w*layout.seatWidth/.49})):details;
   const s=this.parts[p.id];
   // Detached parts occupy their own full-size rack slot, never duplicated.
   if(s?.detached)return {...p,...(p.id==="engine"&&this.engineService.loaded?ENGINE_STAND:rackPose(p)),...(this.removalMotion?.id===p.id?removalPose(this.removalMotion):{}),detached:true};
   const heading=pos.yaw??0,pitch=pos.pitch??0,c=Math.cos(pitch),sn=Math.sin(pitch),[x,z]=vehiclePoint({...pos,yaw:heading},p.x,p.z*c+p.y*sn);return {...p,x,y:p.y*c-p.z*sn+(pos.y??0),z,yaw:-heading,pitch,wheelAngle:p.id==="driveSprocket"?(this.drive?.wheelAngle??0)*this.spec.drivenTeeth/this.spec.driveTeeth:(p.id.startsWith("wheel")||p.id==="rearAxle"||p.id==="drivenSprocket"||p.id==="shaftCoupling")?(this.drive?.wheelAngle??0):0,steer:(p.id.endsWith("0")&&p.id.startsWith("wheel")||p.id==="steering")?-(this.drive?.steer??0):0,bolts:s?.bolts??0};
  });
  return visual;
 }
 sampleVisualParts(pose=null){
  const visual=this.buggyVisuals(pose).filter(p=>p.id!=="engine"||!this.engineService.loaded||this.removalMotion?.benchTransfer);
  if(this.monitorTwoSeats&&this.position==="parking"){
   const p=pose??this.drive??this.parkedLocation,seat=visual.find(q=>q.id==="seat"),offset=MONITOR_BUGGY_LAYOUT.seatOffset;
   if(seat&&!seat.detached){const yaw=p.yaw??0;visual.push({...seat,id:"monitor-passenger-seat",x:seat.x+2*offset*Math.cos(yaw),z:seat.z+2*offset*Math.sin(yaw)});}
  }
  if(!this.surfacePose&&this.position==="service"){
   for(const [i,id] of ids.entries()){const p=visual.find(q=>q.id===id)??(id==="engine"&&this.engineService.loaded?{...ENGINE_STAND,id,w:.43,h:.02,d:.46,axis:"y"}:null),state=this.parts[id];if(!p)continue;visual.push(...fastenerMeshes(p,state.fasteners,i,state.fastenerTypes).map(b=>this.boltMotions.has(b.id)?{...b,...boltRemovalPose(this.boltMotions.get(b.id))}:b));}
  }
  const engine=this.floor.engine,anchor=visual.find(p=>p.id==="engine");if(engine?.location==="mounted"&&anchor){const phase=anchor.detached?0:(this.drive?.wheelAngle??0)*driveSpec(this.spec).ratio;visual.splice(visual.indexOf(anchor),1,...engineVisual(engine,anchor,phase));}
  const frame=visual.find(p=>p.id==="frame");if(this.floor.frame&&frame)visual.splice(visual.indexOf(frame),1,...frameVisual(this.floor.frame,frame));
  return visual;
 }
 visualParts(){
  const cars=this.online?.cars;
  const visual=this.surfacePose?[]:this.sampleVisualParts(cars?.get(-1));
  let fleet=this.fleet;
  if(cars?.size){
   fleet=Object.create(this.fleet);
   fleet.vehicles=this.fleet.vehicles.filter(v=>{
    const pose=cars.get(v.bay);
    if(!pose)return true;
    visual.push(...vehicleVisual(v,{...pose,spec:v.spec,mechStance:1,steer:0,bank:0,pitch:0}));
    return false;
   });
  }
  return [...visual,...partsRackVisuals(),...engineServiceBenchVisuals(),...(!this.removalMotion?.benchTransfer?this.engineService.visuals():[]),...this.floor.visualParts(),...fleet.visualParts(),...this.handling.visuals(this.floor,this.removalMotion?.crane?{...removalPose(this.removalMotion),h:this.removalMotion.height??.36}:null)];
 }
}
// Command availability is shared by the spatial HUD and tests; invalid or remote actions
// never mutate the vehicle, even if an old button remains in the DOM.
export function buggyMaintenanceState(model,partId,near){
 const p=BUGGY_PARTS.find(p=>p.id===partId&&p.boltCount),s=model.parts[partId],available=!!near&&!model.drive&&!model.fleet.drive&&!model.turntableMotion&&!model.removalMotion,atService=available&&model.position==="service",attached=!!s&&!s.detached;
 return {available,service:available&&model.position!=="service"&&model.complete,parking:atService&&model.complete&&!model.hasBoltMotion(),
  loosen:atService&&attached&&s.bolts>0,tighten:atService&&attached&&s.bolts<p?.boltCount,
  detach:atService&&attached&&s.bolts===0&&!model.hasBoltMotion(partId),fit:atService&&!!s?.detached&&!(partId==="engine"&&(model.engineService.loaded||!model.engineService.complete)),
  label:!p||!s?"部品を選択":s.detached?"取り外し済":s.bolts+"/"+p.boltCount+" 本締結"};
}
export function restoreHangarBuggy(storage){
 try{return new HangarBuggy(JSON.parse(storage.getItem("ue-hangar-buggy-v1")||"{}"));}catch{return new HangarBuggy();}
}
export function installHangarBuggy({getVoyage,container,log,storage=localStorage,getGround=()=>null,ledger=null,getSteer=()=>0,getMechMove=()=>({}),resetSteer=()=>{},onHatch=null,getSurfaceContext=()=>null,onSurfaceExit=()=>false,onSurfaceReturn=()=>false}){
 const model=ledger?.saved?new HangarBuggy(ledger.saved):restoreHangarBuggy(storage),panel=document.createElement("details");
 panel.style.cssText="position:absolute;left:8px;bottom:95px;z-index:12;max-width:min(310px,85vw);max-height:45vh;overflow:auto;background:#10232fee;color:white;padding:8px;border:1px solid #6595a1;border-radius:8px";
 panel.innerHTML='<summary>格納庫・床上整備</summary><div><button data-move="service">整備床へ</button> <button data-move="parking">駐車位置へ</button></div><label>部品 <select></select></label><div><label>ネジ <select data-screw-slot></select></label><label>頭 <select data-screw-type></select></label><button data-screw-change>交換</button></div><div><button data-bolt="-1">ボルト外し</button> <button data-bolt="1">締結</button></div><div><button data-detach>部品棚へ取り外す</button> <button data-fit>取り付け</button></div><output></output><details data-plate><summary>加工品を取付プレートへ</summary><select data-plate-stock></select><button data-plate-install>移載・交換</button><button data-plate-return>収納棚へ返却</button><small data-plate-info></small></details><details data-drive-parts><summary>加工スプロケット・軸継手</summary><select data-drive-slot></select><select data-drive-stock></select><button data-drive-install>移載・交換</button><button data-drive-return>収納棚へ返却</button><small data-drive-info></small></details><details data-spec><summary>車両仕様・改造</summary><div data-spec-fields></div><button type="button" data-speed-preset>高速仕様を入力</button> <button data-configure>仕様変更を確定</button><small data-spec-info></small></details><hr><button data-mount>乗車・運転</button><div data-drive hidden><button data-engine>エンジン始動／停止</button> <button data-hatch>ハッチ開閉</button><label>アクセル <input data-throttle type="range" min="0" max="1" step=".05" value="0"></label><label>ブレーキ <input data-brake type="range" min="0" max="1" step=".05" value="1"></label><label>ステアリング <input data-steer type="range" min="-1" max="1" step=".05" value="0"></label><label><input data-reverse type="checkbox">後退</label><button data-stop>停止</button> <button data-park>駐車・降車</button><small data-drive-status></small></div>';
 const labels={name:"車両名",displacement:"排気量 cc",torque:"最大トルク Nm",maxRPM:"最大回転 rpm",primaryRatio:"一次減速比",driveTeeth:"駆動歯数",drivenTeeth:"従動歯数",wheelDiameter:"車輪外径 mm",track:"車輪中心間 mm",mass:"質量 kg",suspensionTravel:"地形段差許容 mm"};const fields=panel.querySelector("[data-spec-fields]"),inputs={};for(const [key,label] of Object.entries(labels)){const l=document.createElement("label"),i=document.createElement("input");l.style.cssText="display:flex;justify-content:space-between;gap:4px;margin:2px 0";i.style.width="88px";i.type=key==="name"?"text":"number";if(key==="name")i.maxLength=40;else {const factor=["wheelDiameter","track","suspensionTravel"].includes(key)?1000:1;i.min=SPEC_LIMITS[key][0]*factor;i.max=SPEC_LIMITS[key][1]*factor;i.step=key==="primaryRatio"||key==="torque"?".1":"1";i.dataset.factor=factor;}inputs[key]=i;l.append(label,i);fields.append(l);}const specInfo=panel.querySelector("[data-spec-info]"),inputSpec=()=>Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,k==="name"?i.value:i.value.trim()===""?NaN:Number(i.value)/Number(i.dataset.factor)]));
 const previewSpec=()=>{try{const next=validateBuggySpec(inputSpec()),d=driveSpec(next),current=driveSpec(model.spec),required=changedSlots(model.spec,next).filter(id=>!model.parts[id]?.detached);
  specInfo.textContent="地表最高 "+(current.maxSpeed*3.6).toFixed(1)+" → "+(d.maxSpeed*3.6).toFixed(1)+" km/h｜総減速比 "+d.ratio.toFixed(2)+"｜理論出力 "+d.powerKW.toFixed(1)+" kW"+(required.length?"｜要取り外し: "+required.map(id=>BUGGY_PARTS.find(p=>p.id===id)?.name).join("・"):"");
 }catch(error){specInfo.textContent=error.message;}};
 const syncSpec=()=>{for(const [k,i] of Object.entries(inputs))i.value=k==="name"?model.spec[k]:model.spec[k]*Number(i.dataset.factor);previewSpec();};
 for(const i of Object.values(inputs))i.addEventListener("input",previewSpec);
 panel.querySelector("[data-speed-preset]").onclick=()=>{if(model.drive||model.fleet.drive)return;for(const [k,v] of Object.entries(SPEED_UPGRADE_PRESET))inputs[k].value=v*Number(inputs[k].dataset.factor);previewSpec();};syncSpec();
 const select=panel.querySelector("div + label select")??panel.querySelector("select"),output=panel.querySelector("output");
 select.replaceChildren(...BUGGY_PARTS.filter(p=>p.boltCount).map(p=>new Option(p.name+"（"+p.boltCount+"本）",p.id)));
 const plateList=panel.querySelector("[data-plate-stock]");let plateStamp="";const refreshPlate=()=>{const items=ledger?.inventory.items.filter(i=>["lathe","mill"].includes(i.stock?.kind))??[],stamp=items.map(i=>i.id).join("|");if(stamp!==plateStamp||!plateList.options.length){const prev=plateList.value;plateList.replaceChildren(new Option("加工品を選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-8),i.id)));plateList.value=prev;plateStamp=stamp;}panel.querySelector("[data-plate-info]").textContent=model.customPlate?model.customPlate.name+" #"+model.customPlate.stock.individualId.slice(-8):"標準プレート（寸法のみ適合確認）";};
 const slotSelect=panel.querySelector("[data-drive-slot]"),driveList=panel.querySelector("[data-drive-stock]");slotSelect.replaceChildren(...Object.entries(DRIVE_PART_SLOTS).map(([k,v])=>new Option(v.name,k)));let driveStamp="";const refreshDrive=()=>{const slot=slotSelect.value,rule=DRIVE_PART_SLOTS[slot],items=ledger?.inventory.items.filter(i=>i.stock?.kind===rule.kind)??[],stamp=slot+"|"+items.map(i=>i.id).join("|");if(stamp!==driveStamp){const prev=driveList.value;driveList.replaceChildren(new Option("加工品を選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-8),i.id)));driveList.value=prev;driveStamp=stamp;}const item=model.customDriveParts[slot];panel.querySelector("[data-drive-info]").textContent=(item?item.name+" #"+item.stock.individualId.slice(-8):"標準部品")+"｜径 "+rule.radial.map(x=>x*1000).join("～")+" mm・軸方向 "+rule.axial.map(x=>x*1000).join("～")+" mm。歯数・穴・キー溝は手動確認";};slotSelect.addEventListener("change",refreshDrive);
 const refresh=()=>{refreshPlate();refreshDrive();const s=model.parts[select.value],p=BUGGY_PARTS.find(p=>p.id===select.value);output.textContent=(model.position==="service"?"整備床":"駐車位置")+"｜"+(s.detached?"取外し済":s.bolts+"/"+p.boltCount+" 本締結")+"｜"+(model.complete?"組立完了":"整備中");};
 const controls=panel.querySelector("[data-drive]"),throttle=panel.querySelector("[data-throttle]"),brake=panel.querySelector("[data-brake]"),steer=panel.querySelector("[data-steer]"),reverse=panel.querySelector("[data-reverse]"),readout=panel.querySelector("[data-drive-status]");
 const hud=document.createElement("div");hud.id="buggy-quick-hud";hud.hidden=true;
 hud.innerHTML='<div data-b-approach><button type="button" data-b-mount>乗る</button><button type="button" data-b-service>整備</button><output data-b-turn-status hidden></output></div><div data-b-maintenance hidden role="group" aria-label="バギー整備コマンド"><div class="buggy-maint-head"><strong>車両整備</strong><button type="button" data-b-close-service aria-label="整備HUDを閉じる">×</button></div><div class="buggy-maint-row"><button type="button" data-b-to-service>整備床へ</button><button type="button" data-b-to-parking>駐車へ</button><button type="button" data-b-advanced>詳細</button></div><label class="buggy-maint-row" data-b-part-row>部品 <select data-b-part aria-label="整備する部品"></select></label><output data-b-service-status aria-live="polite"></output><small>ネジをスワイプで外す → 部品をスワイプで棚へ。クレーンヘッドもスワイプ。</small><div class="buggy-maint-commands" data-b-commands><button type="button" data-b-loosen>🔩 外す</button><button type="button" data-b-detach>↗ 棚へ</button><button type="button" data-b-fit>↘ 取付</button><button type="button" data-b-tighten>🔩 締結</button></div></div><div data-b-driving hidden><div class="buggy-switches"><button type="button" data-b-engine>エンジン</button><button type="button" data-b-hatch>ハッチ</button><button type="button" data-b-view aria-pressed="false" aria-label="三人称視点へ切替">視点: 1人称</button><button type="button" data-b-center>正面</button><button type="button" data-b-arm hidden>作業装置</button><button type="button" data-b-exit>降りる</button></div><output data-b-speed></output><div class="buggy-pedals"><button type="button" data-b-brake>ブレーキ</button><button type="button" data-b-back>後退</button><button type="button" data-b-accel>アクセル</button></div></div>';
 const css=document.createElement("style");css.textContent=`
 #buggy-quick-hud{position:absolute;z-index:3601;left:0;right:0;bottom:calc(198px + env(safe-area-inset-bottom,0px));pointer-events:none;text-align:center;color:#eaffff}
 #buggy-wall-hatch[hidden]{display:none!important}
 #buggy-wall-hatch{position:absolute;z-index:3603;transform:translate(-50%,-50%);min-height:40px;background:#123448ed;color:#eaffff;border:2px solid #71cde0;border-radius:8px;padding:6px 10px;touch-action:manipulation;font:600 12px system-ui}
 .mech-piloting #buggy-quick-hud{left:50%;right:auto;transform:translateX(-50%);bottom:calc(110px + env(safe-area-inset-bottom,0px));width:min(138px,38vw)}
 .mech-piloting #buggy-quick-hud .buggy-switches{display:grid;grid-template-columns:1fr 1fr;gap:3px}
 .mech-piloting #buggy-quick-hud button{font-size:10px;padding:3px;margin:0;min-height:42px;white-space:normal}
 .mech-piloting #buggy-quick-hud [data-b-hatch],.mech-piloting #buggy-quick-hud [data-b-speed]{display:none!important}
 @media(max-height:500px){.mech-piloting #buggy-quick-hud{width:auto;bottom:calc(62px + env(safe-area-inset-bottom,0px))}.mech-piloting #buggy-quick-hud .buggy-switches{display:flex}.mech-piloting #buggy-quick-hud button{max-width:70px}}
 #buggy-quick-hud [hidden],#buggy-quick-hud[hidden]{display:none!important}
 #buggy-quick-hud button{pointer-events:auto;min-height:44px;padding:7px 12px;margin:2px;color:#eaffff;background:#123448ed;border:1px solid #71cde0;border-radius:9px;font:600 13px system-ui;touch-action:none;user-select:none}
 #buggy-quick-hud button:disabled{opacity:.5}
 #buggy-quick-hud [data-b-maintenance]{width:min(310px,calc(100% - 16px));margin:0 8px 0 auto;background:#10232fe0;border:1px solid #6595a1;border-radius:10px;padding:5px;box-sizing:border-box;pointer-events:none;text-align:left;font:12px system-ui}
 #buggy-quick-hud .buggy-maint-head,#buggy-quick-hud .buggy-maint-row{display:flex;align-items:center;justify-content:space-between;gap:4px}
 #buggy-quick-hud .buggy-maint-head{padding-left:6px}
 #buggy-quick-hud .buggy-maint-commands{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
 #buggy-quick-hud [data-b-maintenance] button{min-height:38px;padding:4px 6px;margin:1px;font-size:12px;touch-action:manipulation}
 #buggy-quick-hud [data-b-maintenance] small{display:block;font-size:11px;text-align:center;color:#c6dee3}
 #buggy-quick-hud [data-b-maintenance] select{pointer-events:auto;min-width:0;flex:1;background:#123448;color:#eaffff;border:1px solid #71cde0;border-radius:6px;min-height:35px;font:12px system-ui}
 #buggy-quick-hud [data-b-service-status]{font:12px system-ui;text-align:center;min-height:16px}
 @media(max-height:500px){#buggy-quick-hud [data-b-maintenance]{width:min(300px,45vw)}#buggy-quick-hud [data-b-maintenance] button{min-height:32px}}

 #buggy-quick-hud button[aria-pressed="true"]{background:#286c58}
 #buggy-quick-hud .buggy-pedals[hidden]{display:none!important}
 #buggy-quick-hud .buggy-pedals{display:flex;justify-content:center;gap:4px;padding-right:0}
 #buggy-quick-hud .buggy-pedals button{min-width:73px;min-height:56px}
 #buggy-quick-hud [data-b-brake]{background:#713f42ee}
 #buggy-quick-hud [data-b-back]{background:#654c27ee}
 #buggy-quick-hud [data-b-accel]{background:#245b48ee}
 #buggy-quick-hud output{display:block;font:600 13px monospace;text-shadow:0 1px 4px #000;margin:3px}
 @media(max-height:500px){#buggy-quick-hud{bottom:calc(160px + env(safe-area-inset-bottom,0px))}#buggy-quick-hud .buggy-pedals button{min-height:44px}}
 `;document.head.append(css);container.append(hud);
 const wallHatch=document.createElement("button");wallHatch.id="buggy-wall-hatch";wallHatch.type="button";wallHatch.hidden=true;container.append(wallHatch);
 const wallAvailable=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.carrierDocking?.visitor&&!v.seated&&i?.deck==="lower"&&(v.canOpenHatch?.()||v.isGrounded?.())&&v.isNearHatch?.();};
 function refreshWallHatch(project){const p=hangarShutterPlacement(getVoyage(),project);wallHatch.hidden=!p;if(!p)return;wallHatch.style.left=p.left+"%";wallHatch.style.top=p.top+"%";wallHatch.textContent=p.open?"格納庫シャッター 閉":"格納庫シャッター 開";wallHatch.disabled=p.locked;}
 wallHatch.onclick=e=>{e.stopPropagation();if(!wallAvailable())return;const v=getVoyage(),r=onHatch?onHatch():v.toggleHatch?.();if(r?.message)log(r.message);refreshWallHatch(craneProject);};
 const quick=k=>hud.querySelector("[data-b-"+k+"]"),pedals={accel:false,brake:false,back:false};
 const partSelect=quick("part");
 partSelect.replaceChildren(...BUGGY_PARTS.filter(p=>p.boltCount).map(p=>new Option(p.name,p.id)));
 partSelect.value="engine";select.value=partSelect.value;
 let surfaceSaveElapsed=0,surfaceLookYaw=0,surfaceLookPitch=0;
 // Keep the selected view across the ramp handoff, independent of drive input.
 let thirdPerson=false,monitorRide=null;
 const cameraMode={get thirdPerson(){return thirdPerson;},toggle(){thirdPerson=!thirdPerson;}};
 function syncCameraButton(button){
  const label=thirdPerson?"視点: 3人称":"視点: 1人称";
  if(button.textContent!==label){button.textContent=label;button.setAttribute("aria-pressed",String(thirdPerson));button.setAttribute("aria-label",thirdPerson?"一人称視点へ切替":"三人称視点へ切替");}
 }
 const drivingQuick=()=>!!model.drive||fleetUI.quickActive;
 quick("view").onclick=()=>{if(drivingQuick()){cameraMode.toggle();syncCameraButton(quick("view"));}};
 let serviceOpen=model.position==="service",serviceAdvanced=false,serviceInView=true,targets=[],selectedBolt=null,craneProject=null,craneTargets=[];
 const screwSlot=panel.querySelector("[data-screw-slot]"),screwType=panel.querySelector("[data-screw-type]"),screwChange=panel.querySelector("[data-screw-change]");
 screwType.replaceChildren(...Object.entries(FASTENER_TYPES).map(([k,label])=>new Option(label,k)));
 function refreshScrew(resetType=false){
  const st=model.parts[partSelect.value];if(!st)return;
  const selection=selectedBolt===null?"":String(selectedBolt),stamp=partSelect.value+"|"+st.fasteners.map((b,i)=>st.fastenerTypes[i]+":"+b).join("|");
  if(screwSlot.dataset.stamp!==stamp){
   screwSlot.replaceChildren(new Option("自動選択",""),...st.fasteners.map((b,i)=>new Option((i+1)+" "+FASTENER_TYPES[st.fastenerTypes[i]]+(b?" 締結":" 取り外し"),String(i))));
   screwSlot.dataset.stamp=stamp;resetType=true;
  }
  screwSlot.value=selection;if(resetType&&selectedBolt!==null)screwType.value=st.fastenerTypes[selectedBolt];
  screwType.disabled=selectedBolt===null||st.fasteners[selectedBolt]||model.hasBoltMotion(partSelect.value);
  screwChange.disabled=screwType.disabled||!!model.removalMotion||model.position!=="service";
 }
 screwSlot.addEventListener("change",()=>{selectedBolt=screwSlot.value===""?null:Number(screwSlot.value);refreshScrew(true);updateService();});
 const setPart=id=>{if(!model.parts[id])return;selectedBolt=null;select.value=partSelect.value=id;refresh();refreshScrew(true);updateService();};
 partSelect.addEventListener("change",()=>setPart(partSelect.value));
 hud.addEventListener("keydown",e=>e.stopPropagation());
 const serviceNear=()=>enabled()&&nearBuggy(getVoyage()?.interior);
 function updateService(){
  const state=buggyMaintenanceState(model,partSelect.value,serviceNear());
  for(const [key,allowed] of Object.entries({loosen:state.loosen,tighten:state.tighten,detach:state.detach,fit:state.fit,"to-service":state.service,"to-parking":state.parking}))quick(key).disabled=!allowed||(key==="loosen"&&selectedBolt!==null&&!model.parts[partSelect.value]?.fasteners[selectedBolt])||(key==="tighten"&&selectedBolt!==null&&model.parts[partSelect.value]?.fasteners[selectedBolt]);
  const atService=model.position==="service";
  quick("commands").hidden=!atService;quick("part-row").hidden=!atService;
  const status=model.removalMotion?(model.removalMotion.crane?"クレーン搬送中":"取り外し中"):atService?(selectedBolt!==null?FASTENER_TYPES[model.parts[partSelect.value]?.fastenerTypes[selectedBolt]]+" "+(selectedBolt+1)+" ｜ ":"")+state.label+" ｜ "+(model.complete?"組立完了":"整備中"):"整備床へ移動して分解・組立";
  if(quick("service-status").textContent!==status)quick("service-status").textContent=status;
  if(panel.open)refreshScrew();
 }
 function serviceCommand(key,action){
  if(!buggyMaintenanceState(model,partSelect.value,serviceNear())[key]||!serviceInView)return;
  const before=model.snapshot();
  if(!action()){log("整備床・ボルトの状態を確認してください");return;}
  try{save();}catch{Object.assign(model,new HangarBuggy(before));log("整備の保存に失敗しました");}
  refresh();updateService();
 }
 quick("to-service").onclick=()=>{serviceCommand("service",()=>model.moveTo("service"));if(model.position==="service")log("整備床へ移動しました。車両に近づいて整備を続けてください");};
 quick("to-parking").onclick=()=>{serviceCommand("parking",()=>model.moveTo("parking"));if(model.position==="parking"){serviceOpen=false;serviceAdvanced=false;panel.open=false;}};
 quick("loosen").onclick=()=>serviceCommand("loosen",()=>model.bolt(partSelect.value,-1,selectedBolt));
 quick("tighten").onclick=()=>serviceCommand("tighten",()=>model.bolt(partSelect.value,1,selectedBolt));
 const removePart=id=>{
  if(model.hasBoltMotion(id)){log("ネジの回転が止まるまで待ってください");return false;}
  if(id==="engine"&&(!model.parts.seat.detached||!model.parts.chain.detached)){log("シートとチェーンを先に取り外してください");return false;}
  if(model.handling.hook||model.handling.cargo){log("天井クレーンの吊り具を先に解除してください");return false;}
  if(id==="engine"){const p=model.buggyVisuals().find(q=>q.id===id);if(!model.handling.aligned(p.x,p.z)){log("クレーンヘッドをエンジンの上へスワイプしてください");return false;}}
  return model.startRemoval(id);
 };
 quick("detach").onclick=()=>serviceCommand("detach",()=>removePart(partSelect.value));
 quick("fit").onclick=()=>serviceCommand("fit",()=>model.fit(partSelect.value));
 quick("close-service").onclick=()=>{serviceOpen=false;serviceAdvanced=false;panel.open=false;};
 quick("advanced").onclick=()=>{if(!serviceNear())return;serviceAdvanced=!panel.open;panel.hidden=false;panel.open=serviceAdvanced;};

 const stop=()=>{throttle.value=0;brake.value=1;steer.value=0;pedals.accel=false;pedals.brake=false;pedals.back=false;for(const k of ["accel","brake","back"])quick(k).setAttribute("aria-pressed","false");resetSteer();};
 let safetyBrake=true;
 for(const k of ["accel","brake","back"]){const b=quick(k);let pointer=null;const set=on=>{pedals[k]=on;b.setAttribute("aria-pressed",String(on));if(on)safetyBrake=false;};
  b.addEventListener("pointerdown",e=>{if(!drivingQuick()||pointer!==null||e.button!==0)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;b.setPointerCapture?.(pointer);set(true);});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,e=>{if(pointer===e.pointerId){pointer=null;set(false);if(ev!=="pointerup")safetyBrake=true;}});
  b.addEventListener("keydown",e=>{if(drivingQuick()&&[" ","Enter"].includes(e.key)){e.preventDefault();set(true);}});
  b.addEventListener("keyup",e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();set(false);}});
  b.addEventListener("blur",()=>{pointer=null;set(false);});
 }
 const halt=()=>{stop();safetyBrake=true;};window.addEventListener("blur",halt);document.addEventListener("visibilitychange",()=>{if(document.hidden)halt();});
 const save=()=>{if(model.online?.guest)return;if(ledger)ledger.save(model.snapshot());else storage.setItem("ue-hangar-buggy-v1",JSON.stringify(model.snapshot()));};
 // Older saves receive both free starter vehicles when their berths are clear.
 const starterPending=new Map([[ensureMiningVehicle,"採掘用シャベルカー＋ダンプ"],[ensureMotorcycle,"探査バイク"],[ensureMech,"格納庫 M-01 1号機"],[ensureSecondMech,"格納庫 M-01 2号機"]]);
 let starterElapsed=1;const starterLast=new Map();
 function placeStarterVehicles(dt=0){
  if(!starterPending.size||factoryUI?.running)return;
  starterElapsed+=dt;if(starterElapsed<1)return;starterElapsed=0;
  const v=getVoyage(),avatar=v?.active&&v.interior?.deck==="lower"?v.interior:null;
  for(const [ensure,name] of starterPending){
   if(ensure===ensureSecondMech&&starterPending.has(ensureMech))continue;
   const r=ensure(model,save,{avatar});
   if(ensure===ensureMech)model.mechStarterStatus=r;
   if(r.status==="created"||r.status==="exists")starterPending.delete(ensure);
   if(r.status==="created"){log(name+"を無料で1台配備しました");ledger?.refresh?.();}
   else if(r.status==="failed"&&starterLast.get(ensure)!==r.message)log(name+"の初期配備を保存できませんでした（再試行します）: "+r.message);
   starterLast.set(ensure,r.message);
  }
 }
 const closeDrive=i=>{halt();i.buggyMounted=false;delete i.buggyQuickDrive;delete i.buggyEyeY;delete i.buggyHeading;delete i.buggyLookYaw;controls.hidden=true;panel.open=false;refresh();};
 const detachedPoint=id=>id==="engine"&&model.engineService.loaded?ENGINE_STAND:rackPose(BUGGY_PARTS.find(p=>p.id===id));
 const nearBuggy=i=>!model.surfacePose&&!!i&&(Math.hypot(i.x-model.parkedLocation.x,i.z-model.parkedLocation.z)<=2.8||
  model.position==="service"&&ids.some(id=>{if(!model.parts[id]?.detached)return false;const p=detachedPoint(id);return Math.hypot(i.x-p.x,i.z-p.z)<=2.0;}));
 function surfaceRenderPose(){
  if(!model.surfacePose)return null;const ctx=getSurfaceContext();if(!ctx||model.surfacePose.bodyId!==ctx.bodyId)return null;
  return model.surfaceActive?model.drive:parkedSurfacePose(model.surfacePose,ctx.controller,ctx.bodyId,model.spec);
 }
 const surfaceNear=()=>{if(!model.surfacePose||getVoyage()?.active)return false;const ctx=getSurfaceContext(),p=surfaceRenderPose();return !!ctx?.canDrive&&!getVoyage()?.active&&ctx.controller.nearGround&&p&&Math.hypot(ctx.controller.x-p.x,ctx.controller.z-p.z)<2.8;};
 function mountQuick(){if(model.surfacePose){
  const ctx=getSurfaceContext(),p=surfaceRenderPose();if(!surfaceNear()||!model.complete||!p||model.drive||model.fleet.drive)return;
  model.drive={...p,engine:true};model.surfaceActive=true;surfaceLookYaw=surfaceLookPitch=0;halt();return;
 }
 const v=getVoyage(),i=v?.interior;if(!enabled()||!v.isGrounded?.()||!nearBuggy(i)||!model.mount()){log("着陸中に完成車両へ近づいてください");return;}serviceOpen=false;serviceAdvanced=false;halt();model.drive.engine=true;reverse.checked=false;i.buggyMounted=true;i.buggyQuickDrive=true;i.x=model.drive.x;i.z=model.drive.z;i.buggyHeading=model.drive.yaw;i.buggyLookYaw=0;i.yaw=model.drive.yaw;i.pitch=0;i.buggyEyeY=model.drive.y+1.35;panel.open=false;controls.hidden=true;}
 function exitQuick(){
 if(model.surfaceActive){const ctx=getSurfaceContext(),p=model.drive;if(!ctx||!p||Math.abs(p.speed)>.1){log("停止してから降りてください");return;}
  const side=p.spec.halfWidth+.55,frame=shipFrame(ctx.controller,ctx.site);
  const spot=[1,-1].map(k=>({x:p.x+k*Math.cos(p.yaw)*side,z:p.z+k*Math.sin(p.yaw)*side})).find(q=>Number.isFinite(surfaceHeight(ctx.controller,q.x,q.z))&&!surfaceHullBlocked({...p,...q},frame));
  if(!spot){log("平坦で降車可能な場所に停車してください");return;}
  model.surfacePose=surfacePoseSnapshot(p,ctx.controller,ctx.bodyId);
  try{save();}catch{log("車両位置の保存に失敗しました");return;}
  model.surfaceActive=false;model.drive=null;halt();ctx.placePlayer(spot,p,0);return;
 }
 const v=getVoyage(),i=v?.interior,p=model.drive;if(!i||!p)return;if(Math.abs(p.speed)>.1){log("ブレーキで停止してから降りてください");return;}if(model.nearTurntable&&!model.onTurntable){log("回転床中央に車体を収めてください");return;}const onPad=model.onTurntable,previous=model.parkedPose,previousOnCarousel=model.parkedOnCarousel,previousPlatform=model.platformYaw,spot=model.dismount((x,z)=>i.canOccupy(x,z,{deck:"lower"}));if(!spot){log("船内の平坦で降車できる場所に停車してください");return;}try{save();}catch{model.parkedPose=previous;model.parkedOnCarousel=previousOnCarousel;model.platformYaw=previousPlatform;model.turntableMotion=null;model.drive=p;log("車両の保存に失敗しました");return;}i.x=spot.x;i.z=spot.z;closeDrive(i);if(onPad)log(model.turntableMotion?"回転床で出口方向へ回転します":"出口方向に駐車しました");}
 quick("mount").onclick=mountQuick;quick("service").onclick=()=>{if(!serviceNear()||model.drive||model.turntableMotion)return;serviceOpen=true;serviceAdvanced=false;panel.open=false;updateService();};
 quick("arm").onclick=()=>fleetUI.driveAction("arm");
 quick("engine").onclick=()=>{if(fleetUI.quickActive)return fleetUI.driveAction("engine");if(model.drive){model.drive.engine=!model.drive.engine;halt();}};
 quick("hatch").onclick=()=>{if(fleetUI.quickActive)return fleetUI.driveAction("hatch");if(!model.drive)return;if(model.surfaceActive){const ctx=getSurfaceContext(),r=ctx?.surfaceHatch?.(model.drive,!ctx?.site?.hatchOpen);log(r?.message??"母艦がありません");return;}const v=getVoyage();if(Math.abs(model.drive.speed)>.1||model.drive.z>SHIP_STERN-.5){log("船内で停止してからハッチを操作してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(r?.message)log(r.message);};
 quick("center").onclick=()=>{if(fleetUI.quickActive)return fleetUI.driveAction("center");if(model.surfaceActive){surfaceLookYaw=surfaceLookPitch=0;return;}const i=getVoyage()?.interior;if(i&&model.drive){i.buggyLookYaw=0;i.yaw=model.drive.yaw;i.pitch=0;}};
 quick("exit").onclick=()=>fleetUI.quickActive?fleetUI.driveAction("park"):exitQuick();
 hud.addEventListener("click",e=>e.stopPropagation());
 const enabled=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.carrierDocking?.visitor&&!v.seated&&i?.deck==="lower"&&!model.fleet.drive&&(model.drive||nearBuggy(i)||Math.hypot(i.x-ENGINE_SERVICE_BENCH.x,i.z-ENGINE_SERVICE_BENCH.z)<=ENGINE_SERVICE_BENCH.reach||i.z>-8&&i.z<SHIP_STERN-.2);};
 const engineUI=installEngineServiceUI({container,model,getVoyage,save,log});
 const marketUI=installUCMarket({container,getVoyage,model,ledger,log});
 let parking=null,manualEntry=false;
 const auto=document.createElement("button");
 auto.style.cssText="position:absolute;top:12%;left:50%;transform:translateX(-50%);z-index:3650;min-height:50px;min-width:160px;touch-action:manipulation;background:#123448;color:white;border:2px solid #71cde0;border-radius:10px";
 auto.hidden=true;container.append(auto);
 auto.onclick=e=>{
  e.stopPropagation();
  if(parking){if(!model.carousel.moving){parking=null;manualEntry=true;log("手動運転に切り替えました");}return;}
  parking=beginParking(model,getVoyage());
  if(parking){halt();fleetUI.stopInputs();}
  if(!parking)log("入口中央で船内を向いて停止し、作業装置を収納してください。バギーは指定枠に戻してください");
 };
 const carouselUI=installCarouselUI({container,onHatch,getVoyage,model,ledger,getBodyId:()=>getSurfaceContext()?.bodyId,log});
 let factoryUI=null;
 const readPedals=(p,steer,blocked=false)=>pedalInput(p,pedals,steer,blocked||safetyBrake||document.hidden);
 const floorUI=installFloorFabrication(panel,model,ledger,()=>enabled()&&!model.removalMotion,log),fleetUI=installVehicleFleet(panel,model,ledger,getVoyage,getGround,log,onHatch,{container,readPedals,getSteer,halt,getSurfaceContext,onSurfaceExit,onSurfaceReturn,cameraMode,syncCameraButton,getMechMove}),handlingUI=installHandling(panel,model,ledger,()=>enabled()&&!model.removalMotion&&!factoryUI?.running,log,container);
 factoryUI=installFactoryUI({panel,container,model,ledger,enabled,log});
 panel.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!enabled()||model.removalMotion)return;const v=getVoyage(),i=v.interior;
 if(b.hasAttribute("data-mount")){mountQuick();return;}
 if(model.drive){
  if(b.hasAttribute("data-engine")){model.drive.engine=!model.drive.engine;if(!model.drive.engine)stop();}
  else if(b.hasAttribute("data-hatch")){if(Math.abs(model.drive.speed)>.1||model.drive.z>SHIP_STERN-.5){log("船内で停止してからハッチを操作してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(r?.message)log(r.message);}
  else if(b.hasAttribute("data-stop"))stop();
  else if(b.hasAttribute("data-park")){if(!model.onTurntable){log("回転床の中心付近で停止してください");return;}exitQuick();}
  return;
 }
 if(b.hasAttribute("data-screw-change")){
  if(!serviceNear()||selectedBolt===null)return;const before=model.snapshot();
  if(!model.setFastenerType(partSelect.value,selectedBolt,screwType.value)){log("ネジを完全に外してから種類を交換してください");return;}
  try{save();}catch{Object.assign(model,new HangarBuggy(before));log("整備の保存に失敗しました");}refreshScrew(true);updateService();return;
 }
 if(b.hasAttribute("data-plate-install")||b.hasAttribute("data-plate-return")){if(!ledger){log("収納棚との接続がありません");return;}if(b.hasAttribute("data-plate-install")&&!plateList.value){log("加工品を選択");return;}const r=exchangeBuggyPlate(model,ledger,b.hasAttribute("data-plate-install")?plateList.value:null);log(r.message);refresh();return;}
 if(b.hasAttribute("data-drive-install")||b.hasAttribute("data-drive-return")){if(!ledger){log("収納棚との接続がありません");return;}if(b.hasAttribute("data-drive-install")&&!driveList.value){log("加工品を選択");return;}const r=exchangeBuggyDrivePart(model,ledger,slotSelect.value,b.hasAttribute("data-drive-install")?driveList.value:null);log(r.message);refresh();return;}
 if((b.dataset.move||b.hasAttribute("data-bolt")||b.hasAttribute("data-detach")||b.hasAttribute("data-fit")||b.hasAttribute("data-configure"))&&!serviceNear()){log("車両に近づいてください");return;}
 if(!b.dataset.move&&!b.hasAttribute("data-bolt")&&!b.hasAttribute("data-detach")&&!b.hasAttribute("data-fit")&&!b.hasAttribute("data-configure"))return;
 const before=model.snapshot();let ok;
 if(b.hasAttribute("data-configure")){const values=inputSpec();const r=model.configure(values);if(!r.ok){log(r.message);return;}ok=true;}
 else ok=b.dataset.move?model.moveTo(b.dataset.move):b.hasAttribute("data-bolt")?model.bolt(select.value,Number(b.dataset.bolt),selectedBolt):b.hasAttribute("data-detach")?removePart(select.value):model.fit(select.value);if(ok){try{if(ledger)ledger.save(model.snapshot());else storage.setItem("ue-hangar-buggy-v1",JSON.stringify(model.snapshot()));}catch{Object.assign(model,new HangarBuggy(before));ok=false;}}if(!ok)log("整備床・ボルトの状態を確認してください");if(b.hasAttribute("data-configure"))syncSpec();refresh();});
 panel.addEventListener("keydown",e=>e.stopPropagation());select.addEventListener("change",()=>setPart(select.value));container.append(panel);refresh();updateService();
 return {model,navigatePeer:id=>fleetUI.selectDestination(id),cancelPeer:()=>fleetUI.cancelPeer(),
 get mechAccess(){return fleetUI.mechAccess;},
 get activeMech(){if(fleetUI.mechAccess)return null;const f=model.fleet,item=f.get(f.activeId);return item?.kind==="mech"&&f.drive?{id:item.id,gear:item.gear,cargo:item.mechCargo,pose:f.drive,firstPerson:!thirdPerson}:null;},
 get surfaceDriving(){return model.surfaceActive||model.fleet.surfaceActive;},
 get monitorRide(){return monitorRide;},
 monitorDepart(target){
  const v=getVoyage(),i=v?.interior;
  if(!i||v.seated||!v.isGrounded()||model.fleet.drive)return false;
  if(!model.drive&&!model.mount())return false;
  const p=model.drive;
  model.enableMonitorTwoSeats();thirdPerson=true;halt();
  p.engine=true;reverse.checked=false;
  Object.assign(i,{buggyMounted:true,buggyQuickDrive:true,x:p.x,z:p.z,deck:"lower",buggyHeading:p.yaw,buggyLookYaw:0,yaw:p.yaw,pitch:0,buggyEyeY:p.y+1.35});
  monitorRide={outbound:true,target:{...target},manual:false,returning:false,arrived:false};
  return true;
 },
 monitorTwoSeats(on=true){model.monitorTwoSeats=!!on;},
 monitorStartRide(point,target,{returning=false}={}){
  const ctx=getSurfaceContext();if(!ctx?.canDrive||!model.complete||model.fleet.drive||getVoyage()?.active)return false;
  const y=surfaceHeight(ctx.controller,point.x,point.z);if(!Number.isFinite(y))return false;
  model.position="parking";model.enableMonitorTwoSeats();thirdPerson=true;halt();
  const p={...drivePose("parking",model.spec),x:point.x,z:point.z,y,yaw:Math.atan2(target.x-point.x,-(target.z-point.z)),engine:true};
  model.drive=p;model.surfaceActive=true;model.surfacePose=surfacePoseSnapshot(p,ctx.controller,ctx.bodyId);
  monitorRide={target:{...target},returning,manual:returning,arrived:false};ctx.placePlayer(p,p,0);return true;
 },
 monitorEndRide(){if(!monitorRide?.arrived||!model.surfaceActive)return false;exitQuick();if(model.surfaceActive)return false;monitorRide=null;return true;},
 monitorCancelRide(){monitorRide=null;},
 monitorReturnReady(){const p=model.drive,r=monitorRide;if(!r?.manual||!p)return false;const ctx=getSurfaceContext(),frame=ctx?.site&&shipFrame(ctx.controller,ctx.site),local=frame&&surfaceToShipPose(p,frame,()=>0);return !!local&&Math.abs(local.x)<.85&&Math.abs(Math.atan2(Math.sin(local.yaw),Math.cos(local.yaw)))<.30&&monitorReturnAligned(p,r.target);},
 monitorAutoReturn(){if(!this.monitorReturnReady())return false;monitorRide.manual=false;halt();return true;},
 monitorPortPose(x,z,yaw,y=12,wheelAngle=0){return {...drivePose("parking",model.spec),x,z,y,yaw,wheelAngle};},
 monitorPortParts(p){return model.sampleVisualParts(p);},
 get chaseCamera(){
  if(!thirdPerson)return null;
  if(model.drive)return {pose:model.drive,kind:"sample",online:!!model.online,twoSeats:!!model.monitorTwoSeats};
  const fleet=model.fleet;
  const kind=fleet.get(fleet.activeId)?.kind;
  return fleet.drive&&(fleetUI.quickActive||kind==="buggy")?{pose:fleet.drive,kind:kind==="buggy"?"purchased":kind}:null;
 },
 surfaceRenderPose(){return model.fleet.surfaceActive?model.fleet.drive:surfaceRenderPose();},
 surfaceParts(){const ctx=getSurfaceContext();if(!ctx)return [];const result=[],sample=surfaceRenderPose();if(sample)result.push(...model.sampleVisualParts(sample));for(const v of model.fleet.vehicles){const p=model.fleet.surfacePosition(v,ctx);if(p)result.push(...vehicleVisual(v,p));}return result;},
 get surfaceLook(){return model.fleet.surfaceActive?fleetUI.surfaceLook:{yaw:surfaceLookYaw,pitch:surfaceLookPitch};},
 turnSurface(dx,dy){if(model.fleet.surfaceActive)return fleetUI.turnSurface(dx,dy);if(!model.surfaceActive)return false;surfaceLookYaw=wrapAngle(surfaceLookYaw+dx*.006);surfaceLookPitch=Math.max(-.78,Math.min(.78,surfaceLookPitch-dy*.004));return true;},
 saveSurface(){if(model.fleet.surfaceActive){fleetUI.saveSurface();return;}if(model.surfaceActive){const ctx=getSurfaceContext();if(ctx&&model.drive){model.surfacePose=surfacePoseSnapshot(model.drive,ctx.controller,ctx.bodyId);save();}}},
 parkSurface(){if(model.fleet.surfaceActive){fleetUI.parkSurface();return;}if(!model.surfaceActive)return;try{this.saveSurface();}catch{log("車両位置の保存に失敗しました");}model.surfaceActive=false;model.drive=null;halt();},
 // Called by the ship renderer. No camera switch or pointer capture is needed for maintenance.
 updateMechTargets(...args){fleetUI.updateMechTargets(...args);},
 updateSpatial(project){
  handlingUI.updateSpatial(project);engineUI.updateSpatial(project);carouselUI.updateSpatial(project);refreshWallHatch(project);targets=[];craneTargets=[];craneProject=project;if(!project){serviceInView=true;if(!model.handling.transit)model.handling.preview=null;return;}
  const p=model.parkedLocation,points=[[p.x,.75,p.z],[p.x,.25,p.z-.8],[p.x,.25,p.z+.8]];
  const buggyParts=model.buggyVisuals().filter(q=>model.parts[q.id]&&!(q.id==="engine"&&model.engineService.loaded));
  if(model.position==="service")for(const part of buggyParts)if(part.detached)points.push([part.x,part.y+part.h*.5,part.z]);
  serviceInView=points.some(point=>{const q=project(point);return q&&q.u>=-.12&&q.u<=1.12&&q.v>=-.12&&q.v<=1.12;});
  const i=getVoyage()?.interior,h=model.handling,canCrane=enabled()&&!model.drive&&!model.removalMotion&&!h.hook&&!h.cargo&&!h.transit&&!h.stopped&&i&&Math.hypot(i.x-h.x,i.z-h.z)<6.5;
  if(canCrane){
   // Head or hook can own a swipe, even while the camera is looking up.
   const real=h.preview??h;
   for(const y of [2.53,h.y]){const q=project([real.x,y,real.z]);if(q?.onScreen)targets.push({...q,id:"crane-head",kind:"crane",radius:25,headY:y});}
   const candidates=[...(model.position==="service"?buggyParts:[]),...model.floor.parts,{id:"engine-stand",...ENGINE_STAND,w:.44,h:.36,d:.44}];
   craneTargets=candidates.map(q=>({id:q.id,x:q.x,z:q.z,y:q.y+(q.axis==="x"?0:q.h*.5),headY:2.53}));
  }
  if(!serviceOpen||!serviceNear()||!serviceInView||model.position!=="service"||model.removalMotion)return;
  for(const part of buggyParts){
   const center=project([part.x,part.y+(part.axis==="x"?0:part.h*.5),part.z]);
   if(center?.onScreen)targets.push({...center,id:part.id,kind:"part",radius:Math.min(52,Math.max(17,Math.max(part.w,part.d)*160/center.depth))});
   if(!part.detached)for(const bolt of fastenerMeshes(part,model.parts[part.id].fasteners,ids.indexOf(part.id),model.parts[part.id].fastenerTypes).filter(b=>b.installed)){
    const [nx,ny,nz]=bolt.normal,q=project([bolt.x+nx*.012,bolt.y+ny*.012,bolt.z+nz*.012]);if(q?.onScreen)targets.push({...q,id:part.id,kind:"bolt",slot:bolt.boltIndex});
   }
  }
 },
 // The canvas gesture owner calls this only for a visible service target.
 beginMaintenanceGesture(x,y,rect){
  if(factoryUI.running)return null;
  const engineGesture=engineUI.beginGesture(x,y,rect);if(engineGesture)return engineGesture;
  if(model.removalMotion||model.drive||!enabled())return null;
  const picked=pickMaintenanceTarget(targets,rect,x,y);if(!picked)return null;
  if(picked.kind==="crane"){
   const h=model.handling,project=craneProject,origin={x:h.x,z:h.z,y:picked.headY},destinations=craneTargets.slice();
   const cancel=()=>{h.preview=null;};
   const destination=(dx,dy,final=false)=>{
    const snapped=final?snapCraneTarget(project,destinations,rect,x+dx,y+dy):null,point=snapped??craneDragPoint(project,origin,dx,dy,rect);
    return point?craneHeadPosition(point.x,point.z):null;
   };
   return {move(dx,dy){if(enabled()&&!model.removalMotion&&!h.hook&&!h.cargo&&!h.stopped)h.preview=destination(dx,dy);else cancel();},cancel,
    finish(dx,dy){const p=destination(dx,dy,true);cancel();if(Math.hypot(dx,dy)<12||!enabled()||model.removalMotion||h.hook||h.cargo||h.stopped||!p)return;
     const before=h.snapshot();if(h.moveHead(p.x,p.z)){try{save();}catch{h.moveHead(before.x,before.z);log("クレーン位置の保存に失敗しました");}updateService();}
    }};
  }
  if(!serviceOpen||!serviceNear()||!serviceInView||model.position!=="service")return null;
  setPart(picked.id);selectedBolt=picked.kind==="bolt"?picked.slot:null;refreshScrew(true);updateService();
  return {finish:(dx,dy)=>{
   if(Math.hypot(dx,dy)<24||!serviceOpen||!serviceNear()||!serviceInView||model.removalMotion)return;
   if(picked.kind==="bolt")serviceCommand("loosen",()=>model.bolt(picked.id,-1,picked.slot));
   else if(model.parts[picked.id].detached)log("部品は棚に収納済みです。取付コマンドで戻せます");
   else if(model.parts[picked.id].bolts)log("残っているネジをすべて外してください");
   else if(model.hasBoltMotion(picked.id))log("ネジの回転が止まるまで待ってください");
   else serviceCommand("detach",()=>removePart(picked.id));
  }};
 },
 get maintenanceBolt(){if(engineUI.visible)return engineUI.selectedBolt;return !this.maintenanceSelection||selectedBolt===null?null:partSelect.value+":bolt:"+selectedBolt;},
 get maintenanceSelection(){if(engineUI.visible)return engineUI.selected;return serviceOpen&&serviceNear()&&serviceInView&&model.position==="service"?partSelect.value:null;},
 update(dt=0){
 const v=getVoyage(),i=v?.interior;placeStarterVehicles(dt);refreshWallHatch(craneProject);marketUI.update();carouselUI.update();
 if(i)i.airlockGateOccupied=()=>[model.surfaceActive?null:model.drive,model.fleet.surfaceActive?null:model.fleet.drive,...model.fleet.vehicles.filter(v=>v.hangarPose).map(v=>({...v.hangarPose,spec:v.spec}))].filter(Boolean).some(p=>{const zs=footprint(p).map(q=>q[1]);return Math.min(...zs)<INNER_HATCH_Z+.25&&Math.max(...zs)>INNER_HATCH_Z-.25;});
 if(i)i.vehicleBlocked=(x,z)=>{
  const obstacles=[...model.fleet.obstacles(null),...(!model.surfacePose?[{...model.parkedLocation,spec:driveSpec(model.spec)}]:[])];
  return collides({x,z,yaw:0,spec:{halfWidth:.27,halfLength:.27}},obstacles);
 };
 const vehicle=model.drive??model.fleet.drive;
 if(!parking){
  if(!vehicle||model.surfaceActive||model.fleet.surfaceActive||vehicle.z<SHIP_STERN-.2)manualEntry=false;
  if(!vehicle?.space&&!manualEntry&&autoEntryReady(model,v)){
   parking=beginParking(model,v,true);
   if(parking){halt();fleetUI.stopInputs();}
   else{manualEntry=true;log("自動入庫を保留しました。作業装置と回転範囲を確認してください");}
  }
 }
 auto.hidden=!parking&&(!vehicle||vehicle.space||model.surfaceActive||model.fleet.surfaceActive||vehicle.z<SHIP_STERN-.2||!v?.hatchOpen);
 panel.inert=hud.inert=!!parking;
 fleetUI.setParking(!!parking);
 auto.disabled=parking?model.carousel.moving:!entryReady(model,v);
 if(!parking&&vehicle&&Math.cos(vehicle.yaw)<0)auto.hidden=true;
 if(!parking)auto.textContent=auto.disabled?"中央で船内を向いて停止":"自動駐車・駐機";
 if(parking){
  const result=advanceParking(parking,model,v,dt,getGround,save,onHatch,true);
  auto.textContent=result+(model.carousel.moving?"":" · 中止");
  if(parking.owner.drive===parking.p&&result.endsWith("中")){
   const p=parking.p;
   Object.assign(i,{x:p.x,z:p.z,yaw:p.yaw,buggyHeading:p.yaw,buggyEyeY:p.y+(p.spec.eyeHeight??1.35)});
   return;
  }
  if(result==="駐機完了"&&parking.p.spec?.mech){
   parking=null;manualEntry=false;fleetUI.driveAction("park");return;
  }
  if(result==="駐機完了"){
   if(parking.owner===model)closeDrive(i);else fleetUI.finishParking(i);
   const spot=parking.owner===model&&model.monitorTwoSeats?monitorDismountSpot(model.parkedLocation,(x,z)=>i.canOccupy(x,z,{deck:"lower",ignoreCrew:true})):null;
    Object.assign(i,{...(spot??{x:1.55,z:SHIP_STERN-1.2}),deck:"lower",yaw:0,pitch:0});
  }
  manualEntry=result!=="駐機完了";parking=null;log(result);
 }
 const rotationBlocked=!!v?.active&&!v.seated&&i?.deck==="lower"&&Math.hypot(i.x-model.turntable.x,i.z-model.turntable.z)<model.turntable.radius+.25;
 if(!model.fleet.npcId)model.carousel.tick(dt,!!v?.active&&!v.seated&&i?.deck==="lower"&&!model.canIndex(i));model.tickTurntable(dt,rotationBlocked);model.tickRemoval(dt);model.handling.tick(dt);engineUI.update(dt);
 fleetUI.update(dt);floorUI.update();handlingUI.update();factoryUI.update();panel.hidden=drivingQuick()||!enabled()&&!model.fleet.drive;if(panel.hidden)panel.open=false;else if(panel.open){refreshPlate();refreshDrive();refreshScrew();}
 const driving=drivingQuick(),near=surfaceNear()||enabled()&&nearBuggy(i),maintenance=!driving&&near&&!model.turntableMotion&&serviceOpen&&serviceInView;
 if(serviceAdvanced&&!maintenance){serviceAdvanced=false;panel.open=false;}
 if(serviceOpen&&near&&!serviceAdvanced){panel.open=false;panel.hidden=true;}
 hud.hidden=fleetUI.approachVisible||engineUI.visible||!driving&&(!!model.fleet.drive||!near);quick("approach").hidden=driving||maintenance||(serviceOpen&&!serviceInView);quick("driving").hidden=!driving;quick("maintenance").hidden=!maintenance;syncCameraButton(quick("view"));
 quick("mount").disabled=!model.complete||model.position!=="parking"||(!surfaceNear()&&!v?.isGrounded?.())||!!model.turntableMotion;quick("service").hidden=!!model.surfacePose;quick("service").disabled=!!model.turntableMotion;quick("hatch").hidden=false;
 quick("turn-status").hidden=!model.turntableMotion;quick("turn-status").textContent=model.turntableMotion?(rotationBlocked?"回転床から離れてください":"回転床：出口方向へ旋回中"):"";
 if(maintenance)updateService();
 const item=model.fleet.get(model.fleet.activeId);
 if(fleetUI.mechAccess||item?.kind==="mech"&&model.fleet.drive?.bootRemaining>0)hud.hidden=true;
 quick("engine").disabled=item?.kind==="mech"&&(!!model.fleet.drive?.space||model.fleet.drive?.bootRemaining>0);
 hud.querySelector(".buggy-pedals").hidden=item?.kind==="mech";
 quick("arm").hidden=!fleetUI.quickActive||item?.kind!=="excavator";
 if(fleetUI.quickActive){
  const p=model.fleet.drive;
  quick("arm").textContent=fleetUI.armOpen?"作業を閉じる":"作業装置";
  quick("engine").textContent=item?.kind==="mech"?(p.engine?"機体 ON":"機体 OFF"):(p.engine?"エンジン ON":"エンジン OFF");
  quick("hatch").hidden=!!p.space;
  quick("hatch").textContent=v?.hatchOpen?"ハッチ閉":"ハッチ開";
  quick("speed").textContent=(item?.kind==="mech"?Math.round(Math.abs(p.speed)*3.6)+" km/h ｜ 推力 "+Math.round(p.charge??200)+"/200":speedLabel(p,model.fleet.surfaceActive))+(equipmentExtended(item)?" ｜ 走行姿勢に戻してください":"");
  quick("exit").disabled=!!p.space||p.bootRemaining>0||Math.abs(p.speed)>.1||(p.lift??0)>.05;
  quick("exit").textContent="降りる";
  return;
 }
 if(!model.drive)return;
 if(model.surfaceActive){
  const ctx=getSurfaceContext();
  if(!ctx||ctx.bodyId!==model.surfacePose?.bodyId){model.drive=null;model.surfaceActive=false;halt();return;}
  if(!ctx.canDrive){this.parkSurface();return;}
  const controller=ctx.controller,frame=shipFrame(controller,ctx.site),ground=(x,z)=>surfaceHeight(controller,x,z);
  const previous=model.drive,input=monitorDriveInput(model.drive,monitorRide,readPedals(model.drive,ctx.steer??0,!ctx.canDrive));
  if(monitorRide&&!monitorRide.returning&&Math.hypot(previous.x-monitorRide.target.x,previous.z-monitorRide.target.z)<.8&&Math.abs(previous.speed)<.15){monitorRide.arrived=true;previous.speed=0;input.throttle=0;input.brake=1;}
  let remain=Math.min(.16,Math.max(0,dt));while(remain>1e-6){
   const step=Math.min(.025,remain);model.drive=stepSurfaceDrive(model.drive,input,step,{ground,blocked:(a,b)=>surfaceHullBlocked(b,frame)||ctx.blocked?.(a,b)});remain-=step;
  }
  const p=model.drive;model.surfacePose=surfacePoseSnapshot(p,controller,ctx.bodyId);
  // Cross the same ramp seam in either direction. No separate load screen or
  // teleport, and no new vehicle instance is created at the transition.
  if(frame&&ctx.site?.hatchOpen&&approachingRamp(p,previous,frame,true)){
   const local=surfaceToShipPose(p,frame,getGround);
   if(local){if(monitorRide?.returning){if(Math.abs(local.x)>1||Math.abs(Math.atan2(Math.sin(local.yaw),Math.cos(local.yaw)))>.35||local.speed<0){ctx.placePlayer(p,p,surfaceLookYaw);return;}local.speed=Math.min(local.speed,2.4);}
     const old=model.surfacePose;model.surfacePose=null;model.surfaceActive=false;model.drive=local;
    if(onSurfaceReturn(local,surfaceLookYaw,surfaceLookPitch)){monitorRide=null;try{save();}catch{log("車両位置の保存に失敗しました");}return;}
    model.surfacePose=old;model.surfaceActive=true;model.drive=p;
   }
  }
  ctx.placePlayer(p,p,surfaceLookYaw);surfaceSaveElapsed+=dt;
  if(surfaceSaveElapsed>=5){surfaceSaveElapsed=0;try{save();}catch{log("車両位置の自動保存に失敗しました");}}
  quick("engine").textContent=p.engine?"エンジン ON":"エンジン OFF";
  quick("speed").textContent=speedLabel(p,true);
  quick("exit").disabled=!!monitorRide||Math.abs(p.speed)>.1;quick("exit").textContent="降りる";return;
 }
 if(!v?.active||!i||!v.isGrounded?.()){model.drive=null;if(i){i.buggyMounted=false;delete i.buggyQuickDrive;delete i.buggyEyeY;delete i.buggyHeading;delete i.buggyLookYaw;}controls.hidden=true;hud.hidden=true;halt();return;}
 let pedals=readPedals(model.drive,getSteer());
 if(monitorRide?.outbound){
  const p=model.drive;
  pedals=departurePedals(v,p);
 }
 model.tick(pedals,dt,{hatch:v.hatchOpen,innerHatch:v.airlock?.inner!==false,ground:getGround});
 if(canExitRamp(model.drive)&&-Math.cos(model.drive.yaw)*model.drive.speed>0){
  const ctx=getSurfaceContext(),frame=ctx&&shipFrame(ctx.controller,ctx.site);
  const p=frame&&shipToSurfacePose(model.drive,frame,(x,z)=>surfaceHeight(ctx.controller,x,z));
  if(p){const old=model.drive;model.drive=p;model.surfaceActive=true;model.surfacePose=surfacePoseSnapshot(p,ctx.controller,ctx.bodyId);surfaceLookYaw=-(i.buggyLookYaw??0);surfaceLookPitch=i.pitch??0;
   if(onSurfaceExit(p,surfaceLookYaw,surfaceLookPitch)){try{save();}catch{log("車両位置の保存に失敗しました");}return;}
   model.drive=old;model.surfaceActive=false;model.surfacePose=null;
  }
 }
 quick("engine").textContent=model.drive.engine?"エンジン ON":"エンジン OFF";quick("hatch").textContent=v.hatchOpen?"ハッチ閉":"ハッチ開";
 quick("speed").textContent=speedLabel(model.drive,false);
 quick("exit").disabled=!!monitorRide?.outbound||Math.abs(model.drive.speed)>.1;quick("exit").textContent=model.onTurntable?"回転床で降車":model.nearTurntable?"回転床中央へ":"降りる";
 const p=model.drive;i.buggyMounted=true;i.buggyQuickDrive=true;i.deck="lower";i.x=p.x;i.z=p.z;i.buggyHeading=p.yaw;i.yaw=wrapAngle(p.yaw+(i.buggyLookYaw??0));i.buggyEyeY=p.y+1.35;
 readout.textContent=" "+(p.engine?"ON":"OFF")+" ｜"+(Math.abs(p.speed)*3.6).toFixed(1)+" km/h ｜"+Math.round(p.rpm)+" rpm ｜減速比 "+p.spec.ratio.toFixed(2)+":1";
 }};
}

