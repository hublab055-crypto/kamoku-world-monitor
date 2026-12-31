import {createLargeSession,restoreLargeSession,largeAction,canLeaveLargeShip} from "./large-ship.mjs?v=20261231-rescue-ring";
// ASTRA-01 large-ship construction. All quantities, duration and costs are
// fictional game balance values; materials are bulk kits, not real kg.
export const YARD_CENTER=Object.freeze([410,0,0]);
export const YARD_MAX_LENGTH=330;
export const YARD_MATERIALS=Object.freeze({
 structural:{name:"構造ブロック",price:4000},
 equipment:{name:"機械・配管セット",price:3500},
 electronics:{name:"電装セット",price:5000}
});
export const YARD_TEMPLATES=Object.freeze({
 cargo:{name:"大型貨物艦",length:180,width:50,scale:1},
 explorer:{name:"開拓支援艦",length:240,width:64,scale:1.5},
 colony:{name:"大型居住・工作母艦",length:300,width:80,scale:2}
});
export const YARD_SLOTS=Object.freeze({
 propulsion:{name:"主推進ユニット",recipe:{structural:2,equipment:2,electronics:1},rating:130},
 reactor:{name:"リアクターユニット",recipe:{equipment:3,electronics:2},rating:80},
 bridge:{name:"操縦・管制ブリッジ",recipe:{structural:1,electronics:2},rating:1},
 habitation:{name:"居住ユニット",recipe:{structural:2,equipment:2},rating:120},
 cargo:{name:"貨物・工作ユニット",recipe:{structural:3,equipment:1},rating:6000}
});
const phases=[
 {name:"竜骨・基礎構造",cost:{structural:3},seconds:8},
 {name:"骨格組立",cost:{structural:5,equipment:1},seconds:12},
 {name:"船体外板取付",cost:{structural:6},seconds:12}
];
export const YARD_PHASES=Object.freeze(phases);
const copy=x=>JSON.parse(JSON.stringify(x));
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const own=(obj,k)=>typeof k==="string"&&Object.hasOwn(obj,k);
const safeName=(n,fallback)=>typeof n==="string"&&n.trim()?n.trim().slice(0,36):fallback;
const no=message=>({ok:false,message});
const ok=message=>({ok:true,message,changed:true});
const recipe=(r,factor=1)=>Object.fromEntries(Object.entries(r).map(([k,n])=>[k,Math.ceil(n*factor)]));
export function shipDesign(s){
 const t=YARD_TEMPLATES[s.template],d=s.design;
 return d&&int(d.length,150,330)&&d.length%10===0&&int(d.width,42,84)&&int(d.bow,30,100)&&int(d.stern,50,100)?{length:d.length,width:d.width,bow:d.bow,stern:d.stern}:{length:t.length,width:t.width,bow:32,stern:66};
}
export const shipLength=s=>s&&YARD_TEMPLATES[s.template]?shipDesign(s).length+30*(s.extensions||0):0;
export const shipName=s=>YARD_TEMPLATES[s?.template]?.name||"大型艦";
export const allInstalled=s=>!!s&&s.structure===3&&Object.keys(YARD_SLOTS).every(k=>s.modules?.[k]?.slot===k);
export const activeYardShip=y=>y?.ships?.find(s=>s.id===y.dockId)||null;
export const moduleRecipe=(slot,variant="standard")=>own(YARD_SLOTS,slot)?recipe(YARD_SLOTS[slot].recipe,variant==="enhanced"?2:1):null;
export const phaseRecipe=s=>s&&phases[s.structure]?recipe(phases[s.structure].cost,YARD_TEMPLATES[s.template].scale*shipDesign(s).length/YARD_TEMPLATES[s.template].length*shipDesign(s).width/YARD_TEMPLATES[s.template].width-1e-9):null;
export const extensionRecipe=Object.freeze({structural:6,equipment:2});
export const reinforcementRecipe=Object.freeze({structural:8,equipment:1});
export const hasMaterials=(y,needs)=>!!needs&&Object.entries(needs).every(([k,n])=>y.materials[k]>=n);
export function shipRatings(s){
 const base={id:s.id,length:shipLength(s),width:shipDesign(s).width,propulsion:0,power:0,crew:0,cargo:0,integrity:100+(s.reinforced?35:0)};
 for(const [key,p] of Object.entries(s.modules||{})){if(!p)continue;const n=YARD_SLOTS[key].rating*(p.variant==="enhanced"?1.5:1);if(key==="propulsion")base.propulsion=n;if(key==="reactor")base.power=n;if(key==="habitation")base.crew=Math.round(n+40*s.extensions);if(key==="cargo")base.cargo=Math.round(n+1500*s.extensions);}
 return base;
}
export function newShipyard(){
 // One trial medium-size build kit. Later materials are purchased with UC.
 return {version:1,sequence:0,materials:{structural:24,equipment:12,electronics:8},ships:[],spares:[],dockId:null,job:null,session:null};
}
const partOk=p=>p&&typeof p.id==="string"&&/^Y-P-\d+$/.test(p.id)&&own(YARD_SLOTS,p.slot)&&["standard","enhanced"].includes(p.variant);
const cleanPart=p=>({id:p.id,slot:p.slot,variant:p.variant});
export function restoreShipyard(raw){
 if(!raw||raw.version!==1)return newShipyard();
 const y={version:1,sequence:int(raw.sequence,0,1e9)?raw.sequence:0,materials:{},ships:[],spares:[],dockId:null,job:null,session:null};
 for(const k of Object.keys(YARD_MATERIALS))y.materials[k]=int(raw.materials?.[k],0,10000)?raw.materials[k]:0;
 const ids=new Set();let highest=y.sequence;
 const register=id=>{if(ids.has(id))return false;ids.add(id);highest=Math.max(highest,Number(id.split("-").at(-1))||0);return true;};
 for(const s of (Array.isArray(raw.ships)?raw.ships:[]).slice(0,8)){
  if(!s||!/^Y-S-\d+$/.test(s.id)||!own(YARD_TEMPLATES,s.template)||!int(s.structure,0,3)||!register(s.id))continue;
  const extensions=int(s.extensions,0,5)&&shipDesign(s).length+30*s.extensions<=YARD_MAX_LENGTH?s.extensions:0;
  const ship={id:s.id,template:s.template,name:safeName(s.name,shipName(s)),structure:s.structure,design:shipDesign(s),fuel:Number.isFinite(s.fuel)?Math.min(100,Math.max(0,s.fuel)):100,extensions,reinforced:!!s.reinforced,commissioned:!!s.commissioned&&s.structure===3,modules:{},cargoManifest:Object.fromEntries(Object.keys(YARD_MATERIALS).map(k=>[k,int(s.cargoManifest?.[k],0,10000)?s.cargoManifest[k]:0]))};
  for(const k of Object.keys(YARD_SLOTS)){const p=s.modules?.[k];if(ship.structure===3&&partOk(p)&&p.slot===k&&register(p.id))ship.modules[k]=cleanPart(p);}
  y.ships.push(ship);
 }
 for(const p of (Array.isArray(raw.spares)?raw.spares:[]).slice(0,100)){if(partOk(p)&&register(p.id))y.spares.push(cleanPart(p));}
 if(y.ships.some(s=>s.id===raw.dockId))y.dockId=raw.dockId;
 // A reserved part belongs only to a pending job. No duplicate ID may be
 // created during restoration; malformed/incompatible jobs are discarded.
 const j=raw.job,s=activeYardShip(y);
 if(j&&Number.isFinite(j.start)&&Number.isFinite(j.end)&&j.end>=j.start&&j.end-j.start<=120000){
  const common={kind:j.kind,start:j.start,end:j.end};
  if(j.kind==="fabricate"&&partOk(j.part)&&register(j.part.id)&&y.spares.length<100)y.job={...common,part:cleanPart(j.part)};
  if(s&&j.shipId===s.id){
   const base={...common,shipId:s.id};
   if(j.kind==="structure"&&s.structure<3)y.job=base;
   if(j.kind==="fit"&&s.structure===3&&partOk(j.part)&&register(j.part.id)&&(!s.modules[j.part.slot]||y.spares.length<100))y.job={...base,part:cleanPart(j.part)};
   if(j.kind==="remove"&&s.structure===3&&own(YARD_SLOTS,j.slot)&&s.modules[j.slot]&&y.spares.length<100)y.job={...base,slot:j.slot};
   if(j.kind==="extend"&&s.commissioned&&shipLength(s)+30<=YARD_MAX_LENGTH)y.job=base;
   if(j.kind==="reinforce"&&s.commissioned&&!s.reinforced)y.job=base;
  }
 }
 if(!y.job&&s?.commissioned&&allInstalled(s))y.session=restoreLargeSession(raw.session,shipRatings(s));
 y.sequence=Math.min(1e9,highest);return y;
}
export const jobProgress=(j,now=Date.now())=>j?Math.max(0,Math.min(1,(now-j.start)/Math.max(1,j.end-j.start))):0;
export function jobLabel(j){if(!j)return "";return {structure:"船体建造",fabricate:"ユニット製作",fit:"ユニット取付・交換",remove:"ユニット取外し",extend:"船体延長",reinforce:"船体補強"}[j.kind]||"";}
const consume=(y,r)=>{if(!hasMaterials(y,r))throw Error("造船資材が不足しています");for(const [k,n] of Object.entries(r))y.materials[k]-=n;};
const nextId=(y,kind)=>{if(y.sequence>=1e9)throw Error("個体番号の上限");return "Y-"+kind+"-"+(++y.sequence);};
const schedule=(y,kind,now,seconds,extra={})=>{y.job={kind,start:now,end:now+seconds*1000,...extra};};
const dockedRequired=y=>{const s=activeYardShip(y);if(!s)throw Error("乾ドックに艦船を入れてください");return s;};
function finish(y){
 const j=y.job,s=activeYardShip(y);
 switch(j.kind){
  case "structure":s.structure++;break;
  case "fabricate":y.spares.push(j.part);break;
  case "fit":{const old=s.modules[j.part.slot];if(old)y.spares.push(old);s.modules[j.part.slot]=j.part;break;}
  case "remove":y.spares.push(s.modules[j.slot]);delete s.modules[j.slot];break;
  case "extend":s.extensions++;break;
  case "reinforce":s.reinforced=true;break;
  default:throw Error("工程が不正");
 }
 y.job=null;return jobLabel(j)+"完了";
}
// Wallet, kits, individual parts and ship registry are persisted in the
// SAME workshop ledger transaction. Failed saves roll back every mutation.
export function shipyardAction(market,action,args={},persist=()=>{},now=Date.now()){
 if(!market||!Number.isFinite(now))return no("造船所に接続できません");
 const old=market.shipyard||newShipyard(),oldBalance=market.balance;
 if(action==="tick"&&(!old.job||now<old.job.end))return {ok:true,changed:false};
 if(action==="large-save"){
  if(!old.session)return no("乗船中の大型艦がありません");
  try{persist();return {ok:true,changed:false};}catch(e){return no(e.message);}
 }
 const y=copy(old);let balance=oldBalance,msg="";
 try{
  if(action==="tick"){msg=finish(y);}
  else {
   if(y.job)throw Error("現在の工程が完了するまでお待ちください");
   if(y.session&&!["board","large-action","large-leave","shuttle-load"].includes(action))throw Error("先に大型艦を帰港させ下船してください");
   if(action==="board"){
    const s=dockedRequired(y);if(!s.commissioned||!allInstalled(s))throw Error("竣工済みの全ユニット装着艦のみ乗船できます");
    if(!y.session)y.session=createLargeSession(shipRatings(s),s.fuel??100);msg="大型艦へ乗船："+s.name;
   }else if(action==="large-action"){
    const s=dockedRequired(y);if(!y.session)throw Error("大型艦に乗船してください");
    const r=largeAction(y.session,shipRatings(s),args.action,args);if(!r.ok)throw Error(r.message);msg=r.message;
   }else if(action==="shuttle-load"){
    const s=dockedRequired(y),session=y.session,k=args.material;
    if(!session||session.shuttle||!canLeaveLargeShip(session,shipRatings(s))||!own(YARD_MATERIALS,k)||y.materials[k]<1)throw Error("係留中の乗降ロビーと倉庫在庫を確認してください");
    s.cargoManifest??={};const sum=Object.values(s.cargoManifest).reduce((a,b)=>a+b,0);if(sum>=20)throw Error("シャトル1便の積載上限20キット");
    y.materials[k]--;s.cargoManifest[k]=(s.cargoManifest[k]||0)+1;msg=YARD_MATERIALS[k].name+" を大型艦貨物台帳へ搬入";
   }else if(action==="large-leave"){
    const s=dockedRequired(y);if(!y.session||!canLeaveLargeShip(y.session,shipRatings(s)))throw Error("乾ドックの乗降ハッチまで戻ってください");
    s.fuel=y.session.fuel;
    if(y.session.shuttle){for(const k of Object.keys(YARD_MATERIALS)){const n=s.cargoManifest?.[k]||0;if(y.materials[k]+n>10000)throw Error("荷下ろし先の倉庫が満杯です");y.materials[k]+=n;if(s.cargoManifest)s.cargoManifest[k]=0;}msg="中型シャトル到着：乗員下船・貨物荷下ろし完了";}
    else msg="造船所管制盤へ戻りました";y.session=null;
   }else if(action==="buy"){
    const k=args.material,n=args.quantity;if(!own(YARD_MATERIALS,k)||!int(n,1,100))throw Error("資材・購入数を確認");
    if(y.materials[k]+n>10000)throw Error("造船倉庫上限");
    const cost=YARD_MATERIALS[k].price*n;if(!int(balance,0,1e9)||balance<cost)throw Error("UC残高不足");
    balance-=cost;y.materials[k]+=n;msg=YARD_MATERIALS[k].name+" × "+n+" 搬入";
   }else if(action==="new"){
    if(y.dockId||y.ships.length>=8||!own(YARD_TEMPLATES,args.template))throw Error("空き乾ドック・設計を確認");
    const s={id:nextId(y,"S"),template:args.template,name:safeName(args.name,YARD_TEMPLATES[args.template].name),structure:0,fuel:100,extensions:0,reinforced:false,commissioned:false,modules:{}};
    y.ships.push(s);y.dockId=s.id;msg="建造計画登録："+s.name;
   }else if(action==="fabricate"){
    if(y.spares.length>=100||!own(YARD_SLOTS,args.slot)||!["standard","enhanced"].includes(args.variant))throw Error("部品規格・保管容量を確認");
    consume(y,moduleRecipe(args.slot,args.variant));const part={id:nextId(y,"P"),slot:args.slot,variant:args.variant};
    schedule(y,"fabricate",now,7,{part});msg="ユニット製作開始";
   }else if(action==="recall"){
    if(y.dockId||!y.ships.some(s=>s.id===args.id))throw Error("空き乾ドック・艦船を確認");
    y.dockId=args.id;msg="艦船を乾ドックへ移送";
   }else {
    const s=dockedRequired(y);const shipId=s.id;
    if(action==="design"){
     if(s.structure!==0||!int(args.length,150,330)||args.length%10||!int(args.width,42,84)||!int(args.bow,30,100)||!int(args.stern,50,100))throw Error("着工前に寸法・船首船尾形状を確認してください");
     s.design={length:args.length,width:args.width,bow:args.bow,stern:args.stern};msg="船体基本設計更新";
    }else if(action==="structure"){
     if(s.structure>=3)throw Error("船殻完成済み");
     consume(y,phaseRecipe(s));schedule(y,"structure",now,phases[s.structure].seconds,{shipId});msg=phases[s.structure].name+"開始";
    }else if(action==="fit"){
     const i=y.spares.findIndex(p=>p.id===args.id);
     if(s.structure!==3||i<0)throw Error("船殻完成・保管部品を確認");
     const part=y.spares.splice(i,1)[0];schedule(y,"fit",now,5,{shipId,part});msg="ユニット搬送・交換開始";
    }else if(action==="remove"){
     if(s.structure!==3||!own(YARD_SLOTS,args.slot)||!s.modules[args.slot]||y.spares.length>=100)throw Error("装着済み部品・保管容量を確認");
     schedule(y,"remove",now,4,{shipId,slot:args.slot});msg="ユニット取り外し開始";
    }else if(action==="commission"){
     if(s.commissioned||!allInstalled(s))throw Error("必要ユニットをすべて装着してください");
     s.commissioned=true;msg="竣工："+s.name+"（保有艦登録）";
    }else if(action==="extend"){
     if(!s.commissioned||!allInstalled(s)||shipLength(s)+30>YARD_MAX_LENGTH)throw Error("竣工・全ユニット装着・乾ドック長を確認");
     consume(y,extensionRecipe);schedule(y,"extend",now,15,{shipId});msg="30m船体延長工程開始";
    }else if(action==="reinforce"){
     if(!s.commissioned||!allInstalled(s)||s.reinforced)throw Error("竣工・全ユニット装着・未補強を確認");
     consume(y,reinforcementRecipe);schedule(y,"reinforce",now,12,{shipId});msg="船体補強工程開始";
    }else if(action==="store"){
     y.dockId=null;msg=s.commissioned&&allInstalled(s)?"保有艦係留登録（乾ドック開放）":"建造・整備中の艦船を保管（乾ドック開放）";
    }else if(action==="cancel-plan"){
     if(s.structure!==0||Object.keys(s.modules).length)throw Error("未着工の建造計画のみ取り消せます");
     y.ships=y.ships.filter(q=>q.id!==s.id);y.dockId=null;msg="未着工の計画を取り消しました";
    }else throw Error("不明な操作");
   }
  }
  market.shipyard=y;market.balance=balance;persist();return ok(msg);
 }catch(e){market.shipyard=old;market.balance=oldBalance;return no(e.message);}
}
