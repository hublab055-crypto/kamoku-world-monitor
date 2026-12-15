import {ManualMachine} from "./manual-machining.mjs?v=20261215-hangar";
export function platePreview(stock){
 if(!stock||!["lathe","mill"].includes(stock.kind)||!stock.individualId)throw Error("個体ID付きの加工品を選択");
 const machine=new ManualMachine(stock.kind,stock.mode);machine.clearStock();const r=machine.mountStock(stock);if(!r.ok)throw Error(r.message);
 const p=machine.previewPart();if(![p.width,p.height,p.depth].every(n=>Number.isFinite(n)&&n>=.001&&n<=.12)||p.height>.04)throw Error("取付プレートは120×120mm以下、厚さ40mm以下");
 return {cadMesh:p.cadMesh,w:p.width,h:p.height,d:p.depth};
}
// One ledger write commits ownership and vehicle state together.
export function exchangeBuggyPlate(model,ledger,id,preview=platePreview){
 if(model.drive||model.position!=="service"||!model.parts.mountPlate?.detached)return {ok:false,message:"取付プレートのボルトを外して分解してください"};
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
