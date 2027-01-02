import {CREW_ACTS,actingSpec} from "./avatar-acting.mjs?v=acting19";
import {bridgeFloorOffset} from "./bridge-layout.mjs?v=20270101-forward";
import {crewSeatYaw} from "./ship-seat-alignment.mjs?v=20261231-bridge-decisions";

export const CREW_GESTURES = Object.freeze({
 salute:CREW_ACTS.salute,handshake:CREW_ACTS.handshake,
 formalBow:CREW_ACTS.formalBow,nod:CREW_ACTS.nod,wave:CREW_ACTS.wave,
 thumbsUp:{label:"グッドサイン",seconds:2.0},
 doubleThumbs:{label:"両手グッド",seconds:2.15},
 hug:{label:"ハグ",seconds:2.85,distance:1.45,gap:.54},
 handhold:{label:"手をつなぐ",seconds:2.6,distance:1.75,gap:.78},
 kiss:{label:"短いキス",seconds:2.4,distance:1.75,gap:.43}
});

// Only reciprocal gestures belong to the two-person action menu.
const crewMove=key=>Object.hasOwn(CREW_GESTURES,key)?CREW_GESTURES[key]:Object.hasOwn(CREW_ACTS,key)?CREW_ACTS[key]:null;
export function crewGestureVisible(action,unlocked=false){return Object.hasOwn(CREW_GESTURES,action)&&(unlocked||!["hug","kiss","handhold"].includes(action));}

export const CREW_REACH = 2.6;
export const CREW_GREET_RADIUS = 2.35;
const WATCH_RADIUS = 2.95;
const REARM_RADIUS = 3.55;
const REARM_SECONDS = 5;
// Keep a short upright pause before and after the actual salute.
const SALUTE_PREPARE=.35, SALUTE_SETTLE=.2;
const greetingDuration=(action,stand)=>crewMove(action).seconds+(stand?SALUTE_PREPARE+SALUTE_SETTLE:0);
const saluteClock=(time,stand)=>stand?time-SALUTE_PREPARE:time;

/** Stand clear of the cushion and armrests, preferring the front of the chair. */
export function saluteStandPoint(interior,member){
 const yaw=crewSeatYaw(member),c=Math.cos(yaw),s=Math.sin(yaw);
 for(const [side,front] of [[0,.86],[.85,.5],[-.85,.5],[.94,0],[-.94,0]]){
  const p={x:member.x+c*side+s*front,z:member.z-s*side+c*front};
  if(!interior.canOccupy(p.x,p.z,{ignoreCrew:true,deck:"upper"})||!interior.canReachCrew(p))continue;
  if(interior.distance(p)<.72||interior.crew.some(other=>other!==member&&Math.hypot(other.x-p.x,other.z-p.z)<.68))continue;
  return p;
 }
 return null;
}
function showStandingSalute(actor,stand,time,viewer){
 if(stand){actor.x=stand.x;actor.z=stand.z;actor.yaw=face(stand,viewer);actor.seated=false;}
 const t=saluteClock(time,stand),active=t>=0&&t<CREW_GESTURES.salute.seconds;
 actor.motion=active?"salute":"idle";actor.time=active?t:null;
}

export function smoothStep(value) {
 const t = Math.min(1,Math.max(0,value));
 return t*t*(3-2*t);
}

export function crewPhase(time, start, end) {
 return smoothStep((time-start)/(end-start));
}

function face(from,to) {
 return Math.atan2(to.x-from.x,to.z-from.z);
}

// A watch salute is only a pose. Never mark its performer as unavailable
// to CrewDuties, displace a seated officer, or interrupt a two-handed task.
function available(interior,m){
 if(m.moving||m.returning||m.monitorGuide||m.training||m.securityManaged||m.cabinOrder||
    interior.routine?.pair?.includes(m.id)||interior.bridge?.reports?.has(m.id))return false;
 if(m.seated)return !m.duty||Boolean(m.bridgeRole&&
  ["navigator","engine","fire","bridge-standby"].includes(m.duty));
 return !m.duty||m.duty==="guard";
}
function onWatch(member,voyage){
 return member.fixedDuty||member.duty||member.seatLocked||member.id.startsWith("security")||
  member.seated&&member.bridgeRole&&(voyage&&!voyage.isCrewTest||!["navigator","companion"].includes(member.id));
}

export class ShipCrewGreetings {
 constructor(crew) {
  this.crew = crew;
  this.nearby = new Map();
  this.watchSalutes = new Map();
  this.formal = null;
  this.pair = null;
  this.playerYaw = null;
  this.playerMoving = false;
  this.lastPosition = null;
 }

 advance(interior, dt, isReady=()=>true, context={}) {
  interior.advanceCrew?.(dt,context);
  if(this.lastPosition){
   const {x,z}=this.lastPosition;
   this.playerMoving=Math.hypot(interior.x-x,interior.z-z)>.001;
   if(this.playerMoving)this.playerYaw=face(this.lastPosition,interior);
  }
  this.lastPosition={x:interior.x,z:interior.z};
  for(const [id,state] of this.nearby){
   state.cooldown=Math.max(0,state.cooldown-dt);
   if(interior.distance(state.member)>REARM_RADIUS||!interior.canReachCrew(state.member))state.left=true;
   if(state.left&&state.cooldown===0)this.nearby.delete(id);
  }
  const v=context.voyage;
  this.onAlert=Boolean(interior.buggyMounted||interior.cabinActivity||context.conquest||interior.bridge?.alert||
    context.combat?.visible?.size||v?.departurePending||v?.carrierDocking?.visitor||
    ["launch","ascent","vtol","entry","touchdown"].includes(context.status??v?.status));
  if(this.onAlert&&actingSpec(this.pair?.action))this.pair=null;
  if(interior.seated||interior.mode==="cockpit"){
   this.formal=null;
   this.pair=null;
   this.watchSalutes.clear();
   return;
  }
  if(this.pair){
   this.pair.time+=dt;
   if(this.pair.time>=greetingDuration(this.pair.action,this.pair.stand)||
    (this.pair.action==="salute"&&Boolean(this.pair.stand)!==Boolean(this.pair.member.seated)))this.pair=null;
  }
  if(this.pair||this.onAlert){
   this.formal=null;
   this.watchSalutes.clear();
   return;
  }
  if(this.formal){
   this.formal.time+=dt;
   if(this.formal.time>=greetingDuration("salute",this.formal.stand)||interior.distance(this.formal.member)>REARM_RADIUS||
    !interior.canReachCrew(this.formal.member)||!available(interior,this.formal.member)||
    (Boolean(this.formal.stand)!==Boolean(this.formal.member.seated)))
    this.formal=null;
  }
  for(const [id,s] of this.watchSalutes){
   s.time+=dt;
   if(s.time>=CREW_GESTURES.salute.seconds||!available(interior,s.member)||
      this.nearby.get(id)?.left||s.seated!==s.member.seated)this.watchSalutes.delete(id);
  }
  // A group notices the captain in order of proximity, a few frames apart.
  let delay=0;
  for(const member of interior.nearCrew(WATCH_RADIUS)){
   if(this.nearby.has(member.id)||!available(interior,member)||!isReady(member))continue;
   if(onWatch(member,v)){
    // An officer facing the console only notices a front or side approach.
    if(member.seated&&Math.cos(face(member,interior)-member.yaw)<Math.cos(105*Math.PI/180))continue;
    this.watchSalutes.set(member.id,{member,time:-delay,seated:member.seated});
    delay+=.12;
   }else{
    if(this.formal||interior.distance(member)>CREW_GREET_RADIUS)continue;
    const stand=member.seated?saluteStandPoint(interior,member):null;
    if(member.seated&&!stand)continue;
    this.formal={member,time:0,stand};
   }
   this.nearby.set(member.id,{member,cooldown:REARM_SECONDS,left:false});
  }
 }

 start(interior, id, action) {
  const move=crewMove(action);
  const member=this.crew.find(actor=>actor.id===id);
  if(!move||!member)return {ok:false,message:"乗員またはモーションを確認できません"};
  if(interior.seated||interior.mode!=="interior")
   return {ok:false,message:"操縦席から立って乗員に近づいてください"};
  if(this.pair)return {ok:false,message:"モーションの終了を待ってください"};
  if(actingSpec(action)&&(this.onAlert||interior.cabinActivity||interior.buggyMounted||
    interior.bridge?.alert||member.training||member.moving||member.returning||
    interior.bridge?.reports?.has(id)))return {ok:false,message:"乗員の移動や作業が終わってからお試しください"};
  const distance = interior.distance(member);
  if(!interior.canReachCrew(member))return {ok:false,message:"通路を回って"+member.name+"に近づいてください"};
  if(distance>(move.distance??CREW_REACH))
   return {ok:false,message:member.name+"に"+(move.distance?"もう少し":"")+"近づいてください"};
  const origin={x:interior.x,z:interior.z};
  const dx=(member.x-origin.x)/Math.max(.001,distance),dz=(member.z-origin.z)/Math.max(.001,distance);
  const step=move.gap?Math.max(0,(distance-move.gap)/2):0;
  // The pair closes evenly from both sides. Use the same cabin obstacles as walking.
  const position=(start,sign)=>({x:start.x+sign*dx*step,z:start.z+sign*dz*step});
  if(step>0){
   const a=position(origin,1),b=position(member,-1);
   if(interior.deck==="upper"&&bridgeFloorOffset(a.z)!==bridgeFloorOffset(b.z))return {ok:false,message:"同じ段に移動してから交流してください"};
   if(!interior.canOccupy(a.x,a.z,{ignoreCrew:true})||!interior.canOccupy(b.x,b.z,{ignoreCrew:true}))
    return {ok:false,message:"通路の広い側で乗員に近づいてください"};
  }
  const stand=action==="salute"&&member.seated?saluteStandPoint(interior,member):null;
  if(action==="salute"&&member.seated&&!stand)return {ok:false,message:"乗員が立てるように座席の前を空けてください"};
  this.formal=null;
  this.watchSalutes.clear();
  this.nearby.set(id,{member,cooldown:REARM_SECONDS,left:false});
  this.playerYaw=face(origin,member);
  this.pair={member,action,time:0,origin,pad:{x:dx*step,z:dz*step},stand};
  return {ok:true,message:member.name+"と"+move.label};
 }

 // Keep the original seat reservation and saved duty position during the temporary greeting.
 standingPosition(member){
  if(!member.seated)return null;
  return this.pair?.member===member?this.pair.stand??null:this.formal?.member===member?this.formal.stand??null:null;
 }

 actors(interior) {
  const pair=this.pair;
  const player={id:"player",x:interior.x,z:interior.z,yaw:this.pair?this.playerYaw:(Math.PI-interior.yaw),
   motion:interior.seated?"Seated":this.playerMoving?"walk":"idle",time:null};
  const crew=this.crew.map(member=>({
   id:member.id,x:member.x,z:member.z,deck:member.deck,suitOn:member.suitOn,
   yaw:member.monitorGuide?member.yaw:interior.routine?.phase==="talk"&&interior.routine.pair.includes(member.id)?
    face(member,this.crew.find(c=>c.id!==member.id&&interior.routine.pair.includes(c.id))):
    member.duty?member.yaw:interior.distance(member)<3.4?face(member,interior):member.yaw,
   seated:member.seated&&(pair?.member!==member||Boolean(actingSpec(pair.action)&&!pair.stand&&!crewMove(pair.action).gap)),
   training:member.training,
   motion:this.formal?.member===member?"salute":member.moving?"walk":member.training?.motion|| (member.duty?"crew_"+member.duty:member.seated?"Seated":"idle"),
   talking:interior.routine?.phase==="talk"&&interior.routine.pair.includes(member.id),
   speaking:interior.routine?.speech?.speakerId===member.id,
   time:this.formal?.member===member?this.formal.time:member.training?.time??(member.duty&&!member.moving?member.dutyTime:null)
  }));
  for(const actor of crew){
   const s=this.watchSalutes.get(actor.id);
   if(!s||s.time<0)continue;
   if(s.seated)actor.yaw=s.member.yaw;
   else if(s.member.duty){
    const turn=crewPhase(s.time,0,.4)*(1-crewPhase(s.time,1.92,CREW_GESTURES.salute.seconds));
    const yaw=s.member.yaw,delta=face(s.member,interior)-yaw;
    actor.yaw=yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*turn;
   }
   actor.motion="salute";
   actor.time=s.time;
  }
  if(this.formal){
   const formal=this.formal,actor=crew.find(a=>a.id===formal.member.id);
   if(actor)showStandingSalute(actor,this.standingPosition(formal.member),formal.time,interior);
  }
  if(!pair)return [player,...crew];
  const mate=crew.find(actor=>actor.id===pair.member.id);
  const {action,time,pad,origin}=pair;
  if(action==="salute"){
   const stand=this.standingPosition(pair.member);
   showStandingSalute(mate,stand,time,player);
   showStandingSalute(player,null,time-(stand?SALUTE_PREPARE:0),mate);
   player.yaw=face(player,mate);mate.yaw=face(mate,player);
   return [player,...crew];
  }
  // Only greetings are reciprocated. Expressions belong to the selected crew member.
  // Seated crew keep their chair transform and animate above the cushion.
  if(actingSpec(action)&&!crewMove(action).gap){
   if(!mate.seated)mate.yaw=face(pair.member,origin);
   mate.motion=action;mate.time=time;
   if(Object.hasOwn(CREW_GESTURES,action)){
    player.motion=action;player.time=time;
   }
   return [player,...crew];
  }
  const contact=CREW_GESTURES[action].gap;
  const blend=contact?crewPhase(time,0,.45)*(1-crewPhase(time,2.1,CREW_GESTURES[action].seconds)):0;
  for(const [actor,sign] of [[player,1],[mate,-1]]){
   actor.x+=sign*pad.x*blend;
   actor.z+=sign*pad.z*blend;
   actor.yaw=sign===1?face(origin,pair.member):face(pair.member,origin);
   actor.motion=action;
   actor.time=time;
  }
  if(action==="handshake"||action==="handhold"){
   const grip=[(player.x+mate.x)/2,
    action==="handshake"?1.11+.037*Math.sin((time-.8)*16)*crewPhase(time,.58,.83)*(1-crewPhase(time,1.65,1.95)):.91,
    (player.z+mate.z)/2];
   player.grip=mate.grip=grip;
  }
  return [player,...crew];
 }
}
