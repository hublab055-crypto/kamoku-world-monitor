import {CAROUSEL} from "./hangar-carousel.mjs";
import {salvageCandidates} from "./vehicle-salvage.mjs?v=20261220-motorcycle";
export function installCarouselUI({container,model,ledger,getVoyage,getBodyId,log}){
 const root=document.createElement("details");root.id="hangar-carousel-panel";
 root.style.cssText="position:absolute;right:8px;top:74px;z-index:3602;max-width:min(320px,85vw);max-height:45vh;overflow:auto;background:#10232ff2;color:#eaffff;border:1px solid #76b4c7;border-radius:8px;padding:8px";
 root.innerHTML='<summary>回転台・車両回収</summary><div data-slots></div><div><button data-spin="-1">主回転 ↶</button> <button data-spin="1">主回転 ↷</button></div><label>子回転台 <select data-child><option value="0">A</option><option value="1">B</option><option value="2">C</option></select></label><div><button data-local="-1">子回転 ↶</button> <button data-local="1">子回転 ↷</button></div><small data-interlock></small><hr><label>サルベージ <select data-recover></select></label><div data-quote></div><button data-confirm>有料回収・格納</button><output data-result style="display:block"></output>';
 const $=k=>root.querySelector("[data-"+k+"]"),fmt=n=>n.toLocaleString("ja-JP")+" UC";
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&!i.buggyMounted&&Math.hypot(i.x-CAROUSEL.x,i.z-CAROUSEL.z)<8;};
 let stamp="",quoteStamp="";
 function update(){
  const v=getVoyage(),i=v?.interior;root.hidden=!near();if(root.hidden){root.open=false;return;}
  if(!root.open)return;
  const can=model.canIndex(i)&&!model.carousel.moving&&!model.fleetError&&!model.floorError;
  for(const b of root.querySelectorAll("[data-spin],[data-local]"))b.disabled=!can;
  $("interlock").textContent=model.carousel.moving?(can?"回転中":"回転中（進入時は停止）"):can?"回転操作可能":"回転台の外へ移動してください";
  const candidates=salvageCandidates(model,getBodyId()),sample=model.surfacePose?"回収待ち":model.position==="service"?"整備中":model.spec.name;
  const bayNames=[0,1,2].map(n=>{const item=model.fleet.vehicles.find(v=>v.bay===n);return item?item.spec.name+(item.surfacePose?"（地表・回収待ち）":""):"空き";});
  const key=JSON.stringify([sample,bayNames,candidates.map(c=>[c.id,c.fee,c.name])]);if(key!==stamp){stamp=key;$("slots").textContent="A："+sample+"｜B："+bayNames[0]+"｜C："+bayNames[1]+"｜大型："+bayNames[2];
   const old=$("recover").value;$("recover").replaceChildren(new Option("車両を選択",""),...candidates.map(c=>new Option(c.name+" / "+fmt(c.fee),c.id)));if(candidates.some(c=>c.id===old))$("recover").value=old;}
  const c=candidates.find(c=>c.id===$("recover").value),balance=ledger?.market?.balance??0;
  const quote=JSON.stringify([c?.id,c?.fee,balance]);if(quote!==quoteStamp){quoteStamp=quote;$("quote").textContent=c?fmt(c.fee)+" → "+c.bay+"｜残高 "+fmt(balance):"同じ惑星の回収可能な所有車両を選択";}
  $("confirm").disabled=!ledger?.salvage||!v.isGrounded?.()||!c||balance<c.fee||model.carousel.moving||model.turntableMotion||!!model.drive||!!model.fleet.drive;
 }
 root.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button");if(!b||b.disabled||!near())return;const v=getVoyage(),i=v.interior;
  if(b.hasAttribute("data-confirm")){const r=ledger.salvage($("recover").value,getBodyId(),model,i);$("result").textContent=r.message;log(r.message);if(r.ok)ledger.refresh?.();update();return;}
  if(!model.canIndex(i)||model.carousel.moving||!ledger)return;
  const before=model.carousel.snapshot(),ok=b.hasAttribute("data-spin")?model.carousel.rotate(+b.dataset.spin):b.hasAttribute("data-local")&&model.carousel.rotateChild(+$("child").value,+b.dataset.local);
  if(ok)try{ledger.save(model.snapshot());}catch{Object.assign(model.carousel,{angle:before.angle,childAngles:before.children,motion:null,childMotion:null});log("回転台の保存に失敗しました");}update();
 });
 $("recover").addEventListener("change",update);root.addEventListener("toggle",update);container.append(root);return {update};
}
