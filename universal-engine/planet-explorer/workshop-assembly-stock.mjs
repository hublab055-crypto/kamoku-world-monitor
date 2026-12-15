import {newWorkpieceId} from "./workshop-parts.mjs?v=20261206-identity";
import {ShipModelingBench,ASSEMBLY_BENCH} from "./ship-modeling-bench.mjs?v=20261215-machined-pivots";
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

// The physical shelf accepts a single workpiece or one actually bolted group.
// The legacy assembly-document API remains available for mechanism tests.
export function storePhysical(bench,inventory,id,name,persist){
 const before=bench.snapshot(),sel=bench.selected,next=bench.next,items=inventory.items.slice();
 try{
  if(bench.grip)throw Error("グリップを離してください");
  if(bench.joints.some(j=>(j.chain||j.type==="loop"||j.type==="loop-member")&&(j.a===id||j.b===id)))throw Error("連鎖機構は一括保存、または拘束解除してください");
  const group=bench.boltedGroup(id),ids=new Set(group.map(p=>p.id));if(!group.length)throw Error("部品を選択");
  if(group.length===1){
   const p=group[0];if(!p.workpiece)throw Error("収納可能な加工品を選択してください");
   inventory.add(p.workpiece,name||p.displayName||"加工品");
  }else{
   const snap={version:1,parts:clone(group),joints:clone(bench.joints.filter(j=>j.fastenerId&&ids.has(j.a)&&ids.has(j.b))),...(bench.assemblyIndividualId&&group.length===bench.parts.length?{individualId:bench.assemblyIndividualId}:{})};
   const checked=new ShipModelingBench(snap,ASSEMBLY_BENCH);if(checked.joints.length!==snap.joints.length)throw Error("締結状態を確認");
   const stock=assemblyStock(checked);inventory.add(stock,name||"組立製品");
  }
  bench.parts=bench.parts.filter(p=>!ids.has(p.id));bench.joints=bench.joints.filter(j=>![j.a,j.b,j.fastenerId].some(k=>ids.has(k)));
  if(group.length>1||!bench.parts.length)bench.assemblyIndividualId=null;bench.selected=null;
  persist();return {ok:true,message:group.length>1?"ボルト締結品を一体で収納しました":"工作品を収納しました"};
 }catch(e){bench.parts=before.parts;bench.joints=before.joints;bench.assemblyIndividualId=before.individualId??null;bench.selected=sel;bench.next=next;inventory.items.splice(0,inventory.items.length,...items);return {ok:false,message:e.message};}
}
export function physicalAssemblyPreview(stock){
 const parts=stock?.snapshot?.parts;if(!parts?.length)return null;
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const p of parts){const c=Math.abs(Math.cos(p.rotation)),s=Math.abs(Math.sin(p.rotation)),x=(c*p.width+s*p.depth)/2,z=(s*p.width+c*p.depth)/2;minX=Math.min(minX,p.x-x);maxX=Math.max(maxX,p.x+x);minZ=Math.min(minZ,p.z-z);maxZ=Math.max(maxZ,p.z+z);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y+p.height);}
 const width=maxX-minX,depth=maxZ-minZ,height=maxY-minY;
 const factor=Math.min(1,.24/width,.60/depth,.37/height);
 return {height:height*factor,factor,assemblyParts:parts.map(p=>({...p,x:p.x-(minX+maxX)/2,z:p.z-(minZ+maxZ)/2,y:p.y-minY}))};
}
