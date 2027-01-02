import {actingSpec} from "./avatar-acting.mjs?v=acting19";
import {BRIDGE_SEAT_Z,BRIDGE_ACCESS_Z,BRIDGE_CREW_Z,BRIDGE_CREW_X,BRIDGE_STAFF} from "./bridge-layout.mjs?v=20270101-forward";
import {BridgeDecisions} from "./bridge-decisions.mjs?v=nav5";
import {ENGINE_ROOM,GENERATOR,RESERVE_BANK,ENGINE_PANEL,ENGINE_CREW,engineWallBlocked} from "./ship-engine-room.mjs";
import {CABIN_USES,cabinUseAvailable,cabinPose,applyCabinLife,CREW_CABINS,crewCabinAt,crewCabinsBlocked,cabinRoute} from "./ship-cabin-life.mjs?v=20261228-life";
import {normalizeCabin,cabinBlocked,cabinContains,cabinFootprint} from "./ship-personal-cabin.mjs?v=20261228-life";
import {ARMORY_SHELVES} from "./ship-armory-layout.mjs?v=20261224-access";
import {ShipSecurity,isSecurity} from "./ship-security.mjs?v=20261231-deck-training";
import {UPPER_BULKHEADS,upperDoorHalfWidth,ROOF_INNER_Z,ROOF_OUTER_Z,ROOF_RAMP,ROOF_MIN_Z,roofFixtureBlocked,FIRE_CONTROL,INNER_HATCH_Z} from "./ship-deck-operations.mjs?v=20261231-m01-utility";
import {deckHeight,deckTransition,restoredDeck,DECK_RAMP,CAROUSEL_CONSOLE,SERVICE_BAY,PARKING,SHIP_STERN,EXIT_RAMP,BUGGY_PARTS_RACK,ENGINE_SERVICE_BENCH} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {SHIP_WIDTH,SHIP_WALK_LIMIT,LIVING_FURNITURE,footprint} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {CREW_REACH,ShipCrewGreetings} from "./ship-crew-greetings.mjs?v=acting19";
import {ShipCrewSocial} from "./ship-crew-social.mjs?v=20270101-bridge-five";
import {CrewDuties} from "./crew-duty.mjs?v=20270101-bridge-five";
import {ShipCrewAutonomy} from "./ship-crew-autonomy.mjs?v=20261231-power-room";

/** Local ship coordinates: forward -Z; lower floor Y=0. */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const valid=v=>Number.isFinite(v);
export const PILOT_SEAT_Z=BRIDGE_SEAT_Z;
export const PILOT_ACCESS_Z=BRIDGE_ACCESS_Z;
export const SHIP_CREW=Object.freeze([
 ...BRIDGE_STAFF,
 ...ENGINE_CREW,
 {id:"security",name:"保安員1",role:"左舷前部機銃・与圧室",x:-3.5,z:14.1,yaw:Math.PI/2,seated:false},
 {id:"security-2",name:"保安員2",role:"右舷前部機銃",x:3.5,z:14.7,yaw:-Math.PI/2,seated:false},
 {id:"security-3",name:"保安員3",role:"M01 1号機・採掘／荷役・保安",x:-2.1,z:15.65,yaw:Math.PI/2,seated:false},
 {id:"security-4",name:"保安員4",role:"M01 2号機・採掘／荷役・保安",x:2.1,z:15.3,yaw:-Math.PI/2,seated:false}
]);
export const SHIP_STATIONS=Object.freeze([
 {id:"helm",name:"操縦席",x:0,z:PILOT_ACCESS_Z,radius:2.3},
 {id:"navigation",name:"航法コンソール",x:-BRIDGE_CREW_X,z:BRIDGE_CREW_Z,radius:1.8},
 {id:"cargo",name:"船倉マニフェスト",x:-1.8,z:13.55,radius:2.9},
 {id:"engine",name:"発電機制御盤",...ENGINE_PANEL,deck:"lower",radius:2.6},
 {id:"engine-door",name:"機関室 扉",x:0,z:ENGINE_ROOM.wallZ,deck:"lower",radius:2},
 {id:"hatch",name:"船尾ハッチ",x:0,z:SHIP_STERN-1,radius:3.0}
]);
import {MODELING_BENCH,ASSEMBLY_BENCH} from "./ship-modeling-bench.mjs?v=20261222-walk-clearance";
import {MACHINES} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {HOTPLATE} from "./wax-hotplate.mjs?v=20261221-center-lock";
import {WORKPIECE_SHELF} from "./workshop-cell.mjs?v=20261222-walk-clearance";
const upperBlockers=[
 ...UPPER_BULKHEADS.flatMap(z=>[-1,1].map(side=>({x1:side<0?-SHIP_WIDTH/2:upperDoorHalfWidth(z),x2:side<0?-upperDoorHalfWidth(z):SHIP_WIDTH/2,z1:z-.13,z2:z+.13}))),
];
const lowerBlockers=[
 ...[GENERATOR,RESERVE_BANK,ENGINE_PANEL].map(footprint),
 footprint(BUGGY_PARTS_RACK),footprint(ENGINE_SERVICE_BENCH),footprint(CAROUSEL_CONSOLE),
 {x1:WORKPIECE_SHELF.x-WORKPIECE_SHELF.width/2,x2:WORKPIECE_SHELF.x+WORKPIECE_SHELF.width/2,z1:WORKPIECE_SHELF.z-WORKPIECE_SHELF.depth/2,z2:WORKPIECE_SHELF.z+WORKPIECE_SHELF.depth/2},
 ...Object.values(MACHINES).map(m=>({x1:m.x-m.width/2,x2:m.x+m.width/2,z1:m.z-m.depth/2,z2:m.z+m.depth/2})),
 ...[MODELING_BENCH,ASSEMBLY_BENCH,HOTPLATE].map(b=>({x1:b.x-b.width/2,x2:b.x+b.width/2,z1:b.z-b.depth/2,z2:b.z+b.depth/2})),
];
upperBlockers.push(
 ...ARMORY_SHELVES.map(footprint),
 ...[-1,1].map(side=>({x1:side*4.35-.6,x2:side*4.35+.6,z1:-12.43,z2:-11.81})), // weapon racks and ammunition shelving, separate clear aisle
 {x1:-1.0,x2:1.0,z1:PILOT_SEAT_Z-.65,z2:PILOT_SEAT_Z+.8}, // captain chair
 {x1:4.8,x2:6.1,z1:-11.25,z2:-9.6}
);
export class ShipInterior{
 constructor(data={}){
  this.x=valid(data.x)?clamp(data.x,-SHIP_WALK_LIMIT,SHIP_WALK_LIMIT):0;
  this.z=valid(data.z)?clamp(data.z,-12.4,EXIT_RAMP.end):-8.2;
  this.yaw=valid(data.yaw)?data.yaw:0;
  this.pitch=valid(data.pitch)?clamp(data.pitch,-.8,.8):0;
  this.mode=["interior","cockpit"].includes(data.mode)?data.mode:"interior";
  this.lastCrewId=typeof data.lastCrewId==="string"?data.lastCrewId:null;
  this.seated=Boolean(data.seated);this.deck=restoredDeck(data);
  this.personalCabin=normalizeCabin(data.personalCabin);this.cabinActivity=null;
  // Migrate saved stair occupants from the former centre/aft and older starboard ramps.
  if(this.deck==="ramp"&&data.layoutVersion!==5&&(data.layoutVersion===4||!(Math.abs(this.x-DECK_RAMP.x)<=DECK_RAMP.halfWidth&&this.z>=DECK_RAMP.start&&this.z<=DECK_RAMP.end))){
   const progress=data.layoutVersion===4?clamp((this.z-5.1)/3.4,0,1):data.layoutVersion===3?clamp((this.z+3.35)/3.5,0,1):Math.abs(this.x-4.5)<=1.3?clamp((this.z-5.1)/13.9,0,1):clamp((this.z-9.95)/2.6,0,1);
   this.x=DECK_RAMP.x;this.z=DECK_RAMP.descentStart+progress*(DECK_RAMP.end-DECK_RAMP.descentStart);
  }
  this.hatchPassable=Boolean(data.hatchPassable);this.orbitalExterior=Boolean(data.orbitalExterior);this.innerHatchOpen=data.innerHatchOpen!==false;
  this.suitOn=Boolean(data.suitOn);this.roofInnerOpen=data.roofInnerOpen!==false;this.roofOuterOpen=Boolean(data.roofOuterOpen);this.roofMounts=data.roofMounts;
  this.engineRoomDoorOpen=Boolean(data.engineRoomDoorOpen);
  this.crew=SHIP_CREW.map(c=>{
    if(c.fixedDuty)return {...c,moving:false,following:false,returning:false,seatLocked:false,suitOn:false,securityManaged:false,seated:data.crew?.find?.(v=>v?.id===c.id)?.seated===true};
    const prior=Array.isArray(data.crew)?data.crew.find(v=>v?.id===c.id):null;
    const migrate=prior?.seated&&((data.bridgeLayout!==1&&["navigator","companion"].includes(c.id))||![2,3,4,5].includes(data.layoutVersion));
    const x=!migrate&&valid(prior?.x)?clamp(prior.x,-SHIP_WALK_LIMIT,SHIP_WALK_LIMIT):c.x;
    const oldArmoryHome=c.id==="security"?{x:-3.5,z:14.7}:c.id==="security-3"?{x:-2.1,z:15.3}:null;
    const moveHome=oldArmoryHome&&prior&&!prior.securityManaged&&!prior.following&&(!prior.deck||prior.deck==="upper")&&Math.hypot(prior.x-oldArmoryHome.x,prior.z-oldArmoryHome.z)<.30;
    const z=moveHome?c.z:!migrate&&valid(prior?.z)?clamp(prior.z,-12.4,SHIP_STERN-.3):c.z;
    return {...c,x,z,deck:isSecurity(c.id)&&["upper","roof","roof-ramp"].includes(prior?.deck)?prior.deck:"upper",suitOn:isSecurity(c.id)&&Boolean(prior?.suitOn),securityManaged:isSecurity(c.id)&&Boolean(prior?.securityManaged),yaw:!migrate&&valid(prior?.yaw)?prior.yaw:c.yaw,
     following:Boolean(prior?.following),
     seated:prior?.seated===undefined?Boolean(c.seated)&&!prior?.following:Boolean(prior.seated),
     returning:Boolean(prior?.returning),seatLocked:Boolean(prior?.seatLocked),
     routineTarget:valid(prior?.routineTarget?.x)&&valid(prior?.routineTarget?.z)?
      {x:clamp(prior.routineTarget.x,-SHIP_WALK_LIMIT,SHIP_WALK_LIMIT),z:clamp(prior.routineTarget.z,-12.4,SHIP_STERN-.3)}:null,
     moving:false};
   });
   this.bridge=new BridgeDecisions(data.bridge);
   if(this.seated){this.x=0;this.z=PILOT_SEAT_Z;this.deck="upper";}
   this.social=new ShipCrewSocial(data.social);
   this.routine=new ShipCrewAutonomy(data.routine);
   this.duties=new CrewDuties(data.duties);this.security=new ShipSecurity(data.security);
   this.greetings=new ShipCrewGreetings(this.crew);
  if(this.deck==="upper"&&this.z>DECK_RAMP.start&&this.z<DECK_RAMP.openingEnd&&Math.abs(this.x-DECK_RAMP.x)<DECK_RAMP.halfWidth+.27)this.x=DECK_RAMP.x-DECK_RAMP.halfWidth-.29;
  if(this.deck==="lower"&&this.z>INNER_HATCH_Z+.28)this.x=clamp(this.x,-EXIT_RAMP.halfWidth+.27,EXIT_RAMP.halfWidth-.27);
  if(this.deck==="lower"&&this.z>DECK_RAMP.start&&this.z<DECK_RAMP.end&&Math.abs(this.x)<DECK_RAMP.halfWidth+.27){this.x=DECK_RAMP.x;this.z=DECK_RAMP.end+.08;}
  if(!this.seated&&!this.canOccupy(this.x,this.z,{ignoreCrew:true})){this.x=0;this.z=-8.2;this.deck="upper";}
 }
 get floorY(){return deckHeight(this.deck,this.z,this.hatchPassable,this.rampEndY);}
 canOccupy(x,z,{ignoreCrew=false,deck=this.deck}={}){
  if(!valid(x)||!valid(z)||Math.abs(x)>SHIP_WALK_LIMIT||z< -12.75||z>EXIT_RAMP.end)return false;
  if(z>SHIP_STERN-.3&&(deck!=="lower"||!this.hatchPassable||this.orbitalExterior&&!this.suitOn||Math.abs(x)>EXIT_RAMP.halfWidth-.27||this.orbitalExterior&&z>EXIT_RAMP.end-.27))return false;
  if(deck==="roof"){
   if(!this.suitOn||z<ROOF_MIN_Z+.27||z>SHIP_STERN-.27)return false;
   if(z>ROOF_RAMP.start&&z<ROOF_RAMP.end&&Math.abs(x)<ROOF_RAMP.halfWidth+.27)return false;
   return !roofFixtureBlocked(this,x,z)&&(ignoreCrew||!this.crew.some(m=>m.deck==="roof"&&Math.hypot(m.x-x,m.z-z)<.48));
  }
  if(deck==="roof-ramp")return this.suitOn&&Math.abs(x)<=ROOF_RAMP.halfWidth-.27&&z>=ROOF_RAMP.start&&z<=ROOF_RAMP.end&&
   (z>ROOF_OUTER_Z+.28||this.roofOuterOpen);
  if(deck==="upper"){
   if(z>ROOF_OUTER_Z+.02)return false;
   if(Math.abs(z-ROOF_INNER_Z)<.28&&(!this.roofInnerOpen||Math.abs(x)>ROOF_RAMP.halfWidth-.27))return false;
   if(Math.abs(z-ROOF_OUTER_Z)<.28&&(!this.roofOuterOpen||!this.suitOn||Math.abs(x)>ROOF_RAMP.halfWidth-.27))return false;
   if(z>ROOF_INNER_Z+.28&&Math.abs(x)>ROOF_RAMP.halfWidth-.27)return false;
  }
  if(deck==="lower"&&z>INNER_HATCH_Z+.28&&Math.abs(x)>EXIT_RAMP.halfWidth-.27)return false;
  if(deck==="lower"&&Math.abs(z-INNER_HATCH_Z)<.28&&(!this.innerHatchOpen||Math.abs(x)>EXIT_RAMP.halfWidth-.27))return false;
  if(deck==="ramp")return Math.abs(x-DECK_RAMP.x)<=DECK_RAMP.halfWidth-.27&&z>=DECK_RAMP.start&&z<=DECK_RAMP.end;
  if(deck==="upper"&&z>DECK_RAMP.start&&z<DECK_RAMP.openingEnd&&Math.abs(x-DECK_RAMP.x)<DECK_RAMP.halfWidth+.27)return false;
  if(deck==="lower"&&z>DECK_RAMP.descentStart&&z<DECK_RAMP.end&&Math.abs(x-DECK_RAMP.x)<DECK_RAMP.halfWidth+.27)return false;
  if(deck==="upper"&&!ignoreCrew&&this.crew.some(c=>{
   if(c.deck!=="upper"||c.monitorGuide)return false;
   const stand=this.greetings?.standingPosition(c);
   return Math.hypot(x-c.x,z-c.z)<.48||Boolean(stand&&Math.hypot(x-stand.x,z-stand.z)<.48);
  }))return false;
  if(deck==="lower"&&(engineWallBlocked(x,z,this.engineRoomDoorOpen)||this.vehicleBlocked?.(x,z)))return false;
  if(deck==="lower"&&!ignoreCrew&&this.crew.some(c=>c.deck==="lower"&&!c.monitorGuide&&Math.hypot(x-c.x,z-c.z)<.48))return false;
  const r=.27;
  if(deck==="upper"&&(cabinBlocked(this.personalCabin,x,z,r)||crewCabinsBlocked(x,z,r)))return false;
  return !(deck==="upper"?upperBlockers:lowerBlockers).some(b=>x+r>b.x1&&x-r<b.x2&&z+r>b.z1&&z-r<b.z2);
 }
 walk(forward=0,sideways=0,dt=1){
  if(this.buggyMounted||this.seated||this.greetings.pair||!valid(forward)||!valid(sideways)||!valid(dt)||dt<=0)return false;
  const magnitude=Math.hypot(forward,sideways);
  if(magnitude===0)return false;
  this.cabinActivity=null;
  const speed=2.6*Math.min(dt,.16)/Math.max(1,magnitude);
  // Player forward points toward -Z at yaw=0.
  const dx=(Math.sin(this.yaw)*forward+Math.cos(this.yaw)*sideways)*speed;
  const dz=(-Math.cos(this.yaw)*forward+Math.sin(this.yaw)*sideways)*speed;
  let moved=false;
  const move=(x,z)=>{const deck=deckTransition(this.deck,this.x,this.z,x,z);if(deck&&this.canOccupy(x,z,{deck})){this.x=x;this.z=z;this.deck=deck;moved=true;}};
  move(this.x+dx,this.z);move(this.x,this.deck==="lower"&&this.hatchPassable?Math.min(EXIT_RAMP.end,this.z+dz):this.z+dz);
  return moved;
 }
 turn(dx,dy=0){
  if(!valid(dx)||!valid(dy))return;
  if(this.buggyMounted){this.buggyLookYaw=clamp((this.buggyLookYaw??0)+dx,-Math.PI,Math.PI);this.yaw=(this.buggyHeading??this.yaw)+this.buggyLookYaw;this.pitch=clamp(this.pitch+dy,-.78,.78);return;}
  this.yaw=((this.yaw+dx+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  this.pitch=clamp(this.pitch+dy,-.78,.78);
 }
 distance(point){return Math.hypot(this.x-point.x,this.z-point.z);}
 get nearHatch(){return this.deck==="lower"&&Math.hypot(this.x,this.z-(SHIP_STERN-1.45))<2.0;}
 get nearHelm(){return this.deck==="upper"&&Math.min(Math.hypot(this.x,this.z-PILOT_ACCESS_Z),Math.hypot(this.x,this.z-PILOT_SEAT_Z))<=2.3;}
 sit(){
  if(this.buggyMounted||this.seated||this.cabinActivity)return {ok:false,message:"先に家具から立ち上がってください"};
  if(this.greetings.pair)return {ok:false,message:"乗員とのモーションが終わってから着席してください"};
  if(!this.nearHelm)return {ok:false,message:"操縦席の前後か横まで近づいてください"};
  this.seated=true;this.deck="upper";this.x=0;this.z=PILOT_SEAT_Z;this.yaw=0;this.pitch=0;this.mode="interior";
  return {ok:true,message:"🪑 操縦席に着席しました。航行操作が使用できます"};
 }
 stand(){
  if(!this.seated)return {ok:false,message:"操縦席に座っていません"};
  this.seated=false;this.deck="upper";this.x=0;this.z=PILOT_ACCESS_Z;this.mode="interior";
  return {ok:true,message:"🚶 操縦席から立ち上がりました"};
 }
 canReachCrew(crew){
  if(crew.securityManaged)return false;
  if(this.deck==="lower"&&crew.deck==="lower"){
   if((this.z-ENGINE_ROOM.wallZ)*(crew.z-ENGINE_ROOM.wallZ)>=0)return true;
   const x=this.x+(crew.x-this.x)*(ENGINE_ROOM.wallZ-this.z)/(crew.z-this.z);
   return this.engineRoomDoorOpen&&Math.abs(x)<ENGINE_ROOM.doorHalf-.27;
  }
  if(this.deck!=="upper"||crew.deck&&crew.deck!=="upper")return false;
  const room=crewCabinAt(this.x,this.z),other=crewCabinAt(crew.x,crew.z);
  if(room!==other||(cabinContains(this.x,this.z)!==cabinContains(crew.x,crew.z)))return false;
  return UPPER_BULKHEADS.every(wall=>{
   if((this.z-wall)*(crew.z-wall)>=0)return true;
   const x=this.x+(crew.x-this.x)*(wall-this.z)/(crew.z-this.z);
   return Math.abs(x)<upperDoorHalfWidth(wall)-.27;
  });
 }
 canTalkToCrew(c){return !!c&&this.canReachCrew(c)&&(this.distance(c)<=CREW_REACH||this.seated&&c.bridgeRole&&c.seated);}
 nearCrew(radius=CREW_REACH){
  return this.crew.filter(c=>this.distance(c)<=radius&&this.canReachCrew(c))
   .sort((a,b)=>this.distance(a)-this.distance(b));
 }
 nearStations(radius=2.8){return SHIP_STATIONS.filter(c=>c.id==="helm"?this.nearHelm:c.id==="hatch"?this.deck==="lower"&&this.distance(c)<=Math.min(radius,c.radius):this.deck===(c.deck||"upper")&&this.distance(c)<=Math.min(radius,c.radius)).sort((a,b)=>this.distance(a)-this.distance(b));}
 toggleEngineRoomDoor(){
  if(this.deck!=="lower"||Math.hypot(this.x,this.z-ENGINE_ROOM.wallZ)>2)return {ok:false,message:"機関室の扉に近づいてください"};
  if(this.engineRoomDoorOpen&&Math.abs(this.z-ENGINE_ROOM.wallZ)<.45)return {ok:false,message:"扉の通路から離れてください"};
  this.engineRoomDoorOpen=!this.engineRoomDoorOpen;return {ok:true,message:"機関室の扉 "+(this.engineRoomDoorOpen?"開":"閉")};
 }
 talk(id,voyage){
  const crew=this.crew.find(c=>c.id===id);
  if(!crew)return {ok:false,message:"乗員が見つかりません"};
  if(!this.canTalkToCrew(crew))return {ok:false,message:crew.name+"には近づいてから話しかけてください"};
  this.lastCrewId=crew.id;
  if(voyage?.active&&!voyage.isCrewTest&&id==="navigator")this.bridge.request("navigation");
  const status=voyage?.status;
  const responses={
   navigator:status==="orbit"?"目的天体の周回軌道に入りました。操縦席から着陸できます。":
    status==="preflight"?"航路を確認しました。操縦席から離陸できます。":
    "目的地への航路は順調です。進路がずれたら自動航行を使ってください。",
    "engineer-machining":"加工品は加工機で製作します。",
   "engineer-maintenance":"車両と部品の整備中です。",
   "security-engine":"機関室を警備中です。",
   engineer:voyage?.powerPlant?.failed?voyage.powerPlant.statusText():voyage?.fuel<18?"推進剤が少なくなっています。操縦盤の「整備・補給」から予備燃料や救援補給を利用できます。":
    "推進系は正常です。燃料は現在"+Math.round(voyage?.fuel??100)+"%。船倉の積荷も確認してください。",
   helmsman: voyage?.autopilot?"自動航行で進路を維持しています。":"手動操舵に対応します。",
   "bridge-engineer":voyage?.powerPlant?.failed?voyage.powerPlant.statusText():"推進剤残量 "+Math.round(voyage?.fuel??100)+"%。機関監視中です。",
   communications:"艦長、艦内外の通信を担当します。通信指示をお待ちしています。",
   companion:"火器管制システムを監視しています。操縦室から自動防衛を操作できます。",
   security:"上部甲板へ出る前に宇宙服と与圧室のインターロックを確認してください。"
  };
  const message=responses[crew.id]||responses.security;
  this.bridge.report(id,message,6);
  return {ok:true,name:crew.name,message};
 }

 // Context-sensitive furniture interaction; real gameplay state is committed by UI.
 cabinOptions(){
  if(!cabinContains(this.x,this.z)||this.deck!=="upper")return [];
  return this.personalCabin.items.flatMap(f=>(CABIN_USES[f.kind]||[]).filter(a=>cabinUseAvailable(this,f,a,cabinFootprint)).map(action=>({id:f.id,kind:f.kind,action})));
 }
 cabinAction(id,action,key){
  if(action==="stand"){this.cabinActivity=null;return {ok:true,message:"立ち上がりました"};}
  const f=this.personalCabin.items.find(item=>item.id===id);
  if(this.cabinActivity||!cabinContains(this.x,this.z)||!cabinUseAvailable(this,f,action,cabinFootprint))return {ok:false,message:"家具の近くで操作してください"};
  if(action==="outfit"||action==="weapon")return {ok:true,message:"装備を選択しました"};
  const result=applyCabinLife(this.personalCabin.life,action,key);
  if(!result.ok)return result;
  this.personalCabin={...this.personalCabin,life:result.life};
  const pose=cabinPose(f,action,this);
  if(pose)this.cabinActivity={id,action,pose,elapsed:0,duration:action==="sit"||action==="sleep"?Infinity:4};
  return result;
 }
 // Private visits never override duty, security management or a relationship gate.
 cabinCrewOrder(id,kind){
  const m=this.crew.find(c=>c.id===id),room=CREW_CABINS.find(r=>r.id===id);
  if(!m||!room||m.securityManaged||m.deck!=="upper"||this.deck!=="upper")return {ok:false,message:"乗員は現在利用できません"};
  if(kind!=="return"&&(m.duty||this.distance(m)>3||!this.canReachCrew(m)))return {ok:false,message:"勤務外の乗員に近づいてください"};
  if(kind==="invite"&&!["friend","bestFriend","lover","family"].includes(this.social.status(id)?.id))return {ok:false,message:"友人以上の信頼関係が必要です"};
  let goal=room.stand;
  if(kind==="invite"){
   // Choose a free spot near the lounge, not a furniture footprint.
   goal=[{x:-7.6,z:-1.1},{x:-6.8,z:.35},{x:-7.5,z:2.7},{x:-4.15,z:-2.7},{x:-8,z:-2}].find(p=>this.canOccupy(p.x,p.z,{ignoreCrew:false,deck:"upper"})&&this.distance(p)>.65);
   if(!goal)return {ok:false,message:"自室に空きスペースがありません"};
  }else if(kind==="return"){
   const home=SHIP_CREW.find(c=>c.id===id);goal={x:home.x,z:home.z};
   // Seated stations may be blocked. Approach from a neighbouring walkable point.
   if(!this.canOccupy(goal.x,goal.z,{ignoreCrew:true,deck:"upper"}))goal=[{x:home.x,z:home.z+.7},{x:home.x-.7,z:home.z},{x:home.x+.7,z:home.z}].find(p=>this.canOccupy(p.x,p.z,{ignoreCrew:true,deck:"upper"}));
  }else if(kind!=="room")return {ok:false,message:"不明な指示です"};
  if(!goal)return {ok:false,message:"目的地に通路がありません"};
  const route=cabinRoute(m,goal,(x,z)=>this.canOccupy(x,z,{ignoreCrew:true,deck:"upper"}));
  if(!route)return {ok:false,message:"目的地まで移動できません"};
  this.routine.endIfParticipant?.(this,id);
  Object.assign(m,{following:false,returning:false,seated:false,seatLocked:false,routineTarget:null,cabinOrder:{kind,goal,route,wait:0}});
  return {ok:true,message:m.name+(kind==="invite"?"が自室へ向かいます":kind==="room"?"が個室へ向かいます":"が持ち場へ戻ります")};
 }
 advanceCabinCrew(m,dt,context){
  const order=m.cabinOrder;if(!order)return false;
  if(m.securityManaged){m.cabinOrder=null;return false;}
  if(order.kind!=="return"&&(["ascent","vtol","touchdown","entry"].includes(context.status)||context.conquest)){
   m.cabinOrder=null;
   if(this.cabinCrewOrder(m.id,"return").ok)return true;
   m.returning=true;return false;
  }
  m.moving=false;
  if(!order.route.length){
   if(order.kind==="return"){m.cabinOrder=null;m.returning=true;}
   return true;
  }
  const next=order.route[0],d=Math.hypot(next.x-m.x,next.z-m.z);
  if(d<.07){order.route.shift();return true;}
  const step=Math.min(d,dt*1.9,.17),x=m.x+(next.x-m.x)*step/d,z=m.z+(next.z-m.z)*step/d;
  const clear=this.crew.every(other=>other===m||other.deck!=="upper"||Math.hypot(other.x-x,other.z-z)>.51)&&Math.hypot(this.x-x,this.z-z)>.55;
  if(clear&&this.canOccupy(x,z,{ignoreCrew:true,deck:"upper"})){m.yaw=Math.atan2(x-m.x,z-m.z);m.x=x;m.z=z;m.moving=true;order.wait=0;}
  else if((order.wait+=dt)>5){order.wait=0;const route=cabinRoute(m,order.goal,(x,z)=>this.canOccupy(x,z,{ignoreCrew:true,deck:"upper"})&&Math.hypot(x-this.x,z-this.z)>.55&&this.crew.every(c=>c===m||c.deck!=="upper"||Math.hypot(c.x-x,c.z-z)>.51));if(route)order.route=route;}
  return true;
 }
 /** Move followers on the real walkable deck, with a central passage at each bulkhead. */
 advanceCrew(dt,context={}){
  this.social.advance(dt);
  if(!valid(dt)||dt<=0)return;
  if(this.cabinActivity&&((this.cabinActivity.elapsed+=Math.min(.16,dt))>=this.cabinActivity.duration||["ascent","vtol","touchdown","entry"].includes(context.status)))this.cabinActivity=null;
  this.bridge.advance(Math.min(.16,dt),context);
  const departure=context.voyage?.departurePending||context.status==="ascent";
  if(!departure){
   this.duties.prepare(this,dt,context,SHIP_CREW);
   this.routine.advance(this,dt,context);
  }
  for(const [i,member] of this.crew.entries()){
   if(member.reaction&&(member.reaction.time+=dt)>=actingSpec(member.reaction.motion).seconds)delete member.reaction;
   if(member.monitorGuide)continue;
   if(member.securityManaged||member.deck!=="upper"){member.cabinOrder=null;continue;}
   if(this.advanceCabinCrew(member,Math.min(.16,dt),context))continue;
   member.moving=false;
   if((!member.following&&!member.returning&&!member.routineTarget)||member.seated)continue;
   const home=SHIP_CREW.find(c=>c.id===member.id);
   let target=member.returning?{x:home.x,z:home.z}:
    member.routineTarget??{x:this.x+(i-1)*.65,z:this.z+1.25};
   if(this.deck!=="upper"&&member.following)continue;
   const crossing=UPPER_BULKHEADS.find(w=>(member.z-w)*(target.z-w)<0);
   if(crossing!==undefined)target={x:crossing===7.6?(member.x<0?-1.5:1.5):0,z:crossing+(member.z<crossing ? .45 : -.45)};
   const r=DECK_RAMP,side=member.x<0?-1:1,lane=side*1.5;
   // The stair occupies the centreline, use a level lane beside its opening.
   if(Math.max(member.z,target.z)>r.start&&Math.min(member.z,target.z)<r.openingEnd){
    if(member.z<r.start-.22&&target.z>r.start&&Math.abs(member.x-lane)>.12)target={x:lane,z:Math.min(member.z,r.start-.34)};
    else if(member.z>r.openingEnd+.22&&target.z<r.openingEnd&&Math.abs(member.x-lane)>.12)target={x:lane,z:Math.max(member.z,r.openingEnd+.34)};
    else if(member.z>=r.start-.34&&member.z<=r.openingEnd+.34)target={x:lane,z:target.z};
   }
   const distance=Math.hypot(target.x-member.x,target.z-member.z);
   const maxStep=Math.min(.16,dt)*1.9;
   if(member.returning&&Math.hypot(member.x-home.x,member.z-home.z)<=maxStep){
    member.x=home.x;member.z=home.z;member.returning=false;member.seated=Boolean(home.seated);member.yaw=home.yaw;
    continue;
   }
   if(distance<.00001||!member.returning&&distance<.35&&target===member.routineTarget)continue;
   const step=Math.min(distance,maxStep);
   const dx=(target.x-member.x)/distance*step,dz=(target.z-member.z)/distance*step;
   const nextX=member.x+dx,nextZ=member.z+dz;
   const clearCrew=(x,z)=>this.crew.every(other=>{
    if(other===member||other.deck!=="upper")return true;
    const stand=this.greetings?.standingPosition(other);
    return Math.hypot(x-other.x,z-other.z)>.59&&(!stand||Math.hypot(x-stand.x,z-stand.z)>.59);
   });
   if(this.canOccupy(nextX,nextZ,{ignoreCrew:true,deck:"upper"})&&clearCrew(nextX,nextZ)&&Math.hypot(nextX-this.x,nextZ-this.z)>.60){
    member.x=nextX;member.z=nextZ;member.moving=true;member.yaw=Math.atan2(dx,dz);
   }else{
    if(this.canOccupy(nextX,member.z,{ignoreCrew:true,deck:"upper"})&&clearCrew(nextX,member.z)&&Math.hypot(nextX-this.x,member.z-this.z)>.60){member.x=nextX;member.moving=true;}
    if(this.canOccupy(member.x,nextZ,{ignoreCrew:true,deck:"upper"})&&clearCrew(member.x,nextZ)&&Math.hypot(member.x-this.x,nextZ-this.z)>.60){member.z=nextZ;member.moving=true;}
   }
  }
 }
 setFollowing(id){
  const member=this.crew.find(m=>m.id===id);
  if(!member)return {ok:false,message:"乗員が見つかりません"};
  if(member.fixedDuty)return {ok:false,message:"担当任務中です"};
  if(!member.following&&(this.seated||this.distance(member)>CREW_REACH||!this.canReachCrew(member)))
   return {ok:false,message:member.name+"の近くで追従を頼んでください"};
  member.cabinOrder=null;member.following=!member.following;
  if(member.following){member.seated=false;member.seatLocked=false;this.routine.endIfParticipant?.(this,member.id);}
  member.returning=false;member.routineTarget=null;
  return {ok:true,message:member.name+(member.following?"が席を立ってついてきます":"はここで待機します"),following:member.following};
 }
 setCrewSeated(id,seated){
  const member=this.crew.find(c=>c.id===id);
  if(!member)return {ok:false,message:"乗員が見つかりません"};
  if(member.fixedDuty)return {ok:false,message:"担当任務中です"};
  if(isSecurity(member.id)&&seated)return {ok:false,message:"保安員は立哨中です"};
  if(this.seated||this.distance(member)>CREW_REACH||!this.canReachCrew(member))
   return {ok:false,message:"乗員の近くで着席を指示してください"};
  member.cabinOrder=null;
  if(!seated){
   this.routine.endIfParticipant?.(this,id);
   member.seated=false;member.returning=false;member.seatLocked=false;
   member.routineTarget=null;
   return {ok:true,message:member.name+"が席を立ちました"};
  }
  const home=SHIP_CREW.find(c=>c.id===id);
  member.following=false;member.seatLocked=true;
  member.routineTarget=null;this.routine.endIfParticipant?.(this,id);
  if(Math.hypot(member.x-home.x,member.z-home.z)>.42){
   member.seated=false;member.returning=true;
   return {ok:true,message:member.name+"が持ち場へ戻って着席します"};
  }
  member.x=home.x;member.z=home.z;member.yaw=home.yaw;
  member.seated=true;member.returning=false;
  return {ok:true,message:member.name+"が持ち場の席に座りました"};
 }
 socialAction(id,action,options={}){
  const member=this.crew.find(m=>m.id===id);
  if(!member)return {ok:false,message:"乗員が見つかりません"};
  if(this.seated||this.distance(member)>CREW_REACH||!this.canReachCrew(member))
   return {ok:false,message:member.name+"に近づいてください"};
  this.lastCrewId=id;
  const result=this.social.interact(id,action,options);
  if(result.ok&&["gift","talk","chat"].includes(action)){
   member.reaction={motion:action==="gift"?"joy":action==="chat"?"delight":"grin",time:0};
  }
  return result;
 }
 deepenRelationship(id,kind){
  const member=this.crew.find(m=>m.id===id);
  if(!member||this.seated||this.distance(member)>CREW_REACH||!this.canReachCrew(member))
   return {ok:false,message:"乗員に近づいてください"};
  return this.social.deepen(id,kind);
 }
 snapshot(){const evac=!!this.mechEVA;return {schemaVersion:2,layoutVersion:5,bridgeLayout:1,bridge:this.bridge.snapshot(),deck:evac?"lower":this.deck,x:evac?0:this.x,z:evac?(INNER_HATCH_Z+SHIP_STERN)/2:this.z,yaw:evac?0:this.yaw,pitch:evac?0:this.pitch,mode:this.mode,
   engineRoomDoorOpen:this.engineRoomDoorOpen,lastCrewId:this.lastCrewId,personalCabin:normalizeCabin(this.personalCabin),seated:this.seated,suitOn:this.suitOn,hatchPassable:this.hatchPassable,orbitalExterior:this.orbitalExterior,innerHatchOpen:this.innerHatchOpen,roofInnerOpen:this.roofInnerOpen,roofOuterOpen:this.roofOuterOpen,
   crew:this.crew.map(c=>({id:c.id,x:c.x,z:c.z,yaw:c.yaw,deck:c.deck,suitOn:c.suitOn,securityManaged:c.securityManaged,following:c.following,seated:c.seated,returning:c.returning,seatLocked:c.seatLocked,
    routineTarget:c.routineTarget?{...c.routineTarget}:null})),social:this.social.snapshot(),routine:this.routine.snapshot(),duties:this.duties.snapshot(),security:this.security.snapshot()};}
 static fromSnapshot(data){return new ShipInterior([1,2].includes(data?.schemaVersion)?data:{});}
}

