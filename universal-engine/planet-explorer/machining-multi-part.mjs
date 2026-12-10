import {newWorkpieceId} from "./workshop-parts.mjs?v=20261205-fasteners";
// Face-connected material, using compressed vertical runs instead of allocating a dense voxel grid.
const MAX_RUNS=2_000_000,MAX_COMPONENTS=256;
export function canHarvest(m){return !!m&&!m.empty&&!m.precision&&!m.running&&!m.clamped&&!m.waxBond&&!m.waxHotplate&&!m.inspectionGrip&&!m.cRunning&&!m.automation&&!m.pendingHolder&&m.count()>0;}
export function splitComponents(m){
 if(!canHarvest(m))throw Error("主軸停止・固定解除・格子素材を確認してください");
 const g=m.grid,n=g.n,cols=m.columns,N=n*n,offset=new Int32Array(N+1);
 for(let i=0;i<N;i++){offset[i+1]=offset[i]+cols[i].length/2;if(offset[i+1]>MAX_RUNS)throw Error("分離判定の区間数上限");}
 const total=offset[N],parent=new Int32Array(total),rank=new Uint8Array(total);
 for(let i=0;i<total;i++)parent[i]=i;
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const join=(i,j)=>{i=root(i);j=root(j);if(i===j)return;if(rank[i]<rank[j])[i,j]=[j,i];parent[j]=i;if(rank[i]===rank[j])rank[i]++;};
 const neighbors=(a,b)=>{const A=cols[a],B=cols[b];let i=0,j=0;while(i<A.length&&j<B.length){if(Math.max(A[i],B[j])<Math.min(A[i+1],B[j+1]))join(offset[a]+i/2,offset[b]+j/2);if(A[i+1]<B[j+1])i+=2;else j+=2;}};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=x+y*n;if(x)neighbors(i,i-1);if(y)neighbors(i,i-n);}
 const groups=new Map();
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=x+y*n,r=cols[i];for(let j=0;j<r.length;j+=2){
  const k=root(offset[i]+j/2);let c=groups.get(k);if(!c){if(groups.size>=MAX_COMPONENTS)throw Error("分離部品数が多すぎます（256個上限）");c={runs:[],count:0,volume:0,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};groups.set(k,c);}
  const a=r[j],b=r[j+1];c.runs.push(i,a,b);c.count+=b-a;c.volume+=g.width(x)*g.width(y)*(g.edge(b)-g.edge(a));
  const lo=[g.edge(x),g.edge(y),g.edge(a)],hi=[g.edge(x+1),g.edge(y+1),g.edge(b)];
  for(let axis=0;axis<3;axis++){c.min[axis]=Math.min(c.min[axis],lo[axis]);c.max[axis]=Math.max(c.max[axis],hi[axis]);}
 }}
 return Array.from(groups.values(),(c,i)=>({...c,index:i+1,size:c.max.map((v,j)=>v-c.min[j])}));
}
// Serialize sparse component directly to the existing stock format, preserving grid coordinates.
export function componentStock(m,c){
 const dict=[],ids=new Map(),runs=[];let prev=0;
 const emit=(row,count)=>{if(!count)return;const key=row.join(",");let id=ids.get(key);if(id===undefined){id=dict.length;dict.push(row);ids.set(key,id);}if(runs.length&&runs.at(-2)===id)runs[runs.length-1]+=count;else runs.push(id,count);};
 for(let i=0;i<c.runs.length;){const col=c.runs[i],row=[];emit([],col-prev);while(i<c.runs.length&&c.runs[i]===col){row.push(c.runs[i+1],c.runs[i+2]);i+=3;}emit(row,1);prev=col+1;}
 emit([],m.grid.n*m.grid.n-prev);
 return {version:1,individualId:newWorkpieceId(),kind:m.kind,mode:m.stockMode,initialVolume:c.volume,sourceIndividualId:m.individualId,dict,runs};
}
// One atomic inventory save; if it fails, the original material and inventory stay untouched.
export function harvestComponents(m,indices,inventory,persist,name,expectedRevision=m.revision,expectedId=m.individualId){
 if(!canHarvest(m)||m.revision!==expectedRevision||m.individualId!==expectedId)return {ok:false,message:"ワークの状態が変わりました。再検出してください"};
 const old=inventory.items.slice();try{
  const components=splitComponents(m);if(components.length<2)throw Error("まだ分離していません。切り残しを加工してください");
  const selected=new Set(indices);if(!selected.size||[...selected].some(i=>!Number.isInteger(i)||i<1||i>components.length))throw Error("取り出す部品を選択してください");
  const items=[],remaining=components.filter(c=>!selected.has(c.index)),columns=remaining.length?Array.from({length:m.grid.n*m.grid.n},()=>[]):null;
  let count=0,volume=0;
  for(const c of remaining){count+=c.count;volume+=c.volume;for(let i=0;i<c.runs.length;i+=3)columns[c.runs[i]].push(c.runs[i+1],c.runs[i+2]);}
  if(columns)for(const row of columns)if(row.length>2){const pairs=[];for(let i=0;i<row.length;i+=2)pairs.push([row[i],row[i+1]]);pairs.sort((a,b)=>a[0]-b[0]);row.splice(0,row.length,...pairs.flat());}
  const base=String(name||m.workpieceName||"加工品").slice(0,33);
  for(const c of components)if(selected.has(c.index))items.push(inventory.add(componentStock(m,c),base+"-"+String(c.index).padStart(2,"0")));
  persist();
  if(!remaining.length)m.clearStock();else{m.columns=columns;m.volumeCells=count;m.volumeMM=volume;m.threadedHole=null;m.workDatum=null;m.probeZResult=null;m.probeParallelResult=null;m.preview=null;m.gauge=null;m.cutEvent=null;m.revision++;}
  return {ok:true,items,remaining:remaining.length};
 }catch(e){inventory.items.splice(0,inventory.items.length,...old);return {ok:false,message:e.message};}
}
