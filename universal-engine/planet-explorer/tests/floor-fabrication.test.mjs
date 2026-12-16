import test from "node:test";
import assert from "node:assert/strict";
import {FloorFabrication,transactFloor,engineSpec} from "../floor-fabrication.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {WorkshopParts} from "../workshop-parts.mjs";
import {ManualMachine} from "../manual-machining.mjs";
test("large components mate, bolt, move as a group and disassemble without changing identity",()=>{
 const f=new FloorFabrication(),a=f.create("A","cube",1,.1,.3),b=f.create("B","cube",1,.1,.3);
 f.mate(a,b,"y");f.bolt(a,b,1);f.bolt(a,b,1);
 assert.equal(f.group(a).length,2);const x=f.get(a).x;f.move(b,.2,0,0,0);assert.ok(Math.abs(f.get(a).x-x-.2)<1e-9);
 const saved=f.snapshot(),r=new FloorFabrication(saved);assert.deepEqual(r.snapshot(),saved);
 assert.throws(()=>r.move(a,10,0,0,0));assert.deepEqual(r.snapshot(),saved);
 r.bolt(a,b,-1);assert.equal(r.group(a).length,2);r.bolt(a,b,-1);assert.equal(r.group(a).length,1);
});
test("floor inventory transfer keeps workpiece identity and rolls back failed saves",()=>{
 const m=new HangarBuggy(),inventory=new WorkshopParts(),item=inventory.add(new ManualMachine("lathe","0.1").exportStock(),"旋削品");
 let fail=true;const ledger={inventory,save(){if(fail)throw Error("save");}};
 const action=f=>{f.import(item);inventory.remove(item.id);};
 assert.equal(transactFloor(m,ledger,action).ok,false);assert.equal(m.floor.parts.length,0);assert.equal(inventory.items[0].id,item.id);
 fail=false;assert.equal(transactFloor(m,ledger,action).ok,true);assert.equal(inventory.items.length,0);assert.equal(m.floor.parts[0].id,item.id);
 const restored=new HangarBuggy(m.snapshot());assert.equal(restored.floor.parts[0].id,item.id);assert.ok(restored.floor.parts[0].cadMesh);
});
test("chassis transfer requires full disassembly and preserves component IDs and bolts",()=>{
 const m=new HangarBuggy(),f=m.floor,a=f.create("縦材","cube",.6,.1,1.2),b=f.create("上板","cube",.6,.1,1.2);
 f.mate(a,b,"y");f.bolt(a,b,1);assert.throws(()=>f.mountFrame(m,a));assert.ok(m.moveTo("service"));
 for(const id of Object.keys(m.parts)){while(m.parts[id].bolts)assert.ok(m.bolt(id,-1));assert.ok(m.detach(id));}
 f.mountFrame(m,a);assert.equal(f.parts.length,0);assert.equal(f.frame.parts.length,2);
 const r=new HangarBuggy(m.snapshot());assert.ok(r.floor.frame);assert.ok(r.visualParts().some(p=>p.id===a));r.floor.returnFrame(r);
 assert.deepEqual(r.floor.parts.map(p=>p.id),[a,b]);assert.equal(r.floor.bolts[0].count,1);
});
test("single-cylinder displacement uses actual input dimensions and rejects inconsistent envelopes",()=>{
 const p=(kind,w,h,d)=>({stock:{kind},w,h,d});
 const parts=[p("mill",.1,.08,.1),p("mill",.08,.06,.08),p("mill",.09,.01,.01),p("lathe",.02,.064,.064),p("mill",.08,.08,.08),p("mill",.08,.02,.08)];
 const params={bore:65,stroke:40,rodLength:75,torque:18,maxRPM:6000};
 assert.equal(engineSpec(parts,params).displacement,133);assert.throws(()=>engineSpec(parts,{...params,bore:60}));assert.throws(()=>engineSpec(parts,{...params,rodLength:95}));
});
