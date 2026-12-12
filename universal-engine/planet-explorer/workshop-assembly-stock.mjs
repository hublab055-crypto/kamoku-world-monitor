import {newWorkpieceId} from "./workshop-parts.mjs?v=20261206-identity";
import {ShipModelingBench,ASSEMBLY_BENCH} from "./ship-modeling-bench.mjs?v=20261212-assembly-board";
const clone=v=>JSON.parse(JSON.stringify(v));
export function assemblyStock(bench){
 if(bench.grip||!bench.parts.length)throw Error("組立台の部品を配置し、グリップを離してください");
 const snapshot=bench.snapshot(),checked=new ShipModelingBench(snapshot,ASSEMBLY_BENCH);
 if(checked.parts.length!==snapshot.parts.length||checked.joints.length!==snapshot.joints.length)throw Error("保存できない拘束があります");
 const initialVolume=Math.max(1,snapshot.parts.reduce((n,p)=>n+(p.workpiece?.initialVolume??p.width*p.height*p.depth*1e9),0));
 return {version:1,individualId:bench.assemblyIndividualId||newWorkpieceId(),kind:"assembly",initialVolume,snapshot};
}
export function changeAssembly(bench,inventory,action,idOrName,persist){
 const before=bench.snapshot(),sel=bench.selected,next=bench.next,items=inventory.items.slice();
 try{
  if(bench.grip)throw Error("グリップを離してください");
  if(action==="store"){const stock=assemblyStock(bench);inventory.add(stock,idOrName||"組立製品");bench.parts=[];bench.joints=[];bench.assemblyIndividualId=null;bench.selected=null;bench.next=1;}
  else if(action==="restore"){
   if(bench.parts.length)throw Error("組立台を空にしてください");
   const item=inventory.items.find(i=>i.id===idOrName&&i.stock?.kind==="assembly");if(!item)throw Error("組立製品を選択");
   const snap=item.stock.snapshot;if(!snap?.parts?.length||!Array.isArray(snap.joints))throw Error("組立データ不正");
   const checked=new ShipModelingBench(clone(snap),ASSEMBLY_BENCH);
   if(checked.parts.length!==snap.parts.length||checked.joints.length!==snap.joints.length)throw Error("組立データ不正");
   bench.parts=checked.parts;bench.joints=checked.joints;bench.assemblyIndividualId=item.stock.individualId||item.id;bench.next=checked.next;bench.selected=null;inventory.remove(item.id);
  }else throw Error("操作不正");
  persist();return {ok:true,message:action==="store"?"組立製品を一括収納しました":"組立製品を再配置しました"};
 }catch(e){bench.parts=before.parts;bench.joints=before.joints;bench.assemblyIndividualId=before.individualId??null;bench.selected=sel;bench.next=next;inventory.items.splice(0,inventory.items.length,...items);return {ok:false,message:e.message};}
}
