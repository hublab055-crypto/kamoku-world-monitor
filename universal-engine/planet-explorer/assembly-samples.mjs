import {ShipModelingBench,ASSEMBLY_BENCH} from "./ship-modeling-bench.mjs?v=20261215-machined-pivots";
import {packCadMesh} from "./cad-mesh-geometry.mjs";
import {newWorkpieceId} from "./workshop-parts.mjs?v=20261206-identity";
export const ASSEMBLY_SAMPLES=Object.freeze([
 {id:"engine",name:"単気筒エンジン（カットモデル・クランク駆動）"},
 {id:"planetary",name:"遊星歯車減速機＋モーター（静的組立見本）"}
]);
const tau=2*Math.PI;
// Closed quad surfaces in mm. Axis Y in game space, or X for the horizontal engine.
function annulus(outer,inner,length,{axis="y",start=0,end=tau,steps=64}={}){
 const faces=[],point=(r,a,h)=>{const u=r*Math.cos(a),v=r*Math.sin(a);return axis==="x"?[h,-u,v]:[u,-v,h];};
 const at=(f,i)=>typeof f==="function"?f(i):f;
 const quad=(...vertices)=>faces.push({vertices});
 for(let i=0;i<steps;i++){
  const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps;
  const A=point(at(outer,i),a,0),B=point(at(outer,i+1),b,0),C=point(at(outer,i+1),b,length),D=point(at(outer,i),a,length);
  const E=point(at(inner,i),a,0),F=point(at(inner,i+1),b,0),G=point(at(inner,i+1),b,length),H=point(at(inner,i),a,length);
  quad(A,B,C,D);quad(H,G,F,E);quad(E,F,B,A);quad(D,C,G,H);
  if(end-start<tau-1e-8){if(i===0)quad(E,A,D,H);if(i===steps-1)quad(B,F,G,C);}
 }
 // Both mappings reverse the radial coordinate handedness.
 for(const f of faces)f.vertices.reverse();
 return faces;
}
function box(x0,x1,y0,y1,z0,z1){
 const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]].map(([x,y,z])=>[x,-z,y]);
 return [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]].map(q=>({vertices:q.map(i=>v[i])}));
}
function mesh(id,displayName,faces,x,y,z,rotation=0){
 const g=packCadMesh(faces);return {id,displayName,shape:"cube",cadMesh:g.mesh,width:g.width,height:g.height,depth:g.depth,x,y,z,rotation};
}
function cylinder(id,displayName,d,h,x,y,z){return {id,displayName,shape:"cylinder",width:d,height:h,depth:d,x,y,z,rotation:0};}
function engine(){
 const x=-.12,r=.025,l=.095;
 const parts=[
 mesh(1,"エンジンブロック／クランクケース",[
 ...box(-55,55,0,14,-48,48),...box(-55,55,14,46,-48,-39),...box(-55,55,14,46,39,48)],x,0,0),
 mesh(2,"クランクシャフト／クランクアーム",box(-10,10,0,13,-25,25),x,.042,0),
 mesh(3,"コンロッド",box(-6,6,0,12,-55,55),x,.056,0),
 mesh(4,"ピストン",annulus(24,0,30,{axis:"x"}),x+r+l,.038,0),
 mesh(5,"シリンダー（上側切欠き）",annulus(31,25,110,{axis:"x",start:3*Math.PI/4,end:9*Math.PI/4,steps:72}),-.025,.031,0),
 mesh(6,"エンジンヘッド",annulus(34,0,12,{axis:"x"}),.036,.028,0),
 cylinder(7,"フライホイール",.080,.013,x,.021,0)
 ];
 const m=new ShipModelingBench({version:1,parts,joints:[]},ASSEMBLY_BENCH);
 const result=m.createClosedLoop(1,2,3,4,{kind:"slidercrank",crank:25,rod:95,offset:0,branch:1},0);
 if(!result.ok)throw Error(result.message);
 return m;
}
// Visual teeth only: not an involute/contact simulation. Fixed ring, 18/12/42 teeth, m=2.
function gear(id,name,teeth,x,y,z,rotation=0){
 const r=teeth,profile=i=>r+([-2,2,2,-2][i%4]);
 return mesh(id,name,annulus(profile,4,12,{steps:teeth*4}),x,y,z,rotation);
}
function planetary(){
 const n=42,profile=i=>n+([2,-2,-2,2][i%4]);
 const parts=[
 cylinder(1,"モーターケース",.084,.042,0,0,0),
 cylinder(2,"モーター出力軸",.008,.030,0,.042,0),
 cylinder(3,"遊星キャリア",.076,.006,0,.048,0),
 gear(4,"太陽歯車 Z18",18,0,.060,0),
 mesh(5,"内歯リング Z42",annulus(49,profile,20,{steps:n*4}),0,.056,0),
 ...Array.from({length:3},(_,i)=>{const a=tau*i/3;return gear(6+i,"遊星歯車 Z12-"+(i+1),12,.03*Math.cos(a),.060,.03*Math.sin(a),-a+Math.PI/12);}),
 ...Array.from({length:3},(_,i)=>{const a=tau*i/3;return cylinder(9+i,"遊星ピン "+(i+1),.006,.025,.03*Math.cos(a),.051,.03*Math.sin(a));})
 ];
 return new ShipModelingBench({version:1,parts,joints:[]},ASSEMBLY_BENCH);
}
export function buildAssemblySample(id){
 const m=id==="engine"?engine():id==="planetary"?planetary():null;
 if(!m)throw Error("サンプルを選択してください");
 m.assemblyIndividualId=newWorkpieceId();return m;
}
export function loadAssemblySample(bench,id,persist){
 if(!bench.station||["x","z","top"].some(k=>bench.station[k]!==ASSEMBLY_BENCH[k])||bench.grip||bench.parts.length)return {ok:false,message:"空の組立台でグリップを離してください"};
 const before=bench.snapshot(),sel=bench.selected,next=bench.next;
 try{
  const sample=buildAssemblySample(id),snap=sample.snapshot(),checked=new ShipModelingBench(snap,ASSEMBLY_BENCH);
  if(checked.joints.length!==snap.joints.length||checked.parts.length!==snap.parts.length)throw Error("サンプル検証失敗");
  Object.assign(bench,{parts:checked.parts,joints:checked.joints,next:checked.next,selected:sample.selected,assemblyIndividualId:checked.assemblyIndividualId});
  if(persist()===false)throw Error("保存失敗");
  return {ok:true,message:ASSEMBLY_SAMPLES.find(s=>s.id===id).name+" を配置しました"};
 }catch(e){
  Object.assign(bench,{parts:before.parts,joints:before.joints,selected:sel,next,assemblyIndividualId:before.individualId??null});
  return {ok:false,message:e.message};
 }
}
