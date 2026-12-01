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
test("0.05 mm uniform stock preserves actual 0.05 mm changes in mesh and inspection",()=>{
 const m=new ManualMachine("mill",.05);assert.equal(m.stockSize,12);assert.equal(m.resolution,.05);m.diameter=1;m.clampStock();m.start();m.move(2,-5.1);const a=measureAfter(m);m.start();m.move(2,-.05);const b=measureAfter(m);assert.ok(Math.abs(a-b-.05)<1e-8);assert.equal(inspectionDimensions(m,m.previewPart()).resolution,.05);assert.ok(m.faces().every(f=>f.vertices.every(v=>v.every(x=>Math.abs(x*20-Math.round(x*20))<1e-7))));
});
function measureAfter(m){m.stop();return measureStock(m,{axis:2,point:[0,0,0]}).value;}
test("120 mm local refinement retains coarse outer material and true fine center geometry",()=>{
 for(const mode of ["local-0.1","local-0.05"]){const m=new ManualMachine("mill",mode),g=m.grid,p=m.resolution;assert.equal(m.stockSize,120);assert.ok(g.n<500);assert.ok(Math.abs(m.volume()-120**3)<1e-5);assert.equal(g.width(g.cell(30)),.5);assert.ok(Math.abs(g.width(g.cell(0))-p)<1e-8);
 m.setTool("drill");m.diameter=1;m.clampStock();m.start();m.move(2,-65);m.stop();const a=measureStock(m,{axis:2,mode:"depth",point:[0,0,0],reference:0});assert.ok(a.ok);m.start();m.move(2,-p);m.stop();const b=measureStock(m,{axis:2,mode:"depth",point:[0,0,0],reference:0});assert.ok(b.ok);assert.equal(b.resolution,p);assert.ok(Math.abs(b.value-a.value-p)<1e-8);
 const outer=measureStock(m,{axis:2,point:[30,30,0]});assert.equal(outer.value,120);assert.equal(outer.resolution,.5);assert.ok(m.volume()<m.initialVolume);const q=m.previewPart();assert.equal(q.width,.12);assert.equal(q.depth,.12);assert.ok(inspectionDimensions(m,q).removed>=0);
 const recalculated=m.columns.reduce((sum,r,i)=>sum+g.width(i%g.n)*g.width(Math.floor(i/g.n))*m.runLength(r),0);assert.ok(Math.abs(m.volume()-recalculated)<1e-5);
 }
});
test("local lathe and uniform fine stock retain original material outside the cut",()=>{
 const m=new ManualMachine("lathe","local-0.05");m.diameter=1;m.clampStock();m.start();m.move(1,60);m.stop();assert.ok(Math.abs(m.measureAt().diameter-10)<.11);const r=measureStock(m,{axis:1,point:[40,0,0]});assert.equal(r.value,120);assert.ok(m.volume()<m.initialVolume);assert.ok(m.previewPart().width>0);
});
