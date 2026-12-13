import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine} from "./manual-machining.mjs";
import {ShipModelingBench,ASSEMBLY_BENCH,WAREHOUSE_BENCH,nearestWorkshopBench} from "./ship-modeling-bench.mjs";
import {faceDistance,selectedDiameter} from "./machining-metrology.mjs";
import {THREADS,threadFitsStock} from "./workshop-threads.mjs";
import {storePhysical,physicalAssemblyPreview,changeAssembly,transferPhysical,placePhysicalStock} from "./workshop-assembly-stock.mjs";
import {WorkshopParts} from "./workshop-parts.mjs";
import {fastenerPlan} from "./workshop-fasteners.mjs";
function stock(tool,d,feed){
 const m=new ManualMachine("mill",.1);m.setTool(tool);m.diameter=d;m.clampStock();assert.ok(m.start());m.move(2,feed);m.stop();m.clampStock();return m;
}
function fixtures(){
 const base=stock("tap",6,-10),plate=stock("drill",7.5,-30);
 assert.equal(base.threadedHole?.name,"M6");assert.ok(base.threadedHole.depth>=4.9);
 const b=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 for(const [m,x] of [[base,-.1],[plate,.1]])assert.ok(b.add({...m.part(),x,y:0,z:0,rotation:0,workpiece:m.exportStock()}).ok);
 return {base,plate,b};
}
test("metric centered tap records real stock, survives storage and is cleared by subsequent cutting",()=>{
 const m=stock("tap",6,-10),t=m.threadedHole;
 assert.equal(t?.pitch,1);assert.ok(threadFitsStock(t,m.grid,m.columns));
 const saved=m.exportStock();m.clearStock();assert.ok(m.mountStock(saved).ok);assert.deepEqual(m.threadedHole,t);
 m.setTool("drill");m.diameter=9;m.clampStock();m.start();m.move(2,-10);assert.equal(m.threadedHole,null);
});
test("actual tap and clearance plate assemble with generated bolt; save, lock and release",()=>{
 const {b}=fixtures();const before=b.snapshot();assert.equal(b.fastenParts(1,2,5,27,"bolt").ok,false);assert.deepEqual(b.snapshot(),before);
 assert.equal(b.fastenParts(1,2,6,24,"bolt").ok,false);assert.equal(b.fastenParts(1,2,6,40,"bolt").ok,false);
 const r=b.fastenParts(1,2,6,27,"bolt");assert.ok(r.ok,r.message);assert.equal(b.parts.length,3);assert.equal(r.joint.depth,3);assert.equal(b.parts[1].y,b.parts[0].height);assert.equal(r.fastener.fastener.name,"M6");assert.equal(b.jointFor(3),r.joint);
 b.select(1);assert.equal(b.remove().ok,false);assert.equal(b.update({x:.2}).ok,false);
 const restored=new ShipModelingBench(b.snapshot(),ASSEMBLY_BENCH);assert.equal(restored.joints.length,1);assert.equal(restored.jointFor(3).fastenerId,3);assert.ok(restored.releaseJoint(3).ok);assert.equal(restored.parts.length,2);assert.equal(restored.joints.length,0);
});
test("selected parallel face distance and nonparallel angle; lathe diameter is actual stock",()=>{
 assert.deepEqual(faceDistance({point:[0,0,0],normal:[0,0,1]},{point:[7,3,20.55],normal:[0,0,-1]}),{ok:true,value:20.55});
 const a=faceDistance({point:[0,0,0],normal:[1,0,0]},{point:[0,0,0],normal:[0,1,0]});assert.equal(a.angle,90);
 const l=new ManualMachine("lathe","micron");l.clampStock();l.start();l.move(1,54.725);l.stop();const r=selectedDiameter(l,{point:[0,10.275,0],normal:[0,1,0]});assert.ok(r.ok);assert.ok(Math.abs(r.value-20.55)<1e-9);
});

test("physical handling separates temporary mates and bolts retain the group across movement and storage",()=>{
 const {b}=fixtures();
 assert.ok(b.fixFaces(1,2,"y",0).ok);
 assert.equal(b.boltedGroup(2).length,1);
 assert.ok(b.movePhysical(2,{x:.20}).ok);
 assert.equal(b.joints.length,0);
 assert.ok(b.fixFaces(1,2,"y",0).ok);
 assert.ok(b.fastenParts(1,2,6,27,"bolt").ok);
 assert.equal(b.boltedGroup(2).length,3);
 const before=b.parts.map(p=>p.x);
 assert.ok(b.movePhysical(2,{x:.1,rotation:.2}).ok);
 b.parts.forEach((p,i)=>assert.ok(Math.abs(p.x-before[i]-.1)<1e-8));
 assert.equal(new ShipModelingBench(b.snapshot(),ASSEMBLY_BENCH).joints.length,1);
 const inv=new WorkshopParts();
 const snapshot=b.snapshot();
 assert.equal(storePhysical(b,inv,2,"製品",()=>{throw Error("test");}).ok,false);
 assert.deepEqual(b.snapshot(),snapshot);assert.equal(inv.items.length,0);
 assert.ok(storePhysical(b,inv,2,"製品",()=>{}).ok);assert.equal(b.parts.length,0);
 const item=inv.items[0];assert.equal(item.stock.kind,"assembly");assert.equal(physicalAssemblyPreview(item.stock).assemblyParts.length,3);
 assert.ok(changeAssembly(b,inv,"restore",item.id,()=>{}).ok);
 assert.equal(inv.items.length,0);assert.equal(b.boltedGroup(2).length,3);
 assert.ok(b.releaseJoint(3).ok);assert.equal(b.boltedGroup(2).length,1);
});

test("warehouse stores full-size parts without shrinking and supports persistent bolt disassembly",()=>{
 const cargo=new ShipModelingBench(undefined,WAREHOUSE_BENCH),{b}=fixtures();
 const large={shape:"cube",x:0,y:0,z:0,width:.4,height:.2,depth:.5,rotation:0};
 const preview=physicalAssemblyPreview({snapshot:{parts:[large]}});
 assert.equal(preview.fitsShelf,false);assert.equal(preview.factor,1);assert.equal(preview.width,.4);
 assert.ok(b.add({...large,x:.3,z:.4}).ok);const id=b.selected;
 const original=b.snapshot();assert.equal(transferPhysical(b,cargo,id,()=>{throw Error("disk");}).ok,false);
 assert.deepEqual(b.snapshot(),original);assert.equal(cargo.parts.length,0);
 assert.ok(transferPhysical(b,cargo,id,()=>{}).ok);assert.equal(cargo.parts[0].width,.4);assert.equal(cargo.parts[0].depth,.5);
 assert.ok(b.fastenParts(1,2,6,27,"bolt").ok);
 assert.ok(transferPhysical(b,cargo,2,()=>{}).ok);assert.equal(b.parts.length,0);
 const selected=cargo.selected;assert.equal(cargo.boltedGroup(selected).length,3);
 assert.ok(cargo.movePhysical(selected,{z:1}).ok);
 const re=new ShipModelingBench(cargo.snapshot(),WAREHOUSE_BENCH);
 assert.equal(re.parts.length,4);assert.equal(re.joints.length,1);
 assert.ok(re.releaseJoint(re.joints[0].fastenerId).ok);assert.equal(re.parts.length,3);assert.equal(re.joints.length,0);
 assert.equal(nearestWorkshopBench({x:6.2,z:8}),WAREHOUSE_BENCH);
});
