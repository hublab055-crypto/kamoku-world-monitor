import {compoundTablePoint} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {PITCH,N,SIZE} from "./manual-machining.mjs?v=20261222-walk-clearance";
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
export function stockLocal(kind,pose,point,phase=0){const x=(point.x-pose.stock[0])*1000,y=(point.y-pose.stock[1])*1000,z=(point.z-pose.stock[2])*1000;if(kind==="lathe")return compoundTablePoint([z,x,y],pose.stockSize??120,pose.bAngle??0,phase);return [x,-z,y];}

export function faceDistance(a,b){
 if(!a?.point?.every(Number.isFinite)||!b?.point?.every(Number.isFinite)||!a?.normal?.every(Number.isFinite)||!b?.normal?.every(Number.isFinite))return {ok:false,message:"面を2つ選択"};
 const na=Math.hypot(...a.normal),nb=Math.hypot(...b.normal);if(na<1e-9||nb<1e-9)return {ok:false,message:"面法線不正"};
 const dot=a.normal.reduce((v,n,i)=>v+n*b.normal[i],0)/(na*nb);
 if(Math.abs(dot)<.9999)return {ok:false,message:"平行な面を選択してください",angle:Math.acos(Math.min(1,Math.abs(dot)))*180/Math.PI};
 const value=Math.abs(a.normal.reduce((v,n,i)=>v+n*(b.point[i]-a.point[i]),0)/na);return {ok:true,value};
}
export function selectedDiameter(m,face){
 const p=face?.point,n=face?.normal;if(!p?.every(Number.isFinite)||!n?.every(Number.isFinite))return {ok:false,message:"円筒側面を選択"};
 if(m.kind==="lathe"){
  if(Math.abs(n[0])>.85)return {ok:false,message:"端面ではなく円筒側面を選択"};
  if(m.precision){const v=m.precision.measureAt(p)?.diameter;return v>0?{ok:true,value:v,resolution:.001}:{ok:false,message:"径を測定できません"};}
  const g=m.grid,ix=g.cell(p[0]);if(ix<0)return {ok:false,message:"軸位置を確認"};let lo=Infinity,hi=-Infinity;for(let j=0;j<g.n;j++)if(m.columns[g.idx(ix,j)]?.length){lo=Math.min(lo,g.edge(j));hi=Math.max(hi,g.edge(j+1));}
  return hi>lo?{ok:true,value:hi-lo,resolution:g.rangePitch(lo,hi)}:{ok:false,message:"径を測定できません"};
 }
 if(Math.abs(n[2])>.85)return {ok:false,message:"穴の内側面を選択"};
 // Initial version: central vertical bores only. Confirm selected wall is near the measured opening.
 const axis=Math.abs(n[0])>=Math.abs(n[1])?0:1,point=[0,0,p[2]];
 const r=measureStock(m,{mode:"inside",axis,point});if(!r.ok)return r;
 if(Math.abs(Math.hypot(p[0],p[1])-r.value/2)>Math.max(r.resolution*2,.1))return {ok:false,message:"中心穴の内側面を選択してください"};
 return r;
}
