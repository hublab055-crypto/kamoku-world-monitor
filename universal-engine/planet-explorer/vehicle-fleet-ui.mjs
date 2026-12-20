import {fleetRideCandidates,mountFleetRide,parkFleetRide,clearFleetInterior,syncFleetInterior,fleetRideInput} from "./fleet-ride.mjs?v=20261220-ride";
import {shipFrame,shipToSurfacePose,surfaceToShipPose,canExitRamp,approachingRamp,surfaceHeight,surfaceHullBlocked} from "./buggy-surface-drive.mjs?v=20261220-free-bike";
import {SHIP_STERN} from "./ship-hangar-layout.mjs?v=20261219-engine-service";
import {transactFleet,VEHICLE_BAYS,workshopObstacles} from "./vehicle-fleet.mjs?v=20261220-ride";
export function installVehicleFleet(panel,model,ledger,getVoyage,getGround,log,onHatch,{container,getSurfaceContext=()=>null,onSurfaceExit=()=>false,onSurfaceReturn=()=>false,cameraMode=null,syncCameraButton=()=>{},getSteer=()=>0,resetSteer=()=>{},isBlocked=()=>false,persist=null}={}){
 const section=document.createElement("details");section.innerHTML=`<summary>所有車両・新規製造</summary><div data-v-setup><small>探査バイクと採掘車両は各1台を無料初期配備。既存バギーとは別に小型2台・大型1台まで保有。</small>
 <details data-v-build><summary>新規製造</summary><label>車名 <input data-v-name value="自作探査車" maxlength="40"></label>
 <label>車輪数 <select data-v-count><option>2</option><option selected>4</option><option>6</option></select></label>
 <div data-v-roles></div><label>車軸Z位置 mm（前→後、カンマ区切り）<input data-v-axleZ value="-750,750"></label>
 <label>エンジンZ mm <input data-v-engineZ type="number" value="200"></label>
 <label>駆動方式 <select data-v-mode><option value="chain">チェーン</option><option value="gear">歯車</option><option value="direct">直結</option></select></label>
 <label>駆動車軸 <select data-v-driven></select></label><label>総減速比 <input data-v-ratio type="number" value="5" step=".1"></label><label>質量 kg <input data-v-mass type="number" value="250"></label>
 <button data-v-action="build">製造・駐車枠へ</button><small data-v-build-info></small></details>
 <label>車両 <select data-v-vehicle></select></label><small data-v-info></small><div><button data-v-action="mount">乗車</button><button data-v-action="dismantle">全分解・床へ</button></div>
 </div><div data-v-drive hidden><strong data-v-driver-name></strong><output data-v-status></output><div class="fleet-switches"><button data-v-action="engine">始動／停止</button> <button data-v-action="hatch">ハッチ</button> <button type="button" data-v-action="view" aria-pressed="false" hidden>視点: 1人称</button> <button type="button" data-v-action="center" hidden>正面</button>
 <button data-v-action="park">降りる</button></div><div class="fleet-pedals"><button type="button" data-v-hold="left" aria-label="左へ操舵">◀</button><button type="button" data-v-hold="right" aria-label="右へ操舵">▶</button><button type="button" data-v-hold="back">後退</button><button type="button" data-v-hold="brake">ブレーキ</button><button type="button" data-v-hold="accel">アクセル</button></div><details data-v-arm hidden><summary>シャベル操作・ダンプ</summary>
 <label>上部旋回 <input data-arm="slew" type="range" min="-180" max="180" value="0"></label>
 <label>ブーム <input data-arm="boom" type="range" min="0" max="36" value="22"></label>
 <label>アーム <input data-arm="stick" type="range" min="-95" max="-15" value="-45"></label>
 <label>バケット <input data-arm="bucket" type="range" min="-80" max="45" value="-20"></label>
 <label>ダンプ荷台 <input data-arm="dump" type="range" min="0" max="48" value="0"></label>
 <button data-v-action="stow">走行姿勢に戻す</button><small>停車・エンジンONで操作。走行前に旋回・荷台を戻してください。</small></details></div>`;
 const ridePanel=document.createElement("div");ridePanel.id="fleet-ride-hud";ridePanel.hidden=true;
 const approach=document.createElement("div");approach.dataset.rideApproach="";ridePanel.append(approach);container?.append(ridePanel);
 const style=document.createElement("style");style.textContent=`
 #fleet-ride-hud{position:absolute;z-index:3604;left:0;right:0;bottom:calc(196px + env(safe-area-inset-bottom,0px));color:#eaffff;text-align:center;pointer-events:none;font:13px system-ui}
 #fleet-ride-hud[hidden],#fleet-ride-hud [hidden]{display:none!important}
 #fleet-ride-hud [data-ride-approach]{display:flex;justify-content:center;gap:5px;flex-wrap:wrap;margin-bottom:62px}
 #fleet-ride-hud button{pointer-events:auto;min-height:42px;color:#eaffff;background:#123448ed;border:1px solid #71cde0;border-radius:8px;padding:6px 10px;font:600 12px system-ui;touch-action:manipulation;user-select:none}
 #fleet-ride-hud button:disabled{opacity:.5}
 #fleet-ride-hud button[aria-pressed=true]{background:#286c58}
 #fleet-ride-hud>details>summary{display:none}
 #fleet-ride-hud .fleet-switches,#fleet-ride-hud .fleet-pedals{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
 #fleet-ride-hud .fleet-pedals button{min-height:48px;touch-action:none}
 #fleet-ride-hud [data-v-hold=accel]{background:#245b48ed}#fleet-ride-hud [data-v-hold=brake]{background:#713f42ed}#fleet-ride-hud [data-v-hold=back]{background:#654c27ed}
 #fleet-ride-hud [data-v-status]{display:block;margin:2px;font:600 13px monospace;text-shadow:0 1px 4px #000}
 #fleet-ride-hud [data-v-arm]{pointer-events:auto;max-width:min(265px,78vw);max-height:28vh;overflow:auto;margin:4px auto;background:#10232fee;border:1px solid #6595a1;border-radius:8px;padding:4px;text-align:left}
 #fleet-ride-hud [data-v-arm] input{width:54%;float:right}
 @media(max-height:500px){#fleet-ride-hud{bottom:calc(130px + env(safe-area-inset-bottom,0px))}#fleet-ride-hud .fleet-pedals button{min-height:40px}}
 `;document.head.append(style);
 let lookYaw=0,lookPitch=0,saveElapsed=0,rideStamp="";
 const held={accel:false,back:false,brake:false,left:false,right:false};
 const nearby=()=>fleetRideCandidates(model,getVoyage(),getSurfaceContext(),{blocked:isBlocked()});
 const holdButtons=Array.from(section.querySelectorAll("[data-v-hold]"));
 const holdResets=[];
 const release=()=>{for(const reset of holdResets)reset();resetSteer();};
 for(const b of holdButtons){
  const k=b.dataset.vHold;let pointer=null;
  const set=on=>{held[k]=on;b.setAttribute("aria-pressed",String(on));};
  const reset=()=>{const old=pointer;pointer=null;set(false);if(old!==null&&b.hasPointerCapture?.(old))b.releasePointerCapture?.(old);};
  holdResets.push(reset);b.setAttribute("aria-pressed","false");
  b.addEventListener("pointerdown",e=>{if(!model.fleet.drive||pointer!==null||e.button!==0)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;b.setPointerCapture?.(pointer);set(true);});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,e=>{if(e.pointerId===pointer){pointer=null;set(false);}});
  b.addEventListener("keydown",e=>{if(model.fleet.drive&&[" ","Enter"].includes(e.key)){e.preventDefault();e.stopPropagation();set(true);}});
  b.addEventListener("keyup",e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();e.stopPropagation();set(false);}});
  b.addEventListener("blur",reset);
 }
 window.addEventListener("blur",release);document.addEventListener("visibilitychange",()=>{if(document.hidden)release();});
 ridePanel.addEventListener("click",e=>e.stopPropagation());
 approach.addEventListener("click",e=>{const b=e.target.closest("button[data-ride-id]");if(b)mountSelected(b.dataset.rideId);});
 const q=k=>section.querySelector("[data-v-"+k+"]"),num=k=>q(k).value.trim()===""?NaN:Number(q(k).value),fill=(el,items)=>{const old=el.value;el.replaceChildren(new Option("選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-6),i.id)));if(items.some(i=>i.id===old))el.value=old;};
 for(const el of section.querySelectorAll("label"))el.style.display="block";
 for(const el of section.querySelectorAll("input[type=number]"))el.style.width="74px";
 let stamp="",roleFields={};function roles(){const n=+q("count").value,m=n===2?2:n/2,defs=[["frame","フレーム代表部品"],...Array.from({length:n},(_,i)=>["wheel"+i,"車輪 "+(i+1)]),...Array.from({length:m},(_,i)=>["axle"+i,"車軸 "+(i+1)]),["drive","伝達部品"],["seat","座席"],["steering","操舵部品"],["brake","ブレーキ"],["throttle","アクセル"]];roleFields={};q("roles").replaceChildren();for(const [k,label] of defs){const l=document.createElement("label"),s=document.createElement("select");l.style.display="block";l.append(label+" ",s);q("roles").append(l);roleFields[k]=s;}q("driven").replaceChildren(...Array.from({length:m},(_,i)=>new Option(String(i+1),String(i))));q("driven").value=String(m-1);q("axleZ").value=m===3?"-1000,0,1000":"-750,750";stamp="";}
 roles();q("count").addEventListener("change",()=>{roles();refresh();});
 function refresh(){const f=model.floor,v=model.fleet,ids=JSON.stringify([f.parts.map(p=>p.id),v.vehicles.map(p=>[p.id,!!p.surfacePose])]);if(ids!==stamp){stamp=ids;for(const [k,el] of Object.entries(roleFields))fill(el,k.startsWith("wheel")||k.startsWith("axle")?f.parts.filter(p=>p.shape==="cylinder"&&!p.stock):f.parts);fill(q("vehicle"),v.vehicles.map(v=>({id:v.id,name:v.spec.name+(v.surfacePose?"（地表）":"")})));}q("build-info").textContent="床上エンジン "+(f.engine?.location==="floor"?"有":"無")+"｜空き駐車枠 "+(VEHICLE_BAYS.length-v.vehicles.length)+"｜外形判定・簡易走行モデル";const item=v.get(q("vehicle").value);q("info").textContent=item?` ${item.n}輪｜${item.spec.displacement} cc｜減速比 ${item.spec.ratio.toFixed(2)}｜地表最高 ${(item.spec.maxSpeed*3.6).toFixed(1)} km/h｜駐車枠 ${item.bay+1}${item.kind?"｜既製車":""}`:"車両を選択";}
 const stop=release;
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&i.z>-5&&i.z<SHIP_STERN-.2;};
 const save=()=>persist?persist():ledger.save(model.snapshot());
 function presentDrive(item){
  const driving=!!item;
  if(driving){if(section.parentNode!==ridePanel)ridePanel.append(section);section.open=true;section.hidden=false;panel.open=false;}
  else if(section.parentNode!==panel){panel.append(section);section.open=false;}
  q("setup").hidden=driving;q("drive").hidden=!driving;
  if(driving){q("driver-name").textContent=item.spec.name;approach.hidden=true;ridePanel.hidden=false;}
 }
 function startControls(item){
  stop();lookYaw=lookPitch=saveElapsed=0;
  if(item.kind==="excavator")cameraMode?.set?.(true);
  q("arm").hidden=item.kind!=="excavator";q("arm").open=false;
  for(const el of section.querySelectorAll("[data-arm]"))el.value=item.arm?.[el.dataset.arm]??0;
  presentDrive(item);refresh();q("vehicle").value=item.id;
 }
 function mountSelected(id){
  if(!mountFleetRide(model,id,getVoyage(),getSurfaceContext(),{blocked:isBlocked()})){log("着陸中に対象の車両へ近づいてください");return false;}
  startControls(model.fleet.get(id));return true;
 }
 function stopSurface(place=true){const fleet=model.fleet,ctx=getSurfaceContext(),p=fleet.drive;if(!fleet.surfaceActive||!p||!ctx)return false;
  if(place&&Math.abs(p.speed)>.1){log("停止してから降りてください");return false;}
  const frame=shipFrame(ctx.controller,ctx.site),side=p.spec.halfWidth+.62;
  const spot=[1,-1].map(k=>({x:p.x+k*Math.cos(p.yaw)*side,z:p.z+k*Math.sin(p.yaw)*side})).find(q=>Number.isFinite(surfaceHeight(ctx.controller,q.x,q.z))&&!surfaceHullBlocked({...p,...q},frame));
  if(place&&!spot){log("平坦で降車可能な場所に停止してください");return false;}
  fleet.updateSurface(ctx);try{save();}catch{log("車両位置の保存に失敗しました");return false;}fleet.abort();clear(null);if(place)ctx.placePlayer(spot,p,0);return true;}
 const clear=i=>{clearFleetInterior(i);stop();presentDrive(null);};
 section.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button[data-v-action]");if(!b||model.drive)return;const a=b.dataset.vAction,v=getVoyage(),i=v?.interior,fleet=model.fleet,id=q("vehicle").value;
 if(fleet.drive){if(a==="center"){if(fleet.surfaceActive){lookYaw=lookPitch=0;}else if(i){i.buggyLookYaw=0;i.yaw=fleet.drive.yaw;i.pitch=0;}return;}if(a==="view"){if(["buggy","motorcycle","excavator"].includes(fleet.get(fleet.activeId)?.kind))cameraMode?.toggle();syncCameraButton(b);return;}if(a==="stow"){const item=fleet.get(fleet.activeId),before={...item?.arm};if(item?.kind!=="excavator"||Math.abs(fleet.drive.speed)>.05||!fleet.drive.engine){log("停車・エンジンONで操作してください");return;}
 for(const [k,n] of Object.entries({slew:0,boom:22,stick:-45,bucket:-20,dump:0}))fleet.setArm(item.id,k,n);
 try{save();}catch{item.arm=before;log("保存失敗：操作を取り消しました");}for(const el of section.querySelectorAll("[data-arm]"))el.value=item.arm[el.dataset.arm];return;
 }if(a==="engine"){fleet.drive.engine=!fleet.drive.engine;if(!fleet.drive.engine)stop();}else if(a==="stop")stop();else if(a==="hatch"){if(fleet.surfaceActive||Math.abs(fleet.drive.speed)>.1||fleet.drive.z>SHIP_STERN-.5){log("船内で停止してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(!r?.ok)log(r?.message??"ハッチに近づいてください");}else if(a==="park"){stop();if(fleet.surfaceActive){stopSurface();return;}if(!parkFleetRide(model,i)){log("元の駐車枠で停止し、降車スペースを確保してください");return;}clear(i);}return;}
 if(a==="mount"){mountSelected(id);return;}
 if(!near()||isBlocked())return;
 const result=transactFleet(model,ledger,(fleet,floor)=>{if(a==="dismantle")fleet.dismantle(floor,id);else if(a==="build"){const n=+q("count").value,m=n===2?2:n/2,rs={frame:[roleFields.frame.value],wheels:Array.from({length:n},(_,i)=>roleFields["wheel"+i].value),axles:Array.from({length:m},(_,i)=>roleFields["axle"+i].value),...Object.fromEntries(["drive","seat","steering","brake","throttle"].map(k=>[k,roleFields[k].value]))};fleet.build(floor,rs,{name:q("name").value,axleZ:q("axleZ").value.split(",").map(s=>s.trim()===""?NaN:Number(s)/1000),engineZ:num("engineZ")/1000,driveMode:q("mode").value,driveAxle:+q("driven").value,ratio:num("ratio"),mass:num("mass")});}else throw Error("操作不正");});log(result.message);refresh();});
 section.addEventListener("change",e=>{const el=e.target.closest("[data-arm]"),fleet=model.fleet;if(!el)return;const item=fleet.get(fleet.activeId),before={...item?.arm};
 if(!fleet.setArm(fleet.activeId,el.dataset.arm,Number(el.value))){el.value=before[el.dataset.arm]??0;log("停車してエンジンを始動してください");return;}
 try{save();}catch(err){item.arm=before;el.value=before[el.dataset.arm];log("保存失敗：操作を取り消しました");}});
 q("vehicle").addEventListener("change",refresh);panel.append(section);refresh();
 return {
 get surfaceLook(){return {yaw:lookYaw,pitch:lookPitch};},
 turnSurface(dx,dy){if(!model.fleet.surfaceActive)return false;lookYaw=Math.atan2(Math.sin(lookYaw+dx*.006),Math.cos(lookYaw+dx*.006));lookPitch=Math.max(-.78,Math.min(.78,lookPitch-dy*.004));return true;},
 saveSurface(){const ctx=getSurfaceContext();if(model.fleet.surfaceActive&&model.fleet.updateSurface(ctx))save();},
 parkSurface(){return stopSurface(false);},
 update(dt){
 const v=getVoyage(),i=v?.interior,fleet=model.fleet,outside=!v?.active;
 const candidates=nearby(),nextStamp=JSON.stringify(candidates.map(c=>[c.id,c.name]));
 if(nextStamp!==rideStamp){rideStamp=nextStamp;approach.replaceChildren(...candidates.map(c=>{const b=document.createElement("button");b.type="button";b.dataset.rideId=c.id;b.textContent=c.name+" に乗る";return b;}));}
 approach.hidden=!!fleet.drive||!candidates.length;
 ridePanel.hidden=!fleet.drive&&!candidates.length;
 if(!fleet.drive){presentDrive(null);section.hidden=!!model.drive||outside;if(section.open)refresh();return;}
 const item=fleet.get(fleet.activeId);
 if(!item){fleet.abort();clear(i);return;}
 presentDrive(item);
 if(!fleet.surfaceActive&&(!v?.active||!i||!v.isGrounded?.())){fleet.abort();clear(i);return;}
 if(document.hidden)stop();
 const viewButton=section.querySelector('[data-v-action="view"]');
 viewButton.hidden=!["buggy","motorcycle","excavator"].includes(item.kind)||!cameraMode;
 section.querySelector('[data-v-action="center"]').hidden=viewButton.hidden;syncCameraButton(viewButton);
 section.querySelector('[data-v-action="hatch"]').hidden=outside;
 const park=section.querySelector('[data-v-action="park"]');park.textContent=outside?"降りる":"駐車・降車";park.disabled=Math.abs(fleet.drive.speed)>.1;
 section.querySelector('[data-v-action="engine"]').textContent=fleet.drive.engine?"エンジン ON":"エンジン OFF";
 const unsafe=item.kind==="excavator"&&(Math.abs(item.arm.slew)>5||item.arm.dump>2||Math.abs(item.arm.boom-22)>6||Math.abs(item.arm.stick+45)>10||Math.abs(item.arm.bucket+20)>12);
 const input=fleetRideInput(held,fleet.drive.speed,{steer:outside?getSurfaceContext()?.steer:getSteer(),blocked:unsafe||document.hidden||!fleet.drive.engine});
 const ctx=getSurfaceContext(),frame=ctx&&shipFrame(ctx.controller,ctx.site),ground=ctx&&( (x,z)=>surfaceHeight(ctx.controller,x,z) );
 if(fleet.surfaceActive){
  if(!ctx||item.surfacePose?.bodyId!==ctx.bodyId){fleet.abort();clear(i);return;}if(!ctx.canDrive){stopSurface(false);return;}
  const old=fleet.drive;let remaining=Math.min(.16,Math.max(0,dt));while(remaining>1e-6){const step=Math.min(.025,remaining);
   fleet.tick(input,step,{surface:true,ground,blocked:(a,b)=>surfaceHullBlocked(b,frame)||ctx.blocked?.(a,b)});remaining-=step;}
  const p=fleet.drive;fleet.updateSurface(ctx);
  if(frame&&ctx.site?.hatchOpen&&approachingRamp(p,old,frame,true)){
   const local=surfaceToShipPose(p,frame,getGround);if(local){const oldPose=item.surfacePose;item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=local;
    if(onSurfaceReturn(local,lookYaw,lookPitch)){const interior=getVoyage()?.interior;if(interior)syncFleetInterior(interior,fleet.drive);try{save();}catch{log("車両位置の保存に失敗しました");}return;}
    item.surfacePose=oldPose;fleet.surfaceActive=true;fleet.drive=p;
   }
  }
  ctx.placePlayer(p,p,lookYaw);saveElapsed+=dt;if(saveElapsed>=5){saveElapsed=0;try{save();}catch{log("車両位置の保存に失敗しました");}}
 }else{
  fleet.tick(input,dt,{hatch:v.hatchOpen,ground:getGround},workshopObstacles(model));
  const p=fleet.drive;
  if(canExitRamp(p)&&frame){const world=shipToSurfacePose(p,frame,ground);if(world){fleet.drive=world;fleet.surfaceActive=true;fleet.updateSurface(ctx);lookYaw=-(i.buggyLookYaw??0);lookPitch=i.pitch??0;
   if(onSurfaceExit(world,lookYaw,lookPitch)){try{save();}catch{log("車両位置の保存に失敗しました");}return;}
   item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=p;
  }}
  syncFleetInterior(i,p);
 }
 const p=fleet.drive;q("status").textContent=(p.engine?"ON":"OFF")+"｜"+(Math.abs(p.speed)*3.6).toFixed(1)+" km/h｜"+Math.round(p.rpm)+" rpm"+(unsafe?"｜作業装置を初期位置へ":"");
 }};
}
