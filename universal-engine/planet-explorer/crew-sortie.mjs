// Individual excavator sortie. Never occupies the player's active driving slot.
// All transitions use the same ship-local footprint, ground and gate checks.
import {CAROUSEL} from "./hangar-carousel.mjs?v=20261222-next-round";
import {footprint,drivingSurface} from "./buggy-drive.mjs?v=20261231-bridge-decisions";
import {EXIT_RAMP,SHIP_STERN} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
import {INNER_HATCH_Z} from "./ship-deck-operations.mjs?v=20261229-mech-return";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {shipToSurfacePose,surfaceToShipPose,canExitRamp,canEnterRamp} from "./buggy-surface-drive.mjs?v=20261231-bridge-decisions";
import {shipLocalToWorld,shipWorldToLocal} from "./shipboard.mjs?v=0.8n-crew-walking";
import {DEFAULT_ARM} from "./purchased-vehicle.mjs?v=20261231-bridge-decisions";
import {approachArm} from "./crew-mining-work.mjs";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wrap=n=>Math.atan2(Math.sin(n),Math.cos(n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const SORTIE_STAGES=Object.freeze(["align-out","seal-outer-out","open-inner-out","chamber-out","close-inner-out","open-outer-out","exit","seal-after-exit","mine","return-stow","align-in","return-staging","return-open","return-approach","chamber-in","close-outer-in","open-inner-in","park","turn","seal-inner"]);
export const restoreSortieStage=s=>SORTIE_STAGES.includes(s)?s:null;
export function restoreHangarPose(p){
 if(!p||![p.x,p.z,p.y,p.yaw].every(Number.isFinite)||Math.abs(p.x)>SHIP_HALF_WIDTH+1||p.z< -13||p.z>EXIT_RAMP.end+6||Math.abs(p.y)>15)return null;
 return {x:p.x,z:p.z,y:p.y,yaw:wrap(p.yaw),wheelAngle:Number.isFinite(p.wheelAngle)?p.wheelAngle:0,trailerAngle:clamp(Number(p.trailerAngle)||0,-.65,.65)};
}
export function chamberTarget(p){
 const zs=footprint({...p,z:0}).map(q=>q[1]),lo=INNER_HATCH_Z+.28-Math.min(...zs),hi=SHIP_STERN-.28-Math.max(...zs);
 return lo<=hi?(lo+hi)/2:null;
}
export function fullyInChamber(p){return footprint(p).every(([x,z])=>Math.abs(x)<EXIT_RAMP.halfWidth-.08&&z>INNER_HATCH_Z+.25&&z<SHIP_STERN-.25);}
export function deckMotion(p,target,dt,world,blocked){
 const step=clamp(dt,0,.05),dz=target.z-p.z,dx=target.x-p.x,d=Math.hypot(dx,dz);
 const travel=Math.min(d,1.25*step),t=d>1e-8?travel/d:1;
 const delta=wrap(target.yaw-p.yaw),yaw=p.yaw+clamp(delta,-.9*step,.9*step);
 const q={...p,x:p.x+dx*t,z:p.z+dz*t,yaw:wrap(yaw),wheelAngle:(p.wheelAngle||0)+travel/p.spec.wheelRadius,steer:0,speed:travel/Math.max(.001,step),engine:d>1e-7||Math.abs(delta)>1e-7};
 q.y=drivingSurface(q,world);
 if(q.y===null||blocked?.(q))return {ok:false,pose:p};
 const ready=d<=travel+1e-7&&Math.abs(delta)<=.9*step+1e-7;
 if(ready){q.speed=0;q.engine=false;}
 return {ok:true,pose:q,ready};
}
export function surfaceGuidance(p,target,dt,stepDrive,world,{radius=.8,cruise=.37,forwardOnly=false}={}){
 const d=dist(p,target),heading=Math.atan2(target.x-p.x,p.z-target.z);
 const err=wrap(heading-p.yaw),reverse=!forwardOnly&&Math.abs(err)>Math.PI/2,steer=clamp(wrap(heading-p.yaw-(reverse?Math.PI:0))*(reverse?-1.7:1.7),-1,1);
 const changing=(reverse&&p.speed>.08)||(!reverse&&p.speed<-.08),arrived=d<=radius;
 const q=stepDrive({...p,engine:true}, {throttle:arrived||changing?0:Math.min(cruise,Math.max(.13,(d-radius)*.18)),brake:arrived||changing?1:0,reverse,steer},Math.min(.025,dt),world);
 if(Number.isFinite(p.trailerAngle)){
  q.trailerAngle=clamp(p.trailerAngle+wrap(q.yaw-p.yaw)-q.speed*Math.sin(p.trailerAngle)*Math.min(.025,dt)/1.25,-.65,.65);
  if(drivingSurface(q,{surface:true,ground:world.ground})===null||world.blocked?.(p,q))return {...p,speed:0,rpm:q.rpm,steer:q.steer};
 }
 return q;
}
const label={ "align-out":"回転台・出庫スロット呼出","seal-outer-out":"外ハッチ閉鎖","open-inner-out":"内ハッチ開放","chamber-out":"減圧室へ移動","close-inner-out":"内ハッチ閉鎖","open-outer-out":"外ハッチ開放","exit":"ランプを降下","seal-after-exit":"出庫確認・外ハッチ閉鎖","mine":"採掘・積載・運搬","return-stow":"帰庫用に作業装置を格納","align-in":"帰庫スロット呼出","return-staging":"船尾へ帰還","return-open":"帰庫・外ハッチ開放","return-approach":"ランプへ進入","chamber-in":"減圧室へ帰庫","close-outer-in":"外ハッチ閉鎖","open-inner-in":"再与圧確認・内ハッチ開放","park":"駐車枠へ移動","turn":"回転台で外向きに旋回","seal-inner":"内ハッチ閉鎖"};
export class CrewSortie{
 constructor(){this.active=false;this.itemId=null;this.status="待機";this.returnRequested=false;this.returnLane=null;this.pending=null;this.saveTime=0;this.stageTime=0;this.surfacePose=null;this.stall=0;this.clock=0;}
 get driving(){return this.active&&!!this.itemId;}
 begin(item,fleet){
  if(!item||item.kind!=="excavator"||item.service?.removed||item.hangarPose&&!item.crewStage||fleet.drive||fleet.npcId&&fleet.npcId!==item.id)return false;
  this.itemId=item.id;fleet.npcId=item.id;item.crewStage=restoreSortieStage(item.crewStage)||(item.surfacePose?"mine":"align-out");
  this.active=true;this.returnLane=null;this.pending=null;this.surfacePose=null;this.stall=0;this.stageTime=0;this.returnRequested=!!item.crewRecall;this.status=label[item.crewStage];return true;
 }
 pause(message="一時停止"){this.active=false;this.status=message;this.pending=null;this.surfacePose=null;}
 reset(){this.pause("待機");this.itemId=null;this.returnRequested=false;}
 recall(){this.returnRequested=true;}
 setStage(item,stage,env){item.crewStage=stage;this.status=label[stage]||"帰庫完了";this.pending=null;this.stall=0;this.saveTime=0;this.stageTime=0;env.persist(true);}
 tick(dt,env){
  if(!this.active||!(dt>0))return;
  const {fleet,ship,frame,ground,shipGround}=env,item=fleet.get(this.itemId);
  if(!item||!ship?.active||!ship.isGrounded?.()||!frame||!ship.powerOn||ship.carrierDocking){this.pause("着陸・主電源・船体を確認して再開してください");return;}
  if(item.service?.removed||env.manualBusy()){this.pause("手動操作中：停止");return;}
  if(ship.hatchLocked){this.pause("ハッチロック中：解除して再開してください");return;}
  const stage=item.crewStage,step=Math.min(.05,dt);
  this.clock+=step;this.stageTime+=step;if(this.stageTime>180&&["return-staging","return-approach"].includes(stage)){this.pause("帰庫経路の再確認が必要です");return;}this.status=label[stage]||"帰庫完了";
  const go=s=>this.setStage(item,s,env);
  const gate=(which,open,next)=>{
   const reached=which==="outer"?ship.hatchOpen===open:ship.airlock.inner===open;
   if(reached){this.pending=null;go(next);return;}
   if(this.pending){this.pending.wait+=step;if(this.pending.wait>34){this.pause("保安員の操作待ち時間超過");}return;}
   const token={wait:0};this.pending=token;
   const r=env.gate(which,open,result=>{
    if(this.pending!==token)return;
    this.pending=null;if(!result?.ok)this.pause("保安員："+(result?.message||"ハッチ操作失敗"));
   });
   if(!r?.ok){this.pending=null;this.status=r?.message||"保安員待機";}
  };
  const align=next=>{
   if(!env.canIndex()){this.status="回転台から人・車両を退避してください";return false;}
   if(fleet.carousel.moving){fleet.carousel.tick(step,false);return false;}
   const index=item.bay+1,target=fleet.carousel.slot(index);
   if(Math.abs(target.x)>.025||Math.abs(target.z-(CAROUSEL.z+CAROUSEL.orbit))>.025||Math.abs(wrap(target.yaw-Math.PI))>.025){
    if(!fleet.carousel.align(index)){this.pause("回転台を呼び出せません");}return false;
   }
   if(stage==="align-out")item.hangarPose={...target,trailerAngle:0,wheelAngle:0};
   go(next);return true;
  };
  const p=item.hangarPose&&{...item.hangarPose,spec:item.spec};
  const move=(to,next)=>{
   if(!p||!to){this.pause("車両位置または減圧室寸法を確認してください");return;}
   const r=deckMotion(p,to,step,{hatch:ship.hatchOpen,innerHatch:ship.airlock.inner,ground:shipGround},env.deckBlocked);
   if(!r.ok){this.status="通路に障害物・退避待ち";return;}
   item.hangarPose=restoreHangarPose(r.pose);item.hangarPose.wheelAngle=r.pose.wheelAngle;
   if(r.ready){go(next);}else this.periodic(step,env);
  };
  const surface=()=>{if(this.surfacePose)return this.surfacePose;const q=env.surfacePosition(item);return q?(this.surfacePose={speed:0,rpm:0,steer:0,engine:true,...q}):null;};
  const saveSurface=q=>{this.surfacePose=q;item.surfacePose={...env.snapshotSurface(q),trailerAngle:q.trailerAngle??0};this.periodic(step,env);};
  if(stage==="align-out"){align("seal-outer-out");return;}
  if(stage==="seal-outer-out"){gate("outer",false,"open-inner-out");return;}
  if(stage==="open-inner-out"){gate("inner",true,"chamber-out");return;}
  if(stage==="chamber-out"){const z=p?chamberTarget(p):null;move(z===null?null:{x:0,z,yaw:Math.PI},"close-inner-out");return;}
  if(stage==="close-inner-out"){if(!p||!fullyInChamber(p)){this.pause("減圧室に車両全体が収まっていません");return;}gate("inner",false,"open-outer-out");return;}
  if(stage==="open-outer-out"){gate("outer",true,"exit");return;}
  if(stage==="exit"){
   if(!p){this.pause("車両位置不明");return;}
   if(!ship.hatchOpen||ship.airlock.inner){this.pause("安全扉を確認してください");return;}
   if(canExitRamp(p)){
    const q=shipToSurfacePose(p,frame,ground);
    if(!q||drivingSurface(q,{surface:true,ground})===null||env.surfaceBlocked(p,q)){this.pause("ランプ先の地面に進入できません");return;}
    item.surfacePose={...env.snapshotSurface(q),trailerAngle:q.trailerAngle??0};item.hangarPose=null;this.surfacePose={...q,engine:true,speed:0,rpm:0,steer:0};go("seal-after-exit");return;
   }
   move({x:0,z:EXIT_RAMP.end+Math.max(3,item.spec.halfLength+.5),yaw:Math.PI},"exit");return;
  }
  if(stage==="seal-after-exit"){gate("outer",false,"mine");return;}
  if(stage==="mine"){
   // Mining controller owns world pose and actual cargo transactions while on land.
   const r=env.mine(this.returnRequested);
   if(r?.done){this.surfacePose=null;go("return-stow");}else if(r?.blocked){this.pause(r.message||"採掘停止");}else if(r?.message)this.status=r.message;
   return;
  }
  if(stage==="return-stow"){
   const a=approachArm(item.arm,DEFAULT_ARM,step);item.arm=a.arm;
   if(a.ready){this.surfacePose=null;go("align-in");}else this.periodic(step,env);return;
  }
  if(stage==="align-in"){align("return-staging");return;}
  if(stage==="return-open"){gate("outer",true,"return-approach");return;}
  if(stage==="return-staging"||stage==="return-approach"){
   let q=surface();if(!q){this.pause("地表の車両を確認できません");return;}
   const local=shipWorldToLocal(frame.x,frame.z,frame.yaw,q.x,q.z),head=wrap(q.yaw+frame.yaw);
   const axial=Math.min(Math.abs(head),Math.abs(wrap(head-Math.PI)))<.30;
   if(stage==="return-staging"&&Math.abs(local.x)<.6&&local.z>=EXIT_RAMP.end+2.2&&local.z<EXIT_RAMP.end+13&&axial){go("return-open");return;}
   if(stage==="return-approach"&&canEnterRamp(q,frame,ship.hatchOpen)&&axial&&Math.abs(q.trailerAngle??0)<.28){
    const l=surfaceToShipPose(q,frame,shipGround);if(!l){this.pause("ランプ接地不能");return;}
    item.hangarPose=restoreHangarPose(l);item.surfacePose=null;this.surfacePose=null;go("chamber-in");return;
   }
   // The approach lane is outside the enlarged hull, then aft of the ramp,
   // then the centreline. A straight reverse entry is also allowed.
   const end=EXIT_RAMP.end;
   let goal={x:0,z:end-3},forwardOnly=false;
   if(stage==="return-staging"){
    if(!this.returnLane){
     const side=local.x<0?-1:1;
     this.returnLane={side,phase:Math.abs(local.x)<.6&&axial?"direct":local.z>=end+17?"center":"aft"};
    }
    const lane=this.returnLane,sideX=lane.side*(SHIP_HALF_WIDTH+6);
    forwardOnly=lane.phase!=="direct";
    if(lane.phase==="aft"){
     goal={x:sideX,z:end+25};
     if(local.z>end+19&&Math.abs(local.x-sideX)<5)lane.phase="center";
    }else if(lane.phase==="center"){
     goal={x:0,z:end+16};
     if(Math.abs(local.x)<1.0&&local.z>end+12)lane.phase="entry";
    }else if(lane.phase==="entry")goal={x:0,z:end-5};
    else goal={x:0,z:end+5};
   }
   const target=shipLocalToWorld(frame.x,frame.z,frame.yaw,goal.x,goal.z);
   let remain=step;while(remain>1e-7){const delta=Math.min(.025,remain),before=q;q=surfaceGuidance(q,target,delta,env.stepDrive,{ground,blocked:env.surfaceBlocked},{radius:stage==="return-approach"?.05:.55,cruise:stage==="return-approach"?.23:.38,forwardOnly});this.stall=dist(before,q)<1e-5?this.stall+delta:0;remain-=delta;}
   saveSurface(q);
   if(this.stall>6){this.pause("帰庫経路に障害物：手動回収または再開してください");}
   return;
  }
  if(stage==="chamber-in"){
   if(!p||!ship.hatchOpen||ship.airlock.inner){this.pause("帰庫時の外ハッチ状態を確認してください");return;}
   const yaw=Math.abs(wrap(p.yaw))<Math.PI/2?0:Math.PI,z=chamberTarget({...p,yaw});
   move(z===null?null:{x:0,z,yaw},"close-outer-in");return;
  }
  if(stage==="close-outer-in"){if(!p||!fullyInChamber(p)){this.pause("車両全体を減圧室に収めてください");return;}gate("outer",false,"open-inner-in");return;}
  if(stage==="open-inner-in"){gate("inner",true,"park");return;}
  if(stage==="park"){
   const z=fleet.carousel.slot(item.bay+1).z;
   move(p?{x:0,z,yaw:p.yaw} :null,"turn");return;
  }
  if(stage==="turn"){const b=fleet.carousel.slot(item.bay+1);move({x:b.x,z:b.z,yaw:b.yaw},"seal-inner");return;}
  if(stage==="seal-inner"){if(ship.airlock.inner){gate("inner",false,"seal-inner");return;}item.hangarPose=null;item.crewStage=null;item.crewRecall=false;fleet.npcId=null;this.reset();this.status="自動帰庫完了・駐機";env.persist(true);env.complete?.();return;}
  this.pause("任務状態を確認してください");
 }
 periodic(dt,env){this.saveTime+=dt;if(this.saveTime>=2){this.saveTime=0;env.persist();}}
}
