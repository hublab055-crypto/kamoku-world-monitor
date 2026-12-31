import {restoreIndustries,industryAction,advanceIndustry} from "./starway-industries.mjs?v=20261231-industries";
// Starway is a fictional single-player business. All amounts are in-game UC.
// The company ledger and the industry cash accounts are committed together by
// stationCityAction; none of these shipments credits the personal wallet.
export const DISPATCHER="エヴァ・ローレン";
export const STARWAY_HQ="オーウェン・ベケット";
export const COMPANY_TICK_SECONDS=5;
export const MAX_COMPANY_UC=1_000_000_000;
export const SECTORS=Object.freeze({
 retail:{name:"小売",client:"market",cargo:"生活物資",stock:120},
 food:{name:"食品",client:"bakery",cargo:"保存食・水耕食材",stock:120},
 energy:{name:"エネルギー",client:"energy",cargo:"蓄電モジュール",stock:100},
 insurance:{name:"保険",client:"insurance",cargo:"事故査定用交換部品",stock:80},
 manufacturing:{name:"製造",client:"manufacturing",cargo:"精密加工素材",stock:100},
 shipbuilding:{name:"造船",client:"shipbuilding",cargo:"艦船構造ユニット",stock:80},
 investment:{name:"投資",client:"investment",cargo:"投資先の設備更新キット",stock:80},
 finance:{name:"金融",client:"bank",cargo:"金融端末・通信設備",stock:80}
});
const template=(sector,body,destination,qty,reward,duration)=>Object.freeze({sector,body,destination,qty,reward,duration});
export const FIRST_ORDER=template("retail","terra","pioneer",4,52000,55);
export const ORDER_TEMPLATES=Object.freeze([
 template("food","terra","meadow",8,56000,70),
 template("energy","selene","pioneer",8,69000,90),
 template("manufacturing","cinder","port",10,78000,105),
 template("shipbuilding","selene","capital",18,126000,120),
 template("insurance","terra","port",6,51000,60),
 template("investment","nix","pioneer",12,98000,130),
 template("finance","terra","capital",6,58000,85),
 template("retail","cinder","pioneer",16,109000,115),
 template("food","aster-vale","meadow",26,180000,160),
 template("energy","lyra-haven","port",30,205000,175)
]);
export const FLEET_TYPES=Object.freeze({
 medium:{name:"中型貨物船",capacity:12,price:120000,build:45,fuel:3800,wage:3200},
 large:{name:"大型貨物艦",capacity:48,price:420000,build:90,fuel:10500,wage:6200}
});
const copy=x=>JSON.parse(JSON.stringify(x));
const integer=(n,min=0,max=MAX_COMPANY_UC)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const safe=(n,max=MAX_COMPANY_UC)=>integer(n,0,max)?n:0;
const clean=s=>String(s??"").trim().slice(0,48);
const must=(cond,msg)=>{if(!cond)throw Error(msg);};
const take=(account,amount,msg="資金が不足しています")=>{must(integer(amount)&&account.cash>=amount,msg);account.cash-=amount;};
const add=(account,amount)=>{must(integer(amount)&&account.cash+amount<=MAX_COMPANY_UC,"UC残高上限");account.cash+=amount;};
const creditSale=(c,n)=>{add(c,n);c.contractSales=Math.min(MAX_COMPANY_UC,(c.contractSales||0)+n);};
const payExpense=(c,n,msg)=>{take(c,n,msg);c.contractExpenses=Math.min(MAX_COMPANY_UC,(c.contractExpenses||0)+n);};
const companyAt=(enterprise,id)=>{const c=enterprise?.companies?.[id];must(c,"取引先の台帳がありません");return c;};
const remaining=(j)=>!["delivered","cancelled"].includes(j.status);
const JOB_STATES=new Set(["offered","accepted","loaded","transit","unloading","delivered"]);
const PHASES=new Set(["building","idle","loading","outbound","unloading","returning"]);
const validOrder=o=>!!o&&typeof o.id==="string"&&Object.hasOwn(SECTORS,o.sector)&&JOB_STATES.has(o.status)&&integer(o.qty,1,48)&&integer(o.reward,1)&&integer(o.duration,1,1000);
export function restoreStarwayCompany(raw){
 if(!raw||raw.version!==1||!clean(raw.name))return null;
 const jobs=(Array.isArray(raw.jobs)?raw.jobs:[]).filter(validOrder).slice(-120).map(o=>({...copy(o),escrow:safe(o.escrow),reserved:safe(o.reserved,48),cargo:safe(o.cargo,48),repairCost:safe(o.repairCost),paid:!!o.paid}));
 const staff=(Array.isArray(raw.staff)?raw.staff:[]).filter(x=>typeof x.id==="string"&&clean(x.name)).slice(0,16).map(x=>({id:x.id,name:clean(x.name),earned:safe(x.earned),trips:safe(x.trips)}));
 const fleet=(Array.isArray(raw.fleet)?raw.fleet:[]).filter(x=>typeof x.id==="string"&&Object.hasOwn(FLEET_TYPES,x.type)&&PHASES.has(x.phase)).slice(0,16).map(x=>({...copy(x),name:clean(x.name)||FLEET_TYPES[x.type].name,remaining:Number.isFinite(x.remaining)?Math.min(1000,Math.max(0,x.remaining)):0,total:Number.isFinite(x.total)?Math.min(1000,Math.max(0,x.total)):0,captain:staff.some(s=>s.id===x.captain)?x.captain:null,auto:!!x.auto,jobId:jobs.some(j=>j.id===x.jobId)?x.jobId:null,insured:!!x.insured,trips:safe(x.trips),fuel:Number.isFinite(x.fuel)?Math.max(0,Math.min(100,x.fuel)):100}));
 return {version:1,name:clean(raw.name),cash:safe(raw.cash),signedBody:clean(raw.signedBody)||"terra",revision:safe(raw.revision),sequence:safe(raw.sequence),nextTemplate:safe(raw.nextTemplate),
  completed:safe(raw.completed),earned:safe(raw.earned),expenses:safe(raw.expenses),dividends:safe(raw.dividends),insurance:raw.insurance!==false,loan:safe(raw.loan),loanInterest:safe(raw.loanInterest),notice:typeof raw.notice==="string"?raw.notice.slice(0,180):"",
  jobs,staff,fleet,industries:restoreIndustries(raw.industries),stock:Object.fromEntries(Object.entries(SECTORS).map(([k,v])=>[k,integer(raw.stock?.[k],0,10000)?raw.stock[k]:v.stock])),received:Object.fromEntries(Object.keys(SECTORS).map(k=>[k,safe(raw.received?.[k])])),investments:Object.fromEntries(Object.keys(raw.investments||{}).filter(k=>typeof k==="string"&&integer(raw.investments[k],1,100000)).map(k=>[k,raw.investments[k]]))};
}
export function companyOrders(c){return c?.jobs.filter(remaining)||[];}
const nextId=(s,prefix)=>prefix+"-"+(++s.sequence);
const touch=s=>{s.revision=(s.revision+1)%MAX_COMPANY_UC;};
const expense=(s,n)=>{s.expenses=Math.min(MAX_COMPANY_UC,s.expenses+n);};
const earn=(s,n)=>{s.earned=Math.min(MAX_COMPANY_UC,s.earned+n);};
function offer(s,t,first=false){
 const o={...t,id:nextId(s,"SW"),issuer:first?STARWAY_HQ:DISPATCHER,status:"offered",first,escrow:0,reserved:0,cargo:0,paid:false};
 if(first)o.body=s.signedBody;
 s.jobs.push(o);s.notice=o.issuer+"： "+SECTORS[o.sector].cargo+"の輸送依頼です。";return o;
}
function replenishOffers(s){
 if(!s.completed)return;
 let n=s.jobs.filter(j=>j.status==="offered").length;
 while(n<3&&companyOrders(s).length<20){
  const t=ORDER_TEMPLATES[s.nextTemplate++%ORDER_TEMPLATES.length];
  offer(s,t);n++;
 }
 // Keep every active consignment; only prune old settled receipts.
 if(s.jobs.length>100){const done=s.jobs.filter(j=>j.status==="delivered").slice(-60);s.jobs=[...done,...s.jobs.filter(remaining)];}
}
function sign(enterprise,args){
 const name=clean(args.name);must(name,"会社名を入力してください");
 const s=restoreStarwayCompany({version:1,name,cash:0,signedBody:args.body,insurance:true});
 const client=companyAt(enterprise,"logistics"),grant=30000;
 payExpense(client,grant,"スターウェイ社の開業支援資金が不足しています");add(s,grant);
 offer(s,FIRST_ORDER,true);touch(s);return s;
}
function accept(s,e,j,mode){
 must(j?.status==="offered","未受注の依頼を選んでください");
 must(mode==="fleet"||!s.jobs.some(o=>o.assignee==="player"&&remaining(o)&&o.status!=="offered"),"先に現在の自船の輸送を完了してください");
 const client=companyAt(e,SECTORS[j.sector].client);
 must(s.stock[j.sector]>=j.qty,"出荷倉庫の在庫が不足しています");
 payExpense(client,j.reward,"依頼主の決済資金が不足しています");
 s.stock[j.sector]-=j.qty;j.reserved=j.qty;j.escrow=j.reward;j.status="accepted";j.assignee=mode;replenishOffers(s);
}
function load(s,j){
 must(j.status==="accepted"&&j.reserved===j.qty&&j.cargo===0,"積込待ち貨物がありません");
 j.cargo=j.reserved;j.reserved=0;j.status="loaded";
}
function settle(s,e,j){
 must(j&&["loaded","unloading"].includes(j.status)&&j.cargo===j.qty&&j.escrow===j.reward&&!j.paid,"荷物・決済条件を確認してください");
 add(s,j.escrow);earn(s,j.escrow);j.escrow=0;j.cargo=0;j.paid=true;j.status="delivered";
 if(j.repairCost){
  const bill=Math.min(s.cash,j.repairCost);take(s,bill);creditSale(companyAt(e,"shipbuilding"),bill);expense(s,bill);
  if(j.insured){const insurer=companyAt(e,"insurance"),claim=Math.min(insurer.cash,Math.floor(bill*.8),MAX_COMPANY_UC-s.cash);payExpense(insurer,claim);add(s,claim);j.claim=claim;}
 }
 s.completed++;s.received[j.sector]+=j.qty;s.notice=j.issuer+"： "+SECTORS[j.sector].cargo+" "+j.qty+"箱の受領と決済が完了しました。";
 replenishOffers(s);
}
const getShip=(s,id)=>s.fleet.find(x=>x.id===id);
const getJob=(s,id)=>s.jobs.find(x=>x.id===id);
const phase=(f,name,seconds)=>{f.phase=name;f.remaining=seconds;f.total=seconds;};
function dispatch(s,e,f,j){
 must(s.completed>0,"初回クエストは艦長が担当してください");
 const type=FLEET_TYPES[f?.type],captain=s.staff.find(x=>x.id===f?.captain);
 must(f&&f.phase==="idle"&&captain,"待機中の船と担当船長を選んでください");
 must(j?.status==="offered"&&j.qty<=type.capacity,"積載上限内の未受注依頼を選択してください");
 const premium=s.insurance?Math.ceil(j.reward*.025):0,fee=type.fuel+type.wage+premium;
 must(s.cash>=fee,"燃料・人件費・保険料が不足しています");
 // Validate all accounts before writing; a rejected auto dispatch cannot
 // mutate reserved stock or escrow in the enclosing economy transaction.
 const supplier=companyAt(e,"energy"),insurance=companyAt(e,"insurance");
 must(supplier.cash+type.fuel<=MAX_COMPANY_UC&&insurance.cash+premium<=MAX_COMPANY_UC,"取引先のUC上限");
 accept(s,e,j,"fleet");j.assignee=f.id;j.insured=s.insurance;j.captain=captain.id;
 take(s,fee);creditSale(supplier,type.fuel);creditSale(insurance,premium);expense(s,fee);
 captain.earned=Math.min(MAX_COMPANY_UC,captain.earned+type.wage);f.jobId=j.id;f.insured=j.insured;f.fuel=100;phase(f,"loading",10);
}
function autoAssign(s,e){
 for(const f of s.fleet.filter(x=>x.phase==="idle"&&x.auto&&x.captain)){
  for(const j of s.jobs.filter(j=>j.status==="offered"&&j.qty<=FLEET_TYPES[f.type].capacity)){
   try{dispatch(s,e,f,j);break;}catch{/* leave job and ship idle if insufficient funds/cargo */}
  }
 }
}
function advanceFleet(s,e,seconds){
 let changed=false;
 autoAssign(s,e);
 for(const f of s.fleet){
  if(f.phase==="idle")continue;
  changed=true;let dt=seconds;
  for(let n=0;n<8&&dt>0&&f.phase!=="idle";n++){
   const part=Math.min(dt,Math.max(0,f.remaining));f.remaining-=part;dt-=part;
   const j=getJob(s,f.jobId);
   if(f.phase==="outbound"){
    f.fuel=Math.max(35,100-(1-f.remaining/f.total)*65);
    // Deterministic delivery delay, not a hidden random debit.
    if(j&&!j.incident&&j.id.split("-").at(-1)%5===0&&f.remaining<=f.total*.4){
     j.incident=true;j.repairCost=Math.ceil(FLEET_TYPES[f.type].fuel*.75);f.remaining+=12;f.total+=12;
     s.notice=DISPATCHER+"： "+f.name+"は航行中の故障で遅延しています。";
    }
   }
   if(f.remaining>1e-8)break;
   if(f.phase==="building"){phase(f,"idle",0);s.notice="造船部門： "+f.name+"の引渡しが完了しました。";}
   else if(f.phase==="loading"&&j){load(s,j);j.status="transit";phase(f,"outbound",j.duration);}
   else if(f.phase==="outbound"&&j){j.status="unloading";phase(f,"unloading",12);}
   else if(f.phase==="unloading"&&j){settle(s,e,j);f.trips++;const captain=s.staff.find(x=>x.id===f.captain);if(captain)captain.trips++;phase(f,"returning",Math.ceil(j.duration*.65));}
   else if(f.phase==="returning"){f.jobId=null;f.fuel=0;phase(f,"idle",0);}
   else {f.jobId=null;phase(f,"idle",0);}
  }
 }
 return changed;
}
export const fleetProgress=f=>f?.total?Math.max(0,Math.min(1,1-f.remaining/f.total)):0;
export const FLEET_PHASES=Object.freeze({building:"建造中",idle:"待機",loading:"貨物積込",outbound:"目的地へ航行",unloading:"荷下ろし・決済",returning:"帰港中"});
// One real economic period: suppliers finance their replenishment and the
// company receives dividends only if the invested enterprise has profits.
export function advanceStarwayPeriod(s,e){
 if(!s)return false;
 for(const [id,d] of Object.entries(SECTORS)){
  const client=companyAt(e,d.client),qty=Math.min(d.stock-s.stock[id],12,Math.floor(client.cash/400));
  if(qty>0){payExpense(client,qty*400);s.stock[id]+=qty;}
 }
 for(const [id,units] of Object.entries(s.investments)){
  const c=e.companies[id];if(!c||!units)continue;
  const amount=Math.min(c.pendingExternalDividend||0,MAX_COMPANY_UC-s.cash);
  if(amount>0){c.pendingExternalDividend-=amount;add(s,amount);s.dividends=Math.min(MAX_COMPANY_UC,s.dividends+amount);}
 }
 replenishOffers(s);touch(s);return true;
}
export function starwayAction(city,market,action,args={}){
 const e=city.enterprise;let s=city.starway;
 if(action==="sign"){if(s)return {message:"輸送委託契約は締結済みです",changed:false};city.starway=sign(e,args);return {message:city.starway.notice,changed:true};}
 must(s,"スターウェイ社との輸送委託契約が必要です");
 let message="";
 const j=getJob(s,args.id),f=getShip(s,args.ship);
 if(action==="tick"){
  must(Number.isFinite(args.seconds)&&args.seconds>0&&args.seconds<=10,"経過時間が不正です");
  const fleetChanged=advanceFleet(s,e,args.seconds),industryChanged=advanceIndustry(s,e,args.seconds);if(!fleetChanged&&!industryChanged)return {changed:false,message:""};
 }else if(action.startsWith("industry-")){message=industryAction(s,e,action.slice(9),args);}
 else if(action==="accept"){accept(s,e,j,"player");message=j.issuer+"： 受注完了。スターウェイ固定宇宙港で貨物を積み込んでください。";}
 else if(action==="cancel"){
  must(j?.status==="accepted"&&j.assignee==="player"&&j.cargo===0,"積込前の自船の依頼のみ取消可能です");
  const client=companyAt(e,SECTORS[j.sector].client);add(client,j.escrow);
  client.contractExpenses=Math.max(0,(client.contractExpenses||0)-j.escrow);
  s.stock[j.sector]+=j.reserved;j.reserved=j.escrow=0;delete j.assignee;j.status="offered";message="貨物予約と決済預り金を返却しました。";
 }
 else if(action==="load"){must(args.loadAtPort===true&&j?.assignee==="player","指定宇宙港の貨物受渡所へ移動してください");load(s,j);message="貨物 "+j.qty+"箱を自船の輸送台帳に積載しました。";}
 else if(action==="deliver"){must(j?.assignee==="player"&&j.body===args.body&&j.destination===args.destination&&Number.isFinite(args.distance)&&args.distance>=0&&args.distance<=25,"指定受渡地点25m以内に到達してください");settle(s,e,j);message="荷下ろし完了。会社へ "+j.reward.toLocaleString()+" UC 入金。";}
 else if(action==="order-ship"){
  const t=FLEET_TYPES[args.type];must(t&&s.completed>=1&&s.fleet.length<16,"初回任務完了後、艦隊の空きを確認してください");
  const yard=companyAt(e,"shipbuilding");take(s,t.price);creditSale(yard,t.price);expense(s,t.price);
  const v={id:nextId(s,"SHIP"),name:clean(args.name)||t.name+" "+(s.fleet.length+1),type:args.type,captain:null,auto:false,trips:0,fuel:100,jobId:null};phase(v,"building",t.build);s.fleet.push(v);message="造船部門： "+v.name+"の建造を受注しました。";
 }else if(action==="hire"){
  must(s.completed>=1&&s.staff.length<16,"初回任務を完了し、雇用枠を確認してください");take(s,8000);expense(s,8000);
  const names=["カイ・モリス","リナ・ヴェガ","サミール・レイ","メイ・クロフォード","ノア・リン","アキ・ソーン"];
  s.staff.push({id:nextId(s,"CREW"),name:clean(args.name)||names[s.staff.length%names.length]+" "+(s.staff.length+1),earned:8000,trips:0});message="貨物船船長を雇用しました。";
 }else if(action==="assign"){
  const crew=s.staff.find(x=>x.id===args.crew);must(f&&f.phase==="idle"&&crew&&!s.fleet.some(x=>x!==f&&x.captain===crew.id),"待機船と未配属の船長を選択してください");f.captain=crew.id;message=crew.name+"を配属しました。";
 }else if(action==="auto"){must(f&&f.captain,"船長を配属してください");f.auto=!!args.enabled;message=f.auto?"自動受注・自動輸送を許可しました。":"自動受注を停止（進行中の便は継続）";}
 else if(action==="dispatch"){dispatch(s,e,f,j);message="運輸部門：積込を開始しました。";}
 else if(action==="insurance"){s.insurance=!!args.enabled;message=s.insurance?"新規航行の貨物保険を有効化しました。":"次の航行から貨物保険を停止します。";}
 else if(action==="deposit"||action==="withdraw"){
  const n=args.amount;must(integer(n,1,1000000),"金額を入力してください");
  if(action==="deposit"){must(market.balance>=n,"個人残高不足");add(s,n);market.balance-=n;}else{must(s.cash-n>=Math.min(s.loan,100000),"運転資金または返済原資が不足しています");must(market.balance+n<=MAX_COMPANY_UC,"個人UC上限");take(s,n);market.balance+=n;}
  message=action==="deposit"?"会社への資本拠出完了":"会社資金から個人へ振替完了";
 }else if(action==="loan"){
  const n=100000,bank=companyAt(e,"bank");must(s.completed>=1&&s.loan===0,"初回配送完了・既存融資の完済が必要です");take(bank,n);add(s,n);s.loan=n;s.loanInterest=3000;message="スターウェイ銀行：100,000 UC融資、返済総額103,000 UC（ゲーム内固定手数料）。";
 }else if(action==="repay"){
  const total=s.loan+s.loanInterest;must(total>0,"借入残高がありません");take(s,total);const bank=companyAt(e,"bank");add(bank,s.loan);creditSale(bank,s.loanInterest);expense(s,s.loanInterest);s.loan=0;s.loanInterest=0;message="借入金を完済しました。";
 }else if(action==="invest"){
  const id=args.enterprise,c=companyAt(e,id),units=args.units??100;must(integer(units,1,1000)&&((s.investments[id]||0)+units)<=100000,"株数上限");
  const price=Math.max(100,Math.ceil(c.cash/(1000+c.shares+(c.externalShares||0))));const cost=units*price;
  take(s,cost);add(c,cost);s.investments[id]=(s.investments[id]||0)+units;c.externalShares=(c.externalShares||0)+units;message="企業へ "+cost.toLocaleString()+" UC 出資しました。";
 }else throw Error("会社操作が不明です");
 touch(s);return {changed:true,message};
}
// The same autonomous shipment states produce friendly cargo contacts in the
// departure/arrival orbit. Deep-space transit remains the route simulation;
// a cargo ship cannot appear at both endpoints of an interplanetary leg.
export function starwayOrbitalContacts(s,body,port){
 if(!s||!Array.isArray(port)||port.length!==3||!port.every(Number.isFinite))return [];
 const contacts=[];
 for(let i=0;i<s.fleet.length;i++){
  const f=s.fleet[i],j=getJob(s,f.jobId);if(!j||!["loading","outbound","unloading","returning"].includes(f.phase))continue;
  const home=s.signedBody,end=j.body,t=fleetProgress(f);let radial;
  if(f.phase==="loading"&&body===home)radial=70;
  if(f.phase==="outbound"){
   if(body===home&&(home===end||t<.35))radial=70+t*1500;
   if(body===end&&(home===end||t>.65))radial=70+(1-t)*1500;
  }
  if(f.phase==="unloading"&&body===end)radial=170;
  if(f.phase==="returning"){
   if(body===end&&(home===end||t<.35))radial=170+t*1500;
   if(body===home&&(home===end||t>.65))radial=70+(1-t)*1500;
  }
  if(radial===undefined)continue;
  contacts.push({id:"starway-fleet-"+f.id,name:f.name+"・"+FLEET_PHASES[f.phase],type:"ship",hull:"cargo",faction:"friendly",monitorFixed:true,position:[port[0]+220+i*85,port[1]+35+i%3*16,port[2]+radial],hp:100,maxHp:100,shield:100});
 }
 return contacts;
}
