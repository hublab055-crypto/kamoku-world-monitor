import {UC_PRODUCTS,product} from "./uc-catalog.mjs?v=20261220-free-bike";
import {VEHICLE_BAYS} from "./vehicle-fleet.mjs?v=20261231-bridge-decisions";
export function installUCMarket({container,getVoyage,model,ledger,log}){
 if(!ledger?.buy)return {update(){}};
 const root=document.createElement("details");root.id="uc-industrial-market";
 root.style.cssText="position:absolute;right:8px;top:124px;z-index:3602;max-width:min(330px,88vw);max-height:55vh;overflow:auto;background:#10232ff2;color:#eaffff;border:1px solid #76b4c7;border-radius:8px;padding:9px;touch-action:manipulation";
 root.innerHTML='<summary>UC 市場・購入</summary><div data-uc-balance></div><label>商品 <select data-uc-product></select></label><div data-uc-price></div><label data-uc-quantity-label>数量 <input type="number" data-uc-quantity min="1" max="10000" value="1" style="width:72px"></label><label data-uc-size hidden>ボルトサイズ <select data-uc-bolt></select></label><button type="button" data-uc-buy>購入・配送</button><small data-uc-note style="display:block"></small><output data-uc-status style="display:block"></output><details><summary>所有資産・保有数</summary><div data-uc-assets></div></details>';
 const $=k=>root.querySelector("[data-uc-"+k+"]");
 const fmt=n=>n.toLocaleString("ja-JP")+" UC";
 for(const p of UC_PRODUCTS)$("product").append(new Option(p.category+"｜"+p.name,p.id));
 for(const s of ledger.stacks.filter(s=>s.id.startsWith("bolt")))$("bolt").append(new Option(s.name,s.id.slice(4)));
 $("bolt").value="6";
 const available=()=>{const v=getVoyage();return !!v?.active&&!v.carrierDocking?.visitor&&!v.seated&&v.interior?.deck==="lower"&&!model.drive&&!model.fleet.drive&&!model.fleetError&&!model.floorError&&!model.removalMotion&&!model.carousel.moving;};
 let stamp="",displayStamp="";
 function update(){
  root.hidden=!available();if(root.hidden){root.open=false;return;}
  const m=ledger.market,p=product($("product").value);if(!m||!p)return;
  const singular=["車両","土地"].includes(p.category);if(singular)$("quantity").value=1;
  $("quantity-label").hidden=singular;$("size").hidden=p.id!=="bolt";
  const qty=Number($("quantity").value),valid=Number.isSafeInteger(qty)&&qty>=1&&qty<=10000,gross=p.price*qty,tax=valid?ledger.taxQuote?.(gross):null,cost=gross+(tax?.tax||0);
  const display=JSON.stringify([p.id,qty,m.balance,m.industrial,model.fleet.vehicles.length,tax?.tax,tax?.rate]);if(display!==displayStamp){displayStamp=display;
  $("balance").textContent="残高 "+fmt(m.balance);$("price").textContent=fmt(p.price)+" / "+p.unit+(valid&&(qty>1||tax)?"　計 "+fmt(cost):"")+(tax?"（地域税 "+tax.rate+"%）":"");
  const full=p.category==="車両"&&model.fleet.freeBay(p.id)<0,owned=p.category==="土地"&&m.industrial?.[p.id];
  $("note").textContent=full?"車両の駐車枠が満車です":owned?"購入済み":p.category==="土地"?"100 m²・採掘権付き（候補区画の台帳登録）":p.category==="車両"?"格納庫の空き駐車枠へ配送":p.id==="bolt"?"既存の締結部品在庫へ配送":"所有資産台帳へ登録（使用・現地設置は別機能）";
  $("buy").disabled=!valid||cost>m.balance||full||!!owned;}
  const next=JSON.stringify([m.industrial,model.fleet.vehicles.map(v=>[v.id,v.spec.name,v.bay]),ledger.stacks.filter(s=>s.id.startsWith("bolt")).map(s=>s.count)]);
  if(stamp!==next){stamp=next;const lines=[...model.fleet.vehicles.map(v=>v.spec.name+"｜駐車枠 "+"BCDEF"[v.bay]),...UC_PRODUCTS.filter(p=>m.industrial?.[p.id]).map(p=>p.name+" × "+m.industrial[p.id]+" "+p.unit+(p.category==="土地"?"（採掘権付）":"")),...ledger.stacks.filter(s=>s.id.startsWith("bolt")).map(s=>s.name+" × "+s.count)];
   $("assets").replaceChildren(...lines.map(line=>{const el=document.createElement("div");el.textContent=line;return el;}));}
 }
 $("product").addEventListener("change",update);$("quantity").addEventListener("input",update);
 $("buy").onclick=()=>{if(!available())return;const r=ledger.buy($("product").value,Number($("quantity").value),$("bolt").value,model);$("status").textContent=r.message;log(r.message);if(r.ok)ledger.refresh?.();update();};
 root.addEventListener("click",e=>e.stopPropagation());container.append(root);update();return {update};
}
