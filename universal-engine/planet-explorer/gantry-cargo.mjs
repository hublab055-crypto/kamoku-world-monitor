// Ship-local Y is vertical. Operator Z is vertical; operator Y maps to local Z.
import {ENGINE_SERVICE_BENCH as B,SERVICE_BAY} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
import {ASSEMBLY_LOCATION,WORKPIECE_SHELF,SHIP_WALK_LIMIT} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {MACHINES,ManualMachine} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {FLOOR} from "./floor-fabrication.mjs?v=20261222-walk-clearance";
import {axisQuat} from "./assembly-pose.mjs";
import {checkedOrientation,gantryExtents,gantryPartAt,stockForGantryPose,uprightGantryYaw} from "./gantry-pose.mjs?v=20261222-walk-clearance";
import {shelfSlot} from "./workshop-cell.mjs?v=20261222-walk-clearance";
export const GANTRY_STATIONS=Object.freeze({
 floor:{label:"床上整備",x:FLOOR.x,z:FLOOR.z},
 vehicle:{label:"車両整備",x:SERVICE_BAY.x,z:SERVICE_BAY.z},
 service:{label:"整備台・受渡し",x:B.x,z:B.z+B.depth/2-.13,y:B.top},
 assembly:{label:"組立台",...ASSEMBLY_LOCATION},
 machine:{label:"複合加工機",x:MACHINES.lathe.x,z:MACHINES.lathe.z},
 shelf:{label:"工作品棚",x:WORKPIECE_SHELF.x,z:WORKPIECE_SHELF.z}
});
export const GANTRY_BOUNDS=Object.freeze({minX:-SHIP_WALK_LIMIT,maxX:SHIP_WALK_LIMIT,minZ:-9.05,maxZ:5.05});
export const CRANE_HANDS=Object.freeze({hook:{label:"吊りフック"},jaw2:{label:"2爪ハンド"},jaw3:{label:"3爪ハンド"}});
export const SAFE_HEAD_Y=2.25;
const copy=v=>JSON.parse(JSON.stringify(v)),fail=m=>{throw Error(m);};
export function cargoItem(item){
 if(!item||typeof item.id!=="string"||!item.id||item.stock?.individualId!==item.id||!["mill","lathe"].includes(item.stock.kind))fail("単品の加工品を選択してください");
 return {id:item.id,name:String(item.name??"加工品").slice(0,40),stock:copy(item.stock),...(item.orientation?{orientation:checkedOrientation(item.orientation)}:{})};
}
export function cargoGeometry(item){
 const m=new ManualMachine(item.stock.kind,item.stock.mode);m.clearStock();
 const r=m.mountStock(item.stock);if(!r.ok)fail(r.message);
 const p=m.previewPart(),size=[p.width,p.height,p.depth];
 if(!size.every(n=>Number.isFinite(n)&&n>0&&n<=.18))fail("設備間の把持は外形180mm以下の加工品に対応");
 return {w:p.width,h:p.height,d:p.depth,cadMesh:p.cadMesh};
}
export function cargoVisual(item,geometry,x,y,z,orientation,id="gantry-cargo"){
 const q=checkedOrientation(orientation),center=[x,y,z];
 return {...gantryPartAt(id,geometry,q,center,[.63,.70,.76]),individualId:item.id};
}
export function sourceItems(model,ledger,station){
 const h=model.handling;
 if(station==="floor")return model.floor.parts.filter(p=>p.stock&&model.floor.group(p.id).length===1).map(p=>({id:p.id,name:p.name,stock:p.stock,x:p.x,z:p.z,orientation:axisQuat([0,1,0],p.yaw??0)}));
 if(station==="service")return h.serviceStock?[{...h.serviceStock,...GANTRY_STATIONS.service}]:[];
 if(station==="shelf")return (ledger?.inventory.items??[]).slice(0,15).flatMap((p,i)=>{if(!["mill","lathe"].includes(p.stock?.kind))return [];const [x,y,z]=shelfSlot(i);return [{...p,x,y,z}];});
 if(station==="assembly"||station==="machine")return ledger?.gantry?.items(station)??[];
 return [];
}
function checkIdle(model){
 if(model.handling.cargoError||model.handling.transit||model.removalMotion||model.drive||model.fleet?.drive||model.engineService?.busy||model.floorError||model.fleetError)fail("走行・整備・保存異常中は搬送できません");
}
export function cargoAction(model,ledger,action){
 const h=model.handling;let before;
 try{
  checkIdle(model);if(h.hook||h.stopped)fail("吊り具を解除するか非常停止を解除してください");
  if(!ledger?.gantry)fail("工作品台帳未接続");
  before={head:h.cargoState(),floor:model.floor.snapshot(),items:ledger.inventory.items.slice(),external:ledger.gantry.capture()};
  action(h,model.floor);
  ledger.gantry.save(model.snapshot()); 
 }catch(e){
  if(before){h.restoreCargoState(before.head);model.floor=new model.floor.constructor(before.floor);ledger.inventory.items.splice(0,ledger.inventory.items.length,...before.items);ledger.gantry.restore(before.external);}
  return {ok:false,message:e.message};
 }
 ledger.refresh?.();
 return {ok:true,message:"ロボット搬送を保存しました"};
}
export function pickCargo(model,ledger,station,id){
 return cargoAction(model,ledger,(h,f)=>{
  if(h.cargo)fail("先に保持中の加工品を設置してください");
  if(h.hand==="hook")fail("設備間搬送にはロボットハンドを選択してください");
  const p=sourceItems(model,ledger,station).find(p=>p.id===id);if(!p)fail("搬送元の実部品を選択してください");
  const item=cargoItem(station==="machine"?ledger.gantry.read(station,id):p),geometry=cargoGeometry(item);
  const ownership=[...model.floor.parts.map(v=>v.id),...ledger.inventory.items.map(v=>v.id),...(ledger.gantry.ownedIds?.()??[]),h.serviceStock?.id,h.cargo?.id];
  if(ledger.gantry.ownedIds&&ownership.filter(v=>v===id).length!==1)fail("加工品の個体台帳が重複しています");
  const x=p.x??GANTRY_STATIONS[station].x,z=p.z??GANTRY_STATIONS[station].z;
  if(!h.moveHead(x,z))fail("搬送範囲外です");
  if(station==="floor")f.remove(id);
  else if(station==="service"){h.serviceStock=null;h.serviceGeometry=null;}
  else if(station==="shelf"){if(!ledger.inventory.remove(id))fail("棚から取り出せません");}
  else ledger.gantry.take(station,id);
  h.cargo=item;h.cargoGeometry=geometry;h.y=SAFE_HEAD_Y;h.setOrientation(item.orientation);
 });
}
export function placeCargo(model,ledger,station){
 return cargoAction(model,ledger,(h,f)=>{
  const item=h.cargo,geometry=h.cargoGeometry;if(!item)fail("先に加工品を把持してください");
  const dest=GANTRY_STATIONS[station];if(!dest||station==="vehicle")fail("搬送先を選択");
  if(h.y<SAFE_HEAD_Y-.001)fail("先に安全搬送高さまで上昇してください");
  if(Math.hypot(h.x-dest.x,h.z-dest.z)>.25)fail("搬送先の上へ移動してください");
  const q=checkedOrientation(h.orientation),yaw=uprightGantryYaw(q);
  if(station==="floor"){
   // Floor groups support only upright yaw. Bake an exact lattice flip when needed.
   const stock=yaw===null?stockForGantryPose(item.stock,q):item.stock;
   const id=f.import({...item,stock});if(yaw!==null&&Math.abs(yaw)>1e-8)f.move(id,0,0,0,yaw);
  }else if(station==="service"){
   if(h.serviceStock)fail("整備台の受渡しスペースが使用中です");
   const [w,,d]=gantryExtents(geometry,q);if(w>.22||d>.12)fail("受渡しスペースに収まる姿勢へ変更してください");
   h.serviceStock={...item,orientation:q};h.serviceGeometry=geometry;
  }else if(station==="shelf"){
   if(ledger.inventory.items.length>=15)fail("実物棚の15枠が満杯です");
   ledger.inventory.add(stockForGantryPose(item.stock,q),item.name);
  }else if(station==="machine")ledger.gantry.put(station,{...item,stock:stockForGantryPose(item.stock,q),orientation:undefined});
  else ledger.gantry.put(station,{...item,orientation:q});
  h.cargo=null;h.cargoGeometry=null;h.y=SAFE_HEAD_Y;h.setOrientation();
 });
}

