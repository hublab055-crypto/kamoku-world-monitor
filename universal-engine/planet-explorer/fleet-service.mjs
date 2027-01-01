import {mechCanMount} from "./mech-mission.mjs?v=m01-20270102";
import {MECH_GEAR,restoreMechGear} from "./crew-mech.mjs?v=m01-20270102";
// One assembly at a time stays assigned to its vehicle, including across saves.
export const serviceParts={
 mech:{hatch:"前面ハッチ","thruster-1":"左スラスター",thruster1:"右スラスター",leftArm:"左アーム",rightArm:"右アーム",leftLeg:"左脚",rightLeg:"右脚"},
 motorcycle:{frontWheel:"前輪",rearWheel:"後輪",fork:"フロントフォーク"},
 excavator:{wheels:"本体車輪",bucket:"バケット",trailerWheels:"トレーラー車輪",bed:"ダンプ荷台"}
};
export function restoreService(kind,raw){
 const parts=serviceParts[kind];
 if(!parts)return undefined;
 const distance=Object.fromEntries(Object.keys(parts).map(key=>{
  const m=raw?.distance?.[key];
  return [key,Number.isFinite(m)&&m>=0?m:0];
 }));
 return {distance,removed:Object.hasOwn(parts,raw?.removed)?raw.removed:null};
}
export function nearbyVehicle(model,i){
 const f=model.fleet;
 if(f.npcId||!i||i.deck!=="lower"||i.buggyMounted||model.drive||f.drive||model.carousel.moving||model.turntableMotion||model.fleetError)return null;
 let best=null,range=2.5;
 for(const item of f.vehicles){
  if(item.surfacePose||!serviceParts[item.kind])continue;
  const p=f.bayPose(item.bay),d=Math.hypot(i.x-p.x,i.z-p.z);
  if(d<=range){best=item;range=d;}
 }
 return best;
}
export function serviceAction(model,i,item,key,action,save){
 if(!item||nearbyVehicle(model,i)!==item||!Object.hasOwn(serviceParts[item.kind],key))return false;
 const s=item.service,old=s.removed,meters=s.distance[key];
 if(action==="remove"&&!old)s.removed=key;
 else if(action==="repair"&&old===key)s.distance[key]=0;
 else if(action==="fit"&&old===key)s.removed=null;
 else return false;
 try{save();return true;}catch{s.removed=old;s.distance[key]=meters;return false;}
}
export function installFleetActions({container,model,getVoyage,mount,save,log}){
 const root=document.createElement("div");
 root.hidden=true;root.id="fleet-approach";
 root.style.cssText="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(22% + env(safe-area-inset-bottom,0px));background:#10232ff2;color:white;border:1px solid #71cde0;padding:8px;border-radius:12px;text-align:center;width:min(300px,86vw);z-index:3610";
 root.innerHTML=`<style>#fleet-approach :is(button,select){min-height:46px;min-width:76px;margin:3px;padding:4px 10px;border:1px solid #71cde0;border-radius:9px;color:white;background:#194155;font-size:16px;touch-action:manipulation}#fleet-approach button:disabled{opacity:.48}</style>
 <div data-name></div><button data-mount>乗る</button><button data-service>整備</button>
 <div data-mech-gear hidden><label>肩部 <select data-mech-shoulder></select></label><label>手持ち <select data-mech-hand></select></label></div>
 <div data-tools hidden><select aria-label="整備部品" data-part></select><div data-status></div>
 <button data-remove>外す</button><button data-repair>整備する</button><button data-fit>戻す</button></div>`;
 container.append(root);
 const q=k=>root.querySelector("[data-"+k+"]");
 let selected=null;
 for(const slot of ["shoulder","hand"]){const el=q("mech-"+slot);el.replaceChildren(...Object.entries(MECH_GEAR).filter(([,g])=>g.slot===slot).map(([id,g])=>new Option(g.name,id)));el.onchange=()=>{const v=getVoyage();if(selected?.kind!=="mech"||nearbyVehicle(model,v?.interior)!==selected)return;const old=selected.gear;selected.gear=restoreMechGear({...old,[slot]:el.value});try{save();}catch{selected.gear=old;el.value=old[slot];log("装備保存に失敗");}};}

 function update(){
  const v=getVoyage(),item=v?.active&&!v.seated&&!v.carrierDocking?.visitor?nearbyVehicle(model,v.interior):null;
  if(item!==selected){
   selected=item;q("tools").hidden=true;
   if(item){
    q("part").replaceChildren(...Object.entries(serviceParts[item.kind]).map(([key,label])=>new Option(label,key)));
    if(item.service.removed)q("part").value=item.service.removed;
    q("name").textContent="BCDEF"[item.bay]+" ｜ "+item.spec.name;
   }
  }
  root.hidden=!item; q("mech-gear").hidden=item?.kind!=="mech"; if(item?.kind==="mech"){q("mech-hand").value=item.gear.hand;q("mech-shoulder").value=item.gear.shoulder;}
  if(!item)return;
  const s=item.service,k=q("part").value;
  q("mount").disabled=!!s.removed||!(item.kind==="mech"?mechCanMount(v):v.isGrounded?.());
  q("service").textContent=q("tools").hidden?"整備":"閉じる";
  q("part").disabled=q("remove").disabled=!!s.removed;
  q("repair").disabled=q("fit").disabled=s.removed!==k;
  q("status").textContent=(s.removed?"取外し中":"装着済み")+" ｜ 整備後 "+(s.distance[k]/1000).toFixed(2)+" km";
 }
 root.addEventListener("click",e=>{
  e.stopPropagation();
  const b=e.target.closest("button"),v=getVoyage();
  if(!b||b.disabled||!selected||!v?.active||v.seated||v.carrierDocking?.visitor||nearbyVehicle(model,v.interior)!==selected)return;
  if(b===q("mount"))mount(selected);
  else if(b===q("service"))q("tools").hidden=!q("tools").hidden;
  else{
   const action=Object.keys(b.dataset)[0];
   if(!serviceAction(model,v.interior,selected,q("part").value,action,save))log("整備を保存できませんでした");
   else if(action==="repair")log(q("part").selectedOptions[0].text+"を整備しました");
  }
  update();
 });
 q("part").onchange=update;
 return {update,get visible(){return !root.hidden;}};
}

