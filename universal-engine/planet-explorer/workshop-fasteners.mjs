import {stockGrid} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {decodeStock} from "./workshop-parts.mjs?v=20261205-fasteners";
import {boreFeature} from "./workshop-joints.mjs?v=20261222-walk-clearance";
import {packCadMesh} from "./cad-mesh-geometry.mjs";
import {threadSpec,threadFitsStock} from "./workshop-threads.mjs?v=20261205-fasteners";
export function fastenerPlan(base,plate,diameter,length,style="bolt"){
 const spec=threadSpec(diameter);
 if(!spec||!["bolt","screw"].includes(style)||!Number.isFinite(length)||length<=0||length>300)throw Error("ねじ規格・首下長さを確認");
 if(!base?.workpiece||base.workpiece.kind!=="mill"||plate?.workpiece?.kind!=="mill"||base.shaftUpright||plate.shaftUpright)throw Error("縦向きのフライス工作品を2個選択");
 const t=base.workpiece.threadedHole,g=stockGrid(base.workpiece.mode),state=decodeStock(base.workpiece,g,"mill");
 if(!t||t.name!==spec.name||!threadFitsStock(t,g,state.columns))throw Error("基準部品の中心タップ穴と呼び径・ピッチが一致しません");
 // Restrict to unstepped, top-entry centered thread; through plate must have clearance.
 let lo=Infinity,hi=-Infinity;for(const row of state.columns)if(row.length){lo=Math.min(lo,g.edge(row[0]));hi=Math.max(hi,g.edge(row.at(-1)));}
 if(Math.abs(hi-t.top)>1e-8||Math.abs((hi-lo)-base.height*1000)>1e-5)throw Error("上面からの中心タップ穴を選択");
 const hole=boreFeature(plate.workpiece),thickness=plate.height*1000,engagement=length-thickness,headDiameter=diameter*(style==="bolt"?1.7:1.8),headHeight=diameter*.65;
 if(Math.abs(hole.length-thickness)>1e-5||hole.diameter<=diameter||hole.diameter>=headDiameter*Math.cos(Math.PI/(style==="bolt"?6:24)))throw Error("通し穴径がねじ軸より大きく、頭部より小さい必要があります");
 if(engagement<spec.pitch-1e-8||engagement>t.depth+1e-8)throw Error("首下長さは "+(thickness+spec.pitch).toFixed(3)+" ～ "+(thickness+t.depth).toFixed(3)+" mm");
 const faces=[],n=style==="bolt"?6:24,shaftN=24;
 const ring=(r,z,count)=>Array.from({length:count},(_,i)=>[r*Math.cos(2*Math.PI*i/count),r*Math.sin(2*Math.PI*i/count),z]);
 const side=(a,b)=>{for(let i=0;i<a.length;i++){const j=(i+1)%a.length;faces.push({vertices:[a[i],a[j],b[j],b[i]]});}};
 const cap=(a,z,reverse)=>{for(let i=0;i<a.length;i++){const q=[[0,0,z],a[i],a[(i+1)%a.length]];faces.push({vertices:reverse?q.reverse():q});}};
 const shaft0=ring(diameter/2,0,shaftN),shaft1=ring(diameter/2,length,shaftN),head0=ring(headDiameter/2,length,n),head1=ring(headDiameter/2,length+headHeight,n);
 side(shaft0,shaft1);cap(shaft0,0,true);side(head0,head1);cap(head1,length+headHeight,false);
 // Head underside annulus, split to matching shaft/head sectors.
 const inner=ring(diameter/2,length,shaftN);for(let i=0;i<shaftN;i++){const j=(i+1)%shaftN,k=Math.floor(i*n/shaftN),l=Math.floor(j*n/shaftN);const outer=head0[k],next=head0[l];faces.push({vertices:[inner[i],outer,inner[j]]});if(k!==l)faces.push({vertices:[inner[j],outer,next]});}
 const mesh=packCadMesh(faces.map(f=>f.vertices.length===3?{vertices:[...f.vertices,f.vertices[2]]}:f)),next={...plate,x:base.x,z:base.z,y:base.y+base.height};
 const bolt={shape:"cube",cadMesh:mesh.mesh,width:mesh.width,height:mesh.height,depth:mesh.depth,x:base.x,z:base.z,y:next.y+plate.height-length/1000,rotation:0,fastener:{style,name:spec.name,diameter,pitch:spec.pitch,length}};
 return {plate:next,bolt,engagement,thread:t,hole,shaft:{diameter,length},fit:{clearance:hole.diameter-diameter,radial:(hole.diameter-diameter)/2},headHeight};
}
