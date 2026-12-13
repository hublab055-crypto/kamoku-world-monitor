import * as city from "./carrier-city.mjs";
// Isolated local construction sandbox. Never modifies the live workpiece inventory.
export const ROOM_NAMES=Object.freeze({structure:"構造体",corridor:"通路",lift:"昇降機",dock:"ドック",plaza:"広場",housing:"居住区",market:"マーケット",guild:"ギルド",company:"企業",workshop:"工作室",warehouse:"倉庫",power:"発電設備",lifeSupport:"生命維持",bridge:"艦橋"});
const validKind=k=>Object.hasOwn(ROOM_NAMES,k);
const validId=id=>typeof id==="string"&&id.trim().length>0&&id.length<=120;
const at=(a,b)=>a.x===b.x&&a.z===b.z&&a.deck===b.deck;
export function newYard(){return {version:1,city:city.createCity("local-carrier"),inventory:[]};}
export function restoreYard(raw){
 const y=JSON.parse(raw);
 if(y?.version!==1||y.city?.version!==1||!Array.isArray(y.city.cells)||!Array.isArray(y.inventory)||y.city.cells.length>20000||y.inventory.length>20000)throw Error("保存形式が不正です");
 let c=city.createCity(y.city.id);const ids=new Set();
 const item=(id,kind)=>{if(!validId(id)||!validKind(kind)||ids.has(id))throw Error("部品IDが不正または重複");ids.add(id);return {id,kind};};
 // A valid dismantle can change connectivity relative to historical insertion order.
 // Rebuild the ground deck by breadth-first traversal, then supported upper decks.
 const ground=new Map(),upper=[];
 for(const cell of y.city.cells){
  if(!cell||![cell.x,cell.z,cell.deck].every(Number.isSafeInteger))throw Error("座標が不正");
  if(cell.deck===0){const k=cell.x+","+cell.z;if(ground.has(k))throw Error("重複座標");ground.set(k,cell);}
  else upper.push(cell);
 }
 const queue=ground.size?[ground.get("0,0")]:[];
 if(queue.length&&!queue[0])throw Error("原点構造がありません");
 if(queue.length)ground.delete("0,0");
 for(let i=0;i<queue.length;i++){
  const cell=queue[i];c=city.buildCell(c,cell,item(cell.structureId,"structure"));
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const k=(cell.x+dx)+","+(cell.z+dz);if(ground.has(k)){queue.push(ground.get(k));ground.delete(k);}
  }
 }
 if(ground.size)throw Error("構造体が分離しています");
 for(const cell of upper.sort((a,b)=>a.deck-b.deck))c=city.buildCell(c,cell,item(cell.structureId,"structure"));
 for(const cell of y.city.cells){
  if(cell.room)c=city.fitRoom(c,cell,cell.room,item(cell.fitoutId,cell.room));
  else if(cell.fitoutId!==null)throw Error("内装データが不正");
 }
 for(const cell of y.city.cells){
  if(!Array.isArray(cell.residents))throw Error("居住者データが不正");
  if(cell.tenant)c=city.leaseRoom(c,cell,cell.tenant);
  for(const id of cell.residents)c=city.moveIn(c,cell,id);
 }
 const restored=new Map(c.cells.map(cell=>[[cell.x,cell.z,cell.deck].join(","),cell]));
 c={...c,cells:y.city.cells.map(cell=>restored.get([cell.x,cell.z,cell.deck].join(",")))};
 return {version:1,city:c,inventory:y.inventory.map(i=>item(i.id,i.kind))};
}
export function fabricate(y,kind,id){
 if(!validKind(kind)||!validId(id)||y.inventory.length>=20000||y.inventory.some(i=>i.id===id)||y.city.cells.some(c=>c.structureId===id||c.fitoutId===id))throw Error("部品の種類・ID・在庫上限を確認");
 return {...y,inventory:[...y.inventory,{id,kind}]};
}
export function install(y,p,id){
 const i=y.inventory.find(i=>i.id===id);
 if(!i)throw Error("先に試験部品を製造してください");
 const c=i.kind==="structure"?city.buildCell(y.city,p,i):city.fitRoom(y.city,p,i.kind,i);
 return {...y,city:c,inventory:y.inventory.filter(i=>i.id!==id)};
}
export function recover(y,p){
 const c=y.city.cells.find(c=>at(c,p));if(!c)throw Error("構造体を選択してください");
 if(y.inventory.length>=20000)throw Error("試験在庫が満杯です");
 const r=c.room?city.removeFitout(y.city,p):city.dismantleCell(y.city,p);
 return {...y,city:r.state,inventory:[...y.inventory,r.recovered]};
}
export function changeOccupancy(y,p,action,id){
 const c=y.city.cells.find(c=>at(c,p));if(!c)throw Error("区画を選択してください");
 if(!validId(id))throw Error("IDを入力してください");
 const next=action==="lease"?city.leaseRoom(y.city,p,{id,kind:c.room}):action==="endLease"?city.endLease(y.city,p,id):action==="moveIn"?city.moveIn(y.city,p,id):action==="moveOut"?city.moveOut(y.city,p,id):null;
 if(!next)throw Error("不明な操作");
 return {...y,city:next};
}
// Save before publishing new state; caller keeps its old state on storage failure.
export function commitYard(storage,key,next){storage.setItem(key,JSON.stringify(next));return next;}
