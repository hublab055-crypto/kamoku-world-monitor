import {ManualMachine} from "./manual-machining.mjs?v=20261222-walk-clearance";
export function platePreview(stock){
 if(!stock||!["lathe","mill"].includes(stock.kind)||!stock.individualId)throw Error("個体ID付きの加工品を選択");
 const machine=new ManualMachine(stock.kind,stock.mode);machine.clearStock();const r=machine.mountStock(stock);if(!r.ok)throw Error(r.message);
 const p=machine.previewPart();if(![p.width,p.height,p.depth].every(n=>Number.isFinite(n)&&n>=.001&&n<=.12)||p.height>.04)throw Error("取付プレートは120×120mm以下、厚さ40mm以下");
 return {cadMesh:p.cadMesh,w:p.width,h:p.height,d:p.depth};
}
// One ledger write commits ownership and vehicle state together.
export function exchangeBuggyPlate(model,ledger,id,preview=platePreview){
 if(model.removalMotion||model.drive||model.position!=="service"||!model.parts.mountPlate?.detached)return {ok:false,message:"取付プレートのボルトを外して分解してください"};
 const previous=model.customPlate,previousPreview=model.plateMesh,items=ledger.inventory.items.slice();
 try{
  const item=id?ledger.inventory.items.find(i=>i.id===id):null;
  if(id&&!item)throw Error("収納棚から加工品を選択");
  if(!item&&!previous)throw Error("返却できる加工品がありません");
  const mesh=item?preview(item.stock):null;
  if(item)ledger.inventory.remove(item.id);
  if(previous)ledger.inventory.add(previous.stock,previous.name);
  model.customPlate=item?{name:item.name,stock:item.stock}:null;model.plateMesh=mesh;
  ledger.save(model.snapshot());
 }catch(e){model.customPlate=previous;model.plateMesh=previousPreview;ledger.inventory.items.splice(0,ledger.inventory.items.length,...items);return {ok:false,message:e.message};}
 ledger.refresh?.();return {ok:true,message:id?"加工品を車両に移載しました":"加工品を収納棚へ返却しました"};
}

export const DRIVE_PART_SLOTS=Object.freeze({
 driveSprocket:{name:"駆動スプロケット",kind:"mill",radial:[.02,.075],axial:[.003,.025]},
 drivenSprocket:{name:"従動スプロケット",kind:"mill",radial:[.04,.12],axial:[.003,.03]},
 shaftCoupling:{name:"軸継手",kind:"lathe",radial:[.015,.065],axial:[.005,.10]}
});
export function drivePartPreview(slot,stock){
 const rule=DRIVE_PART_SLOTS[slot];if(!rule||stock?.kind!==rule.kind||!stock.individualId)throw Error("指定加工機の個体ID付き加工品を選択してください");
 const machine=new ManualMachine(stock.kind,stock.mode);machine.clearStock();const r=machine.mountStock(stock);if(!r.ok)throw Error(r.message);
 const p=machine.previewPart();
 const axial=rule.kind==="lathe"?p.width:p.height,diameters=rule.kind==="lathe"?[p.height,p.depth]:[p.width,p.depth];
 const fits=(v,range)=>Number.isFinite(v)&&v>=range[0]-1e-8&&v<=range[1]+1e-8;
 if(!fits(axial,rule.axial)||diameters.some(v=>!fits(v,rule.radial))||Math.abs(diameters[0]-diameters[1])>.002)throw Error("外形寸法が取付範囲外です（径・厚さ・外形の縦横差2mm以内）");
 return {cadMesh:p.cadMesh,w:p.width,h:p.height,d:p.depth,cadAxis:rule.kind==="lathe"?"x":"y"};
}
// Teeth, bore and keyway are not certified by a bounding-box check.
export function exchangeBuggyDrivePart(model,ledger,slot,id,preview=drivePartPreview){
 const rule=DRIVE_PART_SLOTS[slot];
 if(!rule||model.removalMotion||model.drive||model.position!=="service"||!model.parts[slot]?.detached)return {ok:false,message:"対象部品のボルトを外して分解してください"};
 const previous=model.customDriveParts[slot],previousMesh=model.drivePartMeshes[slot],items=ledger.inventory.items.slice();
 try{
  const item=id?ledger.inventory.items.find(i=>i.id===id):null;
  if(id&&!item)throw Error("収納棚から加工品を選択");
  if(!item&&!previous)throw Error("返却できる加工品がありません");
  const mesh=item?preview(slot,item.stock):null;
  if(item)ledger.inventory.remove(item.id);
  if(previous)ledger.inventory.add(previous.stock,previous.name);
  if(item){model.customDriveParts[slot]={name:item.name,stock:item.stock};model.drivePartMeshes[slot]=mesh;}
  else{delete model.customDriveParts[slot];delete model.drivePartMeshes[slot];}
  ledger.save(model.snapshot());
 }catch(e){if(previous)model.customDriveParts[slot]=previous;else delete model.customDriveParts[slot];if(previousMesh)model.drivePartMeshes[slot]=previousMesh;else delete model.drivePartMeshes[slot];ledger.inventory.items.splice(0,ledger.inventory.items.length,...items);return {ok:false,message:e.message};}
 ledger.refresh?.();return {ok:true,message:id?rule.name+"へ加工品を移載しました":rule.name+"を収納棚へ返却しました"};
}
