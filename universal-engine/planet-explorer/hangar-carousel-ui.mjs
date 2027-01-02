import {CAROUSEL,atHub,SLOT_NAMES} from "./hangar-carousel.mjs?v=20261222-walk-clearance";
import {salvageCandidates} from "./vehicle-salvage.mjs?v=20270101-bridge-five";
import {frameLabel} from "./m02.mjs?v=m02-1";
export function mechHangarLocation(model,avatar,bodyId,selectedId){
 const units=model.fleet.vehicles.filter(v=>v.kind==="mech");
 const m=units.find(v=>v.id===selectedId)??units[0];
 if(!m)return {kind:"missing",text:"M-01 配備待ち："+(model.mechStarterStatus?.message??(model.fleetError||model.floorError?"台帳確認が必要":model.fleet.freeBay("mech")<0?"空き駐車枠なし":"安全確認中"))};
 if(m.surfacePose)return {kind:"surface",item:m,text:frameLabel(m)+" 地表に駐機中："+(m.surfacePose.bodyId===bodyId?"同じ惑星（回収メニューを確認）":m.surfacePose.bodyId)};
 const p=model.fleet.bayPose(m.bay),dx=p.x-avatar.x,dz=p.z-avatar.z,d=Math.hypot(dx,dz),yaw=avatar.yaw??0,bearing=Math.atan2(dx,-dz)-yaw;
 const dirs=["↑ 前","↗ 右前","→ 右","↘ 右後","↓ 後","↙ 左後","← 左","↖ 左前"],dir=dirs[((Math.round(bearing/(Math.PI/4))%8)+8)%8];
 const aft=Math.abs(p.x)<.05&&p.z>CAROUSEL.z;
 return {kind:"hangar",item:m,p,aft,text:frameLabel(m)+" "+SLOT_NAMES[m.bay+1]+"枠 ｜ "+dir+" "+d.toFixed(1)+"m"+(m.service?.removed?" ｜ 整備中":"")};
}
export function installCarouselUI({container,onHatch,model,ledger,getVoyage,getBodyId=()=>null,log}){
 const root=document.createElement("div");root.id="hangar-carousel-panel";
 root.style.cssText="position:absolute;right:8px;top:74px;z-index:3602;max-width:min(320px,85vw);max-height:min(65vh,460px);overflow:auto;background:#10232ff2;color:#eaffff;border:1px solid #76b4c7;border-radius:8px;padding:8px";
 root.innerHTML=`
 <style>
 #hangar-carousel-panel summary{line-height:44px;cursor:pointer}
 #hangar-carousel-panel .pad:not([hidden]){display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
 #hangar-carousel-panel button,#hangar-carousel-panel select{touch-action:manipulation;min-height:48px;font-size:16px;max-width:100%;border-radius:8px}
 #hangar-carousel-panel button{background:#194155;color:white;border:1px solid #71cde0;padding:6px 12px}
 #hangar-carousel-panel .pad button{min-width:52px;min-height:52px;font-size:25px;padding:4px}
 #hangar-carousel-panel [aria-pressed=true]{background:#12624f;border-color:#61ecb7}
 #hangar-carousel-panel button:disabled{opacity:.52}
 #hangar-carousel-panel [data-slots]{white-space:pre-line;line-height:1.65}
 </style>
 <div class="pad" role="group" aria-label="格納庫操作盤">
 <button data-spin="-1" aria-label="左へ60度">←</button>
 <button data-spin="1" aria-label="右へ60度">→</button>
 <button data-door aria-label="ハッチを開く">🚪</button></div>
 <small data-interlock></small><div data-mech-location role="status" style="font-size:13px;color:#a7ffec;margin-top:4px"></div><button data-mech-cycle hidden>次の機体</button><button data-mech-align style="width:100%;font-size:13px;min-height:36px;margin-top:3px">M-01を出庫位置へ</button><details><summary>6枠・車両回収</summary><div data-slots></div><hr>
 <label>サルベージ <select data-recover></select></label><div data-quote></div><button data-confirm>有料回収・格納</button><output data-result style="display:block"></output></details>`;
 let selectedId=null;
 const details=root.querySelector("details");root.hidden=true;
 const marker=document.createElement("span");marker.hidden=true;marker.style.cssText="position:absolute;z-index:3598;transform:translate(-50%,-100%);pointer-events:none;background:#093d43e8;color:#c1fff4;border:1px solid #78e8d6;border-radius:6px;padding:3px 7px;font:600 12px system-ui;white-space:nowrap;text-shadow:0 1px 2px #000";marker.textContent="▼ M-01";container.append(marker);
 const $=k=>root.querySelector("[data-"+k+"]"),fmt=n=>n.toLocaleString("ja-JP")+" UC";
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&!v.carrierDocking?.visitor&&i?.deck==="lower"&&!i.buggyMounted&&!model.drive&&!model.fleet.drive&&Math.hypot(i.x-CAROUSEL.x,i.z-CAROUSEL.z)<CAROUSEL.radius+2.7;};
 let stamp="",quoteStamp="";
 function update(){
  const v=getVoyage(),i=v?.interior;root.hidden=!near();if(root.hidden){details.open=false;marker.hidden=true;return;}
  root.querySelector(".pad").hidden=!atHub(i);
  const can=model.canIndex(i)&&!model.carousel.moving&&!model.fleetError&&!model.floorError;
  for(const b of root.querySelectorAll("[data-spin]"))b.disabled=!can;
  const hatch=atHub(i)&&v.canOpenHatch?.()&&!v.hatchLocked;
  $("door").disabled=!hatch;
  $("door").setAttribute("aria-label",v.hatchOpen?"ハッチを閉じる":"ハッチを開く");
  $("door").setAttribute("aria-pressed",String(!!v.hatchOpen));
  $("interlock").textContent=(model.carousel.moving?(model.canIndex(i)?"回転中":"進入検知・一時停止"):can?"60°ずつ回転":"固定床に移動し、回転範囲を空けてください")+" ｜ "+(!atHub(i)?"中央でハッチ操作":v.hatchLocked?"ロック中":v.hatchOpen?"開放":"閉鎖");
  $("interlock").hidden=!atHub(i)&&!details.open;
  const where=mechHangarLocation(model,i,getBodyId(),selectedId);
  $("mech-cycle").hidden=model.fleet.vehicles.filter(v=>v.kind==="mech").length<2;
  $("mech-location").textContent=where.text;
  $("mech-align").hidden=where.kind!=="hangar";
  $("mech-align").disabled=!atHub(i)||!can||where.aft;
  $("mech-align").textContent=where.aft?frameLabel(where.item)+" 出庫位置に到着":atHub(i)?frameLabel(where.item)+"を出庫位置へ":"中央の固定床から回転";
  if(!details.open)return;
  const candidates=salvageCandidates(model,getBodyId()),sample=model.surfacePose?"回収待ち":model.position==="service"?"整備中":model.spec.name;
  const bayNames=[0,1,2,3,4].map(n=>{const item=model.fleet.vehicles.find(v=>v.bay===n);return item?item.spec.name+(item.surfacePose?"（地表・回収待ち）":""):"空き";});
  const aft=Array.from(SLOT_NAMES,(_,n)=>n).find(n=>model.carousel.slot(n).z>CAROUSEL.z+CAROUSEL.orbit-.01);
  const key=JSON.stringify([aft,sample,bayNames,candidates.map(c=>[c.id,c.fee,c.name])]);if(key!==stamp){stamp=key;$("slots").textContent=[sample,...bayNames].map((name,n)=>SLOT_NAMES[n]+"  "+name+(n===aft?" ◀ 出庫":"")).join("\n");
   const old=$("recover").value;$("recover").replaceChildren(new Option("車両を選択",""),...candidates.map(c=>new Option(c.name+" / "+fmt(c.fee),c.id)));if(candidates.some(c=>c.id===old))$("recover").value=old;}
  const c=candidates.find(c=>c.id===$("recover").value),balance=ledger?.market?.balance??0;
  const quote=JSON.stringify([c?.id,c?.fee,balance]);if(quote!==quoteStamp){quoteStamp=quote;$("quote").textContent=c?fmt(c.fee)+" → "+c.bay+"｜残高 "+fmt(balance):"同じ惑星の回収可能な所有車両を選択";}
  $("confirm").disabled=!ledger?.salvage||!v.isGrounded?.()||!c||balance<c.fee||model.carousel.moving||model.turntableMotion||!!model.drive||!!model.fleet.drive;
 }
 root.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button");if(!b||b.disabled||!near())return;const v=getVoyage(),i=v.interior;
  if(b.hasAttribute("data-mech-cycle")){
   const units=model.fleet.vehicles.filter(v=>v.kind==="mech");
   if(units.length>1)selectedId=units[(Math.max(0,units.findIndex(v=>v.id===selectedId))+1)%units.length].id;
   update();return;
  }
  if(b.hasAttribute("data-confirm")){const r=ledger.salvage($("recover").value,getBodyId(),model,i);$("result").textContent=r.message;log(r.message);if(r.ok)ledger.refresh?.();update();return;}
  if(b.hasAttribute("data-door")){
   if(atHub(i)){
    const r=onHatch?onHatch(true):v.toggleHatch({consoleControl:true});if(r?.message)log(r.message);
   }
   update();return;
  }
  if(!atHub(i)||!model.canIndex(i)||model.carousel.moving||!ledger)return;
  const before=model.carousel.snapshot(),where=mechHangarLocation(model,i,getBodyId(),selectedId);
  const ok=b.hasAttribute("data-mech-align")?where.kind==="hangar"&&model.carousel.align(where.item.bay+1):model.carousel.rotate(+b.dataset.spin);
  if(ok)try{ledger.save(model.snapshot());}catch{Object.assign(model.carousel,{angle:before.angle,motion:null});log("回転台の保存に失敗しました");}update();
 });
 $("recover").addEventListener("change",update);details.addEventListener("toggle",update);container.append(root);return {update,updateSpatial(project){
  marker.hidden=true;if(!project||!near())return;
  const where=mechHangarLocation(model,getVoyage().interior,getBodyId(),selectedId);if(where.kind!=="hangar")return;
  const q=project([where.p.x,2.77,where.p.z]);if(!q?.onScreen||!Number.isFinite(q.u)||!Number.isFinite(q.v))return;
  marker.textContent="▼ "+frameLabel(where.item);
  marker.style.left=q.u*100+"%";marker.style.top=q.v*100+"%";marker.hidden=false;
 }};
}
