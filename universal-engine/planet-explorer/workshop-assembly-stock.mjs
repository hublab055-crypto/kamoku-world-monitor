import {newWorkpieceId} from "./workshop-parts.mjs?v=20261206-identity";
import {ShipModelingBench,ASSEMBLY_BENCH,validBenchPart} from "./ship-modeling-bench.mjs?v=20261213-warehouse";
const clone=v=>JSON.parse(JSON.stringify(v));
export function assemblyStock(bench){
 if(bench.grip||!bench.parts.length)throw Error("組立台の部品を配置し、グリップを離してください");
 const snapshot=bench.snapshot(),checked=new ShipModelingBench(snapshot,bench.station??ASSEMBLY_BENCH);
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
  const group=bench.boltedGroup(id),ids=new Set(group.map(p=>p.id));if(!group.length)throw Error("部品を選択");
  if(group.length===1){
   const p=group[0];if(!p.workpiece)throw Error("収納可能な加工品を選択してください");
   inventory.add(p.workpiece,name||p.displayName||"加工品");
  }else{
   const snap={version:1,parts:clone(group),joints:clone(bench.joints.filter(j=>j.fastenerId&&ids.has(j.a)&&ids.has(j.b))),...((group.find(p=>p.assemblyGroupId)?.assemblyGroupId||(group.length===bench.parts.length?bench.assemblyIndividualId:null))?{individualId:group.find(p=>p.assemblyGroupId)?.assemblyGroupId||bench.assemblyIndividualId}:{})};
   const centered=physicalAssemblyPreview({snapshot:snap});if(!centered.fitsShelf)throw Error("棚に入らないため倉庫へ移動してください");snap.parts=centered.assemblyParts;const checked=new ShipModelingBench(snap,ASSEMBLY_BENCH);if(checked.joints.length!==snap.joints.length)throw Error("締結状態を確認");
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
 const factor=1,fitsShelf=width<=.24&&depth<=.60&&height<=.37;
 return {width,depth,height,factor,fitsShelf,assemblyParts:parts.map(p=>({...p,x:p.x-(minX+maxX)/2,z:p.z-(minZ+maxZ)/2,y:p.y-minY}))};
}

// Translate a physical group without scaling. Reject a full bay without changing custody.
export function physicalGroupPlan(target,parts,joints,point){
 if(!parts.length||target.parts.length+parts.length>48||target.joints.length+joints.length>24)throw Error("移動先の部品上限");
 const bounds=physicalAssemblyPreview({snapshot:{parts}}),s=target.station;
 const ex=p=>{const c=Math.abs(Math.cos(p.rotation)),t=Math.abs(Math.sin(p.rotation));return [(c*p.width+t*p.depth)/2,(t*p.width+c*p.depth)/2];};
 const offsets=point?[[point.x-s.x,point.z-s.z]]:[[0,0],...Array.from({length:13},(_,i)=>-s.depth/2+.15+i*(s.depth-.3)/12).flatMap(z=>[0,-s.width/4,s.width/4].map(x=>[x,z]))];
 const map=new Map(parts.map((p,i)=>[p.id,target.next+i]));
 const edges=joints.map(j=>({...clone(j),id:map.get(j.b),a:map.get(j.a),b:map.get(j.b),...(j.fastenerId?{fastenerId:map.get(j.fastenerId)}:{})}));
 if(edges.some(j=>!j.a||!j.b||!j.fastenerId))throw Error("物理締結データ不正");
 if(parts.some(p=>p.workpiece?.individualId&&target.parts.some(q=>q.workpiece?.individualId===p.workpiece.individualId)))throw Error("同一工作品は移動先に存在します");
 for(const [x,z] of offsets){
  const poses=bounds.assemblyParts.map(p=>({...clone(p),x:p.x+x,z:p.z+z,id:map.get(p.id)}));
  if(!poses.every(p=>validBenchPart(p,s)))continue;
  if(poses.some(p=>target.parts.some(q=>{const [a,b]=ex(p),[c,d]=ex(q);return Math.abs(p.x-q.x)<a+c+.005&&Math.abs(p.z-q.z)<b+d+.005&&p.y<q.y+q.height&&q.y<p.y+p.height;})))continue;
  if([...target.parts,...poses].reduce((n,p)=>n+(p.cadMesh?.length||0),0)>800000)throw Error("移動先のCAD容量上限");
  return {parts:poses,joints:edges,next:target.next+poses.length,selected:poses[0].id};
 }
 throw Error("原寸のまま置ける空きがありません");
}
export function transferPhysical(source,target,id,persist){
 if(source===target||source.grip||target.grip)return {ok:false,message:"移動先とグリップを確認"};
 const save=b=>({parts:b.parts,joints:b.joints,next:b.next,selected:b.selected,assemblyIndividualId:b.assemblyIndividualId});
 const a=save(source),b=save(target);
 try{
  const group=source.boltedGroup(id),ids=new Set(group.map(p=>p.id)),edges=source.joints.filter(j=>j.fastenerId&&ids.has(j.a)&&ids.has(j.b));
  const plan=physicalGroupPlan(target,group,edges);
  const groupId=group.length>1?(group.find(p=>p.assemblyGroupId)?.assemblyGroupId||(group.length===source.parts.length?source.assemblyIndividualId:null)||newWorkpieceId()):null;
  if(groupId)for(const p of plan.parts)p.assemblyGroupId=groupId;
  target.parts=[...target.parts,...plan.parts];target.joints=[...target.joints,...plan.joints];target.next=plan.next;target.selected=plan.selected;
  source.parts=source.parts.filter(p=>!ids.has(p.id));source.joints=source.joints.filter(j=>![j.a,j.b,j.fastenerId].some(k=>ids.has(k)));source.selected=null;if(group.length>1||!source.parts.length)source.assemblyIndividualId=null;
  persist();return {ok:true,message:"原寸のまま移動しました"};
 }catch(e){Object.assign(source,a);Object.assign(target,b);return {ok:false,message:e.message};}
}
export function placePhysicalStock(target,inventory,id,persist,point){
 const item=inventory.items.find(i=>i.id===id&&i.stock?.kind==="assembly");if(!item)return {ok:false,message:"組立製品を選択"};
 const before={parts:target.parts,joints:target.joints,next:target.next,selected:target.selected},items=inventory.items.slice();
 try{
  if(target.grip)throw Error("グリップを離してください");
  const snap=item.stock.snapshot,checked=new ShipModelingBench(snap,ASSEMBLY_BENCH);
  if(checked.parts.length!==snap.parts.length||checked.joints.length!==snap.joints.length||checked.boltedGroup(checked.parts[0]?.id).length!==checked.parts.length)throw Error("実ボルトで締結された製品を選択");
  const plan=physicalGroupPlan(target,checked.parts,checked.joints,point);
  for(const p of plan.parts)p.assemblyGroupId=item.id;
  target.parts=[...target.parts,...plan.parts];target.joints=[...target.joints,...plan.joints];target.next=plan.next;target.selected=plan.selected;inventory.remove(id);
  persist();return {ok:true,message:"原寸で取り出しました"};
 }catch(e){Object.assign(target,before);inventory.items.splice(0,inventory.items.length,...items);return {ok:false,message:e.message};}
}
