import {WorkshopParts} from "./workshop-parts.mjs?v=20261205-starter";
import {cubeStock100} from "./workshop-starter-stock.mjs?v=20261205-starter";
const copy=x=>JSON.parse(JSON.stringify(x)),int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const HOUR=3600000,MAX_BALANCE=1000000000;
export const RANKS=Object.freeze([{name:"見習い",points:0},{name:"初級",points:20},{name:"中級",points:50},{name:"上級",points:100},{name:"熟練",points:200},{name:"マスター",points:400}]);
export function craftRank(points){let n=0;for(let i=0;i<RANKS.length;i++)if(points>=RANKS[i].points)n=i;return n;}
export const LOCAL_ACTORS=Object.freeze([{id:"player",name:"自分"},{id:"demo-client",name:"検証用発注者"},{id:"demo-maker",name:"検証用職人"}]);
const id=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
export function restoreCraft(saved){
 if(saved?.version===1&&Array.isArray(saved.orders)&&saved.profiles&&LOCAL_ACTORS.every(a=>saved.profiles[a.id]))return copy(saved);
 return {version:1,orders:[],profiles:Object.fromEntries(LOCAL_ACTORS.map(a=>[a.id,{points:0,ratings:[],balance:a.id==="player"?0:10000,items:a.id==="player"?[]:[{id:id(),name:"検証用角材 100 mm",stock:cubeStock100()}]}])),last:""};
}
export const actorName=a=>LOCAL_ACTORS.find(x=>x.id===a)?.name??a;
export function actorItems(state,inventory,actor){return actor==="player"?inventory.items:state.craft.profiles[actor]?.items??[];}
export function actorBalance(state,actor){return actor==="player"?state.market.balance:state.craft.profiles[actor]?.balance;}
function money(state,actor,delta){const next=actorBalance(state,actor)+delta;if(!int(next,0,MAX_BALANCE))throw Error("UNIT残高不足または上限");if(actor==="player")state.market.balance=next;else state.craft.profiles[actor].balance=next;}
function drawingValid(d){return !d||typeof d.name==="string"&&d.name.length<=120&&typeof d.data==="string"&&d.data.length<=280000&&/^data:(application\/pdf|image\/(png|jpeg));base64,[A-Za-z0-9+/=]+$/.test(d.data);}
function transferIn(state,inventory,actor,item){if(actor==="player")return inventory.add({...item.stock,individualId:item.stock.individualId||item.id},item.name);const inv=new WorkshopParts(state.craft.profiles[actor].items);const r=inv.add({...item.stock,individualId:item.stock.individualId||item.id},item.name);state.craft.profiles[actor].items=inv.items;return r;}
function transferOut(state,inventory,actor,itemId){if(actor==="player")return inventory.remove(itemId);const items=state.craft.profiles[actor].items,i=items.findIndex(x=>x.id===itemId);return i<0?null:items.splice(i,1)[0];}
export function awardExpired(state,now){
 let changed=0;for(const o of state.craft.orders){if(o.status!=="open"||now<o.closesAt)continue;
  const eligible=o.bids.filter(b=>b.actor!==o.buyer&&b.price<=o.budget&&b.hours<=o.maxHours&&state.craft.profiles[b.actor]&&craftRank(state.craft.profiles[b.actor].points)>=o.minRank);
  eligible.sort((a,b)=>a.hours-b.hours||a.price-b.price||a.at-b.at||a.actor.localeCompare(b.actor));
  const winner=eligible[0];if(!winner){money(state,o.buyer,o.escrow);o.escrow=0;o.status="expired";}
  else{money(state,o.buyer,o.escrow-winner.price);o.escrow=winner.price;o.worker=winner.actor;o.price=winner.price;o.dueAt=o.closesAt+winner.hours*HOUR;o.status="awarded";}
  changed++;
 }return changed;
}
export function craftAction(state,inventory,actor,action,args,persist,now=Date.now()){
 if(action==="tick"&&!state.craft.orders.some(o=>o.status==="open"&&now>=o.closesAt))return {ok:true,changed:0};
 const old=copy(state.craft),wallet=state.market.balance,items=inventory.items.slice();
 try{
  if(!state.craft.profiles[actor])throw Error("利用者不正");
  const changed=awardExpired(state,now);
  if(action==="tick"){if(changed)persist();return {ok:true,changed};}
  const o=state.craft.orders.find(x=>x.id===args.id);
  let msg="";
  if(action==="post"){
   const title=String(args.title??"").trim(),spec=String(args.spec??"").trim(),{budget,minRank,maxHours,bidHours,drawing}=args;
   if(!title||title.length>80||spec.length>2000||(!spec&&!drawing)||!drawingValid(drawing)||!int(budget,1,1000000)||!int(minRank,0,RANKS.length-1)||!int(maxHours,1,720)||!int(bidHours,1,168))throw Error("名称・図面／仕様・予算・ランク・期限を確認");
   if(state.craft.orders.length>=24)throw Error("依頼の保存上限24件");
   money(state,actor,-budget);state.craft.orders.push({id:id(),title,spec,drawing:drawing??null,buyer:actor,budget,minRank,maxHours,closesAt:now+bidHours*HOUR,status:"open",escrow:budget,bids:[],createdAt:now});msg="公募を開始しました。予算を預託済み。";
  }else if(action==="bid"){
   if(!o||o.status!=="open"||o.buyer===actor||now>=o.closesAt)throw Error("入札できる他の発注者の公募を選択");
   if(craftRank(state.craft.profiles[actor].points)<o.minRank)throw Error("必要クラフトランクに達していません");
   if(!int(args.price,1,o.budget)||!int(args.hours,1,o.maxHours))throw Error("予算以下・指定納期以内の条件で入札してください");
   o.bids=o.bids.filter(b=>b.actor!==actor);o.bids.push({actor,price:args.price,hours:args.hours,at:now});msg="入札登録。締切時に自動選定します。";
  }else if(action==="cancel"){
   if(!o||o.status!=="open"||o.buyer!==actor)throw Error("自分の公募を選択");money(state,actor,o.escrow);o.escrow=0;o.status="cancelled";msg="公募を取り消し、預託金を返却しました。";
  }else if(action==="deliver"){
   if(!o||o.status!=="awarded"||o.worker!==actor)throw Error("自分が落札した案件を選択");
   const item=transferOut(state,inventory,actor,args.itemId);if(!item)throw Error("納品する製品を選択");
   o.product=copy(item);o.deliveredAt=now;o.late=now>o.dueAt;o.status="delivered";msg="テレポート納品完了。発注者の検収待ち。";
  }else if(action==="rate"){
   if(!o||o.status!=="delivered"||o.buyer!==actor||![1,3,5].includes(args.stars))throw Error("納品済みの自分の発注を選択し評価");
   transferIn(state,inventory,actor,o.product);money(state,o.worker,o.escrow);o.escrow=0;
   const p=state.craft.profiles[o.worker];p.points+=args.stars;p.ratings.push(args.stars);o.rating=args.stars;o.productName=o.product.name;delete o.product;o.status="completed";o.completedAt=now;msg="検収・支払い完了。職人に "+args.stars+" ポイント加算。";
  }else if(action==="expire"){
   if(!o||o.status!=="awarded"||o.buyer!==actor||now<=o.dueAt)throw Error("納期を超過した未納品の発注を選択");
   money(state,o.buyer,o.escrow);o.escrow=0;o.status="cancelled";msg="未納品のため取消・返金しました。";
  }else throw Error("操作不正");
  state.craft.last=msg;persist();return {ok:true,message:msg,changed:1};
 }catch(e){state.craft=old;state.market.balance=wallet;inventory.items.splice(0,inventory.items.length,...items);return {ok:false,message:e.message};}
}
