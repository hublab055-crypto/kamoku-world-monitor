import {DECK_TRAINING_POINTS,trainingPartner,deckTrainingPose} from "./deck-training.mjs";
import {ROOF_INNER_Z,ROOF_OUTER_Z,ROOF_RAMP,MACHINEGUN_IDS,roofFixtureBlocked} from "./ship-deck-operations.mjs?v=20261229-mech-return";
// NPC game roles and assigned stations, separate from the captain and officer.
export const SECURITY_IDS=Object.freeze(["security","security-2","security-3","security-4"]);
export const isSecurity=id=>SECURITY_IDS.includes(id);
export const securityMount=id=>MACHINEGUN_IDS[SECURITY_IDS.indexOf(id)];
const center=(ROOF_INNER_Z+ROOF_OUTER_Z)/2,approach=ROOF_INNER_Z-.65,exit=ROOF_RAMP.end+.32;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const doorNear=i=>i.deck==="roof-ramp"||i.deck==="upper"&&i.z>ROOF_INNER_Z-.72&&Math.abs(i.x)<1.15||i.deck==="roof"&&i.z>ROOF_RAMP.end-.55&&Math.abs(i.x)<1.15;
const point=(x,z)=>({x,z});
const stageFor=(m,going)=>m.deck==="roof"?(going?"out-lane":"in-lane"):m.deck==="roof-ramp"?(going?"out-ramp":"in-ramp"):m.z>ROOF_INNER_Z+.3?(going?"out-depress":"in-press"):going?"out-align":"in-home";
const safeDeck=m=>m.deck==="upper"&&m.z<ROOF_INNER_Z-.3;
export class ShipSecurity{
 constructor(saved={}){
  this.mode=["auto","deploy","recall"].includes(saved?.mode)?saved.mode:"auto";
  this.activeId=SECURITY_IDS.includes(saved?.activeId)?saved.activeId:null;
  this.phase=typeof saved?.phase==="string"?saved.phase:null;this.status="待機";this.stationed=new Set();this.trainingClock=0;
 }
 snapshot(){return {mode:this.mode,activeId:this.activeId,phase:this.phase};}
 request(mode){if(["auto","deploy","recall"].includes(mode))this.mode=mode;}
 outside(i){return i.crew.some(m=>isSecurity(m.id)&&!safeDeck(m));}
 // Only actual suited, arrived actors can operate an assigned gun.
 occupied(v,mounts){
  const set=new Set();
  for(const m of v.interior.crew.filter(m=>isSecurity(m.id)&&m.deck==="roof"&&m.suitOn&&!m.moving&&!m.training)){
   const mount=mounts.find(a=>a.id===securityMount(m.id));
   if(mount&&Math.hypot(m.x-mount.x,m.z-(mount.z+1.35))<.5)set.add(mount.id);
  }
  return set;
 }
 advance(dt,v,combat,homes,{alert=false,training=false}={}){
  const i=v?.interior;
  if(!i||!v.isGrounded?.()||!v.roofAccessAllowed?.()||v.carrierDocking||!(dt>0))return;
  const members=i.crew.filter(m=>isSecurity(m.id)),mounts=combat?.turrets||v.turrets||[];
  const drilling=training&&!alert&&this.mode==="auto";
  const wanted=this.mode==="deploy"||this.mode==="auto"&&(alert||drilling);
  const destination=m=>drilling?DECK_TRAINING_POINTS[m.id]:(()=>{const mount=mounts.find(a=>a.id===securityMount(m.id));return mount?point(mount.x,mount.z+1.35):null;})();
  this.trainingClock=drilling?this.trainingClock+Math.min(dt,.12):0;
  for(const m of members)m.training=null;
  const busy=m=>m.following||i.greetings?.pair?.member===m||i.greetings?.formal?.member===m||m.id==="security"&&!!i.duties?.airlock;
  this.stationed=this.occupied(v,mounts);
  const active=members.find(m=>m.id===this.activeId);
  if(!active){
   const next=members.find(m=>!safeDeck(m)&&m.deck!=="roof")||
    (wanted?(members.find(m=>m.deck==="roof"&&destination(m)&&dist(m,destination(m))>.10)||members.find(m=>safeDeck(m)&&!busy(m)&&m.z>=13.8)):members.find(m=>!safeDeck(m)));
   if(next){
    this.activeId=next.id;this.phase=stageFor(next,wanted);next.securityManaged=true;next.seated=false;next.returning=false;next.routineTarget=null;
   }
  }
  for(const m of members){
   const mount=mounts.find(a=>a.id===securityMount(m.id));
   if(m.deck==="roof"&&mount){
    m.securityManaged=true;m.duty="security";m.dutyTime=(m.dutyTime||0)+dt;
    const pad=destination(m),mate=members.find(o=>o.id===trainingPartner(m.id));
    if(drilling&&pad&&dist(m,pad)<.10&&m.id!==this.activeId&&mate?.deck==="roof"&&mate.id!==this.activeId&&dist(mate,DECK_TRAINING_POINTS[mate.id])<.10){
     m.training=deckTrainingPose(m.id,this.trainingClock);m.yaw=m.training.yaw;m.moving=false;m.securityStatus=m.training.label;
    }else if(drilling&&pad&&dist(m,pad)<.10&&m.id!==this.activeId){m.moving=false;m.securityStatus="訓練相手を待機";}
    else if(!drilling&&this.stationed.has(mount.id)){const gun=combat?.deckOps?.turrets?.[mount.id];if(gun)m.yaw=gun.yaw+Math.PI;m.moving=false;m.securityStatus="機銃配置";}
   }else if(m.id!==this.activeId&&safeDeck(m)){
    m.securityManaged=false;m.securityStatus=wanted?"警戒待機":"艦内待機";
    if(wanted&&!busy(m)&&m.z<13.8){m.returning=true;m.seated=false;}
   }
  }
  const m=members.find(m=>m.id===this.activeId);
  if(!m){v.securityTransit=false;this.status=drilling?"甲板訓練 "+members.filter(m=>m.training).length+"/4":wanted?"配置 "+this.stationed.size+"/4":"艦内待機";return;}
  const home=homes.find(h=>h.id===m.id),mount=mounts.find(a=>a.id===securityMount(m.id));
  if(!home||!mount){this.activeId=null;v.securityTransit=false;return;}
  m.securityManaged=true;m.seated=false;m.following=false;m.duty="security";m.dutyTime=(m.dutyTime||0)+dt;m.moving=false;m.securityStatus="移動中";
  const a=v.roofAirlock,side=mount.x<0?-1:1,lane=side*7.0,goal=destination(m)||point(mount.x,mount.z+1.35);
  const step=Math.min(.12,dt)*3;
  const move=(x,z,deck=m.deck)=>{
   const d=dist(m,{x,z});
   if(d<.045)return true;
   const n=Math.min(step,d),nx=m.x+(x-m.x)/d*n,nz=m.z+(z-m.z)/d*n;
   const actual=deck==="transit"?(nz>=ROOF_RAMP.end?"roof":nz>=ROOF_OUTER_Z?"roof-ramp":"upper"):deck;
   if(actual==="roof"&&roofFixtureBlocked(i,nx,nz))return false;
   if(actual==="upper"&&deck!=="transit"&&nz<ROOF_INNER_Z-.3&&!i.canOccupy(nx,nz,{ignoreCrew:true,deck:"upper"}))return false;
   if(i.deck===actual&&Math.hypot(nx-i.x,nz-i.z)<.6)return false;
   if(members.some(o=>o!==m&&o.deck===actual&&Math.hypot(nx-o.x,nz-o.z)<.54))return false;
   m.yaw=Math.atan2(nx-m.x,nz-m.z);m.x=nx;m.z=nz;m.deck=actual;m.moving=true;return d<=n+.045;
  };
  const finish=()=>{this.activeId=null;this.phase=null;v.securityTransit=false;m.moving=false;};
  if(m.deck==="roof"&&!wanted&&this.phase?.startsWith("out"))this.phase="in-lane";
  if(m.deck==="roof"&&wanted&&this.phase?.startsWith("in")&&!v.securityTransit)this.phase="out-lane";
  const phase=this.phase||stageFor(m,wanted);
  // Never take the shared airlock from the player or a separate walk sequence.
  const lockPhase=/^(out-(enter|depress|ramp)|in-(prepare|ramp|press|exit))$/.test(phase);
  if(lockPhase&&(doorNear(i)||v.airlockSequence||v.airlockWalk)&&!v.securityTransit){this.status="与圧室の空きを待機";return;}
  v.securityTransit=lockPhase;
  this.status=m.name+" "+(phase.startsWith("out")?"甲板へ移動":"帰艦中");
  const playerInside=()=>i.deck==="roof-ramp"||i.deck==="upper"&&i.z>ROOF_INNER_Z-.3&&Math.abs(i.x)<ROOF_RAMP.halfWidth;
  const closed=()=>{if(v.roofHatchOpen){if(playerInside())return false;v.roofHatchOpen=false;v.syncAirlock();}return true;};
  const innerOpen=()=>{
   if(v.roofHatchOpen&&!closed())return false;
   if(a.cycle!==null)return false;
   if(a.pressure<.99){if(a.inner)a.toggleInner({outer:false,ground:false});a.startCycle(1,{outer:false,ground:false,suit:true});return false;}
   if(!a.inner){const r=a.toggleInner({outer:false,ground:false});if(!r.ok)return false;v.syncAirlock();}
   return true;
  };
  const outerOpen=()=>{
   if(playerInside())return false;
   if(a.inner){const r=a.toggleInner({outer:false,ground:false});if(!r.ok)return false;v.syncAirlock();}
   if(a.cycle!==null)return false;
   if(a.pressure>.01){a.startCycle(0,{outer:false,ground:false,suit:true});return false;}
   if(!v.roofHatchOpen){v.roofHatchOpen=true;v.syncAirlock();}
   return true;
  };
  switch(phase){
   case "out-align":if(move(0,m.z))this.phase="out-approach";break;
   case "out-approach":if(move(0,approach))this.phase="out-enter";break;
   case "out-enter":if(innerOpen()&&move(0,center,"transit")){m.suitOn=true;this.phase="out-depress";}break;
   case "out-depress":if(outerOpen())this.phase="out-ramp";break;
   case "out-ramp":if(v.roofHatchOpen&&move(0,exit,"transit")&&closed()){this.phase="out-lane";v.securityTransit=false;}break;
   case "out-lane":if(move(lane,m.deck==="roof"?m.z:exit))this.phase="out-length";break;
   case "out-length":if(move(lane,goal.z))this.phase="out-station";break;
   case "out-station":if(Math.abs(m.z-goal.z)>.1){this.phase="out-lane";break;}if(move(goal.x,goal.z)){m.securityStatus=drilling?"訓練位置":"機銃配置";finish();}break;
   case "in-lane":if(move(lane,m.z))this.phase="in-length";break;
   case "in-length":if(move(lane,exit))this.phase="in-align";break;
   case "in-align":if(move(0,exit))this.phase="in-prepare";break;
   case "in-prepare":m.suitOn=true;if(outerOpen())this.phase="in-ramp";break;
   case "in-ramp":if(v.roofHatchOpen&&move(0,center,"transit")&&closed()){this.phase="in-press";}break;
   case "in-press":if(innerOpen())this.phase="in-exit";break;
   case "in-exit":if(move(0,approach,"transit")){m.suitOn=false;this.phase="in-home";v.securityTransit=false;}break;
   case "in-home":if(move(0,home.z))this.phase="in-home-side";break;
   case "in-home-side":if(move(home.x,home.z)){m.securityManaged=false;m.securityStatus="艦内待機";finish();}break;
   default:this.phase=stageFor(m,wanted);
  }
 }
}
