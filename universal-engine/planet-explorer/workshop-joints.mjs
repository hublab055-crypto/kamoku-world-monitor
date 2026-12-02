import {stockGrid} from "./manual-machining.mjs?v=20261202-transfer";
import {decodeStock} from "./workshop-parts.mjs?v=20261202-transfer";
import {packCadMesh} from "./cad-mesh-geometry.mjs";
const round=v=>Math.round(v*1000)/1000;
const maxAbs=(a,b)=>Math.max(Math.abs(a),Math.abs(b));
const near=v=>Math.abs(v)<1e-8;
// Conservative envelope for a vertical through bore. Any material along
// its axial path restricts the guaranteed cylinder, including voxel corners.
export function boreFeature(stock){
 if(!stock||stock.mode==="micron")throw Error("中心貫通穴のボクセル加工品を選択してください");
 const g=stockGrid(stock.mode),{columns}=decodeStock(stock,g,stock.kind),n=g.n;
 let radius=Infinity,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,lo=Infinity,hi=-Infinity;
 const sides=[false,false,false,false];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const row=columns[g.idx(x,y)];if(!row.length)continue;
 const a=g.edge(x),b=g.edge(x+1),c=g.edge(y),d=g.edge(y+1);
 minX=Math.min(minX,a);maxX=Math.max(maxX,b);minY=Math.min(minY,c);maxY=Math.max(maxY,d);lo=Math.min(lo,g.edge(row[0]));hi=Math.max(hi,g.edge(row.at(-1)));
 const dx=Math.max(0,a,-b),dy=Math.max(0,c,-d);radius=Math.min(radius,Math.hypot(dx,dy));
 if(c<=0&&d>=0){if(b<=0)sides[0]=true;if(a>=0)sides[1]=true;}
 if(a<=0&&b>=0){if(d<=0)sides[2]=true;if(c>=0)sides[3]=true;}
 }
 if(!sides.every(Boolean)||!Number.isFinite(radius)||radius<=0||!near(minX+maxX)||!near(minY+maxY)||hi<=lo)throw Error("中心の貫通穴を確認できません（止まり穴・偏心穴は未対応）");
 return {diameter:Math.floor(radius*2000+1e-8)/1000,length:hi-lo,resolution:g.local?.5:g.pitch,kind:"through-bore"};
}
export function shaftFeature(p){
 if(!p)throw Error("軸部品を選択");
 if(!p.workpiece&&p.shape==="cylinder"&&!p.cadMesh){if(!near(p.width-p.depth))throw Error("真円の円柱を選択");return {diameter:p.width*1000,length:p.height*1000,resolution:null,kind:"cylinder"};}
 const stock=p.workpiece;if(stock?.kind!=="lathe")throw Error("旋削ワークまたは円柱を選択");
 const g=stockGrid(stock.mode),state=decodeStock(stock,g,"lathe");
 if(g.analytic){const a=state.segments.filter(s=>s.d>0);if(!a.length||a.some((s,i)=>i&&a[i-1].b!==s.a))throw Error("連続した軸を選択");return {diameter:Math.max(...a.map(s=>s.d))/1000,length:(a.at(-1).b-a[0].a)/1000,resolution:.001,kind:"shaft"};}
 let radius=0,lo=Infinity,hi=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;const occupied=new Set();
 for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++){const row=state.columns[g.idx(x,y)];if(!row.length)continue;occupied.add(x);lo=Math.min(lo,g.edge(x));hi=Math.max(hi,g.edge(x+1));minY=Math.min(minY,g.edge(y));maxY=Math.max(maxY,g.edge(y+1));minZ=Math.min(minZ,g.edge(row[0]));maxZ=Math.max(maxZ,g.edge(row.at(-1)));radius=Math.max(radius,Math.hypot(maxAbs(g.edge(y),g.edge(y+1)),maxAbs(g.edge(row[0]),g.edge(row.at(-1)))));}
 if(!radius||!near(minY+maxY)||!near(minZ+maxZ)||occupied.size!==g.high(hi)-g.low(lo))throw Error("連続した中心軸形状を確認できません");
 return {diameter:Math.ceil(radius*2000-1e-8)/1000,length:hi-lo,resolution:g.local?.5:g.pitch,kind:"shaft"};
}
export function fitResult(hole,shaft){const clearance=round(hole.diameter-shaft.diameter);return {clearance,status:clearance>0?"すきま":clearance===0?"一致（余裕なし）":"挿入不可（包絡干渉）",radial:clearance/2};}
// Rotate CAD X axis onto CAD Z; game Z-up conversion makes it vertical.
// The original exact machining state remains untouched.
export function uprightShaft(machine){const faces=machine.faces().map(f=>({vertices:f.vertices.map(([x,y,z])=>[-z,y,x])}));const q=packCadMesh(faces);return {cadMesh:q.mesh,width:q.width,height:q.height,depth:q.depth,shaftUpright:true};}
export function jointPose(j,a,b,value){
 if(![value,a.x,a.y,a.z,b.height].every(Number.isFinite))throw Error("拘束値不正");
 if(j.type==="gear"){return [{...a,rotation:j.a0+value},{...b,rotation:j.b0-value*j.teethA/j.teethB}];}
 if(j.type==="bolt"||j.type==="revolute"||j.type==="slider"){
  const depth=j.type==="slider"?Math.max(0,Math.min(j.maxDepth,value)):j.depth;
  return [a,{...b,x:a.x,z:a.z,y:a.y+a.height-depth/1000,rotation:j.type==="revolute"?j.b0+value:j.b0}];
 }
 throw Error("拘束種別不正");
}
export function gearPair(a,b,teethA,teethB,module){
 if(![teethA,teethB].every(v=>Number.isInteger(v)&&v>=6&&v<=500)||!Number.isFinite(module)||module<=0||module>100)throw Error("歯数とモジュールを確認");
 const distance=module*(teethA+teethB)/2000;
 return {distance,ratio:teethA/teethB,b:{...b,x:a.x+distance,z:a.z,y:a.y}};
}
