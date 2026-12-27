import {restoreCityMarket} from "./station-city-market.mjs?v=20261227-city-expansion";
import {restoreShipyard} from "./shipyard.mjs?v=20261227-city-expansion";
import {restoreIndustrialAssets} from "./uc-catalog.mjs?v=20261220-free-bike";
import {cubeStock100} from "./workshop-starter-stock.mjs?v=20261205-starter";
// Single-player exchange: one save record contains wallet, goods and delivery receipts.
const clone=x=>JSON.parse(JSON.stringify(x));
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function restoreMarket(saved){
 const m={balance:10000,stock:{cube100:100},pressure:{},listings:[],industrial:{},carrierReceipts:{},carrierPayroll:{},shipyard:restoreShipyard(),stationCity:restoreCityMarket(),last:""};
 if(!saved||typeof saved!=="object")return m;
 if(integer(saved.balance,0,1000000000))m.balance=saved.balance;
 for(const [k,v] of Object.entries(saved.stock??{}))if(/^(cube100|round200|bolt[0-9.]+|nut[0-9.]+)$/.test(k)&&integer(v,0,100000))m.stock[k]=v;
 for(const [k,v] of Object.entries(saved.pressure??{}))if(/^(cube100|round200|bolt[0-9.]+|nut[0-9.]+|parts)$/.test(k)&&integer(v,-40,40))m.pressure[k]=v;
 if(Array.isArray(saved.listings))m.listings=saved.listings.filter(i=>i&&typeof i.id==="string"&&typeof i.name==="string"&&i.stock?.version===1&&integer(i.base,1,100000)).slice(0,24);
 m.industrial=restoreIndustrialAssets(saved.industrial);m.shipyard=restoreShipyard(saved.shipyard);m.stationCity=restoreCityMarket(saved.stationCity);
 for(const [k,v] of Object.entries(saved.carrierReceipts||{}))if(k.startsWith("carrier:")&&v===true)m.carrierReceipts[k]=true;
 for(const [k,v] of Object.entries(saved.carrierPayroll||{}))if(typeof k==="string"&&integer(v,0,10000000))m.carrierPayroll[k]=v;
 if(typeof saved.last==="string")m.last=saved.last.slice(0,200);
 return m;
}
export function marketPrice(m,key,base,buy=true){if(/^bolt[0-9.]+$/.test(key))return buy?50:40;const mid=base*Math.exp((m.pressure[key]??0)/40);return Math.max(1,buy?Math.ceil(mid*1.1):Math.floor(mid*.9));}
export function marketStock(m,key){return m.stock[key]??100;}
export function partBase(item){return Math.max(10,Math.min(100000,Math.round((Number(item?.stock?.initialVolume)||0)/10000)));}
export function tradeWorkshop(state,inventory,action,id,persist,{taxQuote,taxCommit}={}){
 const m=state.market,old=clone(m),items=inventory.items.slice(),counts=state.stacks.map(s=>s.count);
 let key=id,base,price,name;
 try{
  const stack=state.stacks.find(s=>s.id===id);
  if(action==="buy-stack"||action==="sell-stack"){
   if(!stack)throw Error("素材・締結部品を選択");base=stack.base;name=stack.name;
  }else if(action==="buy-cube"){key="cube100";base=100;name="鉄鋼角材 100 × 100 × 100 mm";}
  else if(action==="sell-part"){const item=inventory.items.find(i=>i.id===id);if(!item||m.listings.length>=24)throw Error("工作品または市場空き容量を確認");key="parts";base=partBase(item);name=item.name;}
  else if(action==="buy-part"){const item=m.listings.find(i=>i.id===id);if(!item)throw Error("商品がありません");key="parts";base=item.base;name=item.name;}
  else throw Error("取引方式不正");
  const buy=action.startsWith("buy");price=marketPrice(m,key,base,buy);
  const tax=taxQuote?.(price),net=buy?price+(tax?.tax||0):price-(tax?.tax||0);
  if(buy&&m.balance<net)throw Error("UC残高不足");
  if(action==="buy-stack"||action==="buy-cube"){const n=marketStock(m,key);if(n<=0)throw Error("市場在庫なし");if(action==="buy-cube")inventory.add(cubeStock100(),name);else stack.count++;m.stock[key]=n-1;}
  if(action==="sell-stack"){if(stack.count<=0)throw Error("保有在庫なし");stack.count--;m.stock[key]=marketStock(m,key)+1;}
  if(action==="sell-part"){const item=inventory.remove(id);m.listings.push({...item,base});}
  if(action==="buy-part"){const i=m.listings.findIndex(x=>x.id===id),item=m.listings[i];inventory.add({...item.stock,individualId:item.stock.individualId||item.id},item.name);m.listings.splice(i,1);}
  m.balance+=buy?-net:net;if(!integer(m.balance,0,1000000000))throw Error("ウォレット上限");
  m.pressure[key]=Math.max(-40,Math.min(40,(m.pressure[key]??0)+(buy?1:-1)));
  m.last=(buy?"受信完了：":"送信完了：")+name+" / "+net+" UC"+(tax?.tax?"（地域税 "+tax.tax+" UC）":"");
  persist();taxCommit?.(tax);return {ok:true,price:net,... (tax?{tax:tax.tax}:{}),message:m.last};
 }catch(e){state.market=old;inventory.items.splice(0,inventory.items.length,...items);state.stacks.forEach((s,i)=>s.count=counts[i]);return {ok:false,message:e.message};}
}

export function creditCarrierReward(state,amount,receipt,persist){const m=state.market;if(!Number.isSafeInteger(amount)||amount<=0||!receipt.startsWith("carrier:"))return {ok:false,message:"報酬データが不正です"};m.carrierReceipts??={};if(m.carrierReceipts[receipt])return {ok:true,message:"精算済み"};if(m.balance+amount>1000000000)return {ok:false,message:"UC上限"};m.balance+=amount;m.carrierReceipts[receipt]=true;try{persist();return {ok:true,message:"報酬入金"};}catch(e){m.balance-=amount;delete m.carrierReceipts[receipt];return {ok:false,message:"報酬保存失敗"};}}

// Wallet-side high-water mark prevents payment twice after a save rollback.
export function creditCarrierPayroll(state,key,through,rate,persist){
 const m=state.market;if(typeof key!=="string"||!integer(through,0,10000000)||!integer(rate,10000,20000))return {ok:false,message:"給与データ不正"};
 m.carrierPayroll??={};const previous=m.carrierPayroll[key]||0;
 if(through<=previous)return {ok:true,through:previous,amount:0};
 const payable=Math.min(through-previous,Math.floor((1000000000-m.balance)/rate));
 if(!payable)return {ok:false,message:"UC上限・給与未精算"};
 const amount=payable*rate;m.balance+=amount;m.carrierPayroll[key]=previous+payable;
 try{persist();return {ok:true,amount,through:previous+payable};}catch(e){m.balance-=amount;if(previous)m.carrierPayroll[key]=previous;else delete m.carrierPayroll[key];return {ok:false,message:"給与保存失敗"};}
}
