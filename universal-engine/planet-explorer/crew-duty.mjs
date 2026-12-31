import {scoopArm,loadArm,approachArm,miningWorkDecision} from "./crew-mining-work.mjs";
/** NPC duties call the same game systems as the player; no simulated rewards or
 * damage are issued outside those systems. Runtime orders are local to a session. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=v=>Math.atan2(Math.sin(v),Math.cos(v));
const space=new Set(["origin-orbit","parking-orbit","launch","cruise","approach","flyby","orbit"]);
export const atDutyStation=(member,home)=>!!member&&!!home&&!member.following&&!member.returning&&!member.moving&&(!home.deck||member.deck===home.deck)&&distance(member,home)<.45;
export function crewFireReady(v){
 const i=v?.interior,m=i?.crew.find(c=>c.id==="companion");
 return !!(v?.active&&v.powerOn&&!v.inWarp&&!v.carrierDocking&&space.has(v.status)&&
  i.duties?.fire&&m?.seated&&!m.following&&!m.returning&&!i.greetings?.pair&&!i.greetings?.formal&&m.duty==="fire");
}
export function crewGroundFireReady(v){
 const i=v?.interior,m=i?.crew.find(c=>c.id==="companion");
 return !!(v?.active&&v.powerOn&&v.isGrounded?.()&&!v.carrierDocking&&i?.duties?.fire&&
  m?.seated&&!m.following&&!m.returning&&!m.moving&&m.duty==="fire"&&i.greetings?.pair?.member!==m);
}
export class CrewDuties {
 constructor(saved={}){
  this.fire=saved?.fire!==false;
  this.engineer=saved?.engineer!==false;this.navigator=saved?.navigator!==false;
  this.airlock=null;this.engineOrder=null;this.clock=0;this.serviceClock=0;
  this.status={engineer:"監視",companion:"待機",security:"監視",navigator:"待機"};
 }
 snapshot(){return {fire:this.fire,engineer:this.engineer,navigator:this.navigator};}
 requestAirlock(action,execute){
  if(this.airlock)return {ok:false,message:"保安員が操作中です"};
  if(typeof execute!=="function")return {ok:false,message:"操作できません"};
  this.airlock={action,execute,elapsed:0,wait:0};
  return {ok:true,message:"保安員に"+action+"を依頼しました"};
 }
 requestEngine(action,execute){
  if(this.engineOrder)return {ok:false,message:"機関士が操作中です"};
  if(typeof execute!=="function")return {ok:false,message:"操作できません"};
  this.engineOrder={action,execute,elapsed:0,wait:0};
  return {ok:true,message:"機関士に"+action+"を依頼しました"};
 }
 /** Called before the existing collision-aware crew movement. */
 prepare(interior,dt,context,homes){
  if(!(dt>0))return;
  this.clock+=Math.min(.16,dt);
  const v=context.voyage;
  for(const m of interior.crew){if(m.securityManaged)continue;m.duty=null;m.dutyTime=this.clock;}
  if(!v||v.carrierDocking?.visitor)return;
  const combat=context.combat;
  const busy=m=>m.securityManaged||m.monitorGuide||m.following||m.cabinOrder||interior.greetings.pair?.member===m||interior.greetings.formal?.member===m;
  const assign=(id,duty,label)=>{
   const member=interior.crew.find(m=>m.id===id),home=homes.find(m=>m.id===id);
   if(!member||busy(member)){this.status[id]="同行・交流中";return false;}
   // Resume a duty from a walk or conversation, without teleporting the NPC.
   interior.routine.endIfParticipant(interior,id);
   if(!atDutyStation(member,home)){
    member.returning=true;member.seated=false;member.routineTarget=null;
    this.status[id]="持ち場へ移動";return false;
   }
   member.duty=duty;member.dutyTime=this.clock;member.yaw=home.yaw;
   if(home.seated)member.seated=true;
   this.status[id]=label;return true;
  };
  assign("engineer-machining","engine","加工中");
  assign("engineer-maintenance","engine","整備中");
  assign("security-engine","guard","機関室警備");
  for(const [id,duty,label] of [["helmsman","navigator","操舵・航行"],["bridge-engineer","engine","推進・電力監視"],["communications","navigator","通信待機"]])assign(id,duty,label);
  const bridgeWatch=!v.isCrewTest&&(v.seated||space.has(v.status)||["entry","atmosphere","vtol","ascent","touchdown"].includes(v.status));
  if(this.navigator&&v.powerOn&&context.firstOfficer){
   if(assign("navigator","navigator","航法・通信")){
    context.firstOfficer.tick(dt,v,combat,context.officerContext);
    this.status.navigator=context.firstOfficer.activity;
   }
  }else if(bridgeWatch)assign("navigator","navigator","待機");
  else this.status.navigator="待機";
  if(this.fire&&(space.has(v.status)||context.conquest)){
   if(assign("companion","fire",context.conquest?"地上防衛・砲塔管制":"索敵・火器管制")){
    // Firing itself is owned by SpaceCombat / ShipDeckOperations.
   }
  }else if(bridgeWatch)assign("companion","bridge-standby","待機");
  else this.status.companion="待機";
  if(this.engineOrder){
   const order=this.engineOrder;order.wait+=dt;
   if(order.wait>30){this.engineOrder=null;context.notify?.("機関士：操作中止");}
   else if(assign("engineer","engine",order.action)){
    order.elapsed+=dt;
    if(order.elapsed>=.8){
     this.engineOrder=null;const result=order.execute();
     this.status.engineer=result?.ok?"操作完了":"操作不可";
     context.notify?.("機関士："+(result?.message||"操作できません"));
    }
   }
  }else if(this.engineer&&v.powerOn){
   const ready=assign("engineer","engine","発電機監視");
   const plant=v.powerPlant;
   if(plant?.failed){
    if(plant.reason!=="tutorial")plant.requestRepair();
    this.status.engineer=plant.statusText();
    if(plant.repairTick(dt,ready))context.notify?.("機関士：発電機の修理が完了しました。");
   }
   this.serviceClock=Math.max(0,this.serviceClock-dt);
   if(ready&&combat&&this.serviceClock<=0&&combat.player.hp>0){
    let result;
    if(v.fuel<20&&combat.supplies.fuel>0)result=combat.refuel(v);
    else if(combat.parts.engine<65&&combat.supplies.kits>0)result=combat.repairPart("engine");
    if(result?.ok){
     this.serviceClock=12;this.status.engineer="補給・整備";
     v.shipSystems=combat.systemSnapshot();context.notify?.("機関士："+result.message);
    }
   }
  }else this.status.engineer="停止";
  if(this.airlock){
   const order=this.airlock;
   order.wait+=dt;
   if(order.wait>30){this.airlock=null;this.status.security="操作中止";context.notify?.("保安員：持ち場へ戻れなかったため操作中止");}
   else if(assign("security","panel",order.action)){
    order.elapsed+=dt;
    if(order.elapsed>=.8){
     this.airlock=null;
     const result=order.execute();
     this.status.security=result?.ok?"操作完了":"操作不可";
     context.notify?.("保安員："+(result?.message||"操作できません"));
    }
   }
  }else this.status.security="与圧室監視";
 }
}
/** Follow/defend orders share the real squad controller and equipped hit frames. */
export function advanceGroundCrew(squad,battle,{enabled,conquest=false}={}){
 if(!enabled||!squad||!battle)return;
 const leader=squad.get("player")?.control;if(!leader?.nearGround)return;
 for(const [id,offset] of [["crew-companion",2],["crew-security",-2],["crew-security-2",4],["crew-security-3",-4],["crew-security-4",6]]){
  const a=squad.get(id);
  if(!a||a.hp<=0||a.task||a.manualHarvest||!a.control.nearGround||a.auto)continue;
  const nearest=battle.enemies.filter(e=>e.hp>0&&!["unknown","neutral","friendly"].includes(e.faction)&&(conquest?!!e.conquestAssault:distance(e,leader)<18))
   .map(e=>({e,d:distance(e,a.control)})).filter(q=>q.d<24).sort((x,y)=>x.d-y.d)[0];
  if(nearest){
   const {e,d}=nearest;
   if(d<2.5){
    a.control.yaw=Math.atan2(e.x-a.control.x,e.z-a.control.z);
    if(a.cooldown<=0)squad.performEquippedAction(id,"sword","right","sweep",e.id);
   }else if(!a.control.moveTarget||distance(a.control.moveTarget,e)>2){
    const dx=a.control.x-e.x,dz=a.control.z-e.z;
    a.control.setMoveTarget(e.x+dx/d*1.7,e.z+dz/d*1.7);
    a.status="敵へ接近";
   }
   continue;
  }
  const target={x:leader.x+offset,z:leader.z-2};
  if(distance(a.control,target)>3&&(!a.control.moveTarget||distance(a.control.moveTarget,target)>2)){
   a.control.setMoveTarget(target.x,target.z);a.status="同行・警戒";
  }
 }
}
/** Ground excavator NPC has its own pose. It never takes the player drive slot.
 * Existing surface collision and resource hit callbacks decide every outcome. */
export class CrewMining {
 constructor(){this.enabled=false;this.clear();}
 clear(){this.id=null;this.origin=null;this.pose=null;this.target=null;this.phase=0;this.saveTime=0;this.stalled=0;this.status="待機";this.workGoal=null;this.workKind=null;this.haulSide=null;}
 stop(){this.enabled=false;this.clear();}
 tick(dt,{fleet,ctx,nodes,visual,hit,stepDrive,snapshot,ground,blocked,persist,work}){
  if(!this.enabled||!(dt>0)||!ctx?.canDrive)return;
  const v=fleet?.vehicles.find(q=>q.kind==="excavator"&&q.surfacePose?.bodyId===ctx.bodyId&&!q.service?.removed);
  if(!v){this.clear();this.status="採掘車を地表へ配置してください";return;}
  if(fleet.activeId===v.id){this.stop();this.status="手動運転へ引継ぎ";return;}
  const origin=ctx.bodyId+"|"+ctx.controller.origin?.lat+"|"+ctx.controller.origin?.lon;
  if(this.id!==v.id||!this.pose||this.origin!==origin){
   this.clear();this.id=v.id;this.origin=origin;const p=fleet.surfacePosition(v,ctx);
   if(!p)return;
   this.pose={...p,engine:true,speed:0,rpm:0,steer:0};
  }
  const p=this.pose, step=Math.min(.12,dt);
  if(work){
   this.tickWork(step,v,{ctx,nodes,visual,stepDrive,snapshot,ground,blocked,persist,work});
   return;
  }
  if(distance(p,ctx.controller)>120){this.status="採掘車から離れています";this.pose.speed=0;return;}
  const candidates=(nodes||[]).filter(n=>n.kind==="stone"&&distance(n,p)<35).map(visual).filter(Boolean);
  let target=candidates.find(n=>n.id===this.target);
  if(!target){target=candidates.sort((a,b)=>distance(a,p)-distance(b,p))[0];this.target=target?.id;this.phase=0;}
  if(!target){this.pose.speed=0;this.status="採掘可能な鉱床を探索中";return;}
  const d=distance(target,p),heading=Math.atan2(target.x-p.x,p.z-target.z),err=angle(heading-p.yaw);
  if(d>2.65||Math.abs(p.speed)>.05){
   this.phase=0;this.status="鉱床へ走行";
   let remaining=step;
   while(remaining>1e-6){
    const dt=Math.min(.025,remaining);
    const old=this.pose;
    this.pose=stepDrive(old,{throttle:d>2.65?.38:0,brake:d<=2.65?1:0,steer:clamp(err*1.8,-1,1)},dt,{ground,blocked});
    if(distance(old,this.pose)<.0001)this.stalled+=dt;else this.stalled=0;
    remaining-=dt;
   }
   if(this.stalled>5){this.status="障害物のため停止";this.stop();this.status="障害物のため停止";}
  }else{
   this.status="ブーム・バケット操作";
   const prev=this.phase;this.phase+=step;
   const t=this.phase/3,cycle=clamp(t,0,1);
   // Reach toward the real rock, lift the bucket, rotate to the rear and dump.
   const slew=clamp(-err*180/Math.PI,-180,180);
   if(cycle<.38)v.arm={slew,boom:22-20*cycle/.38,stick:-45-40*cycle/.38,bucket:-20-55*cycle/.38,dump:0};
   else if(cycle<.64)v.arm={slew,boom:2+34*(cycle-.38)/.26,stick:-85+40*(cycle-.38)/.26,bucket:-75+95*(cycle-.38)/.26,dump:0};
   else v.arm={slew:slew+(180-slew)*clamp((cycle-.64)/.24,0,1),boom:36,stick:-45,bucket:20-85*clamp((cycle-.88)/.12,0,1),dump:0};
   if(prev<1.14&&this.phase>=1.14&&distance(this.pose,target)<=2.65){
    const r=hit(target);if(r?.stage==="collected"||!r?.ok)this.target=null;
   }
   if(this.phase>=3)this.phase=0;
  }
  if(!this.pose)return;
  v.surfacePose={...snapshot(this.pose,ctx.controller,ctx.bodyId),trailerAngle:this.pose.trailerAngle??0};
  this.saveTime+=step;
  if(this.saveTime>=2){this.saveTime=0;persist?.();}
 }
 /** Cargo-aware autonomous work cycle. Real vehicle pose, arm rates and ledger
  * are shared with manual operation. Surface staging does not move the player. */
 tickWork(step,v,{ctx,nodes,visual,stepDrive,snapshot,ground,blocked,persist,work}){
  let p=this.pose;
  if(distance(p,work.center||ctx.controller)>120){p.speed=0;this.status="採掘車が作業範囲外です";if(work.center)this.enabled=false;return;}
  const candidates=(nodes||[]).filter(n=>n.kind==="stone"&&distance(n,p)<35).map(visual).filter(Boolean);
  // An RTS priority is a real, still available node within the sortie
  // envelope. Cargo loading/return orders retain precedence.
  const preferred=work.center&&!work.returnRequested&&work.preferredTarget?
   (nodes||[]).find(n=>n.kind==="stone"&&n.id===work.preferredTarget&&distance(n,work.center)<=110):null;
  let target=(preferred&&visual(preferred))||candidates.find(n=>n.id===this.target);
  if(!target)target=candidates.sort((a,b)=>distance(a,p)-distance(b,p))[0];
  if(this.target!==target?.id){this.target=target?.id;if(this.workKind==="scoop")this.workGoal=null;}
  const load=work.cargo(v.id);
  const mode=miningWorkDecision(load,!!target&&!work.returnRequested);
  if(mode!==this.workKind){this.workKind=mode;this.workGoal=null;}
  this.phase+=step;
  const drive=(to,radius,label)=>{
   const d=distance(to,this.pose),heading=Math.atan2(to.x-this.pose.x,this.pose.z-to.z);
   const err=angle(heading-this.pose.yaw);this.status=label;this.workGoal=null;
   let remaining=step;
   while(remaining>1e-6){
    const delta=Math.min(.025,remaining),old=this.pose;
    this.pose=stepDrive(old,{throttle:d>radius?Math.min(.45,Math.max(.16,(d-radius)*.22)):0,brake:d<=radius?1:0,steer:clamp(err*1.8,-1,1)},delta,{ground,blocked});
    if(d>radius&&distance(old,this.pose)<.0001)this.stalled+=delta;else this.stalled=0;
    remaining-=delta;
   }
   if(this.stalled>5){this.enabled=false;this.pose.speed=0;this.status="走行経路に障害物・停止";}
  };
  const operate=(kind,goal,label)=>{
   if(!goal){this.enabled=false;this.status="作業範囲外のため停止";return;}
   this.status=label;
   const a=approachArm(v.arm||{},goal,step);v.arm=a.arm;
   if(a.ready){
    const r=work.perform(kind,v,this.pose);
    this.workGoal=null;
    if(!r?.ok){this.enabled=false;this.status=r?.message||"作業停止";}
    if(kind==="scoop"&&r?.result?.stage==="collected")this.target=null;
    if(kind==="unload"&&r?.ok)work.onUnload?.();
   }
  };
  if(mode==="haul"){
   const to=work.haulTarget(p,this);
   if(!to){this.enabled=false;this.status="船の荷下ろし地点が未設定";}
   else if(distance(to,p)>1.4||Math.abs(p.speed)>.05)drive(to,1.4,"積荷を船の地表集積場へ運搬");
   else if(!to.final){this.status="集積場へ進行中";}
   else operate("unload",this.workGoal||={...v.arm,dump:42},"ダンプ荷下ろし");
  }else if(mode==="load"){
   if(Math.abs(p.speed)>.05)drive(p,1,"荷積み前に停車");
   else operate("load",this.workGoal||=loadArm(p),"バケットから荷台へ積載");
  }else if(mode==="scoop"){
   // Return the dump bed to horizontal before the next digging cycle.
   if((v.arm?.dump||0)>0){v.arm=approachArm(v.arm,{...v.arm,dump:0},step).arm;this.status="荷台を水平へ戻す";}
   else if(distance(target,p)>2.45||Math.abs(p.speed)>.05)drive(target,2.45,"鉱床へ走行");
   else operate("scoop",this.workGoal||=scoopArm(p,target,ground),"バケットで採掘");
  }else{p.speed=0;if((v.arm?.dump||0)>0)v.arm=approachArm(v.arm,{...v.arm,dump:0},step).arm;this.status="採掘可能な鉱床を探索中";work.onSearch?.();}
  p=this.pose;
  v.surfacePose={...snapshot(p,ctx.controller,ctx.bodyId),trailerAngle:p.trailerAngle??0};
  this.saveTime+=step;
  if(this.saveTime>=2||!this.enabled){this.saveTime=0;persist?.();}
 }

}
