import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine,N} from "./manual-machining.mjs";
import {measureStock} from "./machining-metrology.mjs";
import {canInspect,inspectionDimensions,inspectionGrip,moveInspectionGrip,releaseInspectionGrip} from "./machining-inspection.mjs";
test("0.1mm stock is real geometry, not a display setting",()=>{
 const m=new ManualMachine("mill",.1);assert.equal(m.resolution,.1);assert.equal(m.stockSize,24);assert.equal(m.columns.length,N*N);assert.equal(m.count(),N**3);
 assert.equal(m.previewPart().width,.024);assert.equal(m.start(),false);m.clampStock();assert.equal(canInspect(m),false);m.start();m.move(2,-5.3);m.stop();assert.equal(canInspect(m),false);m.clampStock();assert.equal(canInspect(m),true);assert.ok(m.count()<N**3);
 const r=measureStock(m,{axis:2,point:[0,0,0]});assert.equal(r.resolution,.1);assert.ok(Math.abs(r.value-23.6)<1e-8);
 assert.ok(m.faces().every(f=>f.vertices.every(v=>v.every(x=>Math.abs(x*10-Math.round(x*10))<1e-7))));
 const d=inspectionDimensions(m,m.previewPart());assert.equal(d.x,24);assert.equal(d.y,24);assert.ok(d.removed>0);assert.ok(d.volume<24**3);
});
test("precision stock selection preserves coarse defaults and forbids switching under power",()=>{
 const m=new ManualMachine("lathe");assert.equal(m.stockSize,120);m.clampStock();m.start();assert.equal(m.load(.1),false);assert.equal(m.resolution,.5);m.stop();assert.ok(m.load(.1));assert.equal(m.resolution,.1);assert.equal(m.measureAt().diameter,24);assert.ok(m.load(.5));assert.equal(m.stockSize,120);
});
test("VR part grip is exclusive, only after unlock, follows pose and returns on release",()=>{
 const m=new ManualMachine("lathe",.1);m.preview=m.previewPart();const point={x:1,y:1,z:1,yaw:0};m.clampStock();assert.equal(inspectionGrip(m,"left",point),false);m.clampStock();assert.equal(inspectionGrip(m,"left",point),true);assert.equal(inspectionGrip(m,"right",point),false);assert.equal(m.load(),false);assert.equal(m.clampStock(),false);assert.equal(m.move(0,1),false);
 const p={...point,x:2,rotation:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};assert.equal(moveInspectionGrip(m,"left",p),true);assert.deepEqual(m.inspectionGrip.point,p);assert.equal(releaseInspectionGrip(m,"right"),false);assert.equal(releaseInspectionGrip(m,"left"),true);assert.equal(m.inspectionGrip,null);assert.equal(m.clampStock(),true);
});