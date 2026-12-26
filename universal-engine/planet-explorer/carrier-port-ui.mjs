import {showCityPanel} from "./station-city-ui.mjs?v=20261226-city";
import {isCity,cityDistrict,CITY_NPCS,endCityChat} from "./station-city.mjs?v=20261226-city";
import {installLargeShipUI} from "./large-ship-ui.mjs?v=20261226-city";
import {renderShipyardPanel,yardJobText} from "./shipyard-ui.mjs?v=20261226-city";
import {jobProgress} from "./shipyard.mjs?v=20261226-city";
import {STATION_ID,STATION_NAME,dockPortId} from "./space-station.mjs?v=20261225-station";
import {portNearby,issueVisitPass,leaveCarrierDeck,validPass,walkCarrier,PORT_BERTHS,stationService} from "./carrier-port.mjs?v=20261226-city";
import {QUESTS,PORT_FACTIONS} from "./carrier-guild.mjs?v=20261219-conquest";
import {marketPrice} from "./workshop-market.mjs?v=20261226-city";
export function installCarrierPortUI({getRenderer,getVoyage,getCombat,getGuild,getLedger,getDay,getBody,getBodies,getDestinations,getName,deliveryContext,save,notify,rampEnd}){
 const panel=document.createElement("section");panel.id="carrier-port";panel.hidden=true;
 const style=document.createElement("style");style.textContent=`
 #carrier-port{position:absolute;inset:0;z-index:38;pointer-events:none;color:#e7f6fc;font:13px system-ui}
 #carrier-port[hidden],#carrier-port [hidden],#carrier-delivery[hidden]{display:none!important}
 #carrier-port .city-labels{position:absolute;inset:0;pointer-events:none}#carrier-port .city-labels span{position:absolute;transform:translate(-50%,-100%);font-size:11px;white-space:nowrap;color:#f3faff;background:#102537c9;border-radius:4px;padding:2px 5px;text-shadow:0 1px 2px #000}#carrier-port .port-top{position:absolute;top:12px;left:12px;max-width:calc(100% - 24px);background:#0d202be8;border:1px solid #406579;border-radius:8px;padding:10px;pointer-events:auto}
 #carrier-port button,#carrier-port select,#carrier-delivery{font:inherit;background:#17394a;color:#e7f6fc;border:1px solid #577f90;border-radius:6px;padding:8px;touch-action:none;cursor:pointer}
 #carrier-port button:disabled{opacity:.45;cursor:default}#carrier-port .port-controls{position:absolute;bottom:16px;left:14px;display:grid;grid-template-columns:repeat(3,49px);gap:5px;pointer-events:auto}
 #carrier-port .port-controls button{height:45px;font-size:19px;user-select:none}
 #carrier-port .port-actions{position:absolute;right:12px;bottom:20px;display:grid;gap:6px;max-width:49%;pointer-events:auto}
 #carrier-port .port-dialog{position:absolute;top:23%;right:12px;max-width:min(420px,calc(100% - 24px));max-height:63%;overflow:auto;background:#0b202ff5;border:1px solid #567c90;border-radius:10px;padding:12px;pointer-events:auto;box-shadow:0 8px 28px #0009} 
 #carrier-port.yard-preview .port-top,#carrier-port.yard-preview .port-controls,#carrier-port.yard-preview .port-actions{display:none}
 @media(max-width:620px){#carrier-port.yard-preview .port-dialog{top:auto;bottom:8px;max-height:43%;width:calc(100% - 48px)}}
 #carrier-port .port-dialog h3{margin:10px 0 5px}#carrier-port .port-dialog p{margin:5px 0}#carrier-port .port-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}#carrier-port .port-row span{flex:1;min-width:95px}
 #carrier-delivery{position:absolute;right:12px;top:18%;z-index:35;max-width:180px}
 `;
 document.head.append(style);(document.querySelector(".canvas-wrap")||document.body).append(panel);
 panel.innerHTML='<div class="city-labels"></div><div class="port-top"></div><div class="port-controls"></div><div class="port-actions"></div><div class="port-dialog" hidden></div>';
 const labels=panel.querySelector(".city-labels"),top=panel.querySelector(".port-top"),controls=panel.querySelector(".port-controls"),actions=panel.querySelector(".port-actions"),dialog=panel.querySelector(".port-dialog");
 const delivery=document.createElement("button");delivery.id="carrier-delivery";delivery.hidden=true;(document.querySelector(".canvas-wrap")||document.body).append(delivery);
 const pressed=new Set();let open=null,last="",lastVisit=null,yardTab="build",yardShown=null,cityLabelTick=0;
 const button=(host,label,fn,disabled=false)=>{const b=document.createElement("button");b.textContent=label;b.disabled=disabled;b.onclick=fn;host.append(b);return b;};
 const line=(host,value)=>{const e=document.createElement("p");e.textContent=value;host.append(e);return e;};
 const heading=label=>{const h=document.createElement("h3");h.textContent=label;dialog.append(h);};
 const row=label=>{const r=document.createElement("div");r.className="port-row";const t=document.createElement("span");t.textContent=label;r.append(t);dialog.append(r);return r;};
 const run=(fn,{persist=true}={})=>{const r=fn();if(r?.message)notify(r.message);if(r?.ok&&persist){const saved=save();if(saved?.ok===false)notify(saved.message);}last="";return r;};
 const close=()=>{if(lastVisit){lastVisit.yardView="";endCityChat(lastVisit);}open=null;yardShown=null;panel.classList.remove("yard-preview");dialog.hidden=true;dialog.replaceChildren();};
 const largeUI=installLargeShipUI({getYard:()=>getLedger()?.market?.shipyard,
  act:(action,args)=>getLedger()?.shipyard(action,args),save,notify,leave:()=>{
   const p=getVoyage()?.carrierDocking?.visitor,r=getLedger()?.shipyard("large-leave");
   if(r?.message)notify(r.message);
   if(p&&r?.ok){p.largeShipBoarded=false;largeUI.hide();last="";actions.dataset.key="";const saved=save();if(saved?.ok===false)notify(saved.message);}
  }});
 const select=(host,options)=>{const el=document.createElement("select");el.replaceChildren(...options.map(o=>new Option(o.name,o.id)));host.append(el);return el;};
 const bodyName=id=>getBodies().find(b=>b.id===id)?.name||id;
 for(const [label,key] of [["↶","left"],["▲","forward"],["↷","right"],["◀","strafe-left"],["▼","back"],["▶","strafe-right"]]){
  const b=button(controls,label,()=>{});b.setAttribute("aria-label",key);
  b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pressed.add(key);});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(type,()=>pressed.delete(key));
 }
 window.addEventListener("blur",()=>pressed.clear());
 let look=null;const canvas=document.querySelector(".canvas-wrap canvas");
 canvas?.addEventListener("pointerdown",e=>{if(panel.hidden||!dialog.hidden||e.button!==0)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};},true);
 canvas?.addEventListener("pointermove",e=>{const p=getVoyage()?.carrierDocking?.visitor;if(!look||look.id!==e.pointerId||!p)return;p.yaw+=(e.clientX-look.x)*.006;p.pitch=Math.max(-1.4,Math.min(1.4,p.pitch-(e.clientY-look.y)*.006));look.x=e.clientX;look.y=e.clientY;},true);
 window.addEventListener("pointerup",()=>look=null);
 function showService(id){
  const d=getVoyage()?.carrierDocking,p=d?.visitor,near=portNearby(d,rampEnd).find(s=>s.id===id);
  if(!(id==="city-bag"&&isCity(p))&&!near?.available)return close();
  if(!id.startsWith("city-npc-")||open!==id)endCityChat(p);
  open=id;dialog.hidden=false;dialog.replaceChildren();
  const g=getGuild(),ledger=getLedger();
  button(dialog,"閉じる",close);
  if(id.startsWith("city-")){
   showCityPanel(dialog,{id,person:p,ledger,getPerson:()=>getVoyage()?.carrierDocking?.visitor,notify,close,refresh:next=>showService(next||id)});
   return;
  }
  if(id==="shipyard"){
   if(dockPortId(d)!==STATION_ID)return close();
   yardShown=ledger?.market?.shipyard;
   renderShipyardPanel(dialog,{market:ledger?.market,tab:yardTab,view:p.yardView||"",
    setTab:t=>{yardTab=t;showService(id);},
    setView:view=>{p.yardView=view;pressed.clear();showService(id);},
    act:(action,args)=>{const current=getVoyage()?.carrierDocking;if(current!==d||!portNearby(current,rampEnd).some(n=>n.id===id&&n.available))return close();
     if(action==="board"){
      const r=ledger.shipyard(action,args);if(r?.message)notify(r.message);
      if(r?.ok){p.largeShipBoarded=true;close();pressed.clear();const saved=save();if(saved?.ok===false)notify(saved.message);return;}
     }else run(()=>ledger.shipyard(action,args));showService(id);}});
   return;
  }
  p.yardView="";
  if(id==="officer"){
   const station=dockPortId(d)===STATION_ID;
   heading(station?"港湾管理官":"甲板管理官");
   line(dialog,station?"ようこそ ASTRA-01 へ。入港証を受け取り、中央通路から商店街・居住都市へ進めます。自艦の整備・補給も承ります。":"ようこそ。艦内取引区画と任務受付の入艦許可を発行します。指令区域には入れません。");
   button(dialog,station?"一時入港証を申請":"一時入艦証を申請",()=>{run(()=>issueVisitPass(d));showService(id);});
   if(station){line(dialog,"燃料 "+Math.round(getVoyage().fuel)+"%");button(dialog,"船体整備・燃料補給（試用無料）",()=>{run(()=>stationService(getVoyage(),getCombat?.()));showService(id);},!validPass(p));}
   return;
  }
  if(id==="market"){
   heading(dockPortId(d)===STATION_ID?"ステーション市場":"艦内マーケット");line(dialog,"残高 "+(ledger?.market.balance??0).toLocaleString()+" UC");
   for(const s of ledger?.stacks||[]){const r=row(s.name+" / 所持 "+s.count);for(const buy of [true,false])button(r,(buy?"買 ":"売 ")+marketPrice(ledger.market,s.id,s.base,buy)+" UC",()=>{run(()=>ledger.trade(buy?"buy-stack":"sell-stack",s.id));showService(id);});}
   for(const item of ledger?.inventory.items||[]){const r=row(item.name);button(r,"売却",()=>{run(()=>ledger.trade("sell-part",item.id));showService(id);});}
   for(const item of ledger?.market.listings||[]){const r=row(item.name);button(r,"購入 "+marketPrice(ledger.market,"parts",item.base,true)+" UC",()=>{run(()=>ledger.trade("buy-part",item.id));showService(id);});}
   return;
  }
  heading("任務受付");line(dialog,"探索：新天体で100m踏査／採掘：新天体で鉱物5個／討伐は撃破後報告。コンクエストは惑星上の拠点に10 SOL連続滞在し奪還部隊を撃退。占領時に貢献度を反映、給与は毎SOL自動入金。");
  for(const proof of g.proofs()){const r=row(QUESTS[proof.kind].name+"・"+bodyName(proof.body)+(proof.detail?"／"+proof.detail:""));button(r,QUESTS[proof.kind].reward?"報告 "+QUESTS[proof.kind].reward.toLocaleString()+" UC":"占領報告",()=>{run(()=>g.claim(proof.id,(amount,receipt)=>ledger.credit(amount,receipt)));showService(id);});}
  const dr=row("配送申請");const bodies=getBodies();const target=select(dr,bodies);const dest=select(dr,getDestinations());button(dr,"申請",()=>{run(()=>g.accept("delivery",target.value,dest.value));showService(id);});
  const er=row("商船団護衛（現地航路1,200m）");button(er,"申請",()=>{run(()=>g.accept("escort",getBody()));showService(id);});
  for(const m of Object.values(g.data.missions).filter(m=>!m.claimed))line(dialog,QUESTS[m.kind].name+"："+bodyName(m.body)+" "+(m.done?"報告待ち":m.kind==="escort"?Math.floor(m.progress)+"/1200m":getDestinations().find(d=>d.id===m.destination)?.name||m.destination));
  heading("勢力受付");line(dialog,g.displayName(getName())+" ／ "+(g.current?.name||"無所属"));
  if(g.current){
   const m=g.data.membership;line(dialog,"撃破 "+m.kills+"｜占領 "+m.conquests+"｜貢献度 "+g.rate+"%｜給与 "+g.wage.toLocaleString()+" UC/SOL");
   const policy=g.conquest.policy(g.current.id),tax=g.conquest.treasury(g.current.id);
   line(dialog,"勢力税率：採掘 "+policy.mining+"%／売買 "+policy.trade+"%");
   line(dialog,"勢力国庫： "+tax.UC.toLocaleString()+" UC／"+tax.coin.toLocaleString()+" コイン／鉱物 "+Object.entries(tax.resources).map(([k,v])=>k+" "+v).join("・"));
   if(g.current.founder){const r=row("税率変更（0〜50%）");const field=(label,value)=>{const e=document.createElement("input");e.type="number";e.min=0;e.max=50;e.value=value;e.setAttribute("aria-label",label);e.style.width="64px";r.append(e);return e;};const mining=field("採掘税",policy.mining),trade=field("取引税",policy.trade);button(r,"確定",()=>{run(()=>g.setTax(Number(mining.value),Number(trade.value)));showService(id);});}
   button(dialog,"離脱",()=>{run(()=>g.resign(getDay()));showService(id);});
  }else{
   const r=row("履歴書を提出し加盟");const t=select(r,g.factions);button(r,"申請",()=>{run(()=>g.join(t.value,getDay()));showService(id);});
   const r2=row("新勢力を創設"),name=document.createElement("input"),mark=document.createElement("input");
   name.placeholder="勢力名";name.maxLength=24;mark.placeholder="旗印";mark.maxLength=6;name.style.width="110px";mark.style.width="53px";r2.append(name,mark);
   button(r2,"創設",()=>{run(()=>g.found(name.value,mark.value,getDay()));showService(id);});
  }
  for(const h of g.resume(getDay()))line(dialog,g.conquest.faction(h.id)?.name+"／"+Math.round(h.start)+"〜"+Math.round(h.end)+" SOL／撃破 "+h.kills+"／占領 "+(h.conquests||0));

 }
 delivery.onclick=()=>{const c=deliveryContext();if(c)run(()=>getGuild().deliver(c.body,c.destination,c.distance));};
 function update(dt,input={},vr=false){
  const v=getVoyage(),d=v?.carrierDocking,p=d?.visitor;
  panel.hidden=!p;delivery.hidden=true;panel.classList.toggle("yard-preview",!!p?.yardView&&!vr);
  if(!p){labels.replaceChildren();largeUI.hide();if(lastVisit){close();pressed.clear();lastVisit=null;}const c=deliveryContext();if(c?.distance<=25&&getGuild()?.activeDelivery){delivery.hidden=false;delivery.textContent="配送品を引き渡す";}return 0;}
  if(lastVisit!==p){lastVisit=p;last="";actions.dataset.key="";close();}
  if(p.largeShipBoarded){
   if(dockPortId(d)===STATION_ID&&getLedger()?.market?.shipyard?.session){panel.hidden=true;return largeUI.update(dt,input,vr);}
   p.largeShipBoarded=false;last="";actions.dataset.key="";
  }
  largeUI.hide();
  const moved=p.yardView&&!vr?walkCarrier(d,dt):walkCarrier(d,dt,{forward:(input.forward||0)+(pressed.has("forward")?1:0)-(pressed.has("back")?1:0),strafe:(input.strafe||0)+(pressed.has("strafe-right")?1:0)-(pressed.has("strafe-left")?1:0),turn:(input.turn||0)+(pressed.has("right")?1:0)-(pressed.has("left")?1:0)});
  const nearby=portNearby(d,rampEnd);
  if(open&&!(open==="city-bag"&&isCity(p))&&!nearby.find(s=>s.id===open)?.available)close();
  if(open==="shipyard"){
   const stock=getLedger()?.market?.shipyard;
   if(stock!==yardShown)showService("shipyard");
   else {
    const progress=dialog.querySelector("[data-yard-progress]"),bar=dialog.querySelector("[data-yard-bar]");
    if(progress)progress.textContent=yardJobText(stock);
    if(bar){bar.hidden=!stock?.job;bar.value=jobProgress(stock?.job);}
   }
  }
  const city=dockPortId(d)===STATION_ID&&isCity(p);
  // Projected labels are hints; interaction still requires simulation proximity.
  cityLabelTick+=Math.max(0,dt);
  if(!city||vr||!dialog.hidden)labels.replaceChildren();
  else if(cityLabelTick>=.08){cityLabelTick=0;labels.replaceChildren();for(const target of getRenderer?.()?.stationCityLabels||[]){
   const tag=document.createElement("span");tag.textContent=target.name;tag.style.left=(target.u*100)+"%";tag.style.top=(target.v*100)+"%";labels.append(tag);
  }}
  const stamp=nearby.map(n=>n.id+":"+Math.floor(n.distance)+":"+n.available).join(",")+"|"+Math.floor(p.elapsed)+"|"+Math.round(p.yaw*12)+"|"+validPass(p);
  if(stamp!==last){last=stamp;
   top.textContent=city?STATION_NAME+" ｜ "+cityDistrict(p)+" ｜ "+CITY_NPCS.length+"人の住民":(dockPortId(d)===STATION_ID?STATION_NAME:"空母艦内")+"｜"+d.berthId+"｜"+(d.occupied.length+1)+"/"+PORT_BERTHS.length+" 隻収容｜"+(validPass(p)?(dockPortId(d)===STATION_ID?"入港証 ":"入艦証 ")+Math.ceil((p.pass.expires-p.elapsed)/60)+"分":dockPortId(d)===STATION_ID?"入港証なし":"入艦証なし")+"｜"+getGuild().displayName(getName());
   line(top,(city?nearby.filter(n=>n.id==="city-exit").concat(nearby.filter(n=>n.id!=="city-exit").slice(0,3)):nearby).map(n=>{const a=Math.atan2(n.x-p.x,-(n.z-p.z))-p.yaw;const dirs=["↑","↗","→","↘","↓","↙","←","↖"];return dirs[((Math.round(a/(Math.PI/4))%8)+8)%8]+" "+n.name+" "+Math.ceil(n.distance)+"m";}).join("　"));
   if(p.z>=-132)line(top,dockPortId(d)===STATION_ID?"入港証取得後、中央通路を艦首側へ":"取引区画への入口：中央通路・艦首側");
   else if(!city&&dockPortId(d)===STATION_ID)line(top,"都市入口：管制盤の先、艦首側の開口部");
   const active=(city?"city|":"port|")+nearby.filter(n=>n.available).map(n=>n.id).join("|");
   if(actions.dataset.key!==active){actions.dataset.key=active;actions.replaceChildren();for(const n of nearby.filter(n=>n.available))button(actions,n.name+(n.id==="ship"?"へ戻る":n.id==="shipyard"?"を操作":n.id.startsWith("city-shop-")?"で買い物":"と話す"),()=>n.id==="ship"?run(()=>leaveCarrierDeck(v,rampEnd)):showService(n.id));if(city)button(actions,"購入品",()=>showService("city-bag"));button(actions,"保存",()=>{const r=save();notify(r.message);});}
  }
  return moved;
 }
 function interactNearby(){
  const v=getVoyage(),d=v?.carrierDocking,p=d?.visitor;if(!p||p.largeShipBoarded)return {ok:false,message:"港内で操作してください"};
  const n=portNearby(d,rampEnd).find(n=>n.available);
  if(!n)return {ok:false,message:"施設や住民、自艦ランプに近づいてください"};
  if(n.id==="ship")return run(()=>leaveCarrierDeck(v,rampEnd));
  showService(n.id);return {ok:true};
 }
 return {update,close,interactNearby};
}
