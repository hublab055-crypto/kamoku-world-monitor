import {faceMate} from "./workshop-parts.mjs?v=20261202-transfer";
import {ManualMachine} from "./manual-machining.mjs?v=20261202-transfer";
import {installManualMachining} from "./manual-machining-ui.mjs?v=20261202-transfer";
import {ShipModelingBench,nearModelingBench} from "./ship-modeling-bench.mjs?v=20261202-transfer";
const key="ue-ship-modeling-bench-v1";
export function installShipModelingBench({getVoyage,getWorld,onCommit,log}){
 const $=id=>document.getElementById(id),open=$("ship-modeling-open"),panel=$("ship-modeling-panel"),status=$("ship-modeling-status"),select=$("ship-modeling-parts");
 let model;try{model=new ShipModelingBench(JSON.parse(localStorage.getItem(key)||"null"));}catch{model=new ShipModelingBench();}
 const workshop=installManualMachining({getVoyage,getWorld,onCommit,log,onAssemblyDrop:addWorkpiece});model.machines=workshop.machines;
 const near=()=>{const v=getVoyage();return Boolean(v?.active&&!v.seated&&nearModelingBench(v.interior));};
 const close=()=>{panel.hidden=true;};
 const dock=document.createElement("section");dock.id="ship-cad-dock";dock.hidden=true;dock.setAttribute("aria-label","船内CAD");
 dock.innerHTML=`<header><strong>船内 CAD · 2D／3D</strong><button type="button" data-cad-tab="2d">2D</button><button type="button" data-cad-tab="3d">3D</button><button type="button" id="bench-cad-new">新規部品へ</button><button type="button" id="bench-cad-register">パーツ登録</button><button type="button" id="bench-cad-controls">作業台操作</button><button type="button" id="bench-cad-close">閉じる</button></header><small id="bench-cad-status" role="status">スケッチを作成し、作業台に反映してください。</small><iframe title="船内CAD 2D／3D編集" id="bench-cad-frame"></iframe>`;
 document.querySelector(".canvas-wrap").append(dock);const frame=$("bench-cad-frame"),dockStatus=$("bench-cad-status");
 function openCAD(){if(!near()||model.grip)return;if(!frame.getAttribute("src"))frame.src="../model-lab/cad/?embedded=1&bench=1&v=20261128-datum";close();dock.hidden=false;}
 function closeCAD(){dock.hidden=true;}
 $("bench-cad-close").addEventListener("click",closeCAD);
 $("bench-cad-register").addEventListener("click",()=>{if(!near()||model.grip)return;const index=model.parts.findIndex(p=>p.id===model.selected&&p.cadMesh);if(index<0){dockStatus.textContent="先にCAD形状を作業台に反映してください";return;}const name=window.prompt("パーツ名",$("ship-modeling-name").value.trim()||"CADパーツ")?.trim();if(!name)return;const world=getWorld();if(!world)return;const result=world.savePrefabParts(name,[model.prefabParts()[index]]);dockStatus.textContent=result.message;if(result.ok)onCommit();});
 $("bench-cad-controls").addEventListener("click",()=>{closeCAD();if(near()){panel.hidden=false;refresh(true);}});
 $("bench-cad-new").addEventListener("click",()=>{if(!near()||model.grip)return;model.select(null);refresh();dockStatus.textContent="次の反映は新規部品として追加します。";});
 dock.querySelectorAll("[data-cad-tab]").forEach(button=>button.addEventListener("click",()=>frame.contentWindow?.postMessage({type:"ue-bench-cad-tab",tab:button.dataset.cadTab},location.origin)));
 dock.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape")closeCAD();});
 window.addEventListener("message",e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=="ue-cad-output"||dock.hidden)return;
  const reply=(ok,message)=>{dockStatus.textContent=message;e.source.postMessage({type:"ue-cad-output-result",ok,message},e.origin);};
  if(!near()||e.data.payload?.kind!=="part"){reply(false,"作業台の近くで単品CADを作成してください");return;}
  const result=model.importCAD(e.data.payload.faces,{datum:e.data.payload.benchDatum===true});if(!result.ok){reply(false,result.message);return;}
  persist();refresh(true);reply(true,"作業台に3D形状を反映しました。再反映すると選択中のCAD部品を更新します。");
 });
 function update(){workshop.update();const allowed=near();model.showDatums=allowed&&(!panel.hidden||!dock.hidden);open.hidden=!allowed;if(!allowed){close();closeCAD();if(model.grip)releaseAll();}}
 function say(msg){status.textContent=msg;log(msg);}
 function persist(){try{localStorage.setItem(key,JSON.stringify(model.snapshot()));}catch{say("端末への保存に失敗しました");}}
 const mode=document.createElement("select");mode.innerHTML='<option value="transform">移動・回転・両手拡縮</option><option value="face">上面押出／引き込み（直方体・円柱）</option>';const label=document.createElement("label");label.textContent="VRグリップ操作";label.append(mode);panel.insertBefore(label,panel.querySelector("label"));
 const shortcuts=document.createElement("div");
 for(const [title,id] of [["2D／3D CAD（同じ画面）","inline-cad"],["機構試験・組立JSON取込","owner-asset-open"]]){
  const button=document.createElement("button");button.type="button";button.textContent=title;
  button.addEventListener("click",()=>{if(!near())return;if(model.grip){say("グリップを離してから操作してください");return;}if(id==="inline-cad"){openCAD();return;}close();closeCAD();$(id)?.click();});shortcuts.append(button);
 }
 const assemblyPanel=document.createElement("details");assemblyPanel.innerHTML='<summary>工作品の組立・仮合わせ</summary><label>収納品<select data-assembly-stock></select></label><button type="button" data-import>組立台へ取り出す</button><button type="button" data-return>選択工作品を収納</button><label>基準部品<select data-fixed></select></label><label>合わせ方向<select data-mate-axis><option value="x">X+</option><option value="y">上面</option><option value="z">Z+</option></select></label><label>隙間 mm<input type="number" min="0" step=".001" value="0" data-gap></label><button type="button" data-mate>選択部品を面合わせ</button><output data-assembly-dims></output><small>外形面による仮組み。B-rep面・軸拘束や干渉判定は未対応。</small>';shortcuts.append(assemblyPanel);const aq=q=>assemblyPanel.querySelector(q);
 function refreshAssembly(){const fill=(el,items)=>{const v=el.value;el.replaceChildren(new Option("選択",""),...items.map(i=>new Option(i.name,i.id)));el.value=v;};fill(aq("[data-assembly-stock]"),workshop.inventory.items);fill(aq("[data-fixed]"),model.parts.map(p=>({id:String(p.id),name:"#"+p.id+" "+(p.workpiece?"工作品":"部品")})));const p=model.parts.find(p=>p.id===model.selected);aq("[data-assembly-dims]").textContent=p?" X "+(p.width*1000).toFixed(3)+" Y "+(p.depth*1000).toFixed(3)+" Z "+(p.height*1000).toFixed(3)+" mm":"";}
 assemblyPanel.addEventListener("toggle",refreshAssembly);
 function addWorkpiece(stock,part,point){if(model.grip)return {ok:false,message:"グリップを離してください"};const w=part.width,d=part.depth,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));let x=point?clamp(point.x-3.05,-.675+w/2,.675-w/2):0,z=point?clamp(point.z+3.05,-.725+d/2,.725-d/2):0;if(!point){const candidates=[[-.45,-.45],[0,-.45],[.45,-.45],[-.45,0],[0,0],[.45,0],[-.45,.45],[0,.45],[.45,.45]];const slot=candidates.find(([x,z])=>model.parts.every(p=>Math.abs(x-p.x)>=(w+p.width)/2+.01||Math.abs(z-p.z)>=(d+p.depth)/2+.01));if(!slot)return {ok:false,message:"組立台の空きがありません"};[x,z]=slot;}const r=model.add({...part,x,y:0,z,rotation:0,workpiece:stock});if(r.ok){persist();refresh(true);}return r;}
 assemblyPanel.addEventListener("click",e=>{if(!near()||model.grip)return;try{if(e.target.matches("[data-import]")){const item=workshop.inventory.items.find(i=>i.id===aq("[data-assembly-stock]").value);if(!item)throw Error("収納品を選択");const m=new ManualMachine(item.stock.kind);m.clearStock();const r=m.mountStock(item.stock);if(!r.ok)throw Error(r.message);const added=addWorkpiece(item.stock,m.part());if(!added.ok)throw Error(added.message);try{workshop.consumeInventory(item.id);}catch(e){model.remove();persist();throw e;}say("工作品を組立台へ取り出しました");}else if(e.target.matches("[data-return]")){const p=model.parts.find(p=>p.id===model.selected);if(!p?.workpiece)throw Error("工作品を選択");workshop.putInventory(p.workpiece,"組立部品 #"+p.id);model.remove();persist();say("工作品を収納しました");}else if(e.target.matches("[data-mate]")){const a=model.parts.find(p=>p.id===Number(aq("[data-fixed]").value)),b=model.parts.find(p=>p.id===model.selected);const r=model.update(faceMate(a,b,aq("[data-mate-axis]").value,Number(aq("[data-gap]").value)));if(!r.ok)throw Error(r.message);persist();say("外形面を仮合わせしました");}refresh(true);}catch(e){say(e.message);}});
 const note=document.createElement("small");note.textContent="CADは同じゲーム画面内。機構試験は別画面、精密B-repはローカル演算サーバーが必要です。";shortcuts.append(note);panel.insertBefore(shortcuts,label.nextSibling);
 const fields=["x","y","z","width","height","depth","rotation"];
 function values(){return {shape:$("ship-modeling-shape").value,...Object.fromEntries(fields.map(k=>[k,$("ship-modeling-"+k).value.trim()===""?NaN:Number($("ship-modeling-"+k).value)*(k==="rotation"?Math.PI/180:.001)]))};}
 function refresh(fill=false){select.replaceChildren();const option=(v,t)=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o);};option("","新規部品");for(const p of model.parts)option(String(p.id),"#"+p.id+" "+(p.cadMesh?"CAD形状":p.shape));select.value=model.selected===null?"":String(model.selected);const p=model.parts.find(p=>p.id===model.selected);refreshAssembly();if(fill&&p){$("ship-modeling-shape").value=p.shape;for(const k of fields)$("ship-modeling-"+k).value=String(Math.round(p[k]*(k==="rotation"?180/Math.PI:1000)*1000)/1000);}}
 open.addEventListener("click",()=>{if(!near())return;closeCAD();panel.hidden=false;refresh();});
 $("ship-modeling-close").addEventListener("click",close);
 select.addEventListener("change",()=>{model.select(Number(select.value));refresh(true);});
 panel.addEventListener("click",e=>{const act=e.target.closest("button[data-bench]")?.dataset.bench;if(!act||!near())return;
  if(model.grip){say("グリップを離してから操作してください");return;}
  if(act==="store"){const world=getWorld(),name=$("ship-modeling-name").value.trim();if(!world||!name){say("名前を入力してください");return;}const result=model.storeOutput(world,name);say(result.ok?"🎒 "+result.item.name+" を持ち物に収納しました（設計モデルは作業台に保持）":result.message);if(result.ok)onCommit();return;}
  if(act==="save"){const name=$("ship-modeling-name").value.trim(),world=getWorld();if(!world||!name||!model.parts.length){say("名前を入力して部品を作成してください");return;}const result=world.savePrefabParts(name,model.prefabParts());say(result.message);if(result.ok)onCommit();return;}
  const selected=model.parts.find(p=>p.id===model.selected);if(selected?.workpiece&&act==="remove"){say("工作品は収納ボタンで取り外してください");return;}const v=values();if(selected?.workpiece&&act==="edit"){v.shape=selected.shape;v.width=selected.width;v.height=selected.height;v.depth=selected.depth;}const result=act==="add"?model.add(v):act==="edit"?model.update(v):model.remove();if(!result.ok){say(result.message);return;}persist();refresh(true);say("作業台に反映・端末に保存しました");
 });
 panel.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape")close();});
 function grab(hand,point){return workshop.grab(hand,point)||(near()&&model.grab(hand,point,mode.value));}
 function move(hand,point){return workshop.move(hand,point)||(near()&&model.moveGrip(hand,point));}
 function release(hand){if(workshop.release(hand))return true;if(!model.releaseGrip(hand))return false;persist();if(!panel.hidden)refresh(true);return true;}
 function releaseAll(){const w=workshop.releaseAll();if(!model.releaseAll())return w;persist();if(!panel.hidden)refresh(true);return true;}
 function moveGrips(points){if(workshop.held){const hand=workshop.held.hand;return points[hand]?workshop.move(hand,points[hand]):false;}return near()&&model.moveGrips(points);}
 return {model,update,close,grab,move,moveGrips,release,releaseAll,updateHUD:points=>workshop.updateHUD(!panel.hidden||!dock.hidden?[]:points),get workshopGrip(){return workshop.held;}};
}
