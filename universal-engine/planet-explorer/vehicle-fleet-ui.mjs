import {SHIP_STERN} from "./ship-hangar-layout.mjs";
import {transactFleet,VEHICLE_BAYS,workshopObstacles} from "./vehicle-fleet.mjs?v=20261219-ramp-service";
export function installVehicleFleet(panel,model,ledger,getVoyage,getGround,log){
 const section=document.createElement("details");section.innerHTML=`<summary>新造車両・車両台帳</summary><small>床上の実部品と完成エンジンを移載。既存バギーとは別の車両を2台まで製造。</small>
 <details data-v-build><summary>新規製造</summary><label>車名 <input data-v-name value="自作探査車" maxlength="40"></label>
 <label>車輪数 <select data-v-count><option>2</option><option selected>4</option><option>6</option></select></label>
 <div data-v-roles></div><label>車軸Z位置 mm（前→後、カンマ区切り）<input data-v-axleZ value="-750,750"></label>
 <label>エンジンZ mm <input data-v-engineZ type="number" value="200"></label>
 <label>駆動方式 <select data-v-mode><option value="chain">チェーン</option><option value="gear">歯車</option><option value="direct">直結</option></select></label>
 <label>駆動車軸 <select data-v-driven></select></label><label>総減速比 <input data-v-ratio type="number" value="5" step=".1"></label><label>質量 kg <input data-v-mass type="number" value="250"></label>
 <button data-v-action="build">製造・駐車枠へ</button><small data-v-build-info></small></details>
 <label>車両 <select data-v-vehicle></select></label><small data-v-info></small><div><button data-v-action="mount">乗車</button><button data-v-action="dismantle">全分解・床へ</button></div>
 <div data-v-drive hidden><button data-v-action="engine">始動／停止</button> <button data-v-action="hatch">ハッチ</button>
 <label>アクセル <input data-v-throttle type="range" min="0" max="1" step=".05" value="0"></label>
 <label>ブレーキ <input data-v-brake type="range" min="0" max="1" step=".05" value="1"></label>
 <label>操舵 <input data-v-steer type="range" min="-1" max="1" step=".05" value="0"></label>
 <label><input data-v-reverse type="checkbox">後退</label><button data-v-action="stop">停止</button><button data-v-action="park">駐車・降車</button><small data-v-status></small></div>`;
 const q=k=>section.querySelector("[data-v-"+k+"]"),num=k=>q(k).value.trim()===""?NaN:Number(q(k).value),fill=(el,items)=>{const old=el.value;el.replaceChildren(new Option("選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-6),i.id)));if(items.some(i=>i.id===old))el.value=old;};
 for(const el of section.querySelectorAll("label"))el.style.display="block";
 for(const el of section.querySelectorAll("input[type=number]"))el.style.width="74px";
 let stamp="",roleFields={};function roles(){const n=+q("count").value,m=n===2?2:n/2,defs=[["frame","フレーム代表部品"],...Array.from({length:n},(_,i)=>["wheel"+i,"車輪 "+(i+1)]),...Array.from({length:m},(_,i)=>["axle"+i,"車軸 "+(i+1)]),["drive","伝達部品"],["seat","座席"],["steering","操舵部品"],["brake","ブレーキ"],["throttle","アクセル"]];roleFields={};q("roles").replaceChildren();for(const [k,label] of defs){const l=document.createElement("label"),s=document.createElement("select");l.style.display="block";l.append(label+" ",s);q("roles").append(l);roleFields[k]=s;}q("driven").replaceChildren(...Array.from({length:m},(_,i)=>new Option(String(i+1),String(i))));q("driven").value=String(m-1);q("axleZ").value=m===3?"-1000,0,1000":"-750,750";stamp="";}
 roles();q("count").addEventListener("change",()=>{roles();refresh();});
 function refresh(){const f=model.floor,v=model.fleet,ids=JSON.stringify([f.parts.map(p=>p.id),v.vehicles.map(p=>p.id)]);if(ids!==stamp){stamp=ids;for(const [k,el] of Object.entries(roleFields))fill(el,k.startsWith("wheel")||k.startsWith("axle")?f.parts.filter(p=>p.shape==="cylinder"&&!p.stock):f.parts);fill(q("vehicle"),v.vehicles.map(v=>({id:v.id,name:v.spec.name})));}q("build-info").textContent="床上エンジン "+(f.engine?.location==="floor"?"有":"無")+"｜空き駐車枠 "+(VEHICLE_BAYS.length-v.vehicles.length)+"｜外形判定・簡易走行モデル";const item=v.get(q("vehicle").value);q("info").textContent=item?` ${item.n}輪｜${item.spec.displacement} cc｜減速比 ${item.spec.ratio.toFixed(2)}｜駐車枠 ${item.bay+1}`:"車両を選択";}
 const stop=()=>{q("throttle").value=0;q("brake").value=1;q("steer").value=0;};
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&i.x<-.7&&i.z>-5&&i.z<SHIP_STERN-.2;};
 const clear=i=>{if(i){i.buggyMounted=false;delete i.buggyEyeY;}q("drive").hidden=true;stop();};
 section.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button[data-v-action]");if(!b||model.drive)return;const a=b.dataset.vAction,v=getVoyage(),i=v?.interior,fleet=model.fleet,id=q("vehicle").value;
 if(fleet.drive){if(a==="engine"){fleet.drive.engine=!fleet.drive.engine;if(!fleet.drive.engine)stop();}else if(a==="stop")stop();else if(a==="hatch"){if(Math.abs(fleet.drive.speed)>.1||fleet.drive.z>SHIP_STERN-.5){log("船内で停止してください");return;}const r=v.toggleHatch?.({remote:false});if(!r?.ok)log(r?.message??"ハッチに近づいてください");}else if(a==="park"){const item=fleet.get(fleet.activeId);if(!fleet.park()){log("元の駐車枠で停止してください");return;}clear(i);i.x=VEHICLE_BAYS[item.bay].x+.95;i.z=VEHICLE_BAYS[item.bay].z;}return;}
 if(!near())return;
 if(a==="mount"){if(model.fleetError||!v.isGrounded?.()||!fleet.mount(id,i)){log("着陸中に選択車両へ近づいてください");return;}stop();i.buggyMounted=true;q("drive").hidden=false;return;}
 const result=transactFleet(model,ledger,(fleet,floor)=>{if(a==="dismantle")fleet.dismantle(floor,id);else if(a==="build"){const n=+q("count").value,m=n===2?2:n/2,rs={frame:[roleFields.frame.value],wheels:Array.from({length:n},(_,i)=>roleFields["wheel"+i].value),axles:Array.from({length:m},(_,i)=>roleFields["axle"+i].value),...Object.fromEntries(["drive","seat","steering","brake","throttle"].map(k=>[k,roleFields[k].value]))};fleet.build(floor,rs,{name:q("name").value,axleZ:q("axleZ").value.split(",").map(s=>s.trim()===""?NaN:Number(s)/1000),engineZ:num("engineZ")/1000,driveMode:q("mode").value,driveAxle:+q("driven").value,ratio:num("ratio"),mass:num("mass")});}else throw Error("操作不正");});log(result.message);refresh();});
 q("vehicle").addEventListener("change",refresh);panel.append(section);refresh();
 return {update(dt){const v=getVoyage(),i=v?.interior,fleet=model.fleet;section.hidden=!!model.drive;if(section.hidden)section.open=false;q("build").hidden=!!fleet.drive;if(section.open)refresh();if(!fleet.drive)return;if(!v?.active||!i||!v.isGrounded?.()){fleet.abort();clear(i);return;}if(!panel.open||!section.open)stop();fleet.tick({throttle:+q("throttle").value,brake:+q("brake").value,steer:+q("steer").value,reverse:q("reverse").checked},dt,{hatch:v.hatchOpen,ground:getGround},workshopObstacles(model));const p=fleet.drive;i.buggyMounted=true;i.deck="lower";i.x=p.x;i.z=p.z;i.yaw=p.yaw;i.buggyEyeY=p.y+1.35;q("status").textContent=(p.engine?"ON":"OFF")+"｜"+(Math.abs(p.speed)*3.6).toFixed(1)+" km/h｜"+Math.round(p.rpm)+" rpm";}};
}
