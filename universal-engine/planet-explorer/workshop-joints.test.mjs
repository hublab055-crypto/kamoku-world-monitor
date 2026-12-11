import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine} from "./manual-machining.mjs";
import {ShipModelingBench,MODELING_BENCH,ASSEMBLY_BENCH,nearestWorkshopBench,assemblyDropPoint} from "./ship-modeling-bench.mjs";
import {ShipInterior} from "./ship-interior.mjs";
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

function train(root=0,lastWidth=.012){
 const b=new ShipModelingBench();
 for(const [x,d] of [[root,.022],[-.2,.042],[-.3,lastWidth],[-.4,.022]])assert.ok(b.add({shape:"cylinder",width:d,depth:d,height:.01,x,y:0,z:0,rotation:0}).ok);
 assert.ok(b.createJoint(1,2,"gear",{teethA:20,teethB:40,module:1}).ok);
 assert.ok(b.createJoint(2,3,"gear",{teethA:40,teethB:10,module:1}).ok);
 return b;
}
const closeAngle=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,actual+" != "+expected);
test("three external gears propagate absolute rotation in both directions and survive restore",()=>{
 const b=train();
 assert.equal(b.gearTrainSize(2),3);closeAngle(b.parts[2].x,.055);
 assert.ok(b.driveJoint(1,Math.PI).ok);
 [Math.PI,-Math.PI/2,2*Math.PI].forEach((v,i)=>closeAngle(b.parts[i].rotation,v));
 const restored=new ShipModelingBench(b.snapshot());
 assert.equal(restored.joints.length,2);assert.equal(restored.gearTrainSize(3),3);
 assert.ok(restored.driveJoint(3,Math.PI/2).ok);
 [-Math.PI,Math.PI/2,-2*Math.PI].forEach((v,i)=>closeAngle(restored.parts[i].rotation,v));
 assert.ok(restored.driveJoint(2,0).ok);
 restored.parts.slice(0,3).forEach(p=>closeAngle(p.rotation,0));
});
test("gear train rejects branching, closed loops and inconsistent shared teeth or module",()=>{
 const b=train(),before=b.snapshot();
 for(const [a,c,teethA,module] of [[1,4,20,1],[2,4,40,1],[3,1,10,1],[3,4,11,1],[3,4,10,2]]){
  assert.equal(b.createJoint(a,c,"gear",{teethA,teethB:20,module}).ok,false);
  assert.deepEqual(b.snapshot(),before);
 }
 assert.ok(b.createJoint(3,4,"gear",{teethA:10,teethB:20,module:1}).ok);
 assert.equal(b.gearTrainSize(4),4);
 assert.ok(b.driveJoint(1,Math.PI).ok);closeAngle(b.parts[3].rotation,-Math.PI);
});
test("releasing middle gear's incoming joint splits train without pose jump",()=>{
 const b=train();assert.ok(b.driveJoint(1,Math.PI).ok);
 const angles=b.parts.map(p=>p.rotation);
 assert.ok(b.releaseJoint(2).ok);assert.deepEqual(b.parts.map(p=>p.rotation),angles);
 assert.equal(b.gearTrainSize(1),0);assert.equal(b.gearTrainSize(2),2);
 assert.ok(b.driveJoint(2,0).ok);
 closeAngle(b.parts[0].rotation,Math.PI);closeAngle(b.parts[1].rotation,0);closeAngle(b.parts[2].rotation,0);
});
test("out-of-bounds driven gear leaves every part and joint unchanged",()=>{
 const b=train(.59,.05),before=b.snapshot();
 assert.equal(b.driveJoint(1,Math.PI/8).ok,false);
 assert.deepEqual(b.snapshot(),before);
});
test("extending a rotated train preserves the current phase",()=>{
 const b=train();assert.ok(b.driveJoint(1,Math.PI/2).ok);
 assert.ok(b.createJoint(3,4,"gear",{teethA:10,teethB:20,module:1}).ok);
 const before=b.parts.map(p=>p.rotation);
 assert.ok(b.driveJoint(1,Math.PI/2).ok);
 before.forEach((v,i)=>closeAngle(b.parts[i].rotation,v));
 assert.ok(b.driveJoint(1,Math.PI).ok);closeAngle(b.parts[3].rotation,-Math.PI/2);
});

const deskPart={shape:"cylinder",width:.04,depth:.04,height:.02,x:0,y:0,z:0,rotation:0};
test("separate assembly desk uses its own proximity, collision and physical drop area",()=>{
 assert.equal(nearestWorkshopBench({x:1.8,z:-3.05}),MODELING_BENCH);
 assert.equal(nearestWorkshopBench({x:1.8,z:2.15}),ASSEMBLY_BENCH);
 assert.equal(nearestWorkshopBench({x:0,z:0}),null);
 assert.equal(nearestWorkshopBench({x:3.05,z:2.15,seated:true}),null);
 assert.ok(assemblyDropPoint({x:3.05,y:1,z:2.15}));
 assert.equal(assemblyDropPoint({x:3.05,y:1,z:-3.05}),false);
 assert.equal(assemblyDropPoint({x:3.05,y:2,z:2.15}),false);
 const interior=new ShipInterior();
 assert.equal(interior.canOccupy(3.05,2.15,{ignoreCrew:true}),false);
 assert.ok(interior.canOccupy(1.8,2.15,{ignoreCrew:true}));
 assert.ok(interior.canOccupy(0,2.15,{ignoreCrew:true}));
});
test("desk transfer moves exactly one part without changing shape or duplicating it",()=>{
 const design=new ShipModelingBench(),assembly=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 assert.ok(design.add({...deskPart,rotation:.3,workpiece:{kind:"lathe",marker:"original"}}).ok);
 assert.ok(assembly.add(deskPart).ok);
 assert.ok(design.transferPartTo(assembly).ok);
 assert.equal(design.parts.length,0);assert.equal(assembly.parts.length,2);
 const p=assembly.parts.find(p=>p.id===assembly.selected);
 assert.equal(p.width,.04);assert.equal(p.height,.02);assert.equal(p.rotation,.3);assert.equal(p.workpiece.marker,"original");assert.equal(p.id,2);
 const saved={...design.snapshot(),assembly:assembly.snapshot()};
 const restored=new ShipModelingBench(saved.assembly,ASSEMBLY_BENCH);
 assert.deepEqual(restored.snapshot(),assembly.snapshot());assert.equal(new ShipModelingBench(saved).parts.length,0);
});
test("moving a constrained part or transferring to a full desk leaves both desks unchanged",()=>{
 const design=train(),assembly=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 const before=design.snapshot();assert.equal(design.transferPartTo(assembly,2).ok,false);assert.deepEqual(design.snapshot(),before);
 for(const z of [-.45,0,.45])for(const x of [-.45,0,.45])assert.ok(assembly.add({...deskPart,x,z}).ok);
 const old=assembly.snapshot();assert.equal(design.transferPartTo(assembly,4).ok,false);
 assert.deepEqual(design.snapshot(),before);assert.deepEqual(assembly.snapshot(),old);
});
test("VR grips are anchored to assembly desk and two hands do not resize parts",()=>{
 const b=new ShipModelingBench(undefined,ASSEMBLY_BENCH);assert.ok(b.add({...deskPart,width:.1,depth:.1}).ok);
 const y=ASSEMBLY_BENCH.top+.015,z=ASSEMBLY_BENCH.z,x=ASSEMBLY_BENCH.x;
 assert.equal(b.grab("left",{x,y,z:MODELING_BENCH.z}),false);
 assert.equal(b.grab("left",{x,y,z},"face"),false);
 assert.ok(b.grab("left",{x:x-.04,y,z}));
 assert.ok(b.grab("right",{x:x+.04,y,z}));
 assert.ok(b.moveGrips({left:{x:x-.08,y,z},right:{x:x+.08,y,z}}));
 assert.equal(b.parts[0].width,.1);assert.equal(b.parts[0].height,.02);assert.ok(b.releaseAll());
});

function screw(lead=2){
 const b=new ShipModelingBench(undefined,ASSEMBLY_BENCH),i=add(hole(),b,0);
 assert.ok(b.add({shape:"cylinder",width:.004,depth:.004,height:.02,x:.2,y:0,z:0,rotation:0}).ok);
 assert.ok(b.createJoint(i,b.selected,"screw",{depth:5,lead}).ok);
 return b;
}
test("screw lead converts shaft turns into signed insertion and preserves dimensions",()=>{
 const b=screw(2),p=b.parts[1],y=p.y;
 assert.ok(b.driveJoint(2,2*Math.PI).ok);closeAngle(p.y,y-.002);closeAngle(p.rotation,2*Math.PI);
 assert.equal(p.width,.004);assert.equal(p.height,.02);
 assert.ok(b.driveJoint(2,-2*Math.PI).ok);closeAngle(p.y,y+.002);
 const l=screw(-2),q=l.parts[1],z=q.y;assert.ok(l.driveJoint(2,2*Math.PI).ok);closeAngle(q.y,z+.002);
});
test("screw stops exactly at travel ends, restores state and reverses",()=>{
 const b=screw(),p=b.parts[1];const r=b.stepMotor(2,600,.25);assert.ok(r.ok);assert.equal(r.limit,false);
 closeAngle(b.joints[0].value,5*Math.PI);closeAngle(p.y,.002);
 const end=b.stepMotor(2,600,.25);assert.ok(end.ok);assert.equal(end.limit,true);closeAngle(p.y,0);closeAngle(b.joints[0].value,7*Math.PI);
 const restored=new ShipModelingBench(b.snapshot(),ASSEMBLY_BENCH);assert.equal(restored.joints.length,1);
 assert.ok(restored.stepMotor(2,-60,.25).ok);closeAngle(restored.parts[1].y,.0005);
 assert.ok(restored.driveJoint(2,-10000).ok);closeAngle(restored.parts[1].y,.012);closeAngle(restored.joints[0].value,-5*Math.PI);
});
test("invalid screw leads and motor inputs leave geometry and joints unchanged",()=>{
 const b=screw(),before=b.snapshot();
 for(const [id,rpm,dt] of [[1,60,.1],[2,601,.1],[2,60,1],[2,NaN,.1],[2,60,0]]){
  assert.equal(b.stepMotor(id,rpm,dt).ok,false);assert.deepEqual(b.snapshot(),before);
 }
 assert.ok(b.releaseJoint(2).ok);const free=b.snapshot();
 for(const lead of [0,NaN,.0001,101]){assert.equal(b.createJoint(1,2,"screw",{depth:5,lead}).ok,false);assert.deepEqual(b.snapshot(),free);}
});
test("motor speed is measured at selected physical gear and propagates in both directions",()=>{
 const b=train();assert.ok(b.stepMotor(2,60,.25).ok);
 closeAngle(b.parts[1].rotation,Math.PI/2);closeAngle(b.parts[0].rotation,-Math.PI);closeAngle(b.parts[2].rotation,-2*Math.PI);
 assert.ok(b.stepMotor(2,-60,.25).ok);b.parts.slice(0,3).forEach(p=>closeAngle(p.rotation,0));
 assert.ok(b.stepMotor(3,120,.25).ok);closeAngle(b.parts[2].rotation,Math.PI);closeAngle(b.parts[1].rotation,-Math.PI/4);
});

test("fixed envelope faces support multiple parts, locking and snapshot restore",()=>{
 const b=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 for(const x of [0,.2,-.2])assert.ok(b.add({shape:"cube",width:.04,depth:.04,height:.04,x,y:.1,z:0,rotation:0}).ok);
 assert.ok(b.fixFaces(1,2,"y",0).ok);assert.ok(Math.abs(b.parts[1].y-.14)<1e-12);
 assert.ok(b.fixFaces(1,3,"-x",1).ok);assert.ok(Math.abs(b.parts[2].x+.041)<1e-12);
 assert.equal(b.fixFaces(2,1,"x",0).ok,false);assert.equal(b.driveJoint(2,1).ok,false);
 b.select(2);assert.equal(b.update({x:.3}).ok,false);
 const saved=b.snapshot(),restored=new ShipModelingBench(saved,ASSEMBLY_BENCH);
 assert.equal(restored.joints.length,2);assert.deepEqual(restored.snapshot(),saved);
 assert.ok(restored.releaseJoint(2).ok);restored.select(2);assert.ok(restored.update({x:.2}).ok);
 assert.equal(restored.joints.length,1);
});
test("fixed faces reject third-part overlap and out-of-bench position without mutation",()=>{
 const b=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 for(const [x,y] of [[0,0],[.2,0],[0,.04]])assert.ok(b.add({shape:"cube",width:.04,depth:.04,height:.04,x,y,z:0,rotation:0}).ok);
 const before=b.snapshot();assert.equal(b.fixFaces(1,2,"y",0).ok,false);assert.equal(b.fixFaces(1,2,"-y",0).ok,false);assert.deepEqual(b.snapshot(),before);
});
