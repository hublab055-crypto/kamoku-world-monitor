import test from "node:test";
import assert from "node:assert/strict";
import {solveClosedLoop} from "../assembly-closed-loop.mjs";
import {ShipModelingBench,ASSEMBLY_BENCH} from "../ship-modeling-bench.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+" != "+b);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const four={kind:"fourbar",crank:30,rod:90,ground:100,rocker:80,branch:1};
const slider={kind:"slidercrank",crank:30,rod:90,offset:0,branch:1};
test("four-bar closes both circles over full crank turns and preserves assembly side",()=>{
 for(let i=0;i<=360;i+=5){
  const theta=i*Math.PI/180,s=solveClosedLoop(four,theta),t=solveClosedLoop({...four,branch:-1},theta);
  near(dist(s.A,s.B),30);near(dist(s.B,s.C),90);near(dist(s.D,s.C),80);near(dist(s.A,s.D),100);
  const side=q=>(q.D[0]-q.B[0])*(q.C[1]-q.B[1])-(q.D[1]-q.B[1])*(q.C[0]-q.B[0]);
  assert.ok(side(s)>0);assert.ok(side(t)<0);
 }
});
test("slider crank keeps fixed guide offset and exact connecting rod length",()=>{
 for(let i=0;i<=360;i+=5){const s=solveClosedLoop({...slider,offset:12},i*Math.PI/180);near(s.C[1],12);near(dist(s.B,s.C),90);}
 near(solveClosedLoop(slider,0).output,120);near(solveClosedLoop(slider,Math.PI).output,60);
 near(solveClosedLoop({...slider,branch:-1},0).output,-60);
});
const part=(id,x,y,depth)=>({id,shape:"cube",x,y,z:0,width:.015,height:.012,depth,rotation:0});
function model(){return new ShipModelingBench({version:1,parts:[{...part(1,0,.1,.15),rotation:.35,width:.2},part(2,-.2,.14,.04),part(3,-.3,.17,.11),part(4,-.4,.2,.1)],joints:[]},ASSEMBLY_BENCH);}
test("closed-loop group moves actual parts, retains base, and restores from snapshot",()=>{
 const m=model(),initial=JSON.stringify(m.parts[0]);
 assert.ok(m.createClosedLoop(1,2,3,4,four).ok);
 const before=JSON.stringify(m.parts[2]);assert.ok(m.driveJoint(2,1.4).ok);assert.notEqual(JSON.stringify(m.parts[2]),before);
 assert.equal(JSON.stringify(m.parts[0]),initial);
 assert.equal(m.jointFor(3).type,"loop-member");
 assert.equal(m.driveJoint(3,1).ok,false);assert.equal(m.movePhysical(4,{x:.01}).ok,false);
 const restored=new ShipModelingBench(m.snapshot(),ASSEMBLY_BENCH);
 assert.equal(restored.joints.length,3);near(restored.jointFor(2).value,1.4);
 assert.ok(restored.stepMotor(2,60,.1).ok);near(restored.jointFor(2).value,1.4+.2*Math.PI);
 assert.ok(restored.releaseJoint(4).ok);assert.equal(restored.joints.length,0);
});
test("impossible closed-loop pose is rejected without partial mutation",()=>{
 const m=model();
 const short={...slider,rod:20};
 assert.ok(m.createClosedLoop(1,2,3,4,short).ok);
 const before=JSON.stringify(m.snapshot());
 assert.equal(m.driveJoint(2,Math.PI/2).ok,false);assert.equal(JSON.stringify(m.snapshot()),before);
});
test("invalid loop construction cannot reuse parts or undersized link geometry",()=>{
 const m=model(),before=JSON.stringify(m.snapshot());
 assert.equal(m.createClosedLoop(1,2,2,4,four).ok,false);
 assert.equal(m.createClosedLoop(1,2,3,4,{...four,crank:50}).ok,false);
 assert.equal(JSON.stringify(m.snapshot()),before);
 assert.ok(m.createClosedLoop(1,2,3,4,slider).ok);
 assert.equal(m.createClosedLoop(1,2,3,4,slider).ok,false);
});
