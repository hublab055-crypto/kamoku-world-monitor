import {PITCH,N,SIZE} from "./manual-machining.mjs?v=20261201-micron";
const cell=(v,pitch,size)=>Math.floor((v+size/2)/pitch),edge=(i,pitch,size)=>Math.round((i*pitch-size/2)*1e9)/1e9;
export const GAUGES=["caliper","micrometer","indicator"];
export const MODES={caliper:["outside","inside","depth"],micrometer:["outside"],indicator:["surface"]};
export const GAUGE_RACK=[{kind:"caliper",offset:-.24},{kind:"micrometer",offset:0},{kind:"indicator",offset:.24}];
// Intersections of a measurement line with actual remaining stock, not the mesh bounds.
export function materialRuns(machine,axis,point){
 if(![0,1,2].includes(axis)||!point?.every(Number.isFinite)||machine.precision)return [];
 const grid=machine.grid,n=grid?.n??N,pitch=machine.resolution??PITCH,size=machine.stockSize??SIZE,p=point.map(v=>grid?grid.cell(v):cell(v,pitch,size)),other=[0,1,2].filter(i=>i!==axis);
 if(other.some(i=>!Number.isInteger(p[i])||p[i]<0||p[i]>=n))return [];
 if(axis===2)return [...machine.columns[p[0]+n*p[1]]];
 const result=[];let inside=false;
 for(let i=0;i<=n;i++){
  p[axis]=i;let solid=false;
  if(i<n){const r=machine.columns[p[0]+n*p[1]];solid=r.some((v,j)=>j%2===0&&p[2]>=v&&p[2]<r[j+1]);}
  if(solid!==inside){result.push(i);inside=solid;}
 }
 return result;
}
export function measureStock(machine,{kind="caliper",mode="outside",axis=2,point=[0,0,0],reference=machine.stockSize/2,zero=null}={}){
 if(machine.empty)return {ok:false,message:"ワークがありません"};
 if(machine.running)return {ok:false,message:"主軸を停止してください"};
 if(!MODES[kind]?.includes(mode)||![0,1,2].includes(axis)||!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return {ok:false,message:"測定設定を確認"};
 const pitch=machine.resolution??PITCH,size=machine.stockSize??SIZE,toEdge=i=>machine.precision?i:(machine.grid?.edge(i)??edge(i,pitch,size));const runs=machine.precision?machine.precision.line(axis,point):materialRuns(machine,axis,point);
 if(!runs.length)return {ok:false,message:"測定線上に材料がありません"};
 let a=toEdge(runs[0]),b=toEdge(runs.at(-1)),value=b-a;
 if(mode==="inside"){const q=point[axis];let found=false;for(let i=1;i+1<runs.length;i+=2){const lo=toEdge(runs[i]),hi=toEdge(runs[i+1]);if(q>=lo&&q<=hi){a=lo;b=hi;value=b-a;found=true;break;}}if(!found)return {ok:false,message:"測定位置に両側がある穴・溝がありません"};}
 if(mode==="depth"){if(!Number.isFinite(reference)||reference<b)return {ok:false,message:"基準面を上面以上に設定してください"};a=b;b=reference;value=b-a;}
 if(mode==="surface"){a=b;value=b;if(zero!==null&&!Number.isFinite(zero))return {ok:false,message:"ゼロ点不正"};if(zero!==null)value=b-zero;}
 const contacts=[a,b].map(v=>point.map((p,i)=>i===axis?v:p));
 return {ok:true,value,surface:toEdge(runs.at(-1)),contacts,resolution:machine.precision?(machine.kind==="mill"&&axis!==2?.5:.001):(machine.grid?.rangePitch(a,b)??pitch),zero};
}
export function rackPoint(station,kind){const item=GAUGE_RACK.find(q=>q.kind===kind);return item?{x:station.x+.36,y:1.22,z:station.z+.49+item.offset*.5}:null;}
export function stockLocal(kind,pose,point,phase=0){const x=(point.x-pose.stock[0])*1000,y=(point.y-pose.stock[1])*1000,z=(point.z-pose.stock[2])*1000;if(kind==="lathe"){const c=Math.cos(phase),s=Math.sin(phase);return [z,x*c+y*s,-x*s+y*c];}return [x,-z,y];}
