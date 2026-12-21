import {MODULES,stationNear,INNER_HATCH_Z,roofAirlockNear,roofEquipmentNear} from "./ship-deck-operations.mjs?v=20261221-center-lock";
export function installDeckOperationsUI({getVoyage,getCombat,notify,onAirlock,onRoofAirlock,onOuter,onFire}){
 const host=document.querySelector(".canvas-wrap");if(!host)return {update(){}};
 const root=document.createElement("details");root.id="ship-deck-ops";root.hidden=true;
 root.style.cssText="position:absolute;z-index:3604;right:8px;top:120px;max-width:min(300px,72vw);max-height:58vh;overflow:auto;background:#102c3aee;border:1px solid #6a9eab;border-radius:8px;color:#e4f7ff;font:12px system-ui;padding:8px;touch-action:manipulation";
 root.innerHTML='<summary></summary><div data-content></div>';host.append(root);
 const content=root.querySelector("[data-content]");const title=root.querySelector("summary");
 let key="",status=null,lastPlace=null;
 const run=fn=>{const result=fn();if(result?.message)notify(result.message);const v=getVoyage(),c=getCombat(v);if(v&&c)v.shipSystems=c.systemSnapshot();update(true);};
 const button=(name,fn,disabled=false)=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.disabled=disabled;b.style.cssText="min-height:40px;margin:2px;padding:5px;border:1px solid #6c97a5;border-radius:6px;background:#20566b;color:white";b.onclick=e=>{e.stopPropagation();run(fn);};content.append(b);return b;};
 const line=t=>{const el=document.createElement("div");el.textContent=t;content.append(el);return el;};
 const dial=(label,initial,min,max,fn)=>{
  const wrap=document.createElement("label");wrap.style.cssText="display:block;margin:6px 0";const out=document.createElement("output");out.textContent=label+" "+Math.round(initial)+"°";
  const knob=document.createElement("button");knob.type="button";knob.setAttribute("aria-label",label+" ダイヤル");
  knob.style.cssText="width:64px;height:64px;border:2px solid #729dad;border-radius:50%;display:inline-grid;place-items:center;background:#1d3745;color:#c9f1fd;touch-action:none;margin:5px";
  const marker=document.createElement("span");marker.textContent="▲";marker.style.cssText="display:block;pointer-events:none;transform:rotate("+initial+"deg)";knob.append(marker);
  let value=initial,last=null;
  const adjust=n=>{value=Math.round(Math.max(min,Math.min(max,n)));out.textContent=label+" "+value+"°";marker.style.transform="rotate("+value+"deg)";input.value=value;fn(value*Math.PI/180);};
  const angle=e=>{const b=knob.getBoundingClientRect();return Math.atan2(e.clientX-b.left-b.width/2,-(e.clientY-b.top-b.height/2))*180/Math.PI;};
  knob.onpointerdown=e=>{last=angle(e);knob.setPointerCapture(e.pointerId);e.preventDefault();};knob.onpointermove=e=>{if(last===null)return;const a=angle(e),delta=(a-last+540)%360-180;last=a;adjust(value+delta);};
  knob.onpointerup=knob.onpointercancel=()=>{last=null;};knob.onkeydown=e=>{if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();adjust(value+(["ArrowLeft","ArrowDown"].includes(e.key)?-1:1));}};
  const input=document.createElement("input");input.type="range";input.min=min;input.max=max;input.value=initial;input.step=1;input.style.width="100%";input.oninput=()=>adjust(Number(input.value));wrap.append(out,knob,input);content.append(wrap);
 };
 function update(force=false){
  const v=getVoyage(),c=getCombat(v),ops=c?.deckOps,i=v?.interior;
  const air=i&&!i.seated&&i.deck==="lower"&&(Math.abs(i.z-INNER_HATCH_Z)<5.4||i.orbitalExterior&&i.z>INNER_HATCH_Z);
  const station=stationNear(i),roof=roofAirlockNear(i)||v?.airlockWalk?.which==="roof",place=roof?"roof-air":air||v?.airlockWalk?.which==="hangar"?"air":station||(v?.seated?"landing":null);
  const airPlace=place==="air"||place==="roof-air";
  const localId=roofEquipmentNear(i,c?.turrets);if(ops&&localId&&localId!=="barrier")ops.selected=localId;
  root.hidden=!v?.active||v.carrierDocking?.visitor||!place||(!ops&&!airPlace);
  if(root.hidden){root.open=false;key="";lastPlace=null;return;}
  if(airPlace&&lastPlace!==place)root.open=true;
  lastPlace=place;
  title.textContent={air:"格納庫減圧室", "roof-air":"2階与圧室・上部甲板",turret:"上部甲板・艦装操作",barrier:"上部甲板・バリア発生器",workshop:"艦装部品整備",landing:"火器管制", "fire-control":"火器管制"}[place];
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
  const id=ops.selected,t=ops.turrets[id],p=ops.modules[id];
  const next=[place,id,t.mode,t.chamber,t.ammo,p.installed,p.integrity,p.spare,p.removed,ops.autoLanding,c.autoFire,ops.barrierOn,ops.modules.barrier.integrity].join("/");
  if(!force&&key===next)return;
  key=next;content.replaceChildren();
  if(place==="landing"||place==="turret"||place==="fire-control"){
   button("着陸自動防衛 "+(ops.autoLanding?"ON":"OFF"),()=>{ops.autoLanding=!ops.autoLanding;return {ok:true,message:"着陸防衛モードを変更"};});
   if(!v.isGrounded())button("航行自動射撃 "+(c.autoFire?"ON":"OFF"),()=>{c.autoFire=!c.autoFire;c.fireControl=c.autoFire;v.autoFire=c.autoFire;v.autoLockOn=c.fireControl;return {ok:true,message:"自動射撃を変更"};});
   if(place!=="turret"){for(const [name,m] of Object.entries(ops.modules))line(MODULES[name]+" "+m.integrity+"%");return;}
   line(MODULES[id]+" "+p.integrity+"% ／ "+(p.installed?"搭載":"取り外し")+" ／ 残弾 "+t.ammo+" ／ "+({empty:"空",loaded:"装填済",spent:"排莢待ち"}[t.chamber]));
   button(t.mode==="manual"?"自動へ":"手動へ",()=>ops.manual(id,"mode",t.mode==="manual"?"auto":"manual"));
   if(t.mode==="manual"){
    dial("旋回",t.yaw*180/Math.PI,-180,180,value=>ops.manual(id,"yaw",value));
    dial("仰角",t.pitch*180/Math.PI,-90,90,value=>ops.manual(id,"pitch",value));
    button("装填",()=>ops.manual(id,"load"));button("発射",()=>onFire(id));button("排莢",()=>ops.manual(id,"eject"));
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
