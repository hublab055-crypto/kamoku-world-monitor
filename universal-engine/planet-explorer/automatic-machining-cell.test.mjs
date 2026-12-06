import test from "node:test";
import assert from "node:assert/strict";
import {FiveAxisMachine} from "./manual-machining.mjs";
import {WorkshopParts,encodeStock} from "./workshop-parts.mjs";
import {exchangeMountedWorkpiece,detachMountedWorkpiece} from "./workshop-local-controls.mjs";
import {measureDatum,applyDatum} from "./machining-datum.mjs";
import {TeachProgram,validateTeach} from "./machining-teach.mjs";
import {AutomaticCell,validateCellProgram} from "./automatic-machining-cell.mjs";
const options={shape:"circle",count:8,zOffset:0,origin:"center"};
const program={version:1,name:"穴加工",entry:"N1",start:{xyz:[0,0,5],angle:0,tool:"live-mill",diameter:3,rpm:0,cRPM:30,profile:5,toolAngle:0,shape:"circle",origin:"center",b:0,c:0},nodes:[{id:"N1",op:"startSpindle",args:["mill"],delay:0},{id:"N2",op:"moveDatum",args:[[0,0,-2]],delay:0},{id:"N3",op:"stopSpindle",args:["mill"],delay:0}],links:[{from:"N1",to:"N2"},{from:"N2",to:"N3"}]};
function fixture({failUnload=false}={}){
 const m=new FiveAxisMachine(.05),t=new TeachProgram(m),inv=new WorkshopParts();m.clearStock();const ids=[0,1].map(()=>inv.add(encodeStock(new FiveAxisMachine(.05)),"素材").id);
 let saved=0;
 const cell=new AutomaticCell(m,t,{find:id=>inv.items.find(i=>i.id===id),mount:id=>m.beginWorkExchange({id},()=>{const r=exchangeMountedWorkpiece(m,inv.items.find(i=>i.id===id),inv,()=>{});return r.ok&&m.clampStock();},null),unload:name=>m.beginWorkExchange({id:"out"},()=>!failUnload&&detachMountedWorkpiece(m,name,(s,n)=>inv.add(s,n)).ok,null),checkpoint:()=>{saved++;}});
 const run=()=>{for(let i=0;i<3000&&cell.active;i++){t.tick(.1);if(m.automation){const r=m.advanceAutomation(.1);if(r)cell.automationResult(r);}cell.tick();}assert.equal(cell.active,false);};
 return {m,t,inv,ids,cell,run,saved:()=>saved};
}
test("automatic cell probes, cuts, and unloads two unique pieces",()=>{const f=fixture();f.cell.start({program,ids:f.ids,options});f.run();assert.equal(f.cell.phase,"done",f.cell.error);assert.deepEqual(f.cell.finished,f.ids);assert.equal(f.m.count(),0);assert.deepEqual(f.inv.items.map(i=>i.id),f.ids);assert.ok(f.inv.items.every(i=>i.name.startsWith("完成品")));assert.ok(f.saved()>=2);for(const i of f.inv.items){const q=new FiveAxisMachine(.05);q.clearStock();assert.ok(q.mountStock(i.stock).ok);assert.ok(q.volume()<q.initialVolume);}});
test("cell aborts on unload error without consuming next item",()=>{const f=fixture({failUnload:true});f.cell.start({program,ids:f.ids,options});f.run();assert.equal(f.cell.phase,"fault");assert.equal(f.m.individualId,f.ids[0]);assert.equal(f.inv.items.length,1);assert.equal(f.inv.items[0].id,f.ids[1]);assert.equal(f.cell.finished.length,0);assert.equal(f.m.running,false);});
test("cell rejects duplicate queue, legacy recording, mismatched origin and clamp release",()=>{const f=fixture();assert.throws(()=>f.cell.start({program,ids:[f.ids[0],f.ids[0]],options}));assert.throws(()=>validateCellProgram({...program,start:null},options));assert.throws(()=>validateCellProgram(program,{...options,origin:"corner"}));const p=JSON.parse(JSON.stringify(program));p.nodes[0].op="clampStock";p.nodes[0].args=[false];assert.throws(()=>validateCellProgram(p,options));assert.equal(f.inv.items.length,2);});
test("REC captures measured G54 safe start and records absolute datum move",()=>{const m=new FiveAxisMachine(.05);m.clampStock();m.setTool("probe");applyDatum(m,measureDatum(m,options));m.setTool("live-mill");const t=new TeachProgram(m);assert.ok(m.moveDatum([0,0,5]));assert.ok(t.record());assert.ok(m.moveDatum([1,0,5]));t.stop();assert.ok(validateTeach(t.program));assert.ok(t.program.start.xyz.every((v,i)=>Math.abs(v-[0,0,5][i])<1e-8));assert.equal(t.program.nodes[0].op,"moveDatum");assert.deepEqual(t.program.nodes[0].args,[[1,0,5]]);});
test("cell emergency stop cancels pending robot motion without inventory mutation",()=>{const f=fixture();f.cell.start({program,ids:f.ids,options});f.cell.tick();assert.ok(f.m.automation);f.cell.abort();assert.equal(f.m.automation,null);assert.equal(f.m.count(),0);assert.deepEqual(f.inv.items.map(i=>i.id),f.ids);});
