// Fixed-price industrial catalog. Amounts are integer Universal Credits (UC).
const entry=(id,name,price,category,unit="個")=>Object.freeze({id,name,price,category,unit});
export const UC_CATALOG=Object.freeze([
 entry("buggy","バギー",150000,"車両","台"),
 entry("motorcycle","探査バイク",100000,"車両","台"),
 entry("excavator","車輪式シャベルカー＋資源ダンプトレーラー",750000,"車両","組"),
 entry("engine","単気筒エンジン",50000,"部品"),
 entry("bolt","ボルト",50,"部品","本"),
 entry("gasoline","ガソリン",170,"燃料","L"),
 entry("mill","フライス盤",500000,"船内加工機","台"),
 entry("lathe","旋盤",300000,"船内加工機","台"),
 entry("multitask","複合加工機",1500000,"船内加工機","台"),
 entry("furnace","低温溶鉱炉（1300 K）",1000000,"地上設備","基"),
 entry("habitat","居住ユニット",100000,"居住施設","区画")
]);
export const UC_LANDS=Object.freeze([
 {id:"land-frontier",name:"辺境・低埋蔵量",location:0,reserves:0},
 {id:"land-industrial",name:"工業区近郊・中埋蔵量",location:.6,reserves:.45},
 {id:"land-rich",name:"好立地・高埋蔵量",location:1,reserves:1}
].map(p=>Object.freeze({...p,area:100,miningRights:true,category:"土地",unit:"区画",price:landPrice(p.location,p.reserves)})));
export function landPrice(location,reserves){
 if(![location,reserves].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error("立地・埋蔵量は0〜1");
 return 50000+Math.round(950000*(location*.4+reserves*.6));
}
export const UC_PRODUCTS=Object.freeze([...UC_CATALOG,...UC_LANDS]);
export const product=id=>UC_PRODUCTS.find(p=>p.id===id);
export function restoreIndustrialAssets(saved){
 const out={};for(const p of UC_PRODUCTS){
  if(p.category==="車両"||p.id==="bolt")continue;
  const n=saved?.[p.id];if(Number.isSafeInteger(n)&&n>=0&&n<=(p.category==="土地"?1:1000000))out[p.id]=n;
 }return out;
}
export function buyIndustrial(state,id,quantity,{boltSize="6",deliverVehicle=()=>{throw Error("車両の配送先がありません");},persist,rollbackVehicle=()=>{},taxQuote,taxCommit}={}){
 const p=product(id),m=state.market;
 if(!p||!Number.isSafeInteger(quantity)||quantity<1||quantity>10000||(["車両","土地"].includes(p.category)&&quantity!==1))return {ok:false,message:"商品・数量を確認してください"};
 const gross=p.price*quantity,tax=taxQuote?.(gross),price=gross+(tax?.tax||0);
 if(!Number.isSafeInteger(m.balance)||m.balance<price)return {ok:false,message:"UC残高不足"};
 const oldAssets=restoreIndustrialAssets(m.industrial),oldBalance=m.balance,oldLast=m.last;
 const stack=id==="bolt"?state.stacks.find(s=>s.id==="bolt"+boltSize):null,oldCount=stack?.count;
 try{
  m.industrial={...oldAssets};
  if(p.category==="車両")deliverVehicle(id);
  else if(id==="bolt"){if(!stack||stack.count+quantity>100000)throw Error("ボルトサイズ・保管上限を確認");stack.count+=quantity;}
  else {const count=(m.industrial[id]??0)+quantity;if(count>(p.category==="土地"?1:1000000))throw Error(p.category==="土地"?"購入済みの区画です":"保管上限");m.industrial[id]=count;}
  m.balance-=price;m.last=p.name+" × "+quantity+" / "+price.toLocaleString()+" UC 購入"+(tax?.tax?"（地域税 "+tax.tax+" UC）":"");
  persist();taxCommit?.(tax);return {ok:true,price,... (tax?{tax:tax.tax}:{}),message:m.last};
 }catch(e){m.industrial=oldAssets;m.balance=oldBalance;m.last=oldLast;if(stack)stack.count=oldCount;rollbackVehicle();return {ok:false,message:e.message};}
}
