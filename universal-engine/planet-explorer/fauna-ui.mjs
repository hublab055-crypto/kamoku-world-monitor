import {FAUNA_CATALOG,TACK} from "./fauna.mjs?v=ecology1";

/** Compact animal panel; independent from the existing item/action decks. */
export function installFaunaUI({state,log,save,refreshHud,passable,onResourcesChange=()=>{}}){
 const $=id=>document.getElementById(id),panel=$("fauna-panel"),select=$("fauna-animal");
 const ctx=()=>state();
 function refresh(){
  const {fauna,controller}=ctx();if(!fauna||!controller)return;
  if(select.options.length!==fauna.animals.length||fauna.animals.some((a,i)=>select.options[i].value!==a.id)){
   select.replaceChildren();
   for(const a of fauna.animals){const option=document.createElement("option");option.value=a.id;select.append(option);}
  }
  fauna.animals.forEach((a,i)=>{
   select.options[i].textContent=FAUNA_CATALOG[a.kind].icon+" "+FAUNA_CATALOG[a.kind].name+
    " "+Math.round(fauna.range(a,controller))+"m"+(a.tame?" ♥":"");
  });
  const a=fauna.selected||fauna.animals[0];
  select.disabled=!a;
  $("fauna-approach").disabled=!a;
  $("fauna-approach").textContent=a?.ambient?"🔭 観察距離へ":"🚶 近づく";
  $("fauna-feed-food").disabled=!a||!!a.ambient;
  if(!a){
   $("fauna-heading").textContent="周辺の動物";
   $("fauna-details").textContent="この付近に観察できる動物はいません。";
   $("fauna-mounted-state").textContent="";
   $("fauna-tack").hidden=true;
   for(const k of ["tame","feed","call","pasture","ride","unride"])$("fauna-"+k).disabled=true;
   return;
  }
  if(!fauna.selectedId)fauna.select(a.id);
  select.value=a.id;
  $("fauna-heading").textContent=FAUNA_CATALOG[a.kind].icon+" "+FAUNA_CATALOG[a.kind].name;
  $("fauna-details").textContent=FAUNA_CATALOG[a.kind].ancestor+" ／ 距離"+
   Math.round(fauna.range(a,controller))+"m ／ "+(a.tame?"馴致済":"野生")+
   (a.ambient?" ／ "+a.habitat+" ／ "+a.activity:
   " ／ 満腹度"+Math.round(a.hunger??62)+"%"+(a.grazing?" ／ 🌱 草を食んでいます":"")+
   (a.kind==="horse"?" ／ 信頼"+a.trust+"/3 ／ 馬の体力"+a.stamina.toFixed(0)+"%":""));
  $("fauna-tack").hidden=a.kind!=="horse";
  for(const button of $("fauna-tack").querySelectorAll("[data-tack]")){
   const part=button.dataset.tack;
   button.textContent=(a.gear[part]?"✓ ":"＋ ")+TACK[part].name;
   button.disabled=a.gear[part];
  }
  $("fauna-tame").disabled=a.tame||!["horse","cattle","sheep","goat","chicken"].includes(a.kind);
  $("fauna-feed").disabled=!["horse","cattle","sheep","goat","chicken"].includes(a.kind);
  $("fauna-call").disabled=!a.tame||Boolean(fauna.mount);
  $("fauna-pasture").disabled=!a.tame||Boolean(fauna.mount)||!a.following;
  $("fauna-ride").disabled=Boolean(fauna.mount)||!fauna.canMount(a);
  $("fauna-unride").disabled=!fauna.mount;
  $("fauna-gait").value=fauna.gait;
  $("fauna-mounted-state").textContent=fauna.mount?
   "🐎 騎乗 "+({walk:"常歩",trot:"速歩",gallop:"駈歩"}[fauna.gait])+" "+
    fauna.speed().toFixed(1)+" m/s / 馬の体力 "+fauna.mount.stamina.toFixed(0)+"%":
   "徒歩 5.0 m/s";
 }
 function open(id){
  const {fauna}=ctx();if(id)fauna?.select(id);
  panel.hidden=false;$("fauna-toggle").setAttribute("aria-expanded","true");refresh();
 }
 function close(){panel.hidden=true;$("fauna-toggle").setAttribute("aria-expanded","false");}
 function command(kind,part){
  const {fauna,controller,actions}=ctx(),a=fauna?.selected;
  if(!a||!controller)return;
  let result={ok:false,message:"選択した動物を操作できません"};
  if(kind==="approach"){
   if(fauna.mount)result.message="先に降馬してください";
   else if(a.ambient){
    // Stop outside the flight radius. Walking straight onto a wild animal
    // would always force it to bolt before the player could observe it.
    const distance=fauna.range(a,controller),stop=22;
    const t=stop/Math.max(stop,distance);
    if(distance<=stop+.3)result={ok:true,message:"🔭 ここから静かに観察できます"};
    else result=controller.setMoveTarget(a.x+(controller.x-a.x)*t,a.z+(controller.z-a.z)*t)?
     {ok:true,message:"🔭 群れの手前まで移動します"}:
     {ok:false,message:"水域・急斜面などのため移動できません"};
   }else result=controller.setMoveTarget(a.x,a.z)?{ok:true,message:"🐾 動物の近くへ移動開始"}:
    {ok:false,message:"水域・急斜面などのため移動できません"};
  }else if(kind==="tame")result=fauna.tame(a.id,controller);
  else if(kind==="call")result=fauna.call(a.id,controller);
  else if(kind==="pasture")result=fauna.pasture(a.id,controller);
  else if(kind==="feed")result=fauna.feed(a.id,$("fauna-feed-food").value,controller,actions?.resources);
  else if(kind==="equip")result=fauna.equip(a.id,part,controller,actions?.resources);
  else if(kind==="ride")result=fauna.board(a.id,controller);
  else if(kind==="unride")result=fauna.dismount(controller,(x,z)=>passable(controller.x,controller.z,x,z));
  log(result.message);
  if(result.ok){save();if(kind==="feed"||kind==="equip")onResourcesChange();}
  controller.mountRiding=Boolean(fauna.mount);controller.walkSpeed=fauna.speed();
  refresh();refreshHud();
 }
 $("fauna-toggle").addEventListener("click",()=>panel.hidden?open():close());
 $("fauna-close").addEventListener("click",close);
 select.addEventListener("change",()=>{ctx().fauna?.select(select.value);refresh();});
 for(const k of ["approach","tame","call","pasture","feed","ride","unride"])
  $("fauna-"+k).addEventListener("click",()=>command(k));
 $("fauna-tack").addEventListener("click",e=>{
  const btn=e.target.closest("button[data-tack]");if(btn)command("equip",btn.dataset.tack);
 });
 $("fauna-gait").addEventListener("change",()=>{
  if(ctx().fauna?.setGait($("fauna-gait").value)){save();refresh();refreshHud();}
 });
 return {refresh,open,close};
}