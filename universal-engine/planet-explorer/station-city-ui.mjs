import {CITY_NPCS,CITY_TOPICS,beginCityChat,isCity,cityNearby} from "./station-city.mjs?v=20261228-station-greenery";
import {CITY_GOODS} from "./station-city-market.mjs?v=20261227-city-expansion";
import {marketPrice} from "./workshop-market.mjs?v=20261227-city-expansion";
const fmt=n=>(n||0).toLocaleString("ja-JP");
export function showCityPanel(host,{id,person,ledger,getPerson,notify,close,refresh}){
 const p=person,city=ledger?.market?.stationCity;
 const el=(tag,value,parent=host)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;parent.append(e);return e;};
 const row=()=>{const r=el("div");r.className="port-row";return r;};
 const button=(parent,label,fn,disabled=false)=>{const b=el("button",label,parent);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
 const valid=()=>getPerson()===p&&isCity(p)&&(id==="city-bag"||cityNearby(p).some(n=>n.id===id&&n.available));
 function act(action,args,after=refresh){
  if(!valid())return close();
  const r=ledger?.stationCity(action,args);if(!r?.ok){notify(r?.message||"取引台帳に接続できません");return;}
  if(action!=="chat")notify(r.message);after?.(r);
 }
 if(!city){el("p","都市の商業台帳に接続できません");return;}
 if(id==="city-bag"){
  el("h3","購入品");const owned=Object.entries(CITY_GOODS).filter(([k])=>city.owned[k]>0);
  if(!owned.length)el("p","購入品はありません。");
  for(const [k,g] of owned){const r=row();el("span",g.name+" × "+city.owned[k],r);if(g.consumable)button(r,"使う",()=>act("consume",{id:k}));}
  return;
 }
 if(id.startsWith("city-npc-")){
  const npc=id.slice(9),n=beginCityChat(p,npc);
  if(!n)return close();
  el("h3",n.name+" ｜ "+n.role);
  const familiarity=el("p","交流 "+(city.social[npc]||0)+"回");
  const reply=el("p","「こんにちは！」");reply.style.cssText="border-left:3px solid #74c4cd;padding:8px 10px;background:#163141;border-radius:4px;line-height:1.6";
  for(const [topic,text] of Object.entries(CITY_TOPICS))button(row(),text,()=>act("chat",{npc,topic},r=>{
   reply.textContent="「"+r.message+"」";familiarity.textContent="交流 "+(ledger.market.stationCity.social[npc]||0)+"回";
   if(topic==="farewell"){button(host,"会話を終える",close);}
  }));
  if(n.shop)button(host,"商品を見る",()=>{const shop="city-shop-"+n.shop;if(cityNearby(p).find(q=>q.id===shop)?.available)refresh(shop);else notify("店内の売り場へ近づいてください");});
  return;
 }
 const shop=id.slice("city-shop-".length),near=cityNearby(p).find(q=>q.id===id);
 if(!near?.available)return close();
 el("h3",near.name);el("p","残高 "+fmt(ledger.market.balance)+" UC");
 if(shop==="hardware"){
  el("p","船内工作室と共通の素材・締結部品を取引します。");
  for(const s of ledger.stacks||[]){
   const r=row();el("span",s.name+" ｜ 所持 "+s.count,r);
   for(const buy of [true,false])button(r,(buy?"購入 ":"売却 ")+marketPrice(ledger.market,s.id,s.base,buy)+" UC",()=>{
    if(!valid())return close();const q=ledger.trade(buy?"buy-stack":"sell-stack",s.id);
    notify(q.message);if(q.ok)refresh();
   },!buy&&s.count<=0);
  }
 }else{
  for(const [k,g] of Object.entries(CITY_GOODS).filter(([k,g])=>g.shop===shop)){
   const r=row();el("span",g.name+"（在庫 "+city.stock[k]+" ／ 所持 "+city.owned[k]+"）",r);
   button(r,fmt(g.price)+" UC",()=>act("buy",{id:k,shop}),city.stock[k]<=0||ledger.market.balance<g.price);
  }
 }
 button(host,"購入品を確認",()=>refresh("city-bag"));
}
