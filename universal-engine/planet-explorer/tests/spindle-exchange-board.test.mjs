import test from "node:test";
import assert from "node:assert/strict";
import {spindleExchangePlan,exchangeSample} from "../spindle-work-exchange.mjs";
import {assemblyProjection} from "../assembly-drag-ui.mjs";
import {ShipModelingBench,ASSEMBLY_BENCH} from "../ship-modeling-bench.mjs";
const stock=(size=120)=>({min:[-size/2,-size/2,-size/2],max:[size/2,size/2,size/2]});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test("spindle exchange has safe XY travel, single gripper custody and seated handoffs",()=>{
 const plan=spindleExchangePlan({position:[-157.5,0,280],b:30,c:170,old:stock(),incoming:stock(24),oldSize:120,newSize:24});
 for(const stage of plan.stages){
  if(stage.from[0]!==stage.to[0]||stage.from[1]!==stage.to[1]){assert.equal(stage.from[2],300);assert.equal(stage.to[2],300);}
  for(const fraction of [0,.5,.99999]){
   const q=exchangeSample(plan,stage.start+stage.duration*fraction);
   assert.ok(q.position.every((v,i)=>Math.abs(v)<=[300,200,300][i]+1e-7));
   assert.ok(!(q.oldOwner==="gripper"&&q.newOwner==="gripper"));
   if(q.oldOwner==="gripper"||q.newOwner==="gripper")assert.ok(q.gripper&&q.closed);
  }
 }
 const released=plan.stages.find(s=>s.name==="排出ネストに解放"),out=exchangeSample(plan,released.start);
 assert.equal(out.oldOwner,"out");close(out.oldCenter[0],0);close(out.oldCenter[2],0);
 const loaded=plan.stages.find(s=>s.name==="チャック固定→四つ爪開"),q=exchangeSample(plan,loaded.start);
 assert.equal(q.newOwner,"chuck");assert.equal(q.clamped,true);close(q.newCenter[0],0);close(q.newCenter[2],0);
 const end=exchangeSample(plan,plan.duration);assert.equal(end.gripper,false);assert.equal(end.oldOwner,"out");assert.equal(end.newOwner,"chuck");assert.equal(end.position[2],300);
});
test("empty chuck skips old-workpiece removal and rejects out-of-stroke inputs",()=>{
 const plan=spindleExchangePlan({position:[0,0,250],incoming:stock(12),newSize:12});
 assert.equal(exchangeSample(plan,0).oldOwner,"none");assert.ok(!plan.stages.some(s=>s.name.includes("旧ワーク")));
 assert.throws(()=>spindleExchangePlan({position:[301,0,0],incoming:stock()}));
});
test("orthographic board projection and pan/zoom do not alter world displacement",()=>{
 for(const view of ["top","3d"]){const p=assemblyProjection(420,360,ASSEMBLY_BENCH,{view,zoom:5,yaw:47,pitch:65,panX:100,panY:-40});const a=p.project(.1,.2,.3),b=p.project(.14,.2,.22),v=p.groundDelta(b[0]-a[0],b[1]-a[1]);close(v.x,.04);close(v.z,-.08);}
});
test("three parts can be fixed and restored without changing their individual geometry",()=>{
 const b=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 for(const x of [0,.2,-.2])assert.ok(b.add({shape:"cube",width:.04,depth:.04,height:.04,x,y:.1,z:0,rotation:0}).ok);
 assert.ok(b.fixFaces(1,2,"y",0).ok);assert.ok(b.fixFaces(1,3,"-x",1).ok);
 close(b.parts[1].y,.14);close(b.parts[2].x,-.041);
 assert.equal(b.fixFaces(2,1,"x",0).ok,false);
 assert.equal(b.driveJoint(2,1).ok,false);
 b.select(2);assert.equal(b.update({x:.3}).ok,false);
 const restored=new ShipModelingBench(b.snapshot(),ASSEMBLY_BENCH);
 assert.equal(restored.joints.length,2);assert.deepEqual(restored.snapshot(),b.snapshot());
 assert.ok(restored.releaseJoint(2).ok);restored.select(2);assert.ok(restored.update({x:.2}).ok);
});
test("face matching rejects third part overlap and bore matching rejects missing holes",()=>{
 const b=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 for(const [x,y] of [[0,0],[.2,0],[0,.04]])assert.ok(b.add({shape:"cube",width:.04,depth:.04,height:.04,x,y,z:0,rotation:0}).ok);
 const before=b.snapshot();assert.equal(b.fixFaces(1,2,"y",0).ok,false);assert.equal(b.alignHoles(1,2,"y",0).ok,false);assert.deepEqual(b.snapshot(),before);
});
