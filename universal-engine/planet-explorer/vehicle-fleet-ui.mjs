import {mechDefenseCommand} from "./mech-defense.mjs?v=20261228-mech-arsenal";
import {launchMechCase,clearMechEffects} from "./mech-projectiles.mjs?v=20261228-mech-arsenal";
import {mechCargoAction,MECH_CARGO_LIMIT} from "./mech-cargo.mjs?v=20261228-mech-detail";
import {mechCanMount,mechReady,mechCapacity,mechEquipmentCommand,restoreMechSystems,resupplyMech,MECH_EVA_RADIUS,coolMechSystems,mechLockTarget,mechLockedContact,mechRadarTargets,mechTargetDistance,advanceMechWeaponCycle,mechWeaponState,repairMechHull} from "./mech-mission.mjs?v=20261228-mech-arsenal";
import {installMechSticks} from "./mech-stick-ui.mjs?v=20261228-mech-ops";
import {MECH_GEAR,mechCanUse} from "./crew-mech.mjs?v=20261228-mech-arsenal";
import {advanceArmProgram,rememberArmPoint,restoreArmPrograms,WORK_COMMANDS} from "./excavator-teach.mjs";
import {stepExcavatorArm,cargoMass,BUCKET_LIMIT_KG,BED_LIMIT_KG} from "./excavator-work.mjs";
import {usesDriveHUD,equipmentExtended} from "./vehicle-drive-controls.mjs?v=20261227-mech";
import {installFleetActions} from "./fleet-service.mjs?v=20261228-mech-arsenal";
import {shipFrame,shipToSurfacePose,surfaceToShipPose,canExitRamp,approachingRamp,surfaceHeight,surfaceHullBlocked} from "./buggy-surface-drive.mjs?v=20261223-defense-watch";
import {SHIP_STERN,EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20261223-defense-watch";
import {transactFleet,VEHICLE_BAYS,workshopObstacles} from "./vehicle-fleet.mjs?v=20261228-mech-arsenal";
export function installVehicleFleet(panel,model,ledger,getVoyage,getGround,log,onHatch,{container,readPedals,getSteer,halt,getSurfaceContext=()=>null,onSurfaceExit=()=>false,onSurfaceReturn=()=>false,cameraMode=null,syncCameraButton=()=>{},getMechMove=()=>({})}={}){
 const section=document.createElement("details");section.innerHTML=`<summary>購入・新造車両の運転</summary><small>探査バイク・採掘車・大型搭乗ロボは各1台を無料初期配備。</small>
 <details data-v-build><summary>新規製造</summary><label>車名 <input data-v-name value="自作探査車" maxlength="40"></label>
 <label>車輪数 <select data-v-count><option>2</option><option selected>4</option><option>6</option></select></label>
 <div data-v-roles></div><label>車軸Z位置 mm（前→後、カンマ区切り）<input data-v-axleZ value="-750,750"></label>
 <label>エンジンZ mm <input data-v-engineZ type="number" value="200"></label>
 <label>駆動方式 <select data-v-mode><option value="chain">チェーン</option><option value="gear">歯車</option><option value="direct">直結</option></select></label>
 <label>駆動車軸 <select data-v-driven></select></label><label>総減速比 <input data-v-ratio type="number" value="5" step=".1"></label><label>質量 kg <input data-v-mass type="number" value="250"></label>
 <button data-v-action="build">製造・駐車枠へ</button><small data-v-build-info></small></details>
 <label>車両 <select data-v-vehicle></select></label><small data-v-info></small><div><button data-v-action="mount">乗車</button><button data-v-action="dismantle">全分解・床へ</button></div>
 <div data-v-drive hidden><button data-v-action="engine">始動／停止</button> <button data-v-action="hatch">ハッチ</button> <button type="button" data-v-action="view" aria-pressed="false" hidden>視点: 1人称</button> <button type="button" data-v-action="center" hidden>正面</button>
 <label>アクセル <input data-v-throttle type="range" min="0" max="1" step=".05" value="0"></label>
 <label>ブレーキ <input data-v-brake type="range" min="0" max="1" step=".05" value="1"></label>
 <label>操舵 <input data-v-steer type="range" min="-1" max="1" step=".05" value="0"></label>
 <label><input data-v-reverse type="checkbox"><span data-v-reverse-label>後退</span></label><button data-v-action="stop">停止</button><button data-v-action="park">駐車・降車</button><small data-v-status></small><div data-v-arm hidden role="group" aria-label="シャベル操作">
 <style>
 [data-v-arm][hidden]{display:none!important}
 [data-v-arm] .excavator-buttons{display:flex;flex-direction:row-reverse;justify-content:space-between;gap:8px;align-items:flex-start}
 [data-v-arm] .excavator-axes,[data-v-arm] .excavator-actions{display:grid;grid-template-columns:repeat(2,minmax(70px,1fr));gap:4px;align-items:center}
 [data-v-arm] button{min-height:44px;padding:4px 7px;touch-action:none;pointer-events:auto;background:#10232fe8;color:white;border:1px solid #6595a1;border-radius:8px;font:600 12px/1.15 system-ui;white-space:nowrap;user-select:none;-webkit-user-select:none}
 [data-v-arm] button:active,[data-v-arm] button[aria-pressed="true"]{background:#267d88}
 [data-v-arm] button:disabled{opacity:.38}
 [data-v-arm] output{font-size:11px;color:#fff;text-shadow:0 1px 3px #000,0 0 4px #000;white-space:pre-line;text-align:right}
 @media(orientation:landscape){[data-v-arm] .excavator-buttons{justify-content:flex-start}}
 @media(max-width:350px){[data-v-arm] .excavator-axes,[data-v-arm] .excavator-actions{grid-template-columns:repeat(2,minmax(60px,1fr))}[data-v-arm] button{padding:4px;font-size:11px}}
 </style>
 <div class="excavator-buttons">
 <div class="excavator-axes">
 ${[["slew","旋回","←","→"],["boom","ブーム","↓","↑"],["stick","アーム","引く","伸ばす"],["bucket","バケット","閉","開"],["dump","荷台","↓","↑"]].map(([k,label,minus,plus])=>`<button type="button" data-arm-axis="${k}" data-arm-dir="-1" aria-label="${label} ${minus}">${label} ${minus}</button><button type="button" data-arm-axis="${k}" data-arm-dir="1" aria-label="${label} ${plus}">${label} ${plus}<output data-arm-value="${k}" style="display:block"></output></button>`).join("")}
 </div>
 <div class="excavator-actions">
 <button type="button" data-work="scoop">すくう</button><button type="button" data-auto-work="scoop" disabled>▶ すくう</button>
 <button type="button" data-work="load">積込</button><button type="button" data-auto-work="load" disabled>▶ 積込</button>
 <button type="button" data-work="unload">荷下ろし</button><button type="button" data-auto-work="unload" disabled>▶ 荷下ろし</button>
 <button type="button" data-teach aria-pressed="false">● 教示</button><button type="button" data-auto-stop>■ 中止</button>
 <button type="button" data-v-action="stow" style="grid-column:span 2">走行姿勢</button>
 </div></div>
 <output data-arm-target style="display:block"></output><output data-arm-cargo style="display:block"></output><output data-arm-status aria-live="polite" style="display:block;max-width:280px;margin-left:auto"></output></div></div>`;
  const surfacePanel=document.createElement("div");surfacePanel.hidden=true;surfacePanel.style.cssText="position:absolute;left:8px;bottom:92px;z-index:3601;max-width:min(310px,85vw);max-height:45vh;overflow:auto;background:#10232ff2;color:#fff;border:1px solid #6595a1;border-radius:8px;padding:8px";container?.append(surfacePanel);
 const arm=section.querySelector("[data-v-arm]");
 // Transparent button clusters, not a modal/window; empty space remains usable.
 arm.style.cssText="position:absolute;z-index:3610;left:8px;right:8px;top:8px;color:white;pointer-events:none";
 arm.open=false;
 container.append(arm);
 const quickActive=()=>!!model.fleet.drive&&usesDriveHUD(model.fleet.get(model.fleet.activeId)?.kind);
 let lookYaw=0,lookPitch=0,saveElapsed=0,pendingBoard=null;
 const mechSticks=installMechSticks(container);
 const mechPanel=document.createElement("div");mechPanel.hidden=true;mechPanel.id="mech-control";
 mechPanel.style.cssText="position:absolute;z-index:3612;right:8px;top:8px;color:#d9faff;max-width:min(54vw,255px);text-align:right;pointer-events:none";
 mechPanel.innerHTML=`<style>#mech-control button{pointer-events:auto;min-height:42px;border:1px solid #6caebf;border-radius:7px;background:#123448df;color:#fff;touch-action:none;margin:2px;padding:5px;font:600 12px system-ui}#mech-control button:disabled{opacity:.4}#mech-control button[aria-pressed=true]{background:#267d88}#mech-control output{display:block;font:12px monospace;text-shadow:0 1px 3px #000}#mech-control[hidden],#mech-visor[hidden]{display:none!important}</style><output data-state></output><div><button data-mech="stand">立ち上がる</button><button data-mech="inner">内ハッチ</button><button data-mech="pressure">減圧</button><button data-mech="outer">外ハッチ</button><button data-mech="eva">船外へ</button></div><div><button data-hold="up">↑ 跳躍 / 長押し飛行</button><button data-hold="down">↓ 降下</button><button data-hold="dash">走行 / ブースト</button><button data-mech="flight">飛行終了</button><button data-mech="boost">高速飛行 OFF</button><button data-mech="wave">大型ロボ WAVE</button></div><div><button data-use="shoulder"></button><button data-use="hand"></button><button data-mech="lock">照準ロック</button><button data-mech="nextTarget">目標切替</button><button data-mech="salvo">斉射 1</button><button data-mech="flare">FLARE</button><button data-mech="jam">JAM</button><button data-mech="combatgear">機関砲装備</button><button data-mech="hullrepair">機体修理</button><button data-mech="mode">戦闘</button><button data-mech="cargo">把持</button></div><output data-lock-state></output><output data-hit-state></output><output data-defense-state></output><output data-cargo-state></output><details style="pointer-events:auto"><summary>装備・整備</summary><label>肩部 <select data-equip="shoulder"></select></label><label>手持ち <select data-equip="hand"></select></label><div><select data-service-slot><option value="hand">手持ち</option><option value="shoulder">肩部</option></select></div><button data-mech="reload">装填</button><button data-mech="eject">排莢</button><button data-mech="repair">修理</button><button data-mech="resupply">格納庫補給</button><output data-gear-state></output></details>`;
 container?.append(mechPanel);
 const visor=document.createElement("div");visor.id="mech-visor";visor.hidden=true;visor.style.cssText="position:absolute;inset:0;z-index:3200;pointer-events:none;box-shadow:inset 0 0 0 6px #141f2c,inset 0 0 45px 15px #0b253980;border:2px solid #597e8d;box-sizing:border-box";
 visor.innerHTML='<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:22px monospace;color:#95fcf0;text-shadow:0 1px 4px #000">+</div><div style="position:absolute;left:14px;top:12px;font:11px monospace;color:#b1ffe5;text-shadow:0 1px 4px #000" data-camera-mode>M-01 / LIVE CAMERA</div><div style="position:absolute;left:50%;top:50%;width:68px;height:68px;border:1px dashed #9df3ef88;transform:translate(-50%,-50%);border-radius:50%" data-reticle></div><div style="position:absolute;left:10px;bottom:24%;background:#0a2438c9;border-left:3px solid #44cace;padding:8px;font:11px monospace;color:#c4ffff;line-height:1.6" data-telemetry></div><div data-cockpit style="position:absolute;left:14%;right:14%;bottom:0;height:9%;background:linear-gradient(170deg,#223b48cc,#0d141c);clip-path:polygon(0 60%,13% 0,87% 0,100% 60%,100% 100%,0 100%);border-top:2px solid #6fa0a6"></div>';
 container?.append(visor);
 const mechHeld=new Set(),cooldowns={shoulder:0,hand:0};
 const mechButton=k=>mechPanel.querySelector('[data-mech="'+k+'"]');
 for(const slot of ["shoulder","hand"]){const el=mechPanel.querySelector('[data-equip="'+slot+'"]');el.replaceChildren(...Object.entries(MECH_GEAR).filter(([,g])=>g.slot===slot).map(([id,g])=>new Option(g.name,id)));
 el.addEventListener("change",()=>{const f=model.fleet,item=f.get(f.activeId),p=f.drive;if(item?.kind!=="mech"||!mechReady(p)||!MECH_GEAR[el.value]||MECH_GEAR[el.value].slot!==slot)return;
 const old=item.gear;p.lockId=null;p.mineMode=false;item.gear={...old,[slot]:el.value};try{save();}catch{item.gear=old;log("装備の保存に失敗");}});}

 function releaseMech(){mechHeld.clear();firePointer=null;mechSticks.reset();for(const b of mechPanel.querySelectorAll("[data-hold]"))b.setAttribute("aria-pressed","false");}
 for(const b of mechPanel.querySelectorAll("[data-hold]")){const key=b.dataset.hold;let pointer=null;
  b.addEventListener("pointerdown",e=>{if(b.disabled||pointer!==null)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;b.setPointerCapture?.(pointer);mechHeld.add(key);b.setAttribute("aria-pressed","true");});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>{if(pointer===e.pointerId){pointer=null;mechHeld.delete(key);b.setAttribute("aria-pressed","false");}});
 }
 globalThis.window?.addEventListener("blur",releaseMech);document.addEventListener?.("visibilitychange",()=>{if(document.hidden)releaseMech();});
 const activeGear=(item,p,slot)=>{const g=MECH_GEAR[item.gear[slot]];return g?.mineTool&&p.mineMode?{...g,tool:"mine"}:g;};
 const aim=(p,g)=>g.range<=5?{...p,spec:{...p.spec,eyeHeight:Math.min(p.spec.eyeHeight,2.2)}}:p;
 const view=(p)=>[p.space?p.yaw:p.yaw-lookYaw,p.space?p.aimPitch:lookPitch];
 function targetFor(p,item,ctx,slot,lockId=null){
  const gear=activeGear(item,p,slot);if(!gear||gear.tool)return null;
  const [yaw,pitch]=view(p);const contacts=ctx?.mechContacts?.(p,gear)??[];return lockId?mechLockedContact(aim(p,gear),contacts,gear.range,lockId):mechLockTarget(aim(p,gear),contacts,gear.range,yaw,pitch);
 }
 function radarTargets(p,item,ctx){
  const range=Math.max(...["hand","shoulder"].map(slot=>{const g=activeGear(item,p,slot);return g&&!g.tool?g.range:0;}));
  return mechRadarTargets(p,ctx?.mechContacts?.(p,{})??[],range);
 }
 function focusTarget(p,target){
  if(!target){p.lockId=null;return;}
  const dx=target.x-p.x,dz=target.z-p.z,dy=target.y-p.y-(p.spec?.eyeHeight??4.42);
  p.lockId=target.id;p.yaw=Math.atan2(dx,-dz);lookYaw=0;lookPitch=Math.max(-1.25,Math.min(1.25,Math.atan2(dy,Math.hypot(dx,dz))));p.aimPitch=lookPitch;
 }
 function fireSlot(slot,quiet=false){
  const f=model.fleet,p=f.drive,item=f.get(f.activeId),ctx=getSurfaceContext();
  const deny=message=>{if(!quiet)log(message);return false;};
  if(item?.kind!=="mech"||!slot||!p)return deny("M-01に搭乗してください");
  if(!ctx?.canDrive||ctx.mechPaused||document.hidden)return deny("時間停止中：再開してから射撃");
  if((p.hull??200)<=0)return deny("機体停止：応急修理または格納庫へ戻ってください");
  if(!mechCanUse(p,f.surfaceActive))return deny("機体起動・着地姿勢の復帰を待ってください");
  if(cooldowns[slot]>0)return deny("次の射撃準備中");
  if(slot==="hand"&&item.mechCargo)return deny("把持中：荷下ろししてから使用してください");
  const id=item.gear[slot],gear=activeGear(item,p,slot);if(!gear)return deny("装備を選択してください");
  const before=restoreMechSystems(item.mechSystems),fire=mechEquipmentCommand(item.mechSystems,id,"fire",id==="missile"?(p.missileSalvo??1):1);
  if(!fire.ok)return deny(fire.message);
  const lock=p.lockId?targetFor(p,item,ctx,slot,p.lockId):null;
  const [yaw,pitch]=view(p);const r=ctx.mechAction?.({...gear,id,count:fire.fired??1},p,yaw,pitch,lock?.id??null);
  if(!r?.ok){item.mechSystems=before;return deny(r?.message??"装備を使用できません");}
  cooldowns[slot]=gear.cooldown;p.actionTime=gear.range<=5?.45:.24;p.actionSlot=slot;
  try{save();}catch{log("射撃済み：装備の保存に失敗。保存を再実行してください");}
  if(!quiet)log(r.message??"発射");return true;
 }
 const handFire=mechPanel.querySelector('[data-use="hand"]');let firePointer=null,lastPointer=0;
 handFire.addEventListener("pointerdown",e=>{const f=model.fleet;if(f.get(f.activeId)?.gear?.hand!=="autocannon"||handFire.disabled||firePointer!==null)return;e.preventDefault();e.stopPropagation();firePointer=e.pointerId;lastPointer=Date.now();handFire.setPointerCapture?.(firePointer);mechHeld.add("fire");fireSlot("hand");});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])handFire.addEventListener(event,e=>{if(e.pointerId===firePointer){firePointer=null;lastPointer=Date.now();mechHeld.delete("fire");}});
 mechPanel.addEventListener("click",e=>{e.stopPropagation();
  const slot=e.target.closest("[data-use]")?.dataset.use,cmd=e.target.closest("[data-mech]")?.dataset.mech;
  const f=model.fleet,p=f.drive,item=f.get(f.activeId),ctx=getSurfaceContext(),v=getVoyage(),i=v?.interior;
  if(item?.kind!=="mech"||!p||document.hidden||p.bootRemaining>0)return;
  if(cmd==="flight"){p.flightEngaged=false;p.boostMode=false;p.upHeld=0;mechHeld.delete("up");return;}
  if(cmd==="boost"){if(p.flightEngaged)p.boostMode=!p.boostMode;return;}
  if(cmd==="salvo"){const choices=[1,2,4,8],n=choices.indexOf(p.missileSalvo??1);p.missileSalvo=choices[(n+1)%choices.length];return;}
  if(cmd==="flare"||cmd==="jam"){
   if(!mechCanUse(p,f.surfaceActive)||ctx?.mechPaused||!ctx?.canDrive){log("機体起動・時間再開後に使用してください");return;}
   const before=restoreMechSystems(item.mechSystems),decoys=p.decoys?.slice(),serial=p.decoySerial;
   const r=mechDefenseCommand(item.mechSystems,p,cmd);if(r.ok){try{save();}catch{item.mechSystems=before;p.decoys=decoys;p.decoySerial=serial;log("防御装備の保存失敗");return;}}log(r.message);return;
  }
  if(cmd==="wave"){const r=ctx?.mechWaveStart?.();log(r?.message??r??"WAVE開始不可");if(r?.ok&&activeGear(item,p,"hand")?.tool&&!item.mechCargo){const old=item.gear;item.gear={...old,hand:"autocannon"};p.mineMode=false;try{save();log("戦闘用機関砲を装備しました");}catch{item.gear=old;log("装備の保存失敗");}}return;}
  if(cmd==="combatgear"){if(item.mechCargo)return;const before=item.gear;item.gear={...before,hand:"autocannon"};p.mineMode=false;try{save();}catch{item.gear=before;log("装備の保存失敗");}return;}
  if(cmd==="hullrepair"){if(!mechReady(p)||p.space||p.lift>.05||Math.abs(p.speed)>.1){log("地表で停止してから機体を修理してください");return;}const before=restoreMechSystems(item.mechSystems),r=repairMechHull(item.mechSystems);if(r.ok){try{save();}catch{item.mechSystems=before;log("修理の保存失敗");return;}p.hull=item.mechSystems.hull;}log(r.message);return;}
  if(cmd==="lock"||cmd==="nextTarget"){if(!mechCanUse(p,f.surfaceActive))return;const targets=radarTargets(p,item,ctx),sel=mechPanel.querySelector("[data-service-slot]").value||"shoulder";const index=targets.findIndex(t=>t.id===p.lockId);const target=cmd==="nextTarget"?targets.length?targets[(index+1)%targets.length]:null:p.lockId?null:targetFor(p,item,ctx,sel)||targetFor(p,item,ctx,"shoulder")||targets[0];focusTarget(p,target);log(target?"ロック："+target.name:targets.length?"ロック解除":"有効射程内に敵なし");return;}
  if(cmd==="mode"){if(!MECH_GEAR[item.gear.hand].mineTool)return;p.mineMode=!p.mineMode;p.lockId=null;return;}
  if(cmd==="cargo"){if(!mechReady(p))return;log(mechCargoAction(model,item,p,save).message);return;}
  if(cmd==="stand"){if(p.engine&&!f.surfaceActive&&!p.space)p.standRequested=true;return;}
  if(cmd==="inner"||cmd==="pressure"||cmd==="outer"){
   if(!v?.orbitalAirlockAllowed?.()||p.space||f.surfaceActive)return;
   if(cmd==="pressure"&&v.inChamber?.())i.suitOn=true;
   const r=cmd==="outer"?v.toggleHatch():v.airlockAction(cmd==="inner"?"inner":v.airlock.pressure>.5?"depress":"press");
   log(r?.message??"減圧室の状態を確認してください");return;
  }
  if(cmd==="eva"){
   if(!p.space&&v?.orbitalAirlockAllowed?.()&&v.interior.orbitalExterior&&p.z>=EXIT_RAMP.end-2&&Math.abs(p.x)<.8){
    clearMechEffects(p);f.drive={...p,y:0,z:EXIT_RAMP.end+.1,space:true,standRequested:true,mechStance:1,speed:0,spec:{...p.spec,eyeHeight:4.42}};log("M-01 船外活動開始");return;
   }
   if(p.space&&v?.interior?.orbitalExterior&&Math.abs(p.x)<.8&&Math.abs(p.y)<1.2&&Math.abs(p.z-EXIT_RAMP.end)<3&&Math.abs(p.speed)<.1){
    i.mechEVA=false;clearMechEffects(p);f.drive={...p,x:0,y:0,z:EXIT_RAMP.end-2.0,yaw:0,space:false,mechStance:.16,lift:0,vy:0,speed:0,spec:{...p.spec,eyeHeight:2.54}};log("船尾の足場へ帰艦しました");return;
   }
   log("減圧完了・外ハッチ開放後、船尾の中心へ移動してください");return;
  }
  if(cmd==="resupply"){
   const bay=f.bayPose(item.bay);if(!mechReady(p)||f.surfaceActive||p.space||Math.abs(p.speed)>.1||Math.hypot(p.x-bay.x,p.z-bay.z)>.7)return;
   const old=restoreMechSystems(item.mechSystems);const r=resupplyMech(item.mechSystems);try{save();}catch{item.mechSystems=old;log("補給の保存失敗");return;}p.fuel=p.charge=item.mechSystems.fuel;p.hull=item.mechSystems.hull;log(r.message);return;
  }
  if(cmd&&["reload","eject","repair"].includes(cmd)){
   if(!mechReady(p))return;const id=item.gear[mechPanel.querySelector("[data-service-slot]").value||"hand"],before=restoreMechSystems(item.mechSystems);
   const r=mechEquipmentCommand(item.mechSystems,id,cmd);if(r.ok){if(cmd==="eject"){p.ejectTime=.5;if(id!=="missile"&&mechCapacity(id))launchMechCase(p,mechPanel.querySelector("[data-service-slot]").value||"hand",view(p)[0]);}try{save();}catch{item.mechSystems=before;log("整備の保存失敗");return;}}log(r.message);return;
  }
  if(slot==="hand"&&item.gear.hand==="autocannon"&&Date.now()-lastPointer<350)return;
  if(slot)fireSlot(slot);
 });
 const held=new Map();let armBefore=null,targetElapsed=1,teaching=null,playback=null;
 const status=msg=>{arm.querySelector("[data-arm-status]").textContent=msg;log(msg);};
 function flushLevers(){
  held.clear();if(!armBefore)return true;
  const {item,before}=armBefore;armBefore=null;
  try{ledger.save(model.snapshot());return true;}catch{item.arm=before;teaching=null;playback=null;status("作業レバーの保存に失敗しました");return false;}
 }
 function cancelProgram(){teaching=null;playback=null;return flushLevers();}
 function teachPoint(item){
  if(!teaching)return;
  if(teaching.id!==item?.id||!rememberArmPoint(teaching.points,item.arm)){teaching=null;status("教示を中止しました（記録上限または車両変更）");}
 }
 function workReady(item,ctx){
  const f=model.fleet,v=getVoyage();
  return arm.open&&!document.hidden&&item?.kind==="excavator"&&!item.service?.removed&&f.activeId===item.id&&!!f.drive?.engine&&Math.abs(f.drive.speed)<=.05&&
   (f.surfaceActive?ctx?.canDrive&&item.surfacePose?.bodyId===ctx.bodyId:v?.active&&v.isGrounded?.());
 }
 function syncWorkButtons(item){
  const teach=arm.querySelector("[data-teach]");
  teach.textContent=teaching?"● 記録中":"● 教示";
  teach.setAttribute?.("aria-pressed",String(!!teaching));
  for(const b of arm.querySelectorAll("[data-auto-work]")){
   b.disabled=!item?.armPrograms?.[b.dataset.autoWork]||!!teaching;
   b.setAttribute?.("aria-pressed",String(playback?.command===b.dataset.autoWork));
  }
 }
 function applyArm(item,next){
  for(const k of Object.keys(next))if(next[k]!==item.arm[k]){
   if(!armBefore)armBefore={item,before:{...item.arm}};
   model.fleet.setArm(item.id,k,next[k]);
  }
 }
 function performWork(command,item,ctx,prefix=""){
  const r=ctx?.excavation?.perform(command,item.id);
  status(prefix+(r?.message||"採掘システムを利用できません"));return r?.ok===true;
 }
 function updateLevers(item,dt,ctx){
  if(!arm.open){cancelProgram();return;}
  syncWorkButtons(item);
  if(!workReady(item,ctx)){if(held.size||teaching||playback)status("作業停止：停車・エンジンONを確認");cancelProgram();return;}
  const fleet=model.fleet,dirs={};for(const [axis,dir] of held.values())dirs[axis]=(dirs[axis]||0)+dir;
  if(playback){
   if(playback.id!==item.id){cancelProgram();return;}
   const r=advanceArmProgram(item.arm,playback,dt);
   applyArm(item,r.arm);playback.index=r.index;
   if(r.done){const command=playback.command;playback=null;if(flushLevers())performWork(command,item,ctx);}
  }else if(held.size)applyArm(item,stepExcavatorArm(item.arm,dirs,dt));
  for(const el of arm.querySelectorAll("[data-arm-value]"))el.value=Math.round(item.arm[el.dataset.armValue])+"°";
  targetElapsed+=dt;if(targetElapsed>=.25){targetElapsed=0;const node=fleet.surfaceActive?ctx?.excavation?.target(fleet.drive,item.arm):null;
   arm.querySelector("[data-arm-target]").textContent=fleet.surfaceActive?(node?"掘削範囲内："+(node.name||"鉱床"):"掘削範囲内に岩なし"):"船内：採掘は地表で";
  }
  const cargo=ctx?.excavation?.cargo(item.id);
  arm.querySelector("[data-arm-cargo]").textContent="バケット "+cargoMass(cargo?.bucket)+"/"+BUCKET_LIMIT_KG+" kg ｜ 荷台 "+cargoMass(cargo?.bed)+"/"+BED_LIMIT_KG+" kg";
 }
 const armButton=e=>e.target.closest("[data-arm-axis]");
 const currentItem=()=>model.fleet.get(model.fleet.activeId);
 const press=(key,b)=>{
  const item=currentItem();if(!workReady(item,getSurfaceContext())||held.has(key))return;
  if(playback){if(!cancelProgram())return;status("半自動中止・手動操作");}
  teachPoint(item);held.set(key,[b.dataset.armAxis,+b.dataset.armDir]);
 };
 const release=key=>{if(!held.has(key))return;teachPoint(currentItem());held.delete(key);if(!held.size)flushLevers();};
 arm.addEventListener("pointerdown",e=>{const b=armButton(e);if(!b)return;e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);press(e.pointerId,b);});
 for(const name of ["pointerup","pointercancel","lostpointercapture"])arm.addEventListener(name,e=>{if(armButton(e)){release(e.pointerId);e.stopPropagation();}});
 arm.addEventListener("keydown",e=>{const b=armButton(e);if(!b||![" ","Enter"].includes(e.key))return;e.preventDefault();e.stopPropagation();press("key",b);});
 arm.addEventListener("keyup",e=>{if(armButton(e)&&[" ","Enter"].includes(e.key)){e.preventDefault();e.stopPropagation();release("key");}});
 arm.addEventListener("focusout",()=>release("key"));
 globalThis.window?.addEventListener("blur",cancelProgram);document.addEventListener?.("visibilitychange",()=>{if(document.hidden)cancelProgram();});

 const nearbySurface=()=>{
  const ctx=getSurfaceContext();if(!ctx?.canDrive||!ctx.controller?.nearGround)return [];
  return model.fleet.vehicles.filter(v=>{const p=model.fleet.surfacePosition(v,ctx);return p&&Math.hypot(ctx.controller.x-p.x,ctx.controller.z-p.z)<=3;});
 };
 const q=k=>section.querySelector("[data-v-"+k+"]"),num=k=>q(k).value.trim()===""?NaN:Number(q(k).value),fill=(el,items)=>{const old=el.value;el.replaceChildren(new Option("選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-6),i.id)));if(items.some(i=>i.id===old))el.value=old;};
 for(const el of section.querySelectorAll("label"))el.style.display="block";
 for(const el of section.querySelectorAll("input[type=number]"))el.style.width="74px";
 let stamp="",roleFields={};function roles(){const n=+q("count").value,m=n===2?2:n/2,defs=[["frame","フレーム代表部品"],...Array.from({length:n},(_,i)=>["wheel"+i,"車輪 "+(i+1)]),...Array.from({length:m},(_,i)=>["axle"+i,"車軸 "+(i+1)]),["drive","伝達部品"],["seat","座席"],["steering","操舵部品"],["brake","ブレーキ"],["throttle","アクセル"]];roleFields={};q("roles").replaceChildren();for(const [k,label] of defs){const l=document.createElement("label"),s=document.createElement("select");l.style.display="block";l.append(label+" ",s);q("roles").append(l);roleFields[k]=s;}q("driven").replaceChildren(...Array.from({length:m},(_,i)=>new Option(String(i+1),String(i))));q("driven").value=String(m-1);q("axleZ").value=m===3?"-1000,0,1000":"-750,750";stamp="";}
 roles();q("count").addEventListener("change",()=>{roles();refresh();});
 function refresh(){const f=model.floor,v=model.fleet,ids=JSON.stringify([f.parts.map(p=>p.id),v.vehicles.map(p=>[p.id,!!p.surfacePose])]);if(ids!==stamp){stamp=ids;for(const [k,el] of Object.entries(roleFields))fill(el,k.startsWith("wheel")||k.startsWith("axle")?f.parts.filter(p=>p.shape==="cylinder"&&!p.stock):f.parts);fill(q("vehicle"),v.vehicles.map(v=>({id:v.id,name:v.spec.name+(v.surfacePose?"（地表）":"")})));}q("build-info").textContent="床上エンジン "+(f.engine?.location==="floor"?"有":"無")+"｜空き駐車枠 "+(VEHICLE_BAYS.length-v.vehicles.length)+"｜外形判定・簡易走行モデル";const item=v.get(q("vehicle").value);q("info").textContent=item?.kind==="mech"?`大型二足歩行・駐車枠 ${"BCDEF"[item.bay]}`:item?` ${item.n}輪｜${item.spec.displacement} cc｜減速比 ${item.spec.ratio.toFixed(2)}｜地表最高 ${(item.spec.maxSpeed*3.6).toFixed(1)} km/h｜駐車枠 ${"BCDEF"[item.bay]}${item.kind?"｜購入車":""}`:"車両を選択";}
 const stop=()=>{q("throttle").value=0;q("brake").value=1;q("steer").value=0;};
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&i.z>-5&&i.z<SHIP_STERN-.2;};
 const save=()=>ledger.save(model.snapshot());
 function startControls(item,i){cancelProgram();stop();releaseMech();cooldowns.hand=cooldowns.shoulder=0;
 const quick=quickActive();
 if(quick){halt();if(item.kind!=="mech")model.fleet.drive.engine=true;panel.open=false;}
 arm.open=false;
 if(i){panel.open=!quick;section.open=!quick;q("vehicle").value=item.id;}
 if(i){i.buggyMounted=true;i.buggyQuickDrive=quick;i.pitch=0;i.buggyLookYaw=0;i.buggyHeading=model.fleet.drive.yaw;}q("drive").hidden=quick;arm.hidden=true;q("reverse-label").textContent=item?.kind==="motorcycle"?"低速後退（取り回し）":"後退";}
 function mountInHangar(item){
  const v=getVoyage();if(!item||!(item.kind==="mech"?mechCanMount(v):v?.isGrounded?.())||!model.fleet.mount(item.id,v.interior)){log("停車状態と部品の装着を確認してください");return;}
  refresh();startControls(item,v.interior);
 }
 function requestMount(item){if(item?.kind==="mech"){
  if(pendingBoard||!mechCanMount(getVoyage()))return;item.boarding=true;item.boardingProgress=0;pendingBoard={item,remaining:1.9};log("M-01 胸部ハッチ開放・搭乗中");return;
 }mountInHangar(item);}
 const actions=installFleetActions({container,model,getVoyage,log,save,mount:requestMount});
 function stopSurface(place=true){const fleet=model.fleet,ctx=getSurfaceContext(),p=fleet.drive;if(!fleet.surfaceActive||!p||!ctx)return false;
  if(place&&(Math.abs(p.speed)>.1||(p.lift??0)>.05)){log("停止してから降りてください");return false;}
  const frame=shipFrame(ctx.controller,ctx.site),side=p.spec.halfWidth+.62;
  const spot=[1,-1].map(k=>({x:p.x+k*Math.cos(p.yaw)*side,z:p.z+k*Math.sin(p.yaw)*side})).find(q=>Number.isFinite(surfaceHeight(ctx.controller,q.x,q.z))&&!surfaceHullBlocked({...p,...q},frame));
  if(place&&!spot){log("平坦で降車可能な場所に停止してください");return false;}
  cancelProgram();fleet.updateSurface(ctx);try{save();}catch{log("車両位置の保存に失敗しました");return false;}fleet.abort();clear(null);if(place)ctx.placePlayer(spot,p,0);return true;}
 const clear=i=>{mechSticks.setVisible(false);releaseMech();mechPanel.hidden=visor.hidden=true;cancelProgram();halt();arm.hidden=true;arm.open=false;if(i){i.buggyMounted=false;delete i.buggyQuickDrive;delete i.buggyEyeY;delete i.buggyHeading;delete i.buggyLookYaw;delete i.mechMounted;delete i.mechEVA;}q("drive").hidden=true;stop();};
 function driveAction(a){
 const v=getVoyage(),i=v?.interior,fleet=model.fleet;
 if(a==="arm"&&fleet.drive&&fleet.get(fleet.activeId)?.kind==="excavator"){
  if(!arm.open&&Math.abs(fleet.drive.speed)>.05){log("停止してから作業装置を開いてください");return;}
  cancelProgram();halt();targetElapsed=1;arm.open=!arm.open;arm.hidden=!arm.open;return;
 }
 if(fleet.drive){if(a==="center"){if(fleet.surfaceActive){lookYaw=lookPitch=0;}else if(i){i.buggyLookYaw=0;i.yaw=fleet.drive.yaw;i.pitch=0;}return;}if(a==="view"){if(["buggy","motorcycle","excavator","mech"].includes(fleet.get(fleet.activeId)?.kind))cameraMode?.toggle();syncCameraButton(section.querySelector('[data-v-action="view"]'));return;}if(a==="stow"){cancelProgram();const item=fleet.get(fleet.activeId),before={...item?.arm};if(item?.kind!=="excavator"||Math.abs(fleet.drive.speed)>.05||!fleet.drive.engine){log("停車・エンジンONで操作してください");return;}
 for(const [k,n] of Object.entries({slew:0,boom:22,stick:-45,bucket:-20,dump:0}))fleet.setArm(item.id,k,n);
 try{ledger.save(model.snapshot());}catch{item.arm=before;log("保存失敗：操作を取り消しました");}return;
 }if(a==="engine"){if(fleet.drive.bootRemaining>0||fleet.drive.space)return;cancelProgram();fleet.drive.engine=!fleet.drive.engine;if(quickActive())halt();else if(!fleet.drive.engine)stop();}else if(a==="stop"){cancelProgram();stop();}else if(a==="hatch"){if(fleet.surfaceActive||Math.abs(fleet.drive.speed)>.1||fleet.drive.z>SHIP_STERN-.5){log("船内で停止してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(!r?.ok)log(r?.message??"ハッチに近づいてください");}else if(a==="park"){if(fleet.drive.space){log("先に帰艦してください");return;}if(fleet.surfaceActive){stopSurface();return;}const item=fleet.get(fleet.activeId);if(!fleet.park()){log("元の駐車枠で停止してください");return;}clear(i);const spot=fleet.bayPose(item.bay);i.x=spot.x+Math.cos(spot.yaw)*(item.spec.halfWidth+.55);i.z=spot.z+Math.sin(spot.yaw)*(item.spec.halfWidth+.55);
 try{save();}catch{log("駐車状態の保存に失敗しました");}}return;}
 }
 arm.addEventListener("click",e=>{
  e.stopPropagation();
  const item=currentItem(),ctx=getSurfaceContext();
  if(e.target.closest('[data-v-action="stow"]')){driveAction("stow");return;}
  if(e.target.closest("[data-auto-stop]")){cancelProgram();status("作業中止");syncWorkButtons(item);return;}
  if(!workReady(item,ctx))return;
  if(e.target.closest("[data-teach]")){
   if(teaching){cancelProgram();status("教示を中止しました");}
   else if(cancelProgram()){teaching={id:item.id,points:[]};teachPoint(item);status("記録中：手動操作後、すくう・積込・荷下ろしを押して登録");}
  }else{
   const auto=e.target.closest("[data-auto-work]"),manual=e.target.closest("[data-work]");
   if(auto&&WORK_COMMANDS.includes(auto.dataset.autoWork)){
    const command=auto.dataset.autoWork,points=restoreArmPrograms(item.armPrograms)[command];
    if(points&&!teaching&&cancelProgram()){playback={id:item.id,command,points,index:0};status("半自動運転中");}
   }else if(manual&&WORK_COMMANDS.includes(manual.dataset.work)){
    const command=manual.dataset.work;
    playback=null;teachPoint(item);
    if(!flushLevers())return;
    let prefix="";
    if(teaching&&teaching.id===item.id){
     const points=teaching.points;teaching=null;
     // Save teaching independently of resource availability; replay still
     // performs the same physical reach/cargo/context checks as manual work.
     const old=item.armPrograms;item.armPrograms={...restoreArmPrograms(old),[command]:points};
     try{ledger.save(model.snapshot());prefix="教示保存："+manual.textContent+" ｜ ";}catch{item.armPrograms=old;status("教示の保存に失敗しました");return;}
    }
    performWork(command,item,ctx,prefix);
   }
  }
  syncWorkButtons(item);
 });

 section.addEventListener("click",e=>{
 e.stopPropagation();const b=e.target.closest("button[data-v-action]");if(!b||model.drive)return;
 const a=b.dataset.vAction,v=getVoyage(),i=v?.interior,fleet=model.fleet,id=q("vehicle").value;
 if(fleet.drive){driveAction(a);return;}
 if(!v?.active&&a==="mount"){
 const item=fleet.get(id),ctx=getSurfaceContext(),p=item&&fleet.surfacePosition(item,ctx);
 if(!p||!nearbySurface().includes(item)||model.fleetError||model.surfaceActive){log("地表の所有車両へ近づいてください");return;}
 if(!fleet.mountAt(item,p,true))return;lookYaw=lookPitch=0;startControls(item,null);return;
 }
 if(!near())return;
 if(a==="mount"){if(model.fleetError||!(fleet.get(id)?.kind==="mech"?mechCanMount(v):v.isGrounded?.())){log("着陸中に選択車両へ近づいてください");return;}const item=fleet.get(id);if(item?.kind==="mech"){requestMount(item);return;}if(!fleet.mount(id,i)){log("着陸中に選択車両へ近づいてください");return;}startControls(item,i);return;}
 const result=transactFleet(model,ledger,(fleet,floor)=>{if(a==="dismantle")fleet.dismantle(floor,id);else if(a==="build"){const n=+q("count").value,m=n===2?2:n/2,rs={frame:[roleFields.frame.value],wheels:Array.from({length:n},(_,i)=>roleFields["wheel"+i].value),axles:Array.from({length:m},(_,i)=>roleFields["axle"+i].value),...Object.fromEntries(["drive","seat","steering","brake","throttle"].map(k=>[k,roleFields[k].value]))};fleet.build(floor,rs,{name:q("name").value,axleZ:q("axleZ").value.split(",").map(s=>s.trim()===""?NaN:Number(s)/1000),engineZ:num("engineZ")/1000,driveMode:q("mode").value,driveAxle:+q("driven").value,ratio:num("ratio"),mass:num("mass")});}else throw Error("操作不正");});log(result.message);refresh();});
 q("vehicle").addEventListener("change",refresh);panel.append(section);refresh();
 return {
 get surfaceLook(){return {yaw:lookYaw,pitch:lookPitch};},
 turnSurface(dx,dy){if(!model.fleet.surfaceActive)return false;lookYaw=Math.atan2(Math.sin(lookYaw+dx*.006),Math.cos(lookYaw+dx*.006));lookPitch=Math.max(-1.25,Math.min(1.25,lookPitch-dy*.004));if(model.fleet.drive?.spec?.mech)model.fleet.drive.aimPitch=lookPitch;return true;},
 saveSurface(){const ctx=getSurfaceContext();if(model.fleet.surfaceActive&&model.fleet.updateSurface(ctx))save();},
 driveAction,
 get quickActive(){return quickActive();},
 get armOpen(){return arm.open;},
 get approachVisible(){return actions.visible;},
 setParking(active){if(active){mechSticks.setVisible(false);releaseMech();mechPanel.hidden=visor.hidden=true;}if(active&&arm.open){cancelProgram();arm.open=false;arm.hidden=true;}surfacePanel.inert=active;if(active)surfacePanel.hidden=true;},
 stopInputs(){releaseMech();cancelProgram();stop();},
 finishParking(i){clear(i);section.open=false;panel.open=false;},
 parkSurface(){return stopSurface(false);},
 update(dt){
 if(pendingBoard){
  const v=getVoyage(),i=v?.interior,m=pendingBoard.item,at=model.fleet.bayPose(m.bay);
  if(!mechCanMount(v)||!i||i.deck!=="lower"||Math.hypot(i.x-at.x,i.z-at.z)>2.5||model.carousel.moving||model.drive||model.fleet.drive||document.hidden||m.service?.removed){m.boarding=false;delete m.boardingProgress;pendingBoard=null;}
  else{pendingBoard.remaining-=Math.max(0,dt||0);const r=pendingBoard.remaining;m.boardingProgress=Math.max(0,Math.min(1,(1.9-r)/.65,r/.65));if(r<=0){m.boarding=false;delete m.boardingProgress;pendingBoard=null;mountInHangar(m);}}
 }
 actions.update();
 const v=getVoyage(),i=v?.interior,fleet=model.fleet;if(!v?.active&&!fleet.drive&&!model.drive){const resume=getSurfaceContext();if(fleet.resumeMechFlight?.(resume)){const p=fleet.drive;lookYaw=0;lookPitch=p.aimPitch??0;resume.placePlayer(p,p,0);log("M-01：保存した飛行状態から再開");}}if(fleet.npcId){mechPanel.hidden=visor.hidden=true;mechSticks.setVisible(false);section.hidden=true;section.open=false;surfacePanel.hidden=true;arm.hidden=true;cancelProgram();return;}const outside=!v?.active,nearby=outside?nearbySurface():[],showOutside=outside&&!model.surfaceActive&&(fleet.surfaceActive||nearby.length>0);
 const quick=quickActive();
 surfacePanel.hidden=quick||!showOutside;
 if(showOutside&&!quick&&section.parentNode!==surfacePanel){surfacePanel.append(section);section.open=true;if(!fleet.drive&&nearby[0])q("vehicle").value=nearby[0].id;}
 else if(!outside&&section.parentNode!==panel){panel.append(section);section.open=!!fleet.drive&&!quick;if(fleet.drive&&!quick)panel.open=true;}
 section.hidden=quick||!!model.drive||outside&&!showOutside;if(section.hidden)section.open=false;
 q("build").hidden=!!fleet.drive||outside;section.querySelector('[data-v-action="dismantle"]').hidden=outside;
 section.querySelector('[data-v-action="hatch"]').hidden=outside;
 section.querySelector('[data-v-action="park"]').textContent=outside?"停止・降車":"駐車・降車";
 if(section.open)refresh();const ctx=getSurfaceContext();for(const item of fleet.vehicles)if(item.kind==="excavator")item.excavationCargo=ctx?.excavation?.cargo(item.id);if(!fleet.drive){mechPanel.hidden=visor.hidden=true;mechSticks.setVisible(false);cancelProgram();arm.open=false;arm.hidden=true;return;}
 if(!fleet.surfaceActive&&(!v?.active||!i||!(fleet.get(fleet.activeId)?.kind==="mech"?mechCanMount(v):v.isGrounded?.()))){fleet.abort();clear(i);return;}
 if(!quick&&((!outside&&!panel.open)||!section.open||document.hidden))stop();
 const item=fleet.get(fleet.activeId),viewButton=section.querySelector('[data-v-action="view"]');
 viewButton.hidden=!["buggy","motorcycle","excavator","mech"].includes(item?.kind)||!cameraMode;section.querySelector('[data-v-action="center"]').hidden=viewButton.hidden;syncCameraButton(viewButton);
 if(item?.kind==="excavator")updateLevers(item,dt,ctx);else if(arm.open){cancelProgram();arm.open=false;arm.hidden=true;}
 const unsafe=equipmentExtended(item);
 const mech=item?.kind==="mech";
 const frame=ctx&&shipFrame(ctx.controller,ctx.site),ground=ctx&&( (x,z)=>surfaceHeight(ctx.controller,x,z) );
 let input=quick?readPedals(fleet.drive,fleet.surfaceActive?(ctx?.steer??0):getSteer(),unsafe||arm.open):
  {throttle:unsafe||arm.open?0:+q("throttle").value,brake:unsafe||arm.open?1:+q("brake").value,steer:+q("steer").value,reverse:q("reverse").checked};
 if(mech){
  const p=fleet.drive,orbit=!fleet.surfaceActive&&!!v?.orbitalAirlockAllowed?.();
  const m=fleet.surfaceActive?ctx?.mechMove??{}:getMechMove(),stick=mechSticks.input();
  const move=stick.active?stick:m;
  input={...input,forward:move.forward??0,side:move.side??0,turn:stick.turn||m.turn||0,look:stick.look||0,up:mechHeld.has("up"),down:mechHeld.has("down"),dash:mechHeld.has("dash")||!!(p.flightEngaged&&p.boostMode),carrying:!!item.mechCargo,disabled:document.hidden||ctx?.mechPaused};
  if(i){i.mechMounted=true;i.mechEVA=!!p.space;}
  if(p.bootRemaining<=0&&mechReady(p)&&!p.space){if(fleet.surfaceActive){if(stick.turn)lookYaw=0;lookPitch=Math.max(-1.25,Math.min(1.25,lookPitch+stick.look*dt*1.3));}else if(i){if(stick.turn)i.buggyLookYaw=0;i.pitch=Math.max(-1.25,Math.min(1.25,(i.pitch??0)+stick.look*dt*1.3));}}
  mechSticks.setVisible(true);mechPanel.hidden=false;visor.hidden=false;
  const third=!!cameraMode?.thirdPerson;visor.style.boxShadow=third?"none":"inset 0 0 0 6px #141f2c,inset 0 0 45px 15px #0b253980";visor.style.borderColor=third?"transparent":p.sonicTime>0?"#d5f7ff":p.actionTime>0?"#f9bc66":"#597e8d";
  visor.querySelector("[data-cockpit]").hidden=third;visor.querySelector("[data-camera-mode]").textContent=third?"M-01 / THIRD PERSON":"M-01 / LIVE CAMERA";
  mechPanel.querySelector("[data-state]").textContent=((p.hull??200)<=0?"機体停止・応急修理 ｜ ":ctx?.mechPaused?"時間停止中 ｜ ":"")+(p.ejectTime>0?"排莢 ｜ ":"")+(p.bootRemaining>0?"M-01 起動 "+Math.floor((5-p.bootRemaining)*20)+"%":!p.standRequested?"起動完了・立ち上がる":p.space?"船外 ｜ "+Math.round(Math.hypot(p.x,p.y,p.z))+"/"+MECH_EVA_RADIUS+" m":(fleet.surfaceActive?(p.landingRemaining>0?"着地・姿勢復帰":p.lift>.1?(p.freeSpace?"宇宙空間 ":p.boost?"ブースト ":p.thrust?"飛行 ":p.flightMode==="jump"?"ジャンプ ":"自由落下 ")+(p.lift>=1000?(p.lift/1000).toFixed(2)+" km":p.lift.toFixed(1)+" m"):p.flightMode==="run"?"走行":"歩行"):"低姿勢歩行")+" ｜ 燃料 "+Math.round(p.fuel??100)+"% ｜ 機体 "+Math.round(p.hull??200)+"/200");
  mechButton("flight").hidden=!fleet.surfaceActive||!p.flightEngaged;mechButton("boost").hidden=!fleet.surfaceActive||!p.flightEngaged;mechButton("boost").textContent="高速飛行 "+(p.boostMode?"ON":"OFF");mechButton("boost").setAttribute?.("aria-pressed",String(!!p.boostMode));mechButton("wave").hidden=!fleet.surfaceActive;mechButton("wave").disabled=!ctx?.mechWaveAvailable||!mechReady(p);mechButton("wave").textContent=ctx?.mechWaveLabel||"大型ロボ WAVE";
  mechButton("stand").hidden=p.standRequested||fleet.surfaceActive||p.space;mechButton("stand").disabled=!p.engine||p.bootRemaining>0;
  for(const cmd of ["inner","pressure","outer","eva"]){const b=mechButton(cmd);b.hidden=!orbit||p.space&&cmd!=="eva";b.disabled=!mechReady(p);}
  mechButton("pressure").textContent=(v?.airlock?.pressure??1)>.5?"減圧":"再与圧";
  mechButton("eva").textContent=p.space?"帰艦":"船外へ";
  if(!document.hidden&&!ctx?.mechPaused)coolMechSystems(item.mechSystems,dt);
  const lock=p.lockId?(targetFor(p,item,ctx,"shoulder",p.lockId)||targetFor(p,item,ctx,"hand",p.lockId)):null;
  if(!lock)p.lockId=null;
  const scan=radarTargets(p,item,ctx);mechPanel.querySelector("[data-lock-state]").textContent=lock?"LOCK ◆ "+lock.name+" HP "+lock.hp+"/"+(lock.maxHp??"?")+" / "+Math.round(mechTargetDistance(p,lock))+"m":"照準：フリー / 敵 "+scan.length+"機";
  mechPanel.querySelector("[data-hit-state]").textContent=p.lastMechHit?.seconds>0?p.lastMechHit.message:"";
  const defense=item.mechSystems.defense,ready=mechCanUse(p,fleet.surfaceActive)&&!ctx?.mechPaused;
  mechButton("salvo").hidden=item.gear.shoulder!=="missile";mechButton("salvo").textContent="斉射 "+(p.missileSalvo??1)+"発";
  mechButton("flare").textContent="FLARE "+defense.flares+(defense.flareCooldown>0?" / "+Math.ceil(defense.flareCooldown)+"s":"");mechButton("flare").disabled=!ready||!defense.flares||defense.flareCooldown>0;
  mechButton("jam").textContent=defense.jamTime>0?"JAM "+Math.ceil(defense.jamTime)+"s":defense.jamCooldown>0?"JAM待機 "+Math.ceil(defense.jamCooldown)+"s":"JAM";mechButton("jam").disabled=!ready||defense.jamCooldown>0;
  mechPanel.querySelector("[data-defense-state]").textContent=((p.incoming??[]).some(m=>!m.decoy&&!m.broken)?"⚠ 接近中の誘導弾 "+p.incoming.filter(m=>!m.decoy&&!m.broken).length+" ｜ ":"")+(p.defenseFeedbackTime>0?p.defenseFeedback:"");
  mechButton("lock").disabled=!mechCanUse(p,fleet.surfaceActive);mechButton("nextTarget").disabled=!mechCanUse(p,fleet.surfaceActive);mechButton("combatgear").hidden=item.gear.hand==="autocannon"||!fleet.surfaceActive;mechButton("hullrepair").hidden=(p.hull??200)>=200;mechButton("hullrepair").textContent="機体修理 ("+item.mechSystems.kits+")";
  mechButton("lock").textContent=lock?"ロック解除":"照準ロック";
  visor.querySelector("[data-reticle]").style.borderColor=lock?"#ffbe54":"#9df3ef88";
  mechButton("mode").hidden=!MECH_GEAR[item.gear.hand].mineTool;mechButton("mode").textContent=p.mineMode?"採掘モード":"戦闘モード";
  mechButton("cargo").hidden=fleet.surfaceActive||p.space;mechButton("cargo").textContent=item.mechCargo?"荷下ろし":"把持";
  mechPanel.querySelector("[data-cargo-state]").textContent=item.mechCargo?"把持 "+Math.round(item.mechCargo.kg)+"/"+MECH_CARGO_LIMIT+"kg":"";
  visor.querySelector("[data-telemetry]").textContent="SPD "+Math.round(Math.hypot(p.speed??0,p.vy??0)*3.6)+" km/h"+(p.airDensity>0.0001?" M"+(p.mach??0).toFixed(2):"")+ "　ALT "+(p.lift>=1000?(p.lift/1000).toFixed(2)+" km":Math.round(p.lift??0)+" m")+"　FUEL "+Math.round(p.charge??100)+"%";
  for(const slot of ["hand","shoulder"]){
   if(!document.hidden&&!ctx?.mechPaused){
    cooldowns[slot]=Math.max(0,cooldowns[slot]-dt);
    const id=item.gear[slot],before=restoreMechSystems(item.mechSystems),event=advanceMechWeaponCycle(item.mechSystems,id,dt);
    if(event){try{save();if(event==="eject"){p.ejectTime=.5;if(id!=="missile")launchMechCase(p,slot,view(p)[0]);}if(event==="reload")log(MECH_GEAR[id].name+"：自動装填完了");}catch{item.mechSystems=before;log("装填・排莢の保存失敗");}}
   }
   const id=item.gear[slot],gear=MECH_GEAR[id],g=item.mechSystems.equipment[id],cap=mechCapacity(id),b=mechPanel.querySelector('[data-use="'+slot+'"]'),status=mechWeaponState(item.mechSystems,id);
   b.textContent=gear.name+(cap?" "+g.loaded+"/"+cap+" 予備 "+g.reserve+" / 熱 "+Math.round(g.heat)+"%":"")+(status==="射撃可能"?"":" ｜ "+status);
   // Do not disable the held trigger on cooldown/heat; it can resume when ready.
   b.disabled=!mechCanUse(p,fleet.surfaceActive)||!!ctx?.mechPaused||slot==="hand"&&!!item.mechCargo;
   const el=mechPanel.querySelector('[data-equip="'+slot+'"]');if(el.value!==id)el.value=id;el.disabled=!mechReady(p);
  }
  if(mechHeld.has("fire")&&item.gear.hand==="autocannon")fireSlot("hand",true);
  const id=item.gear[mechPanel.querySelector("[data-service-slot]").value||"hand"],g=item.mechSystems.equipment[id];
  mechPanel.querySelector("[data-gear-state]").textContent="耐久 "+Math.round(g.condition)+"% ｜ 予備 "+g.reserve+" ｜ 修理 "+item.mechSystems.kits+(g.jam?" ｜ 故障":g.spent?" ｜ 排莢待ち":"");
  for(const b of mechPanel.querySelectorAll('[data-hold="up"],[data-hold="down"],[data-hold="dash"]'))b.disabled=!(fleet.surfaceActive||p.space)||!mechReady(p);
  for(const cmd of ["reload","eject","repair"])mechButton(cmd).disabled=!mechReady(p);
  const bay=fleet.bayPose(item.bay),atBay=!fleet.surfaceActive&&!p.space&&Math.abs(p.speed)<.1&&Math.hypot(p.x-bay.x,p.z-bay.z)<.7;
  mechButton("resupply").hidden=!atBay;mechButton("resupply").disabled=!mechReady(p);
 }else{mechPanel.hidden=visor.hidden=true;mechSticks.setVisible(false);}
 if(mech&&(document.hidden||ctx?.mechPaused))return;
 if(mech&&fleet.drive.space){
  let remaining=Math.min(.16,Math.max(0,dt));while(remaining>1e-6){const step=Math.min(.025,remaining);fleet.tick(input,step,{space:true,blocked:(a,b)=>Math.abs(b.x)<12&&b.z>-17&&b.z<EXIT_RAMP.end-1&&b.y<9&&b.y>-4||ctx?.mechSpaceBlocked?.(a,b)});remaining-=step;}
  const p=fleet.drive;if(!document.hidden&&!ctx?.mechPaused){ctx?.mechCombatStep?.(p,dt);saveElapsed+=dt;if(saveElapsed>=5){saveElapsed=0;try{save();}catch{log("機体状態の保存に失敗しました");}}}Object.assign(i,{buggyMounted:true,buggyQuickDrive:true,mechMounted:true,mechEVA:true,deck:"lower",x:p.x,z:p.z,yaw:p.yaw,pitch:p.aimPitch,buggyLookYaw:0,buggyHeading:p.yaw,buggyEyeY:p.y+p.spec.eyeHeight});
  return;
 }
 if(fleet.surfaceActive){
  if(!ctx||!ctx.canDrive||item.surfacePose?.bodyId!==ctx.bodyId){stopSurface(false);return;}
  const old=fleet.drive;let remaining=Math.min(.16,Math.max(0,dt));while(remaining>1e-6){const step=Math.min(.025,remaining);
   fleet.tick(input,step,{surface:true,ground,flightGround:mech?ctx.flightGround:undefined,flightEnvironment:mech?ctx.flightEnvironment:undefined,blocked:(a,b)=>((b.lift??0)<10&&surfaceHullBlocked(b,frame))||((b.lift??0)<3&&ctx.blocked?.(a,b))});remaining-=step;}
  const p=fleet.drive;if(mech&&!document.hidden&&!ctx.mechPaused)ctx.mechCombatStep?.(p,dt);if(mech&&(p.sonicSerial??0)>(old.sonicSerial??0))ctx.mechSonic?.(p);if(mech&&(p.landingSerial??0)>(old.landingSerial??0))ctx.mechLanding?.(p);fleet.updateSurface(ctx);
  if((p.lift??0)<.05&&frame&&ctx.site?.hatchOpen&&approachingRamp(p,old,frame,true)){
   const local=surfaceToShipPose(p,frame,getGround);if(local){if(mech){clearMechEffects(local);local.flightEngaged=false;local.freeSpace=false;local.vx=local.vz=0;local.upHeld=0;local.mechStance=.16;local.lift=local.vy=0;local.spec={...local.spec,eyeHeight:2.18};}const oldPose=item.surfacePose;item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=local;
    if(onSurfaceReturn(local,lookYaw,lookPitch)){const interior=getVoyage()?.interior;if(interior)interior.buggyQuickDrive=quick;try{save();}catch{log("車両位置の保存に失敗しました");}return;}
    item.surfacePose=oldPose;fleet.surfaceActive=true;fleet.drive=p;
   }
  }
  ctx.placePlayer(p,p,lookYaw);saveElapsed+=dt;if(saveElapsed>=5){saveElapsed=0;try{save();}catch{log("車両位置の保存に失敗しました");}}
 }else{
  const orbital=mech&&v.orbitalAirlockAllowed?.();
  fleet.tick(input,dt,{hatch:v.hatchOpen,innerHatch:v.airlock?.inner!==false,ground:orbital?()=>0:getGround,blocked:orbital?(a,b)=>b.z>EXIT_RAMP.end-1.7:undefined},workshopObstacles(model));
  const p=fleet.drive;
  if(!orbital&&canExitRamp(p)&&frame&&-Math.cos(p.yaw)*p.speed>0){const world=shipToSurfacePose(p,frame,ground);if(world){if(mech)clearMechEffects(world);fleet.drive=world;fleet.surfaceActive=true;fleet.updateSurface(ctx);lookYaw=-(i.buggyLookYaw??0);lookPitch=i.pitch??0;
   if(onSurfaceExit(world,lookYaw,lookPitch)){try{save();}catch{log("車両位置の保存に失敗しました");}return;}
   item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=p;
  }}
  i.buggyMounted=true;i.buggyQuickDrive=quick;i.mechMounted=mech;i.mechEVA=false;i.deck="lower";i.x=p.x;i.z=p.z;i.buggyHeading=p.yaw;i.yaw=p.yaw+(i.buggyLookYaw??0);i.buggyEyeY=p.y+(p.spec?.eyeHeight??(item?.kind==="excavator"?1.85:1.35));
 }
 const p=fleet.drive;q("status").textContent=(p.engine?"ON":"OFF")+"｜"+(Math.abs(p.speed)*3.6).toFixed(1)+" km/h｜"+Math.round(p.rpm)+" rpm"+(unsafe?"｜作業装置を初期位置へ":"");
 }};
}
