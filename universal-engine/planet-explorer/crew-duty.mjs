/** NPC duties call the same game systems as the player; no simulated rewards or
 * damage are issued outside those systems. Runtime orders are local to a session. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=v=>Math.atan2(Math.sin(v),Math.cos(v));
const space=new Set(["origin-orbit","parking-orbit","launch","cruise","approach","flyby","orbit"]);
export const atDutyStation=(member,home)=>!!member&&!!home&&!member.following&&!member.returning&&!member.moving&&distance(member,home)<.45;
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
  this.engineer=saved?.engineer!==false;
  this.airlock=null;this.engineOrder=null;this.clock=0;this.serviceClock=0;
  this.status={engineer:"監視",companion:"待機",security:"監視"};
 }
 snapshot(){return {fire:this.fire,engineer:this.engineer};}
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
  for(const m of interior.crew){m.duty=null;m.dutyTime=this.clock;}
  if(!v||v.carrierDocking?.visitor)return;
  const combat=context.combat;
  const busy=m=>m.following||interior.greetings.pair?.member===m;
  const assign=(id,duty,label)=>{
   const member=interior.crew.find(m=>m.id===id),home=homes.find(m=>m.id===id);
   if(!member||busy(member))return false;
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
  if(this.fire&&(space.has(v.status)||context.conquest)){
   if(assign("companion","fire",context.conquest?"地上防衛・砲塔管制":"索敵・火器管制")){
    // Firing itself is owned by SpaceCombat / ShipDeckOperations.
   }
  }else this.status.companion="待機";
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
   const ready=assign("engineer","engine","反応炉監視");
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
 for(const [id,offset] of [["crew-companion",2],["crew-security",-2]]){
  const a=squad.get(id);
  if(!a||a.hp<=0||a.task||a.manualHarvest||!a.control.nearGround||a.auto)continue;
  const nearest=battle.enemies.filter(e=>e.hp>0&&(conquest?!!e.conquestAssault:distance(e,leader)<18))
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
 clear(){this.id=null;this.origin=null;this.pose=null;this.target=null;this.phase=0;this.saveTime=0;this.stalled=0;this.status="待機";}
 stop(){this.enabled=false;this.clear();}
 tick(dt,{fleet,ctx,nodes,visual,hit,stepDrive,snapshot,ground,blocked,persist}){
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
}
