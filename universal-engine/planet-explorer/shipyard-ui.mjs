import {YARD_TEMPLATES,YARD_MATERIALS,YARD_SLOTS,YARD_PHASES,YARD_MAX_LENGTH,activeYardShip,phaseRecipe,moduleRecipe,extensionRecipe,reinforcementRecipe,hasMaterials,shipRatings,shipLength,shipDesign,allInstalled,jobLabel,jobProgress} from "./shipyard.mjs?v=20261227-city-expansion";
const fmt=n=>n.toLocaleString("ja-JP");
export const yardJobText=y=>y?.job?jobLabel(y.job)+" "+Math.round(jobProgress(y.job)*100)+"% ｜残り "+Math.max(0,Math.ceil((y.job.end-Date.now())/1000))+" 秒":"乾ドック稼働待ち";
const materials=r=>Object.entries(r||{}).map(([k,v])=>YARD_MATERIALS[k].name+" "+v).join(" / ");
const partName=p=>YARD_SLOTS[p.slot].name+"・"+(p.variant==="enhanced"?"高性能":"標準")+" #"+p.id;
export function renderShipyardPanel(host,{market,tab,setTab,act,view,setView}){
 const y=market?.shipyard;if(!y){host.append("造船所台帳に接続できません");return;}
 const s=activeYardShip(y),busy=!!y.job;
 const el=(tag,text,parent=host)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;parent.append(e);return e;};
 const button=(parent,label,onClick,disabled=false)=>{const b=el("button",label,parent);b.type="button";b.disabled=disabled;b.onclick=onClick;return b;};
 const select=(parent,items,label)=>{const e=el("select",undefined,parent);e.setAttribute("aria-label",label);for(const [value,name] of items)e.append(new Option(name,value));return e;};
 const row=()=>{const e=el("div");e.className="port-row";return e;};
 const action=(parent,label,kind,args={},disabled=false)=>button(parent,label,()=>act(kind,typeof args==="function"?args():args),busy||disabled);
 el("h3","ASTRA-01 宇宙造船所");
 el("p","大型乾ドック Y-01 ｜最大全長 "+YARD_MAX_LENGTH+" m");
 const progress=el("p",yardJobText(y));progress.dataset.yardProgress="";
 const bar=el("progress");bar.max=1;bar.value=y.job?jobProgress(y.job):0;bar.dataset.yardBar="";bar.hidden=!y.job;bar.style.width="100%";
 const cameras=row();for(const [id,label] of [["overview","ドック全景"],["bow","船首"],["top","上面"],["","港内へ"]])button(cameras,label,()=>setView(id),view===id);
 el("p",s?s.name+" ｜ "+shipLength(s)+"m ｜ "+(s.commissioned?(allInstalled(s)?"竣工済":"整備中"):s.structure===3?"艤装中":"船殻建造中"):"乾ドック空き");
 el("p","残高 "+fmt(market.balance)+" UC");
 if(y.session){action(host,"大型艦へ復帰","board");return;}

 const tabs=row();for(const [id,label] of [["build","建造・改造"],["parts","部品"],["stock","材料"],["fleet","保有艦"]])button(tabs,label,()=>setTab(id),tab===id);
 if(tab==="build"){
  if(!s){const f=row(),template=select(f,Object.entries(YARD_TEMPLATES).map(([id,t])=>[id,t.name+" "+t.length+"m"]),"艦型");const name=el("input",undefined,f);name.placeholder="艦名";name.maxLength=36;name.style.width="130px";name.setAttribute("aria-label","艦名");action(f,"新規建造","new",()=>({template:template.value,name:name.value}),y.ships.length>=8);return;}
  if(s.structure===0){
   const d=shipDesign(s),f=row(),fields={};
   for(const [k,label,min,max,step] of [["length","全長 m",150,330,10],["width","全幅 m",42,84,1],["bow","船首幅 %",30,100,1],["stern","船尾幅 %",50,100,1]]){
    const labelEl=el("label",label,f),i=el("input",undefined,labelEl);i.type="number";i.min=min;i.max=max;i.step=step;i.value=d[k];i.style.width="68px";fields[k]=i;
   }
   action(f,"基本設計を適用","design",()=>Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,Number(v.value)])));
  }
  const list=el("ol");for(let i=0;i<YARD_PHASES.length;i++)el("li",(s.structure>i?"完了：":s.structure===i?"次工程：":"待機：")+YARD_PHASES[i].name,list);
  if(s.structure<3){const r=phaseRecipe(s);el("p","必要資材："+materials(r));action(host,"工程開始","structure",{},!hasMaterials(y,r));}
  else {el("p","搭載ユニット "+Object.keys(s.modules).length+"/"+Object.keys(YARD_SLOTS).length);if(!s.commissioned){el("p","部品タブで全ユニットを製作・装着してください。");action(host,"竣工・保有艦登録","commission",{},!allInstalled(s));}}
  if(s.commissioned){
   action(host,"大型艦に乗船","board",{},!allInstalled(s));
   const st=shipRatings(s);el("p","全長 "+st.length+"m・全幅 "+st.width+"m｜居住 "+fmt(st.crew)+"人相当・貨物容量 "+fmt(st.cargo)+"t相当");
   el("p","推進 "+st.propulsion+"｜電源 "+st.power+"｜船体耐久 "+st.integrity+"（ゲーム指標）");
   const r=row();el("span","30m延長："+materials(extensionRecipe),r);action(r,"延長","extend",{},!allInstalled(s)||shipLength(s)+30>YARD_MAX_LENGTH||!hasMaterials(y,extensionRecipe));
   const r2=row();el("span","船体補強："+materials(reinforcementRecipe),r2);action(r2,s.reinforced?"補強済":"補強","reinforce",{},s.reinforced||!allInstalled(s)||!hasMaterials(y,reinforcementRecipe));
   }
  action(host,s.commissioned&&allInstalled(s)?"保有艦へ移送（乾ドックを空ける）":"建造・整備を一時中断し保管","store");
  if(s.structure===0)action(host,"未着工計画を取消","cancel-plan");
 }else if(tab==="parts"){
  el("h3","製作・保管");
  const f=row(),slot=select(f,Object.entries(YARD_SLOTS).map(([k,p])=>[k,p.name]),"部品種別"),variant=select(f,[["standard","標準"],["enhanced","高性能"]],"部品仕様");
  const cost=el("p");const create=button(f,"ユニット製作",()=>act("fabricate",{slot:slot.value,variant:variant.value}),busy);
  function refreshCost(){const r=moduleRecipe(slot.value,variant.value);cost.textContent="必要資材："+materials(r);create.disabled=busy||!hasMaterials(y,r)||y.spares.length>=100;}slot.onchange=variant.onchange=refreshCost;refreshCost();
  el("p","保管部品 "+y.spares.length+"/100");
  if(!s||s.structure!==3)el("p","船殻完成後、乾ドックの艦船に装着できます。");
  for(const p of y.spares){const r=row();el("span",partName(p),r);action(r,s?.modules[p.slot]?"交換":"装着","fit",{id:p.id},!s||s.structure!==3);}
  if(s){el("h3","搭載中の部品");for(const [k,slotSpec] of Object.entries(YARD_SLOTS)){const r=row(),p=s.modules[k];el("span",p?partName(p):slotSpec.name+"：未装着",r);if(p)action(r,"取外し","remove",{slot:k},y.spares.length>=100);}}
 }else if(tab==="stock"){
  el("h3","造船資材倉庫");
  el("p","初回の180m艦用資材は試用支給。追加資材はUCで購入します。単位はゲーム用バルクキットです。");
  for(const [id,m] of Object.entries(YARD_MATERIALS)){const r=row();el("span",m.name+" ｜ "+fmt(y.materials[id])+"個",r);const q=select(r,[["1","1個"],["5","5個"],["10","10個"],["20","20個"]],"購入数");const b=action(r,"購入","buy",()=>({material:id,quantity:Number(q.value)}));const update=()=>{const n=Number(q.value);b.textContent=fmt(n*m.price)+" UC";b.disabled=busy||market.balance<n*m.price||y.materials[id]+n>10000;};q.onchange=update;update();}
 }else{
  el("h3","艦船台帳 "+y.ships.length+"/8");
  if(!y.ships.length)el("p","未登録。建造タブで艦型を選択してください。");
  for(const ship of y.ships){const r=row();el("span",ship.name+" #"+ship.id+" ｜ "+shipLength(ship)+"m "+(ship.commissioned?"竣工":"建造中")+(ship.id===y.dockId?" ／乾ドック":" ／係留保管"),r);if(ship.id!==y.dockId)action(r,"入渠","recall",{id:ship.id},!!y.dockId);}
  el("p","保有艦は造船台帳に保存されます。竣工艦を乾ドックへ入渠させて乗船できます。");
 }
}
