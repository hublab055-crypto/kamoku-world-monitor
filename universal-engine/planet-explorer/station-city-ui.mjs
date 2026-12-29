import {renderPlayerCompanyPanel} from "./player-enterprise-ui.mjs?v=20261229-player-company";
import {investorCompanyStake} from "./player-enterprises.mjs?v=20261229-player-company";
import {INVESTOR_ID,enterprisePortfolio,ENTERPRISE_PERIOD_SECONDS,STATION_ENTERPRISES} from "./station-enterprises.mjs?v=20261229-enterprise";
import {CITY_NPCS,CITY_TOPICS,beginCityChat,isCity,cityNearby} from "./station-city.mjs?v=20261229-enterprise";
import {CITY_GOODS} from "./station-city-market.mjs?v=20261229-player-company";
import {marketPrice} from "./workshop-market.mjs?v=20261229-player-company";
const fmt=n=>(n||0).toLocaleString("ja-JP");
export function showCityPanel(host,{id,person,ledger,getPerson,notify,close,refresh}){
 const p=person,city=ledger?.market?.stationCity;
 const el=(tag,value,parent=host)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;parent.append(e);return e;};
 const row=()=>{const r=el("div");r.className="port-row";return r;};
 const button=(parent,label,fn,disabled=false)=>{const b=el("button",label,parent);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
 const valid=()=>getPerson()===p&&isCity(p)&&(id==="city-bag"||cityNearby(p).some(n=>n.id===(id==="city-company"?"city-npc-"+INVESTOR_ID:id)&&n.available));
 function act(action,args,after=()=>refresh()){
  if(!valid())return close();
  const r=ledger?.stationCity(action,args);if(!r?.ok){notify(r?.message||"取引台帳に接続できません");return;}
  if(action!=="chat")notify(r.message);after?.(r);
 }
 if(!city){el("p","都市の商業台帳に接続できません");return;}
 if(id==="city-company"){
  if(!valid())return close();
  renderPlayerCompanyPanel(host,{ledger,act,refresh:()=>refresh(),back:()=>refresh("city-npc-"+INVESTOR_ID)});return;
 }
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
  const topics=npc===INVESTOR_ID?{...CITY_TOPICS,investment:"投資先について",management:"経営方針について"}:CITY_TOPICS;
  for(const [topic,text] of Object.entries(topics))button(row(),text,()=>act("chat",{npc,topic},r=>{
   reply.textContent="「"+r.message+"」";familiarity.textContent="交流 "+(ledger.market.stationCity.social[npc]||0)+"回";
   if(topic==="farewell"){button(host,"会話を終える",close);}
  }));
  if(npc===INVESTOR_ID&&city.enterprise){
   button(host,"企業設立・自社の経営",()=>{if(valid())refresh("city-company");else close();});
   const e=city.enterprise,portfolio=enterprisePortfolio(e),ownedFirms=city.playerCompanies.companies.filter(c=>c.investorShares>0);
   el("h3","ハート投資・経営台帳");
   el("p","第 "+e.period+" 期決算 ｜ 投資家手元資金 "+fmt(e.cash)+" UC");
   el("p","出資 "+(portfolio.length+ownedFirms.length)+"社 ｜ 累計出資 "+fmt(portfolio.reduce((a,c)=>a+c.invested,0)+ownedFirms.reduce((a,c)=>a+c.investorCapital,0))+" UC ｜ 累計配当 "+fmt(e.dividends)+" UC");
   el("p","ゲーム進行中 "+ENTERPRISE_PERIOD_SECONDS+"秒ごとに経営判断・決算を更新");
   button(host,"最新の決算を表示",()=>{if(valid())refresh();else close();});
   for(const c of ownedFirms)el("p",c.name+"（プレイヤー企業） ｜ "+(investorCompanyStake(c)*100).toFixed(1)+"% ｜ 出資 "+fmt(c.investorCapital)+" UC");
   for(const c of portfolio){
    const details=el("details");details.style.cssText="border:1px solid #365768;border-radius:6px;padding:6px;margin:5px 0";
    const summary=el("summary",c.name+" "+(c.stake*100).toFixed(1)+"% ｜ "+c.policyLabel,details);
    summary.style.cursor="pointer";
    el("p",c.sector+" ｜ 取締役会参加 ｜ 出資額 "+fmt(c.invested)+" UC",details);
    el("p","企業現金 "+fmt(c.cash)+" UC ｜ 設備拡張 "+c.equipment+"段階",details);
    el("p",e.period?"前期売上 "+fmt(c.revenue)+" UC ／ 費用 "+fmt(c.expenses)+" UC ／ 利益 "+fmt(c.profit)+" UC":"初回決算前",details);
    el("p","前期追加出資 "+fmt(c.lastInjection)+" UC ／ 配当 "+fmt(c.lastDividend)+" UC",details);
   }
  }
  if(n.shop)button(host,"商品を見る",()=>{const shop="city-shop-"+n.shop;if(cityNearby(p).find(q=>q.id===shop)?.available)refresh(shop);else notify("店内の売り場へ近づいてください");});
  return;
 }
 const shop=id.slice("city-shop-".length),near=cityNearby(p).find(q=>q.id===id);
 if(!near?.available)return close();
 el("h3",near.name);el("p","残高 "+fmt(ledger.market.balance)+" UC");
 const company=city.enterprise?.companies[shop];if(company&&STATION_ENTERPRISES[shop]){const status=enterprisePortfolio(city.enterprise).find(c=>c.id===shop);el("p","ハート取締役 出資比率 "+(status.stake*100).toFixed(1)+"% ｜ "+status.policyLabel);}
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
