import {paintOpticalScope} from "./ship-radar.mjs?v=20261222-spherical-radar";
import {MODULES,stationNear,INNER_HATCH_Z,roofAirlockNear,roofEquipmentNear} from "./ship-deck-operations.mjs?v=20261222-spherical-radar";
export function installDeckOperationsUI({getVoyage,getCombat,notify,onAirlock,onRoofAirlock,onOuter,onFire}){
 const host=document.querySelector(".canvas-wrap");if(!host)return {update(){}};
 const root=document.createElement("details");root.id="ship-deck-ops";root.hidden=true;
 root.style.cssText="position:absolute;z-index:3604;right:8px;top:120px;max-width:min(300px,72vw);max-height:58vh;overflow:auto;background:#102c3aee;border:1px solid #6a9eab;border-radius:8px;color:#e4f7ff;font:12px system-ui;padding:8px;touch-action:manipulation";
 root.innerHTML='<summary></summary><div data-content></div>';host.append(root);
 const content=root.querySelector("[data-content]");const title=root.querySelector("summary");
 let key="",status=null,lastPlace=null,fireButton=null,shotStatus=null,scope=null;
 const run=fn=>{const result=fn();if(result?.message)notify(result.message);const v=getVoyage(),c=getCombat(v);if(v&&c)v.shipSystems=c.systemSnapshot();update(true);};
 const button=(name,fn,disabled=false)=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.disabled=disabled;b.style.cssText="min-height:40px;margin:2px;padding:5px;border:1px solid #6c97a5;border-radius:6px;background:#20566b;color:white";b.onclick=e=>{e.stopPropagation();run(fn);};content.append(b);return b;};
 const line=t=>{const el=document.createElement("div");el.textContent=t;content.append(el);return el;};
 // Like the machine-tool C/B handwheels: relative circular movement,
 // selectable degrees per revolution and a double-tap large view.
 const dial=(row,label,initial,min,max,fn)=>{
  const wrap=document.createElement("div");wrap.style.cssText="display:grid;justify-items:center;gap:4px;min-width:0";
  const out=document.createElement("output");out.style.cssText="font-variant-numeric:tabular-nums;white-space:nowrap";
  const knob=document.createElement("button");knob.type="button";knob.setAttribute("aria-label",label+" ダイヤル");knob.setAttribute("role","slider");
  knob.style.cssText="position:relative;width:78px;height:78px;border:1px solid #a5bac5;border-radius:50%;background:repeating-conic-gradient(#abc0cb 0deg 1.5deg,transparent 1.5deg 30deg),radial-gradient(circle,#395361 0 60%,#233745 61%);touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;padding:0";
  const rotor=document.createElement("span");rotor.style.cssText="position:absolute;inset:12%;border-radius:50%;background:#476372;pointer-events:none;box-shadow:inset 0 0 0 2px #7593a3";
  const marker=document.createElement("span");marker.style.cssText="position:absolute;top:5%;left:calc(50% - 3px);width:6px;height:24%;background:#ffd17d;border-radius:3px;pointer-events:none";rotor.append(marker);knob.append(rotor);
  const rate=document.createElement("select");rate.setAttribute("aria-label",label+" 送り量");
  for(const n of [5,15,30,90,360]){const option=document.createElement("option");option.value=n;option.textContent=n+"°/回";rate.append(option);}
  rate.value=String(min===-180?360:90);
  let value=initial,rotation=0,drag=null,lastTap=-Infinity,large=false;
  const refresh=()=>{out.textContent=label+" "+value.toFixed(1)+"°";rotor.style.transform="rotate("+rotation+"deg)";knob.setAttribute("aria-valuemin",min);knob.setAttribute("aria-valuemax",max);knob.setAttribute("aria-valuenow",value.toFixed(1));};
  const adjust=(delta,turn)=>{const next=min===-180?((value+delta+180)%360+360)%360-180:Math.max(min,Math.min(max,value+delta));const result=fn(next*Math.PI/180);if(result?.ok!==false){value=next;rotation+=turn;refresh();}};
  const angle=e=>{const b=knob.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;return Math.hypot(x,y)<Math.min(b.width,b.height)*.15?null:Math.atan2(x,-y)*180/Math.PI;};
  knob.onpointerdown=e=>{if(drag||e.button!==0)return;e.preventDefault();e.stopPropagation();drag={id:e.pointerId,last:angle(e),x:e.clientX,y:e.clientY,moved:false};knob.setPointerCapture(e.pointerId);};
  knob.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;drag.moved=true;const next=angle(e);if(next!==null&&drag.last!==null){const delta=((next-drag.last+540)%360)-180;adjust(delta*Number(rate.value)/360,delta);}drag.last=next;};
  const end=(e,tap=false)=>{if(!drag||drag.id!==e.pointerId)return;const wasTap=tap&&!drag.moved;drag=null;e.stopPropagation();if(wasTap){const now=performance.now();if(now-lastTap<350){large=!large;knob.style.width=knob.style.height=large?"130px":"78px";wrap.style.gridColumn=large?"span 2":"";lastTap=-Infinity;}else lastTap=now;}};
  knob.onpointerup=e=>end(e,true);knob.onpointercancel=knob.onlostpointercapture=e=>end(e);
  knob.onkeydown=e=>{const d=["ArrowLeft","ArrowDown"].includes(e.key)?-1:["ArrowRight","ArrowUp"].includes(e.key)?1:0;if(d){e.preventDefault();e.stopPropagation();adjust(d*Number(rate.value)/36,d*10);}};
  refresh();wrap.append(out,knob,rate);row.append(wrap);
 };
 function update(force=false){
  const v=getVoyage(),c=getCombat(v),ops=c?.deckOps,i=v?.interior;
  const air=i&&!i.seated&&i.deck==="lower"&&(Math.abs(i.z-INNER_HATCH_Z)<5.4||i.orbitalExterior&&i.z>INNER_HATCH_Z);
  const station=stationNear(i),roof=roofAirlockNear(i)||v?.airlockWalk?.which==="roof",place=roof?"roof-air":air||v?.airlockWalk?.which==="hangar"?"air":station||(v?.seated?"landing":null);
  const airPlace=place==="air"||place==="roof-air";
  const localId=roofEquipmentNear(i,c?.turrets);if(ops&&localId&&ops.turrets[localId])ops.selected=localId;
  root.hidden=!v?.active||v.carrierDocking?.visitor||!place||(!ops&&!airPlace);
  if(root.hidden){root.open=false;key="";lastPlace=null;return;}
  if((airPlace||["turret","radar","optical"].includes(place))&&lastPlace!==place)root.open=true;
  lastPlace=place;
  title.textContent={air:"格納庫減圧室", "roof-air":"2階与圧室・上部甲板",turret:"上部甲板・艦装操作",barrier:"上部甲板・バリア発生器",radar:"上部甲板・レーダー",optical:"上部甲板・光学照準器",workshop:"艦装部品整備",landing:"火器管制", "fire-control":"火器管制"}[place];
  if(airPlace){
   const action=roof?onRoofAirlock:onAirlock,which=roof?"roof":"hangar",lock=roof?v.roofAirlock:v.airlock,outer=roof?v.roofHatchOpen:v.hatchOpen;
   if(!lock)return;
   const out=v.airlockWalkAllowed?.(which,true),back=v.airlockWalkAllowed?.(which,false),chamber=roof?v.roofChamber?.():v.inChamber?.();
   const next=[place,lock.inner,outer,i.suitOn,lock.cycle,lock.pressure<=.01,lock.pressure>=.99,out,back,chamber,v.canRequestAirlockExit?.(which),!!v.airlockWalk,!!v.airlockSequence,v.hatchLocked,v.airlockMessage].join("/");
   if(!force&&key===next){if(status)status.textContent="気圧 "+Math.round(lock.pressure*100)+"% "+(lock.cycle!==null?"調整中":"");return;}
   key=next;content.replaceChildren();status=line("気圧 "+Math.round(lock.pressure*100)+"%");
   line("内 "+(lock.inner?"開":"閉")+" / 外 "+(outer?"開":"閉")+" / 宇宙服 "+(i.suitOn?"装着":"なし"));
   if(v.airlockMessage)line(v.airlockMessage);
   if(v.airlockWalk||v.airlockSequence){button("自動歩行を中止",()=>action("cancel-walk"));return;}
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
   key=next;content.replaceChildren();scope=null;fireButton=null;shotStatus=null;
   line(MODULES[place]+" "+m.integrity+"% ／ "+(m.installed?(m.integrity>0?"稼働":"故障"):"取り外し"));
   line("自動ロック "+(c.lockSensorsReady(v)?"使用可能":"停止"));
   for(const [a,label] of [["remove","取り外し"],["replace","予備部品"],["install","再取付"]])button(label,()=>ops.service(place,a,place,c));
   return;
  }
  const id=ops.selected,t=ops.turrets[id],p=ops.modules[id];
  const next=[place,id,t.mode,t.autoCycle,t.chamber,t.ammo,p.installed,p.integrity,p.spare,p.removed,ops.autoLanding,c.autoFire,ops.barrierOn,ops.modules.barrier.integrity,ops.ready("radar"),ops.ready("optical"),ops.modules.radar.integrity,ops.modules.optical.integrity].join("/");
  const shotReady=t.chamber==="loaded"&&t.cooldown===0&&ops.ready(id)&&v.powerOn;
  const state=t.cooldown>0?"復座中 "+t.cooldown.toFixed(1)+"秒":t.chamber==="loaded"?"発射可能":t.chamber==="spent"?"排莢待ち":t.ammo>0?"装填待ち":"残弾なし";
  if(!force&&key===next){if(fireButton)fireButton.disabled=!shotReady;if(shotStatus)shotStatus.textContent=state;if(scope)paintOpticalScope(scope.getContext?.("2d"),scope.width,scope.height,c.opticalContacts?.(id,v)||[],c.sensorReady?.("optical",v));return;}
  key=next;content.replaceChildren();fireButton=null;shotStatus=null;scope=null;
  if(place==="landing"||place==="turret"||place==="fire-control"){
   line("自動ロック："+(c.lockSensorsReady(v)?"使用可能":c.sensorFault(v)+" 停止"));
   button("着陸自動防衛 "+(ops.autoLanding?"ON":"OFF"),()=>{ops.autoLanding=!ops.autoLanding;return {ok:true,message:"着陸防衛モードを変更"};});
   if(!v.isGrounded())button("航行自動射撃 "+(c.autoFire?"ON":"OFF"),()=>{c.autoFire=!c.autoFire;c.fireControl=c.autoFire;v.autoFire=c.autoFire;v.autoLockOn=c.fireControl;return {ok:true,message:"自動射撃を変更"};});
   if(place!=="turret"){for(const [name,m] of Object.entries(ops.modules))line(MODULES[name]+" "+m.integrity+"%");return;}
   line(MODULES[id]+" "+p.integrity+"% ／ "+(p.installed?"搭載":"取り外し")+" ／ 残弾 "+t.ammo+" ／ "+({empty:"空",loaded:"装填済",spent:"排莢待ち"}[t.chamber]));
   button(t.mode==="manual"?"自動へ":"手動へ",()=>ops.manual(id,"mode",t.mode==="manual"?"auto":"manual"));
   if(t.mode==="manual"){
    scope=document.createElement("canvas");scope.width=240;scope.height=110;scope.setAttribute("aria-label","光学照準器・現在の砲塔照準方向");scope.style.cssText="display:block;width:100%;height:auto;max-height:120px;border:1px solid #4e8991;border-radius:4px";content.append(scope);
    paintOpticalScope(scope.getContext?.("2d"),scope.width,scope.height,c.opticalContacts?.(id,v)||[],c.sensorReady?.("optical",v));
    const row=document.createElement("div");row.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:8px 0";content.append(row);
    dial(row,"C 旋回",t.yaw*180/Math.PI,-180,180,value=>ops.manual(id,"yaw",value));
    dial(row,"B 仰角",t.pitch*180/Math.PI,-90,90,value=>ops.manual(id,"pitch",value));
    button("自動排莢・装填 "+(t.autoCycle?"ON":"OFF"),()=>ops.manual(id,"auto-cycle",!t.autoCycle));
    shotStatus=line(state);
    button("装填",()=>ops.manual(id,"load"),t.chamber!=="empty"||t.ammo<=0||!ops.ready(id));
    fireButton=button("発射",()=>onFire(id),!shotReady);fireButton.style.background="#974329";
    button("排莢",()=>ops.manual(id,"eject"),t.chamber==="empty"||!ops.ready(id));
   }
   for(const [action,label] of [["remove","取り外し"],["replace","予備部品"],["install","再取付"]])button(label,()=>ops.service(id,action,place,c));return;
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
