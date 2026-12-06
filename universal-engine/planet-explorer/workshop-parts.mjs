// Workshop workpieces retain the machining state, not only display triangles.
// Run rows are interned and run-length encoded by column index for compact saves.
const MAX_PARTS=64,MAX_BYTES=1800000;
const copy=v=>JSON.parse(JSON.stringify(v));
export const newWorkpieceId=()=>globalThis.crypto?.randomUUID?.()??(Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)+"-"+Math.random().toString(36).slice(2));
export function encodeStock(m){
 if(!m.count())throw Error("ワークがありません");
 const data={version:1,individualId:m.individualId??(m.individualId=newWorkpieceId()),kind:m.kind,mode:m.stockMode,initialVolume:m.initialVolume,...(m.threadedHole?{threadedHole:{...m.threadedHole}}:{})};
 if(m.precision){data.precision=m.kind==="lathe"?{segments:copy(m.precision.segments)}:{top:Array.from(m.precision.top)};return data;}
 const dict=[],map=new Map(),runs=[];for(const row of m.columns){const key=row.join(",");let id=map.get(key);if(id===undefined){id=dict.length;map.set(key,id);dict.push([...row]);}if(runs.length&&runs.at(-2)===id)runs[runs.length-1]++;else runs.push(id,1);}
 return {...data,dict,runs};
}
export function decodeStock(data,grid,kind){
 if(!data||data.version!==1||!["lathe","mill"].includes(data.kind)||data.mode!==grid.mode||!Number.isFinite(data.initialVolume)||data.initialVolume<=0)throw Error("ワークデータ不正");
 if(grid.analytic){
  if(data.kind!==kind)throw Error("1μm解析ワークの異種機械への移載は未対応");
  const p=data.precision;if(kind==="lathe"){const a=p?.segments;if(!Array.isArray(a)||!a.length||a.length>10000||a[0]?.a!==-60000||a.at(-1)?.b!==60000||a.some((s,i)=>![s.a,s.b,s.d].every(Number.isInteger)||s.a>=s.b||s.d<0||s.d>120000||i&&a[i-1].b!==s.a))throw Error("旋削データ不正");return {segments:copy(a)};}
  if(!Array.isArray(p?.top)||p.top.length!==240*240||p.top.some(v=>!Number.isInteger(v)||v< -60000||v>60000))throw Error("フライスデータ不正");return {top:Int32Array.from(p.top)};
 }
 const n=grid.n,d=data.dict,r=data.runs;if(!Array.isArray(d)||!Array.isArray(r)||r.length%2||d.length>n*n||r.length>2*n*n)throw Error("格子データ不正");
 if(d.some(row=>!Array.isArray(row)||row.length%2||row.length>n*2||row.some((v,i)=>!Number.isInteger(v)||v<0||v>n||i&&v<=row[i-1])))throw Error("格子区間不正");
 const columns=[];for(let i=0;i<r.length;i+=2){const [id,count]=r.slice(i,i+2);if(!Number.isInteger(id)||!d[id]||!Number.isInteger(count)||count<1||columns.length+count>n*n)throw Error("格子列不正");const row=[...d[id]];for(let j=0;j<count;j++)columns.push(row);}
 if(columns.length!==n*n)throw Error("格子列数不正");return {columns};
}
export class WorkshopParts{
 constructor(saved=[]){const seen=new Set();this.items=Array.isArray(saved)?saved.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string"&&x.stock?.version===1).map(x=>({...x,id:x.stock.individualId||x.id,stock:{...x.stock,individualId:x.stock.individualId||x.id}})).filter(x=>!seen.has(x.id)&&seen.add(x.id)).slice(0,MAX_PARTS):[];}
 add(stock,name){if(this.items.length>=MAX_PARTS)throw Error("工作品収納上限64個");const id=stock.individualId||newWorkpieceId();if(this.items.some(x=>x.id===id))throw Error("同じ個体は既に収納されています");const item={id,name:String(name||"加工品").slice(0,40),stock:{...stock,individualId:id}};if(JSON.stringify([...this.items,item]).length>MAX_BYTES)throw Error("工作品収納容量上限");this.items.push(item);return item;}
 remove(id){const i=this.items.findIndex(x=>x.id===id);return i<0?null:this.items.splice(i,1)[0];}
}
export function faceMate(a,b,axis="x",gapMM=0){
 if(!a||!b||a===b||!["x","y","z"].includes(axis)||!Number.isFinite(gapMM)||gapMM<0)throw Error("部品と間隔を指定");
 const width=axis==="x"?"width":axis==="z"?"depth":"height",gap=gapMM/1000;
 // Assembly preview uses oriented bounding faces, not B-rep topology.
 if(Math.abs(a.rotation)>1e-9||Math.abs(b.rotation)>1e-9)throw Error("面合わせは回転0°の部品に対応");
 return {...b,x:a.x,y:a.y,z:a.z,[axis]:axis==="y"?a.y+a.height+gap:a[axis]+(a[width]+b[width])/2+gap};
}
