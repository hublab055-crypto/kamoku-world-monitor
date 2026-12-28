import {CONTACT_WEAPONS,contactDamage,sweptWeaponContacts} from "./melee-contact.mjs";
import {spawnHostileFormation,nearestAliveAlly,stepAlliedCombat} from "./tactical-combat.mjs?v=20261228-mech-detail";
/** Local battle sandbox. Enemies are test dummies that approach without
 * damaging the player's campaign state. Coordinates use explorer X/Z metres.
 */
export const TEST_ENEMIES=Object.freeze({
 slime:Object.freeze({name:"スライム",hp:30,radius:.72,speed:.72,height:1.22}),
 goblin:Object.freeze({name:"ゴブリン",hp:45,radius:.60,speed:1.15,height:1.93}),
 bandit:Object.freeze({name:"盗賊",hp:65,radius:.65,speed:1.38,height:2.10}),
 skeleton:Object.freeze({name:"骸骨兵",hp:50,radius:.52,speed:1.20,height:2.25}),
 orc:Object.freeze({name:"オーク戦士",hp:110,radius:.84,speed:.85,height:2.55}),
 lizardman:Object.freeze({name:"リザードマン",hp:80,radius:.67,speed:1.35,height:2.32}),
 demon:Object.freeze({name:"魔族剣士",hp:140,radius:.70,speed:1.52,height:2.60})
});
const CONQUEST_MECH=Object.freeze({name:"敵性大型ロボ",hp:160,radius:1.45,speed:3.6,height:4.65});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class BattleTest{
 constructor(){
  this.enemies=[];this.nextId=1;this.maxEnemies=10;
  this.lastAttack=null;this.hitStages=new Set();
  this.playerHp=100;this.enemyHits=[];this.playerGuard=0;this.playerGuardFactor=.30;this.targetId=null;
  this.enemyUnits=[];this.nextUnitId=0;this.tacticalEvents=[];
 }
 spawn(controller,type="slime",{allowLarge=false}={}){
  const config=type==="mech"&&allowLarge?CONQUEST_MECH:TEST_ENEMIES[type];
  if(!config)return {ok:false,message:"敵の種類が無効です。"};
  if(!controller||controller.altitudeM>12||controller.jumpY>.01)
   return {ok:false,message:"地表に降りてから敵を出現させてください。"};
  if(this.enemies.filter(e=>e.hp>0).length>=(allowLarge?80:this.maxEnemies))
   return {ok:false,message:"テスト敵は最大10体です。倒してから追加してください。"};
  const yaw=Number.isFinite(controller.yaw)?controller.yaw:0;
  const side=(this.nextId%3-1)*1.8,front=5.8+this.nextId%3;
  const x=controller.x+Math.sin(yaw)*front+Math.cos(yaw)*side;
  const z=controller.z+Math.cos(yaw)*front-Math.sin(yaw)*side;
  const enemy={id:this.nextId++,type,name:config.name,
   x,z,yaw:wrap(yaw+Math.PI),radius:config.radius,height:config.height,
   hp:config.hp,maxHp:config.hp,speed:config.speed,walkPhase:0,
   anim:"idle",animTime:0,attackCooldown:.6,guardCooldown:0,
   attackLanded:false,deathTime:0,lastHit:0,guardHold:.52};
  this.enemies.push(enemy);
  return {ok:true,enemy,message:"👾 "+config.name+"が前方に出現しました（HP "+config.hp+"）。"};
 }
 /** Animated approach, attack, guard, hit and death in isolated battle sandbox. */
 advance(dt,player,playerAction=null,squad=null,{guardTargets=[],onGuardHit=null,onMechHit=null}={}){
  if(!Number.isFinite(dt)||dt<0)throw TypeError("Invalid battle timestep");
  if(!player)return;
  const step=clamp(dt,0,.1);
  this.playerGuard=Math.max(0,this.playerGuard-step);
  // Enemy squads share a target, while lone enemies seek their nearest opponent.
  const focus=new Map();
  const guards=(Array.isArray(guardTargets)?guardTargets:[]).filter(g=>g&&g.hp>0&&Number.isFinite(g.x)&&Number.isFinite(g.z));
  const nearestGuard=point=>{
   let best=65,candidate=null;
   for(const g of guards){if(g.hp<=0)continue;
    const d=Math.hypot(g.x-point.x,g.z-point.z);
    if(d<best){best=d;candidate=g;}
   }
   return candidate?{kind:"guard",id:candidate.id,control:candidate,distance:best}:null;
  };
  if(squad){
   for(const unit of this.enemyUnits){
    const living=unit.members.map(id=>this.enemies.find(e=>e.id===id&&e.hp>0)).filter(Boolean);
    if(!living.length)continue;
    const center={x:living.reduce((n,e)=>n+e.x,0)/living.length,
     z:living.reduce((n,e)=>n+e.z,0)/living.length};
    const ally=nearestAliveAlly(center,squad,player,this.playerHp),defender=nearestGuard(center);
   focus.set(unit.id,defender&&defender.distance<=ally.distance+9?{guardId:defender.id}:ally.id);
   }
  }
  for(const e of this.enemies){
   if(e.hp<=0){e.anim="death";e.deathTime=(e.deathTime||0)+step;continue;}
   if(e.mechStagger>0){e.mechStagger=Math.max(0,e.mechStagger-step);continue;}
   e.animTime=(e.animTime||0)+step;
   e.attackCooldown=Math.max(0,(e.attackCooldown||0)-step);
   e.guardCooldown=Math.max(0,(e.guardCooldown||0)-step);
   let target=squad?nearestAliveAlly(e,squad,player,this.playerHp):
    {control:player,id:"player",distance:Math.hypot(e.x-player.x,e.z-player.z)};
   const defender=nearestGuard(e);
   if(defender&&defender.distance<=target.distance+7)target=defender;
   const focused=e.unitId?focus.get(e.unitId):null;
   if(focused?.guardId){
    const guard=guards.find(g=>g.id===focused.guardId&&g.hp>0);
    if(guard&&Math.hypot(guard.x-e.x,guard.z-e.z)<=65)
     target={kind:"guard",id:guard.id,control:guard};
   }else if(focused&&focused!=="player"&&squad?.get(focused)?.hp>0)
    target={control:squad.get(focused).control,id:focused};
   else if(focused==="player"&&this.playerHp>0)target={control:player,id:"player"};
   if(e.conquestAssault&&this.playerHp>0)target={control:player,id:"player",distance:Math.hypot(e.x-player.x,e.z-player.z)};
   const aim=target.control;
   const dx=aim.x-e.x,dz=aim.z-e.z,d=Math.hypot(dx,dz);
   if(d>.001)e.yaw=Math.atan2(dx,dz);
   if(e.anim==="hit"){
    if(e.animTime<(e.hitStun||.34))continue;
    e.anim="idle";e.animTime=0;
   }
   if(e.anim==="guard"){
    if(e.animTime<(e.guardHold||.52))continue;
    e.anim="idle";e.animTime=0;
   }
   if(e.anim==="attack"){
    // Damage only on the animated weapon's impact; never every frame.
    if(e.animTime>=.52&&!e.attackLanded){
     e.attackLanded=true;
     const viable=target.kind==="guard"?guards.some(g=>g.id===target.id&&g.hp>0):
      target.id==="player"?this.playerHp>0:(squad?.get(target.id)?.hp||0)>0;
     if(d<(e.type==="mech"?22:3.0)&&viable){
      const points=e.type==="mech"?9:e.type==="orc"?12:e.type==="demon"?14:e.type==="skeleton"?7:8;
      if(target.kind==="guard"){
       const hit=typeof onGuardHit==="function"?onGuardHit(target.id,points,e):null;
       if(hit?.ok){
        const guard=guards.find(g=>g.id===target.id);if(guard)guard.hp=hit.hp;
        this.enemyHits.push({name:e.name,damage:hit.damage,hp:hit.hp,guardId:target.id,
         message:e.name+" → 衛兵：-"+hit.damage+" HP"+(hit.defeated?"（撃破）":"")});
       }
      }else if(target.id==="player"&&typeof onMechHit==="function"&&onMechHit(points,e)){ 
       // The mounted M-01 receives this game damage instead of the avatar.
      }else{
       const ally=target.id==="player"?null:squad?.get(target.id);
       const defending=target.id==="player"?this.playerGuard>0:(ally?.guardTime||0)>0;
       const dealt=defending?Math.max(1,Math.round(points*(target.id==="player"?this.playerGuardFactor:.35))):points;
       if(ally){ally.hp=Math.max(0,ally.hp-dealt);if(!ally.hp)ally.status="戦闘不能";}
       else this.playerHp=Math.max(0,this.playerHp-dealt);
       this.enemyHits.push({name:e.name,damage:dealt,hp:ally?.hp??this.playerHp,actorId:target.id,
        message:e.name+" → "+(ally?.name||"プレイヤー")+"：-"+dealt+" HP"+(defending?"（防御）":"")});
      }
     }
    }
    if(e.animTime<1.03)continue;
    e.anim="idle";e.animTime=0;e.attackCooldown=1.35;
   }
   const incoming=playerAction&&["sword","spear","greatsword","axe"].includes(playerAction.kind)&&
    playerAction.time/playerAction.duration<.47&&playerAction.time/playerAction.duration>.09;
   const facingPlayer=target.id==="player"&&Math.abs(wrap(Math.atan2(e.x-player.x,e.z-player.z)-(player.yaw||0)))<1.25;
   if(incoming&&facingPlayer&&d<3.7&&e.guardCooldown===0&&e.type!=="slime"){
    e.anim="guard";e.animTime=0;e.guardCooldown=2.2;
    // Slow greatsword wind-ups need a longer defensive hold before impact.
    e.guardHold=playerAction.kind==="greatsword"?1.04:
     playerAction.kind==="spear"?.70:.52;
    continue;
   }
   const stop=e.type==="mech"?13:2.45;
   if(d>stop){
    const travel=Math.min(d-stop,e.speed*step);
    e.x+=dx/(d||1)*travel;e.z+=dz/(d||1)*travel;
    e.walkPhase=(e.walkPhase||0)+travel*6.5;
    if(e.anim!=="walk"){e.anim="walk";e.animTime=0;}
   }else if(e.attackCooldown===0&&(target.kind==="guard"?guards.some(g=>g.id===target.id&&g.hp>0):
    target.id==="player"?this.playerHp>0:(squad?.get(target.id)?.hp||0)>0)){
    e.anim="attack";e.animTime=0;e.attackLanded=false;
   }else if(e.anim!=="idle"){
    e.anim="idle";e.animTime=0;
   }
  }
 }
 spawnUnit(player,preset="raiders"){return spawnHostileFormation(this,player,preset);}
 advanceAllies(dt,squad,options={}){stepAlliedCombat(this,squad,dt,options);}
 consumeTacticalEvents(){return this.tacticalEvents.splice(0);}
 consumeEnemyHits(){return this.enemyHits.splice(0);}

 hitArc(player,{range=2.5,arc=Math.PI*.9,damage=18}={}){
  const results=[],yaw=player.yaw||0;
  for(const e of this.enemies){
   if(e.hp<=0)continue;
   const dx=e.x-player.x,dz=e.z-player.z,d=Math.hypot(dx,dz);
   if(d>range+e.radius)continue;
   if(Math.abs(wrap(Math.atan2(dx,dz)-yaw))>arc/2)continue;
   results.push(this.damage(e,damage));
  }
  return results;
 }
 hitArrow(player,{range=18,damage=22,targetId=this.targetId}={}){
  const yaw=player.yaw||0,fx=Math.sin(yaw),fz=Math.cos(yaw);
  let target=null,best=Infinity;
  for(const e of this.enemies){
   if(e.hp<=0)continue;
   const dx=e.x-player.x,dz=e.z-player.z;
   const forward=dx*fx+dz*fz;
   const side=Math.abs(dx*fz-dz*fx);
   if(forward<.2||forward>range+e.radius||side>e.radius+.22)continue;
   if(forward<best){best=forward;target=e;}
  }
  const aimed=this.enemies.find(e=>e.id===targetId&&e.hp>0);
  if(aimed){
   const dx=aimed.x-player.x,dz=aimed.z-player.z,forward=dx*fx+dz*fz;
   const side=Math.abs(dx*fz-dz*fx);
   if(forward>.2&&forward<range+aimed.radius&&side<aimed.radius+.22)target=aimed;
  }
  return target?[this.damage(target,damage)]:[];
 }
 damage(enemy,points){
  if(enemy.hp<=0)return {id:enemy.id,type:enemy.type,name:enemy.name,hp:0,damage:0,defeated:true,message:enemy.name+" は既に撃破されています"};
  const guarded=enemy.anim==="guard"&&enemy.animTime<(enemy.guardHold||.52);
  const dealt=guarded?Math.max(1,Math.round(points*.45)):points;
  enemy.hp=Math.max(0,enemy.hp-dealt);
  enemy.lastHit=dealt;enemy.anim=enemy.hp===0?"death":"hit";
  enemy.animTime=0;enemy.deathTime=0;enemy.attackLanded=false;
  return {id:enemy.id,type:enemy.type,name:enemy.name,hp:enemy.hp,
   damage:dealt,guarded,defeated:enemy.hp===0,
   message:enemy.name+" に "+dealt+" ダメージ"+(guarded?"（防御）":"")+(enemy.hp===0?"！撃破！":"（残りHP "+enemy.hp+"）")};
 }
 /** Resolve a single swing for either the player or an RTS-controlled ally.
  * Shared hit rules prevent the NPC simulation from having different reach. */
 hitWeapon(player,kind,style="overhead"){
  if(!["sword","spear","greatsword","axe"].includes(kind))return [];
  if(CONTACT_WEAPONS.includes(kind)){
   // The shaft/blade itself must sweep through the enemy's collision radius.
   // The geometric contact is retained for future particle and sound effects.
   return sweptWeaponContacts(player,this.enemies,kind,style).map(hit=>{
    const result=this.damage(hit.target,contactDamage(kind,style));
    result.contact={x:hit.x,z:hit.z,phase:hit.phase};
    result.weapon=kind;
    if(!result.defeated){
     hit.target.hitStun=kind==="greatsword"?.58:.39;
     if(!result.guarded){
      const dx=hit.target.x-player.x,dz=hit.target.z-player.z,d=Math.hypot(dx,dz)||1;
      const knockback=kind==="greatsword"?.36:.13;
      hit.target.x+=dx/d*knockback;hit.target.z+=dz/d*knockback;
     }
    }
    return result;
   });
  }
  const wide=style==="sweep",thrust=style==="thrust";
  return this.hitArc(player,{
   range:thrust?3.25:wide?3:kind==="axe"?2.6:2.5,
   arc:thrust?Math.PI/4:wide?Math.PI*1.1:Math.PI*.65,
   damage:kind==="axe"?22:thrust?19:18
  });
 }
 /** Apply impacts once at the visual strike/release phase (never per frame). */
 resolveAttack(active,player){
  if(!active||!player||!["sword","spear","greatsword","axe","bow"].includes(active.kind))return [];
  if(this.lastAttack!==active){this.lastAttack=active;this.hitStages=new Set();}
  const t=active.time/active.duration,variant=active.variant||"overhead";
  const isCombo=variant==="combo"&&active.kind!=="bow";
  const twoHit=["spear","greatsword","axe"].includes(active.kind);
  const thresholds=isCombo?(twoHit?[.34,.81]:[.22,.55,.88]):
   [active.kind==="bow"?.81:.62];
  let results=[];
  thresholds.forEach((threshold,i)=>{
   if(t<threshold||this.hitStages.has(i))return;
   this.hitStages.add(i);
   if(active.kind==="bow"){results.push(...this.hitArrow(player));return;}
   const style=isCombo?(active.kind==="axe"?["overhead","sweep"][i]:
     active.kind==="spear"?["sweep","thrust"][i]:
     active.kind==="greatsword"?["overhead","sweep"][i]:
     ["overhead","sweep","thrust"][i]):variant;
   results.push(...this.hitWeapon(player,active.kind,style));
  });
  return results;
 }
 guard(seconds=1.25,factor=.30){this.playerGuard=Math.max(this.playerGuard,Math.min(5,Math.max(0,seconds)));this.playerGuardFactor=clamp(factor,.1,1);return true;}
 heal(amount=35){const prev=this.playerHp;this.playerHp=clamp(this.playerHp+amount,0,100);return this.playerHp-prev;}
 count(){return this.enemies.filter(e=>e.hp>0).length;}
 clear(){
  this.enemies=[];this.lastAttack=null;this.hitStages.clear();
  this.playerHp=100;this.enemyHits=[];this.playerGuard=0;this.playerGuardFactor=.30;this.targetId=null;
  this.enemyUnits=[];this.nextUnitId=0;this.tacticalEvents=[];
 }
}
