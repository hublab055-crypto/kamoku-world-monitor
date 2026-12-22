import {stepExcavatorArm,cargoMass,BUCKET_LIMIT_KG,BED_LIMIT_KG} from "./excavator-work.mjs";
import {usesDriveHUD,equipmentExtended} from "./vehicle-drive-controls.mjs";
import {installFleetActions} from "./fleet-service.mjs?v=20261220-fleet-service";
import {shipFrame,shipToSurfacePose,surfaceToShipPose,canExitRamp,approachingRamp,surfaceHeight,surfaceHullBlocked} from "./buggy-surface-drive.mjs?v=20261222-spherical-radar";
import {SHIP_STERN} from "./ship-hangar-layout.mjs?v=20261222-spherical-radar";
import {transactFleet,VEHICLE_BAYS,workshopObstacles} from "./vehicle-fleet.mjs?v=20261222-spherical-radar";
export function installVehicleFleet(panel,model,ledger,getVoyage,getGround,log,onHatch,{container,readPedals,getSteer,halt,getSurfaceContext=()=>null,onSurfaceExit=()=>false,onSurfaceReturn=()=>false,cameraMode=null,syncCameraButton=()=>{}}={}){
 const section=document.createElement("details");section.innerHTML=`<summary>購入・新造車両の運転</summary><small>探査バイクと採掘車両は各1台を無料初期配備。既存バギーとは別に小型4台・採掘車1台まで保有。</small>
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
 <label><input data-v-reverse type="checkbox"><span data-v-reverse-label>後退</span></label><button data-v-action="stop">停止</button><button data-v-action="park">駐車・降車</button><small data-v-status></small><details data-v-arm hidden><summary>シャベル操作・ダンプ</summary>
 <small>停車中・エンジンONで長押し。離すと動作停止。</small>
 ${[["slew","旋回","左","右"],["boom","ブーム","下","上"],["stick","アーム","引く","伸ばす"],["bucket","バケット","閉じる","開く"],["dump","荷台","下","上"]].map(([k,label,minus,plus])=>`<div class="excavator-lever"><button type="button" data-arm-axis="${k}" data-arm-dir="-1" aria-label="${label} ${minus}">◀ ${minus}</button><span>${label}<br><output data-arm-value="${k}"></output></span><button type="button" data-arm-axis="${k}" data-arm-dir="1" aria-label="${label} ${plus}">${plus} ▶</button></div>`).join("")}
 <output data-arm-target style="display:block"></output><output data-arm-cargo style="display:block;white-space:pre-line"></output>
 <div style="display:flex;flex-wrap:wrap;gap:4px"><button type="button" data-work="scoop">すくう・破砕</button><button type="button" data-work="load">荷台へ</button><button type="button" data-work="unload">荷下ろし</button><button type="button" data-v-action="stow">走行姿勢</button></div>
 <small>岩へバケットを下げてすくう → 持ち上げ旋回し荷台上で開く → 荷台へ → 荷台30°以上で荷下ろし。</small><output data-arm-status aria-live="polite" style="display:block"></output></details></div>`;
  const surfacePanel=document.createElement("div");surfacePanel.hidden=true;surfacePanel.style.cssText="position:absolute;left:8px;bottom:92px;z-index:3601;max-width:min(310px,85vw);max-height:45vh;overflow:auto;background:#10232ff2;color:#fff;border:1px solid #6595a1;border-radius:8px;padding:8px";container?.append(surfacePanel);
 const arm=section.querySelector("[data-v-arm]");
 arm.style.cssText="position:absolute;z-index:3610;right:8px;top:8px;max-height:68vh;overflow:auto;background:#10232ff5;color:white;padding:9px;border-radius:10px;width:min(300px,78vw)";
 arm.querySelector("summary").style.cssText="cursor:pointer;line-height:40px";
 for(const b of arm.querySelectorAll("button"))b.style.cssText="min-height:44px;touch-action:none";
 for(const row of arm.querySelectorAll(".excavator-lever"))row.style.cssText="display:grid;grid-template-columns:1fr 70px 1fr;gap:4px;align-items:center;text-align:center;margin:3px 0";
 container.append(arm);
 const quickActive=()=>!!model.fleet.drive&&usesDriveHUD(model.fleet.get(model.fleet.activeId)?.kind);
 let lookYaw=0,lookPitch=0,saveElapsed=0;
 const held=new Map();let armBefore=null,targetElapsed=1;
 function flushLevers(){held.clear();if(!armBefore)return;const {item,before}=armBefore;armBefore=null;try{ledger.save(model.snapshot());}catch{item.arm=before;log("作業レバーの保存に失敗しました");}}
 function updateLevers(item,dt,ctx){
  if(!arm.open||document.hidden||!model.fleet.drive?.engine||Math.abs(model.fleet.drive.speed)>.05){flushLevers();return;}
  const fleet=model.fleet,dirs={};for(const [axis,dir] of held.values())dirs[axis]=(dirs[axis]||0)+dir;
  const next=stepExcavatorArm(item.arm,dirs,dt);
  for(const k of Object.keys(next))if(next[k]!==item.arm[k]){
   if(!armBefore)armBefore={item,before:{...item.arm}};
   fleet.setArm(item.id,k,next[k]);
  }
  for(const el of arm.querySelectorAll("[data-arm-value]"))el.value=Math.round(item.arm[el.dataset.armValue])+"°";
  targetElapsed+=dt;if(targetElapsed>=.25){targetElapsed=0;const node=fleet.surfaceActive?ctx?.excavation?.target(fleet.drive,item.arm):null;
   arm.querySelector("[data-arm-target]").textContent=fleet.surfaceActive?(node?"掘削範囲内："+(node.name||"鉱床"):"掘削範囲内に岩なし"):"船内：採掘は地表で";
  }
  const cargo=ctx?.excavation?.cargo(item.id);
  const label=bag=>Object.entries(bag||{}).map(([k,n])=>({stone:"石",ironOre:"鉄鉱石",clay:"粘土"}[k]||k)+" "+n).join(" / ");
  arm.querySelector("[data-arm-cargo]").textContent="バケット "+cargoMass(cargo?.bucket)+"/"+BUCKET_LIMIT_KG+" kg "+label(cargo?.bucket)+"\n荷台 "+cargoMass(cargo?.bed)+"/"+BED_LIMIT_KG+" kg "+label(cargo?.bed);
 }
 const armButton=e=>e.target.closest("[data-arm-axis]");
 const press=(key,b)=>{if(arm.open)held.set(key,[b.dataset.armAxis,+b.dataset.armDir]);};
 const release=key=>{held.delete(key);if(!held.size)flushLevers();};
 arm.addEventListener("pointerdown",e=>{const b=armButton(e);if(!b)return;e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);press(e.pointerId,b);});
 for(const name of ["pointerup","pointercancel","lostpointercapture"])arm.addEventListener(name,e=>{if(armButton(e)){release(e.pointerId);e.stopPropagation();}});
 arm.addEventListener("keydown",e=>{const b=armButton(e);if(!b||![" ","Enter"].includes(e.key))return;e.preventDefault();e.stopPropagation();press("key",b);});
 arm.addEventListener("keyup",e=>{if(armButton(e)&&[" ","Enter"].includes(e.key)){e.preventDefault();e.stopPropagation();release("key");}});
 globalThis.window?.addEventListener("blur",flushLevers);document.addEventListener?.("visibilitychange",()=>{if(document.hidden)flushLevers();});

 const nearbySurface=()=>{
  const ctx=getSurfaceContext();if(!ctx?.canDrive||!ctx.controller?.nearGround)return [];
  return model.fleet.vehicles.filter(v=>{const p=model.fleet.surfacePosition(v,ctx);return p&&Math.hypot(ctx.controller.x-p.x,ctx.controller.z-p.z)<=3;});
 };
 const q=k=>section.querySelector("[data-v-"+k+"]"),num=k=>q(k).value.trim()===""?NaN:Number(q(k).value),fill=(el,items)=>{const old=el.value;el.replaceChildren(new Option("選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-6),i.id)));if(items.some(i=>i.id===old))el.value=old;};
 for(const el of section.querySelectorAll("label"))el.style.display="block";
 for(const el of section.querySelectorAll("input[type=number]"))el.style.width="74px";
 let stamp="",roleFields={};function roles(){const n=+q("count").value,m=n===2?2:n/2,defs=[["frame","フレーム代表部品"],...Array.from({length:n},(_,i)=>["wheel"+i,"車輪 "+(i+1)]),...Array.from({length:m},(_,i)=>["axle"+i,"車軸 "+(i+1)]),["drive","伝達部品"],["seat","座席"],["steering","操舵部品"],["brake","ブレーキ"],["throttle","アクセル"]];roleFields={};q("roles").replaceChildren();for(const [k,label] of defs){const l=document.createElement("label"),s=document.createElement("select");l.style.display="block";l.append(label+" ",s);q("roles").append(l);roleFields[k]=s;}q("driven").replaceChildren(...Array.from({length:m},(_,i)=>new Option(String(i+1),String(i))));q("driven").value=String(m-1);q("axleZ").value=m===3?"-1000,0,1000":"-750,750";stamp="";}
 roles();q("count").addEventListener("change",()=>{roles();refresh();});
 function refresh(){const f=model.floor,v=model.fleet,ids=JSON.stringify([f.parts.map(p=>p.id),v.vehicles.map(p=>[p.id,!!p.surfacePose])]);if(ids!==stamp){stamp=ids;for(const [k,el] of Object.entries(roleFields))fill(el,k.startsWith("wheel")||k.startsWith("axle")?f.parts.filter(p=>p.shape==="cylinder"&&!p.stock):f.parts);fill(q("vehicle"),v.vehicles.map(v=>({id:v.id,name:v.spec.name+(v.surfacePose?"（地表）":"")})));}q("build-info").textContent="床上エンジン "+(f.engine?.location==="floor"?"有":"無")+"｜空き駐車枠 "+(VEHICLE_BAYS.length-v.vehicles.length)+"｜外形判定・簡易走行モデル";const item=v.get(q("vehicle").value);q("info").textContent=item?` ${item.n}輪｜${item.spec.displacement} cc｜減速比 ${item.spec.ratio.toFixed(2)}｜地表最高 ${(item.spec.maxSpeed*3.6).toFixed(1)} km/h｜駐車枠 ${"BCDEF"[item.bay]}${item.kind?"｜購入車":""}`:"車両を選択";}
 const stop=()=>{q("throttle").value=0;q("brake").value=1;q("steer").value=0;};
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&i.z>-5&&i.z<SHIP_STERN-.2;};
 const save=()=>ledger.save(model.snapshot());
 function startControls(item,i){flushLevers();stop();
 const quick=quickActive();
 if(quick){halt();model.fleet.drive.engine=true;panel.open=false;}
 arm.open=false;
 if(i){panel.open=!quick;section.open=!quick;q("vehicle").value=item.id;}
 if(i){i.buggyMounted=true;i.buggyQuickDrive=quick;i.pitch=0;i.buggyLookYaw=0;i.buggyHeading=model.fleet.drive.yaw;}q("drive").hidden=quick;arm.hidden=true;q("reverse-label").textContent=item?.kind==="motorcycle"?"低速後退（取り回し）":"後退";}
 const actions=installFleetActions({container,model,getVoyage,log,save,mount:item=>{
  const v=getVoyage();
  if(!v.isGrounded?.()||!model.fleet.mount(item.id,v.interior)){log("停車状態と部品の装着を確認してください");return;}
  refresh();startControls(item,v.interior);
 }});
 function stopSurface(place=true){const fleet=model.fleet,ctx=getSurfaceContext(),p=fleet.drive;if(!fleet.surfaceActive||!p||!ctx)return false;
  if(place&&Math.abs(p.speed)>.1){log("停止してから降りてください");return false;}
  const frame=shipFrame(ctx.controller,ctx.site),side=p.spec.halfWidth+.62;
  const spot=[1,-1].map(k=>({x:p.x+k*Math.cos(p.yaw)*side,z:p.z+k*Math.sin(p.yaw)*side})).find(q=>Number.isFinite(surfaceHeight(ctx.controller,q.x,q.z))&&!surfaceHullBlocked({...p,...q},frame));
  if(place&&!spot){log("平坦で降車可能な場所に停止してください");return false;}
  fleet.updateSurface(ctx);try{save();}catch{log("車両位置の保存に失敗しました");return false;}fleet.abort();clear(null);if(place)ctx.placePlayer(spot,p,0);return true;}
 const clear=i=>{flushLevers();halt();arm.hidden=true;arm.open=false;if(i){i.buggyMounted=false;delete i.buggyQuickDrive;delete i.buggyEyeY;delete i.buggyHeading;delete i.buggyLookYaw;}q("drive").hidden=true;stop();};
 function driveAction(a){
 const v=getVoyage(),i=v?.interior,fleet=model.fleet;
 if(a==="arm"&&fleet.drive&&fleet.get(fleet.activeId)?.kind==="excavator"){
  if(!arm.open&&Math.abs(fleet.drive.speed)>.05){log("停止してから作業装置を開いてください");return;}
  flushLevers();halt();targetElapsed=1;arm.open=!arm.open;arm.hidden=!arm.open;return;
 }
 if(fleet.drive){if(a==="center"){if(fleet.surfaceActive){lookYaw=lookPitch=0;}else if(i){i.buggyLookYaw=0;i.yaw=fleet.drive.yaw;i.pitch=0;}return;}if(a==="view"){if(["buggy","motorcycle","excavator"].includes(fleet.get(fleet.activeId)?.kind))cameraMode?.toggle();syncCameraButton(section.querySelector('[data-v-action="view"]'));return;}if(a==="stow"){flushLevers();const item=fleet.get(fleet.activeId),before={...item?.arm};if(item?.kind!=="excavator"||Math.abs(fleet.drive.speed)>.05||!fleet.drive.engine){log("停車・エンジンONで操作してください");return;}
 for(const [k,n] of Object.entries({slew:0,boom:22,stick:-45,bucket:-20,dump:0}))fleet.setArm(item.id,k,n);
 try{ledger.save(model.snapshot());}catch{item.arm=before;log("保存失敗：操作を取り消しました");}return;
 }if(a==="engine"){flushLevers();fleet.drive.engine=!fleet.drive.engine;if(quickActive())halt();else if(!fleet.drive.engine)stop();}else if(a==="stop")stop();else if(a==="hatch"){if(fleet.surfaceActive||Math.abs(fleet.drive.speed)>.1||fleet.drive.z>SHIP_STERN-.5){log("船内で停止してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(!r?.ok)log(r?.message??"ハッチに近づいてください");}else if(a==="park"){if(fleet.surfaceActive){stopSurface();return;}const item=fleet.get(fleet.activeId);if(!fleet.park()){log("元の駐車枠で停止してください");return;}clear(i);const spot=fleet.bayPose(item.bay);i.x=spot.x+Math.cos(spot.yaw)*(item.spec.halfWidth+.55);i.z=spot.z+Math.sin(spot.yaw)*(item.spec.halfWidth+.55);
 try{save();}catch{log("駐車状態の保存に失敗しました");}}return;}
 }
 arm.addEventListener("toggle",()=>{if(!arm.open)flushLevers();arm.hidden=!arm.open;if(quickActive())halt();});
 arm.addEventListener("click",e=>{e.stopPropagation();if(e.target.closest('[data-v-action="stow"]'))driveAction("stow");const b=e.target.closest("[data-work]");if(b&&arm.open){flushLevers();const r=getSurfaceContext()?.excavation?.perform(b.dataset.work,model.fleet.activeId);const msg=r?.message||"採掘システムを利用できません";arm.querySelector("[data-arm-status]").textContent=msg;log(msg);}});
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
 if(a==="mount"){if(model.fleetError||!v.isGrounded?.()||!fleet.mount(id,i)){log("着陸中に選択車両へ近づいてください");return;}startControls(fleet.get(id),i);return;}
 const result=transactFleet(model,ledger,(fleet,floor)=>{if(a==="dismantle")fleet.dismantle(floor,id);else if(a==="build"){const n=+q("count").value,m=n===2?2:n/2,rs={frame:[roleFields.frame.value],wheels:Array.from({length:n},(_,i)=>roleFields["wheel"+i].value),axles:Array.from({length:m},(_,i)=>roleFields["axle"+i].value),...Object.fromEntries(["drive","seat","steering","brake","throttle"].map(k=>[k,roleFields[k].value]))};fleet.build(floor,rs,{name:q("name").value,axleZ:q("axleZ").value.split(",").map(s=>s.trim()===""?NaN:Number(s)/1000),engineZ:num("engineZ")/1000,driveMode:q("mode").value,driveAxle:+q("driven").value,ratio:num("ratio"),mass:num("mass")});}else throw Error("操作不正");});log(result.message);refresh();});
 q("vehicle").addEventListener("change",refresh);panel.append(section);refresh();
 return {
 get surfaceLook(){return {yaw:lookYaw,pitch:lookPitch};},
 turnSurface(dx,dy){if(!model.fleet.surfaceActive)return false;lookYaw=Math.atan2(Math.sin(lookYaw+dx*.006),Math.cos(lookYaw+dx*.006));lookPitch=Math.max(-.78,Math.min(.78,lookPitch-dy*.004));return true;},
 saveSurface(){const ctx=getSurfaceContext();if(model.fleet.surfaceActive&&model.fleet.updateSurface(ctx))save();},
 driveAction,
 get quickActive(){return quickActive();},
 get armOpen(){return arm.open;},
 get approachVisible(){return actions.visible;},
 setParking(active){if(active&&arm.open){flushLevers();arm.open=false;arm.hidden=true;}surfacePanel.inert=active;if(active)surfacePanel.hidden=true;},
 stopInputs:stop,
 finishParking(i){clear(i);section.open=false;panel.open=false;},
 parkSurface(){return stopSurface(false);},
 update(dt){
 actions.update();
 const v=getVoyage(),i=v?.interior,fleet=model.fleet,outside=!v?.active,nearby=outside?nearbySurface():[],showOutside=outside&&!model.surfaceActive&&(fleet.surfaceActive||nearby.length>0);
 const quick=quickActive();
 surfacePanel.hidden=quick||!showOutside;
 if(showOutside&&!quick&&section.parentNode!==surfacePanel){surfacePanel.append(section);section.open=true;if(!fleet.drive&&nearby[0])q("vehicle").value=nearby[0].id;}
 else if(!outside&&section.parentNode!==panel){panel.append(section);section.open=!!fleet.drive&&!quick;if(fleet.drive&&!quick)panel.open=true;}
 section.hidden=quick||!!model.drive||outside&&!showOutside;if(section.hidden)section.open=false;
 q("build").hidden=!!fleet.drive||outside;section.querySelector('[data-v-action="dismantle"]').hidden=outside;
 section.querySelector('[data-v-action="hatch"]').hidden=outside;
 section.querySelector('[data-v-action="park"]').textContent=outside?"停止・降車":"駐車・降車";
 if(section.open)refresh();const ctx=getSurfaceContext();for(const item of fleet.vehicles)if(item.kind==="excavator")item.excavationCargo=ctx?.excavation?.cargo(item.id);if(!fleet.drive){flushLevers();arm.open=false;arm.hidden=true;return;}
 if(!fleet.surfaceActive&&(!v?.active||!i||!v.isGrounded?.())){fleet.abort();clear(i);return;}
 if(!quick&&((!outside&&!panel.open)||!section.open||document.hidden))stop();
 const item=fleet.get(fleet.activeId),viewButton=section.querySelector('[data-v-action="view"]');
 viewButton.hidden=!["buggy","motorcycle","excavator"].includes(item?.kind)||!cameraMode;section.querySelector('[data-v-action="center"]').hidden=viewButton.hidden;syncCameraButton(viewButton);
 if(item?.kind==="excavator")updateLevers(item,dt,ctx);
 const unsafe=equipmentExtended(item);
 const frame=ctx&&shipFrame(ctx.controller,ctx.site),ground=ctx&&( (x,z)=>surfaceHeight(ctx.controller,x,z) );
 const input=quick?readPedals(fleet.drive,fleet.surfaceActive?(ctx?.steer??0):getSteer(),unsafe||arm.open):
  {throttle:unsafe||arm.open?0:+q("throttle").value,brake:unsafe||arm.open?1:+q("brake").value,steer:+q("steer").value,reverse:q("reverse").checked};
 if(fleet.surfaceActive){
  if(!ctx||!ctx.canDrive||item.surfacePose?.bodyId!==ctx.bodyId){stopSurface(false);return;}
  const old=fleet.drive;let remaining=Math.min(.16,Math.max(0,dt));while(remaining>1e-6){const step=Math.min(.025,remaining);
   fleet.tick(input,step,{surface:true,ground,blocked:(a,b)=>surfaceHullBlocked(b,frame)||ctx.blocked?.(a,b)});remaining-=step;}
  const p=fleet.drive;fleet.updateSurface(ctx);
  if(frame&&ctx.site?.hatchOpen&&approachingRamp(p,old,frame,true)){
   const local=surfaceToShipPose(p,frame,getGround);if(local){const oldPose=item.surfacePose;item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=local;
    if(onSurfaceReturn(local,lookYaw,lookPitch)){const interior=getVoyage()?.interior;if(interior)interior.buggyQuickDrive=quick;try{save();}catch{log("車両位置の保存に失敗しました");}return;}
    item.surfacePose=oldPose;fleet.surfaceActive=true;fleet.drive=p;
   }
  }
  ctx.placePlayer(p,p,lookYaw);saveElapsed+=dt;if(saveElapsed>=5){saveElapsed=0;try{save();}catch{log("車両位置の保存に失敗しました");}}
 }else{
  fleet.tick(input,dt,{hatch:v.hatchOpen,innerHatch:v.airlock?.inner!==false,ground:getGround},workshopObstacles(model));
  const p=fleet.drive;
  if(canExitRamp(p)&&frame&&-Math.cos(p.yaw)*p.speed>0){const world=shipToSurfacePose(p,frame,ground);if(world){fleet.drive=world;fleet.surfaceActive=true;fleet.updateSurface(ctx);lookYaw=-(i.buggyLookYaw??0);lookPitch=i.pitch??0;
   if(onSurfaceExit(world,lookYaw,lookPitch)){try{save();}catch{log("車両位置の保存に失敗しました");}return;}
   item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=p;
  }}
  i.buggyMounted=true;i.buggyQuickDrive=quick;i.deck="lower";i.x=p.x;i.z=p.z;i.buggyHeading=p.yaw;i.yaw=p.yaw+(i.buggyLookYaw??0);i.buggyEyeY=p.y+(p.spec?.eyeHeight??(item?.kind==="excavator"?1.85:1.35));
 }
 const p=fleet.drive;q("status").textContent=(p.engine?"ON":"OFF")+"｜"+(Math.abs(p.speed)*3.6).toFixed(1)+" km/h｜"+Math.round(p.rpm)+" rpm"+(unsafe?"｜作業装置を初期位置へ":"");
 }};
}
