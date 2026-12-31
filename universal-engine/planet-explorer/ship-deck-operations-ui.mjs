import {paintOpticalScope} from "./ship-radar.mjs?v=20261223-defense-watch";
import {MODULES,isMachineGun,stationNear,INNER_HATCH_Z,roofAirlockNear,roofEquipmentNear} from "./ship-deck-operations.mjs?v=20261231-m01-utility";
export function installDeckOperationsUI({getVoyage,getCombat,notify,onAirlock,onRoofAirlock,onOuter,onFire,getTargets=()=>[]}){
 const host=document.querySelector(".canvas-wrap");if(!host)return {update(){}};
 const root=document.createElement("details");root.id="ship-deck-ops";root.hidden=true;
 root.style.cssText="position:absolute;z-index:3604;right:8px;top:120px;max-width:min(300px,72vw);max-height:58vh;overflow:auto;background:#102c3aee;border:1px solid #6a9eab;border-radius:8px;color:#e4f7ff;font:12px system-ui;padding:8px;touch-action:manipulation";
 root.innerHTML='<summary></summary><div data-content></div>';host.append(root);
 const content=root.querySelector("[data-content]");const title=root.querySelector("summary");
 const direct=document.createElement("div");direct.id="ship-turret-direct-controls";direct.hidden=true;
 // Transparent layout only: every button/handwheel is its own touch target.
 direct.style.cssText="position:absolute;z-index:3604;right:8px;top:clamp(60px,17%,120px);max-width:calc(100% - 16px);color:#e4f7ff;font:12px system-ui;pointer-events:none";
 host.append(direct);
 const reticle=document.createElement("div");reticle.hidden=true;reticle.setAttribute?.("aria-label","照準視点中央");reticle.style.cssText="position:absolute;z-index:3603;left:50%;top:50%;width:34px;height:34px;box-sizing:border-box;border:1px solid #9affd9;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;color:#baffdf;text-shadow:0 1px 3px #000;text-align:center;font:24px/32px monospace";reticle.textContent="+";host.append(reticle);
 let key="",status=null,lastPlace=null,turretView=null;
 globalThis.addEventListener?.("blur",()=>turretView?.stopHold?.());
 document.addEventListener?.("visibilitychange",()=>{if(document.hidden)turretView?.stopHold?.();});
 const run=fn=>{const result=fn();if(result?.message)notify(result.message);const v=getVoyage(),c=getCombat(v);if(v&&c)v.shipSystems=c.systemSnapshot();update(true);return result;};
 const button=(name,fn,disabled=false)=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.disabled=disabled;b.style.cssText="min-height:40px;margin:2px;padding:5px;border:1px solid #6c97a5;border-radius:6px;background:#20566b;color:white";b.onclick=e=>{e.stopPropagation();run(fn);};content.append(b);return b;};
 const line=t=>{const el=document.createElement("div");el.textContent=t;content.append(el);return el;};
 // Like the machine-tool C/B handwheels: relative circular movement,
 // with degree readouts and a double-tap large view.
 const dial=(row,label,initial,min,max,fn)=>{
  const wrap=document.createElement("div");wrap.style.cssText="display:grid;justify-items:center;gap:4px;min-width:0;pointer-events:auto";
  const out=document.createElement("output");out.style.cssText="font-variant-numeric:tabular-nums;white-space:nowrap;text-shadow:0 1px 3px #000,0 0 4px #000";
  const knob=document.createElement("button");knob.type="button";knob.setAttribute("aria-label",label+" ダイヤル");knob.setAttribute("role","slider");
  knob.style.cssText="position:relative;width:78px;height:78px;border:1px solid #a5bac5;border-radius:50%;background:repeating-conic-gradient(#abc0cb 0deg 1.5deg,transparent 1.5deg 30deg),radial-gradient(circle,#395361 0 60%,#233745 61%);touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;padding:0";
  const rotor=document.createElement("span");rotor.style.cssText="position:absolute;inset:12%;border-radius:50%;background:#476372;pointer-events:none;box-shadow:inset 0 0 0 2px #7593a3";
  const marker=document.createElement("span");marker.style.cssText="position:absolute;top:5%;left:calc(50% - 3px);width:6px;height:24%;background:#ffd17d;border-radius:3px;pointer-events:none";rotor.append(marker);knob.append(rotor);
  const rate=min===-180?360:90;
  let value=initial,rotation=0,drag=null,lastTap=-Infinity,large=false;
  const refresh=()=>{out.textContent=label+" "+value.toFixed(1)+"°";rotor.style.transform="rotate("+rotation+"deg)";knob.setAttribute("aria-valuemin",min);knob.setAttribute("aria-valuemax",max);knob.setAttribute("aria-valuenow",value.toFixed(1));};
  const adjust=(delta,turn)=>{const next=min===-180?((value+delta+180)%360+360)%360-180:Math.max(min,Math.min(max,value+delta));const result=fn(next*Math.PI/180);if(result?.ok!==false){value=next;rotation+=turn;refresh();}};
  const angle=e=>{const b=knob.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;return Math.hypot(x,y)<Math.min(b.width,b.height)*.15?null:Math.atan2(x,-y)*180/Math.PI;};
  knob.onpointerdown=e=>{if(drag||e.button!==0)return;e.preventDefault();e.stopPropagation();drag={id:e.pointerId,last:angle(e),x:e.clientX,y:e.clientY,moved:false};knob.setPointerCapture(e.pointerId);};
  knob.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;drag.moved=true;const next=angle(e);if(next!==null&&drag.last!==null){const delta=((next-drag.last+540)%360)-180;adjust(delta*rate/360,delta);}drag.last=next;};
  const end=(e,tap=false)=>{if(!drag||drag.id!==e.pointerId)return;const wasTap=tap&&!drag.moved;drag=null;e.stopPropagation();if(wasTap){const now=performance.now();if(now-lastTap<350){large=!large;knob.style.width=knob.style.height=large?"130px":"78px";wrap.style.gridColumn=large?"span 2":"";lastTap=-Infinity;}else lastTap=now;}};
  knob.onpointerup=e=>end(e,true);knob.onpointercancel=knob.onlostpointercapture=e=>end(e);
  knob.onkeydown=e=>{const d=["ArrowLeft","ArrowDown"].includes(e.key)?-1:["ArrowRight","ArrowUp"].includes(e.key)?1:0;if(d){e.preventDefault();e.stopPropagation();adjust(d*rate/36,d*10);}};
  refresh();wrap.append(out,knob);row.append(wrap);
  return {sync(next){if(!drag&&Number.isFinite(next)){rotation+=((next-value+540)%360)-180;value=next;refresh();}}};
 };
 const directButton=(parent,name,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.style.cssText="pointer-events:auto;min-height:44px;min-width:66px;padding:6px 9px;border:1px solid #8cbac9;border-radius:8px;background:#20566bee;color:#fff;font:inherit;touch-action:manipulation";b.onpointerdown=b.onpointerup=e=>e.stopPropagation();b.onclick=e=>{e.stopPropagation();if(!b.disabled)fn();};parent.append(b);return b;};
 function hideTurret(){direct.hidden=true;reticle.hidden=true;if(turretView){turretView.c.deckSight=null;turretView.stopHold?.();direct.replaceChildren();turretView=null;}}
 function updateTurret(v,c,id){
  const ops=c.deckOps,t=ops.turrets[id],part=ops.modules[id];
  direct.hidden=false;
  if(!turretView||turretView.v!==v||turretView.c!==c||turretView.id!==id){
   turretView?.stopHold?.();if(turretView)turretView.c.deckSight=null;direct.replaceChildren();
   const row=document.createElement("div");row.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));justify-items:center;gap:8px";direct.append(row);
   const here=()=>getVoyage()===v&&getCombat(v)===c&&v.active&&!v.carrierDocking?.visitor&&roofEquipmentNear(v.interior,c.turrets)===id;
   const manual=(action,value)=>{if(!here())return {ok:false,message:"対象の砲塔に近づいてください"};if(!ops.ready(id))return {ok:false,message:"砲塔を整備してください"};if(t.mode!=="manual")ops.manual(id,"mode","manual");return action==="fire"?onFire(id):ops.manual(id,action,value);};
   const rotate=(axis,value)=>{c.setDeckLock(id,null,v);const result=manual(axis,value);if(result?.ok)v.shipSystems=c.systemSnapshot();return result;};
   const automaticGun=isMachineGun(id);
   c.setDeckSight(id,automaticGun?"camera":"dial",automaticGun);
   if(automaticGun&&ops.ready(id))ops.manual(id,"mode","manual");
   const yaw=automaticGun?null:dial(row,"C 旋回",t.yaw*180/Math.PI,-180,180,value=>rotate("yaw",value));
   const pitch=automaticGun?null:dial(row,"B 仰角",t.pitch*180/Math.PI,-90,90,value=>rotate("pitch",value));
   const actions=document.createElement("div");actions.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px";direct.append(actions);
   const load=directButton(actions,"装填",()=>run(()=>manual("load")));
   let burstRemaining=0;
   const fireOnce=(report=true)=>{
    let result;
    try{c.updateDeckSight(id,v,getTargets());result=manual("fire");if(result?.ok)v.shipSystems=c.systemSnapshot();}
    catch(error){result={ok:false,message:"発射処理に失敗しました"};console.error(error);}
    if(report&&result?.message)notify(result.message);
    if(turretView?.id!==id)return result;
    if(report||!result?.ok){
     turretView.feedback.textContent=result?.message||"発射できませんでした";
     turretView.feedback.style.color=result?.ok?"#fff2c5":"#ffc3ad";
     turretView.feedback.hidden=false;turretView.feedbackUntil=performance.now()+2000;
    }
    if(result?.ok&&t.burst&&burstRemaining>0){burstRemaining--;if(!burstRemaining)turretView.stopHold?.();}
    if(!result?.ok)turretView.stopHold?.();return result;
   };
   const fire=directButton(actions,automaticGun?"連射":"発射",()=>{fireOnce();update();});fire.style.background="#974329ee";
   let pointer=null;
   const stopHold=()=>{burstRemaining=0;const old=pointer;pointer=null;if(old!==null&&fire.hasPointerCapture?.(old))fire.releasePointerCapture(old);};
   if(automaticGun){
    fire.style.touchAction="none";fire.style.userSelect="none";fire.setAttribute("aria-label","機銃 連射（長押し）");
    fire.onpointerdown=e=>{
     e.stopPropagation();if(e.button!==0||pointer!==null||fire.disabled)return;
     e.preventDefault();pointer=e.pointerId;if(t.burst)burstRemaining=3;fire.setPointerCapture?.(e.pointerId);fireOnce();update();
    };
    const end=e=>{e.stopPropagation();if(pointer===e.pointerId){if(t.burst&&burstRemaining>0){pointer=null;}else stopHold();}};
    fire.onpointerup=end;fire.onpointercancel=e=>{e.stopPropagation();stopHold();};
    fire.onlostpointercapture=e=>{if(pointer===e.pointerId)stopHold();};
    // Pointerdown already fired. Keyboard/assistive activation fires once.
    fire.onclick=e=>{e.stopPropagation();if(e.detail===0&&!fire.disabled){fireOnce();update();}};
    fire.onblur=stopHold;
   }
   const eject=directButton(actions,"排莢",()=>{stopHold();run(()=>manual("eject"));});
   const maintenance=directButton(actions,"整備",()=>{stopHold();turretView.service.hidden=!turretView.service.hidden;maintenance.setAttribute("aria-expanded",String(!turretView.service.hidden));if(turretView.service.hidden)turretView.scope.hidden=true;});maintenance.setAttribute("aria-expanded","false");
   const service=document.createElement("div");service.hidden=true;service.style.cssText="margin-top:6px;max-width:174px";direct.append(service);
   const mode=directButton(service,"",()=>run(()=>{if(!here())return null;if(t.mode==="manual"){c.setDeckLock(id,null,v);c.setDeckSight(id,c.deckSight.mode,false);}return ops.manual(id,"mode",t.mode==="manual"?"auto":"manual");}));
   const cycle=directButton(service,"",()=>run(()=>manual("auto-cycle",!t.autoCycle)));
   const burst=automaticGun?directButton(service,"",()=>{stopHold();run(()=>manual("burst",!t.burst));}):null;
   for(const [a,label] of [["remove","取り外し"],["replace","予備部品"],["install","再取付"]])directButton(service,label,()=>run(()=>{if(!here())return null;if(t.mode!=="manual")ops.manual(id,"mode","manual");return ops.service(id,a,"turret",c);}));
   const scope=document.createElement("canvas");scope.width=240;scope.height=110;scope.hidden=true;scope.setAttribute("aria-label","光学照準器・現在の砲塔照準方向");scope.style.cssText="width:100%;max-width:174px;height:auto;border:1px solid #4e8991;border-radius:4px;margin-top:6px";direct.append(scope);
   const scopeButton=directButton(service,"光学照準",()=>{scope.hidden=!scope.hidden;update();});
   const tracking=directButton(service,"弾道追跡",()=>{if(c.turretFlights)c.turretFlights.track=!c.turretFlights.track;update();});
   const feedback=document.createElement("output");feedback.hidden=true;feedback.setAttribute("aria-live","polite");feedback.style.cssText="font-weight:600;text-shadow:0 1px 3px #000,0 0 3px #000;max-width:180px";direct.append(feedback);
   let ammo=null;
   if(automaticGun){ammo=document.createElement("output");ammo.style.cssText="display:block;text-align:center;font-weight:600;text-shadow:0 1px 3px #000;pointer-events:none;margin-top:4px";direct.append(ammo);}
   const sightControls=document.createElement("div");sightControls.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin-top:6px;max-width:190px;pointer-events:auto";direct.append(sightControls);
   const aimMode=automaticGun?null:directButton(sightControls,"カメラ照準",()=>{const s=c.deckSight,mode=s.mode==="camera"?"dial":"camera";stopHold();ops.manual(id,"mode","manual");c.setDeckLock(id,null,v);c.setDeckSight(id,mode,true);if(mode==="camera"){v.interior.yaw=-t.yaw;v.interior.pitch=t.pitch;}update();});
   const viewButton=directButton(sightControls,"照準視点",()=>{const s=c.deckSight;stopHold();c.setDeckSight(id,s.mode,!s.view);if(s.view)ops.manual(id,"mode","manual");update();});
   const select=document.createElement("select");select.setAttribute("aria-label","レーダー目標");select.style.cssText="min-height:38px;width:100%;color:#e4f7ff;background:#173747;border:1px solid #8cbac9;border-radius:5px;pointer-events:auto";sightControls.append(select);
   const lockButton=directButton(sightControls,"ロックオン",()=>{const s=c.deckSight;if(s.lockId!=null)c.setDeckLock(id,null,v);else{ops.manual(id,"mode","manual");if(!c.setDeckLock(id,select.value,v,getTargets()))notify("レーダー・光学照準と探知目標を確認してください");else c.setDeckSight(id,s.mode,true);}update();});
   const lockStatus=document.createElement("output");lockStatus.style.cssText="grid-column:span 2;text-align:center;text-shadow:0 1px 4px #000";sightControls.append(lockStatus);
   turretView={v,c,id,yaw,pitch,row,aimMode,viewButton,select,lockButton,lockStatus,targetsKey:"",load,fire,eject,maintenance,service,mode,cycle,scope,scopeButton,tracking,feedback,feedbackUntil:0,ammo,burst,stopHold,held:()=>pointer!==null||burstRemaining>0,fireOnce};
  }
  ops.settleMechanism(id);
  const w=turretView,ready=ops.ready(id),rapid=isMachineGun(id),enabled=c.turrets.find(m=>m.id===id)?.enabled!==false;
  const sight=c.deckSight;
  c.updateDeckSight(id,v,getTargets());
  w.row.hidden=rapid||sight.mode==="camera";w.row.style.display=w.row.hidden?"none":"grid";
  reticle.hidden=!sight.view;reticle.style.color=sight.lockId!=null?"#ff6969":"#baffdf";reticle.style.borderColor=reticle.style.color;
  if(w.aimMode)w.aimMode.textContent=sight.mode==="camera"?"ダイヤル照準":"カメラ照準";
  w.viewButton.textContent=sight.view?"通常視点":"照準視点";
  const targets=c.deckLockTargets(v,getTargets()),targetKey=targets.map(q=>q.id+":"+q.name).join("|");
  if(w.targetsKey!==targetKey){const value=w.select.value;w.select.replaceChildren();for(const q of targets){const o=document.createElement("option");o.value=String(q.id);o.textContent=q.name||String(q.id);w.select.append(o);}if(targets.some(q=>String(q.id)===value))w.select.value=value;else if(targets.length)w.select.value=String(targets[0].id);w.targetsKey=targetKey;}
  w.select.disabled=!targets.length||sight.lockId!=null;w.lockButton.disabled=sight.lockId==null&&!targets.length;w.lockButton.textContent=sight.lockId!=null?"ロック解除":"ロックオン";
  w.lockStatus.textContent=sight.lockId!=null?"LOCK "+(targets.find(q=>String(q.id)===String(sight.lockId))?.name||sight.lockId):c.lockSensorsReady(v)?targets.length?"探知 "+targets.length+"件":"目標なし":"センサー停止";
  const canShoot=()=>t.chamber==="loaded"&&t.cooldown===0&&ready&&v.powerOn&&enabled;
  if(rapid&&w.held()){
   if(document.hidden||!v.powerOn||!enabled||!ready||t.mode!=="manual"||(!t.autoCycle&&t.chamber!=="loaded")||(t.ammo<=0&&t.chamber!=="loaded"))w.stopHold();
   else if(canShoot())w.fireOnce(false);
  }
  const shotReady=canShoot();
  if(performance.now()>=w.feedbackUntil)w.feedback.hidden=true;
  w.yaw?.sync(t.yaw*180/Math.PI);w.pitch?.sync(t.pitch*180/Math.PI);
  w.load.disabled=t.chamber==="loaded"||t.reloadRequested||t.ammo<=0||!ready;
  w.fire.disabled=!shotReady&&!(rapid&&w.held());w.eject.disabled=t.chamber==="empty"||!ready;
  w.load.textContent=t.reloadRequested?"装填中":t.chamber==="spent"?"次弾装填":"装填";
  w.load.title=t.reloadRequested?"復座後に装填します":"残弾 "+t.ammo;w.fire.title=t.cooldown>0?"復座中":shotReady?"発射可能":"装填・電源を確認";
  if(w.ammo)w.ammo.textContent=MODULES[id]+" 残弾 "+(t.ammo+(t.chamber==="loaded"?1:0));
  w.maintenance.title=MODULES[id]+"　"+part.integrity+"% ／ "+(part.installed?"搭載":"取り外し");
  if(w.burst){w.burst.textContent=t.burst?"短連射 ON":"短連射 OFF";w.fire.textContent=t.burst?"短連射":"連射";}
  w.mode.textContent=t.mode==="manual"?"自動へ":"手動へ";w.cycle.textContent="自動装填 "+(t.autoCycle?"ON":"OFF");w.tracking.textContent="弾道追跡 "+(c.turretFlights?.track?"ON":"OFF");
  if(!w.scope.hidden)paintOpticalScope(w.scope.getContext?.("2d"),w.scope.width,w.scope.height,c.opticalContacts?.(id,v)||[],c.sensorReady?.("optical",v));
 }
 function update(force=false){
  const v=getVoyage(),c=getCombat(v),ops=c?.deckOps,i=v?.interior;
  const air=i&&!i.seated&&i.deck==="lower"&&(Math.abs(i.z-INNER_HATCH_Z)<5.4||i.orbitalExterior&&i.z>INNER_HATCH_Z);
  const localId=roofEquipmentNear(i,c?.turrets),station=localId&&ops?.turrets[localId]?"turret":stationNear(i),roof=roofAirlockNear(i)||v?.airlockWalk?.which==="roof"||v?.airlockSequence?.which==="roof",place=roof?"roof-air":air||v?.airlockWalk?.which==="hangar"?"air":station||(v?.seated?"landing":null);
  const airPlace=place==="air"||place==="roof-air";
  if(v?.active&&!v.carrierDocking?.visitor&&place==="turret"&&ops?.turrets[localId]&&!i.buggyMounted){
   ops.selected=localId;root.hidden=true;root.open=false;key="";lastPlace=null;updateTurret(v,c,localId);return;
  }
  hideTurret();
  root.hidden=!v?.active||v.carrierDocking?.visitor||!place||place==="turret"||(!ops&&!airPlace);
  if(root.hidden){root.open=false;key="";lastPlace=null;return;}
  if((airPlace||["radar","optical"].includes(place))&&lastPlace!==place)root.open=true;
  lastPlace=place;
  title.textContent={air:"格納庫減圧室", "roof-air":"2階与圧室・上部甲板",turret:"上部甲板・艦装操作",barrier:"上部甲板・バリア発生器",radar:"上部甲板・レーダー",optical:"上部甲板・光学照準器",workshop:"艦装部品整備",landing:"火器管制", "fire-control":"火器管制"}[place];
  if(airPlace){
   const action=roof?onRoofAirlock:onAirlock,which=roof?"roof":"hangar",lock=roof?v.roofAirlock:v.airlock,outer=roof?v.roofHatchOpen:v.hatchOpen;
   if(!lock)return;
   const out=v.airlockWalkAllowed?.(which,true),back=v.airlockWalkAllowed?.(which,false),chamber=roof?v.roofChamber?.():v.inChamber?.();
   const next=[place,lock.inner,outer,i.suitOn,lock.cycle,lock.pressure<=.01,lock.pressure>=.99,out,back,chamber,v.canRequestAirlockExit?.(which),!!v.airlockWalk,!!v.airlockSequence,v.canRequestRoofReturn?.(),v.securityTransit,v.hatchLocked,v.airlockMessage].join("/");
   if(!force&&key===next){if(status)status.textContent="気圧 "+Math.round(lock.pressure*100)+"% "+(lock.cycle!==null?"調整中":"");return;}
   key=next;content.replaceChildren();status=line("気圧 "+Math.round(lock.pressure*100)+"%");
   line("内 "+(lock.inner?"開":"閉")+" / 外 "+(outer?"開":"閉")+" / 宇宙服 "+(i.suitOn?"装着":"なし"));
   if(v.airlockMessage)line(v.airlockMessage);
   if(v.airlockWalk||v.airlockSequence){button("自動歩行を中止",()=>action("cancel-walk"));return;}
   if(roof&&v.canRequestRoofReturn?.())button("帰艦（安全手順）",()=>action("auto-return")).style.background="#197453";
   if(out)button(roof?"上部甲板へ":"船外へ",()=>action("walk-out")).style.background="#197453";
   else if(v.canRequestAirlockExit?.(which)&&!outer)button(roof?"上部甲板へ（安全手順）":"船外へ（安全手順）",()=>action("auto-exit")).style.background="#197453";
   else if(back)button("減圧室へ戻る",()=>action("walk-in")).style.background="#197453";
   if(!out&&!back)line(chamber?(outer?"外ハッチに向かって歩いてください":lock.inner?"内ハッチを閉めてください":lock.pressure>.01&&(!v.canOpenHatch?.()||roof)?"宇宙服を装着して減圧してください":"外ハッチを開けてください"):"減圧室へ移動してください");
   button(i.suitOn?"宇宙服を外す":"宇宙服を着る",()=>action("suit"));
   button(lock.inner?"内ハッチ閉":"内ハッチ開",()=>action("inner"));
   if(!roof&&v.hatchLocked)button("ハッチロック解除",()=>action("unlock"));
   button(outer?"外ハッチ閉":"外ハッチ開",roof?()=>action("outer"):onOuter,!roof&&v.hatchLocked);
   button("減圧",()=>action("depress"),lock.cycle!==null||!chamber||lock.inner||outer);
   button("再与圧",()=>action("press"),lock.cycle!==null||!chamber||lock.inner||outer);return;
  }
  if(["radar","optical"].includes(place)){
   const m=ops.modules[place],next=[place,m.integrity,m.installed,m.spare,m.removed].join("/");
   if(!force&&key===next)return;
   key=next;content.replaceChildren();
   line(MODULES[place]+" "+m.integrity+"% ／ "+(m.installed?(m.integrity>0?"稼働":"故障"):"取り外し"));
   line("自動ロック "+(c.lockSensorsReady(v)?"使用可能":"停止"));
   for(const [a,label] of [["remove","取り外し"],["replace","予備部品"],["install","再取付"]])button(label,()=>ops.service(place,a,place,c));
   return;
  }
  const id=ops.selected,t=ops.turrets[id],p=ops.modules[id];
  const next=[place,id,t.mode,t.autoCycle,t.chamber,t.ammo,p.installed,p.integrity,p.spare,p.removed,ops.autoLanding,c.autoFire,ops.barrierOn,ops.modules.barrier.integrity,ops.ready("radar"),ops.ready("optical"),ops.modules.radar.integrity,ops.modules.optical.integrity].join("/");
  if(!force&&key===next)return;
  key=next;content.replaceChildren();
  if(place==="landing"||place==="fire-control"){
   line("自動ロック："+(c.lockSensorsReady(v)?"使用可能":c.sensorFault(v)+" 停止"));
   button("着陸自動防衛 "+(ops.autoLanding?"ON":"OFF"),()=>{ops.autoLanding=!ops.autoLanding;return {ok:true,message:"着陸防衛モードを変更"};});
   if(!v.isGrounded())button("航行自動射撃 "+(c.autoFire?"ON":"OFF"),()=>{c.autoFire=!c.autoFire;c.fireControl=c.autoFire;v.autoFire=c.autoFire;v.autoLockOn=c.fireControl;return {ok:true,message:"自動射撃を変更"};});
   for(const [name,m] of Object.entries(ops.modules))line(MODULES[name]+" "+m.integrity+"%");return;
  }
  if(place==="barrier"){
   line("出力 "+Math.round(c.player.shield)+"% ／ 部品 "+ops.modules.barrier.integrity+"%");
   button(ops.barrierOn?"停止":"起動",()=>{if(!ops.barrierOn&&!ops.ready("barrier"))return {ok:false,message:"発生器の装着・修理が必要"};ops.barrierOn=!ops.barrierOn;return {ok:true};});
   for(const [action,label] of [["remove","取り外し"],["replace","予備部品"],["install","再取付"]])button(label,()=>ops.service("barrier",action,place,c));return;
  }
  for(const [part,m] of Object.entries(ops.modules))if(m.removed!==null){line(MODULES[part]+" 整備品 "+m.removed+"%");button("修理",()=>ops.service(part,"repair",place,c));}
  line("修理キット "+c.supplies.kits);
 }
 return {update};
}
