import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine} from "./manual-machining.mjs";
import {ShipModelingBench} from "./ship-modeling-bench.mjs";
import {boreFeature,shaftFeature,fitResult} from "./workshop-joints.mjs";
function hole(){const m=new ManualMachine("mill",.05);m.setTool("drill");m.diameter=6;m.clampStock();m.start();m.move(2,-18);m.stop();m.clampStock();return m;}
function shaft(){const m=new ManualMachine("lathe",.05);m.diameter=20;m.clampStock();m.start();m.move(1,9);m.stop();m.clampStock();return m;}
function add(m,bench,x){assert.ok(bench.add({...m.part(),workpiece:m.exportStock(),x,y:0,z:0,rotation:0}).ok);return bench.selected;}
test("actual drilled through bore and turned shaft fit, upright insertion and constrained rotation",()=>{
 const a=hole(),b=shaft(),bench=new ShipModelingBench(),i=add(a,bench,0),j=add(b,bench,.2);
 const h=boreFeature(a.exportStock()),s=shaftFeature(bench.parts[1]);assert.ok(h.diameter>5.8&&h.diameter<=6);assert.ok(s.diameter>=4&&s.diameter<4.2);assert.ok(fitResult(h,s).clearance>0);
 assert.ok(bench.createJoint(i,j,"revolute",{depth:5}).ok);const p=bench.parts[1];assert.equal(p.x,0);assert.equal(p.shaftUpright,true);assert.ok(Math.abs(p.height-.012)<1e-12);assert.ok(Math.abs(p.y-.007)<1e-12);assert.ok(bench.driveJoint(j,Math.PI/2).ok);assert.equal(p.rotation,Math.PI/2);assert.deepEqual(p.workpiece,b.exportStock());assert.equal(bench.update({x:.3}).ok,false);
 const restored=new ShipModelingBench(bench.snapshot());assert.equal(restored.joints.length,1);assert.ok(restored.driveJoint(j,Math.PI).ok);assert.equal(restored.parts[1].rotation,Math.PI);assert.ok(restored.releaseJoint(j).ok);assert.ok(restored.update({x:.2}).ok||restored.selected===null);
});
test("interference and blind hole are rejected; slider travel clamps to physical limits",()=>{
 const m=new ManualMachine("mill",.05);assert.throws(()=>boreFeature(m.exportStock()));const bench=new ShipModelingBench(),i=add(hole(),bench,0);assert.ok(bench.add({shape:"cylinder",width:.008,depth:.008,height:.02,x:.2,y:0,z:0,rotation:0}).ok);assert.equal(bench.createJoint(i,bench.selected,"revolute",{depth:4}).ok,false);
 assert.ok(bench.update({width:.004,depth:.004}).ok);const j=bench.selected;assert.ok(bench.createJoint(i,j,"slider",{depth:3}).ok);assert.ok(bench.driveJoint(j,999).ok);assert.equal(bench.joints[0].value,12);assert.ok(Math.abs(bench.parts[1].y)<1e-12);assert.ok(bench.driveJoint(j,-5).ok);assert.equal(bench.joints[0].value,0);
});
test("external gear pair calculates center distance and opposite angular motion",()=>{
 const b=new ShipModelingBench();for(const [x,d] of [[0,.022],[.2,.042]])assert.ok(b.add({shape:"cylinder",width:d,depth:d,height:.01,x,y:0,z:0,rotation:0}).ok);assert.ok(b.createJoint(1,2,"gear",{teethA:20,teethB:40,module:1}).ok);assert.ok(Math.abs(b.parts[1].x-.03)<1e-12);assert.ok(b.driveJoint(2,Math.PI).ok);assert.equal(b.parts[0].rotation,Math.PI);assert.equal(b.parts[1].rotation,-Math.PI/2);
});
test("VR grip drives slider without scaling the shaft",()=>{
 const b=new ShipModelingBench(),i=add(hole(),b,0);b.add({shape:"cylinder",width:.004,depth:.004,height:.02,x:.2,y:0,z:0,rotation:0});const j=b.selected;assert.ok(b.createJoint(i,j,"slider",{depth:3}).ok);const p=b.parts[1],point={x:3.05,y:.945+p.y+p.height-.001,z:-3.05,yaw:0};assert.ok(b.grab("right",point));assert.ok(b.moveGrip("right",{...point,y:point.y-.002}));assert.ok(Math.abs(b.joints[0].value-5)<1e-8);assert.equal(p.height,.02);assert.ok(b.releaseGrip("right"));
});