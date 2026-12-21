import test from "node:test";
import assert from "node:assert/strict";
import {MACHINES,ManualMachine,wheelDelta,nearMachine,N,PITCH,profileRadius,toolsFor,moveMachineAxis,machineAxisValue} from "./manual-machining.mjs";
test("lathe interlocks and material removal",()=>{const l=new ManualMachine("lathe"),n=l.count();assert.equal(l.start(),false);l.move(1,25);assert.equal(l.count(),n);l.clampStock();assert.equal(l.start(),true);assert.equal(l.setTool("drill"),false);assert.equal(l.clampStock(),false);l.move(0,30);assert.ok(l.count()<n);l.stop();l.clampStock();assert.ok(l.store({storeCAD:({parts})=>({ok:parts[0].cadMesh.length>0})},"part").ok);});
test("mill feeds remove material, and different feed paths produce different meshes",()=>{const m=new ManualMachine("mill"),k=m.count(),original=m.part().cadMesh;m.clampStock();m.start();m.move(2,-30);m.move(0,35);assert.ok(m.count()<k);assert.notEqual(m.part().cadMesh,original);});
test("angled drilling removes stock and tap has distinct coarse geometry",()=>{const run=tool=>{const m=new ManualMachine("mill");m.setTool(tool);m.setAngle(30);m.clampStock();m.start();m.move(2,-50);return m;};const d=run("drill"),t=run("tap");assert.ok(d.count()<N**3);assert.ok(t.count()<N**3);assert.notEqual(d.part().cadMesh,t.part().cadMesh);});
test("handwheel wrap and reach",()=>{assert.ok(Math.abs(wheelDelta(3.1,-3.1))<.1);assert.ok(nearMachine({x:MACHINES.mill.x-1.05,z:MACHINES.mill.z},"mill"));assert.equal(nearMachine({x:MACHINES.mill.x-1.05,z:MACHINES.mill.z,seated:true},"mill"),false);});

test("0.5 mm boundary resolution with compressed solid interior",()=>{const m=new ManualMachine("mill");assert.equal(PITCH,.5);assert.equal(m.count(),N**3);assert.equal(m.columns.length,N*N);assert.equal(new Set(m.columns).size,1);assert.equal(m.faces().length,6);m.clampStock();m.start();m.move(2,-5.5);const full=m.count();m.move(2,-.5);assert.ok(m.count()<full);const faces=m.faces();assert.ok(faces.some(f=>f.vertices.some(v=>v[2]===58.5)));assert.ok(faces.every(f=>f.vertices.every(v=>v.every(n=>Number.isInteger(n/PITCH)))));});
test("subsurface removal and no material regrowth",()=>{const m=new ManualMachine("mill");m.setTool("drill");m.clampStock();m.start();m.move(2,-80);const n=m.count();assert.ok(n<N**3);m.move(2,80);assert.equal(m.count(),n);assert.ok(m.columns.some(a=>a.length>0&&a[a.length-1]<N));});

test("cut events and local dimensions follow actual stock",()=>{const l=new ManualMachine("lathe");assert.equal(l.measureAt().diameter,120);l.move(1,25);assert.equal(l.cutEvent,null);l.clampStock();l.start();l.move(0,10);assert.ok(l.cutEvent.removed>0);assert.ok(l.measureAt().diameter<=80);const revision=l.revision;l.stop();l.move(1,-10);assert.equal(l.revision,revision);});
test("asymmetric mill cut preserves mesh origin and local thickness",()=>{const m=new ManualMachine("mill");m.clampStock();m.start();m.move(2,-6);assert.ok(m.measureAt().thickness<120);const q=m.previewPart();assert.deepEqual(q.min,[-60,-60,-60]);assert.deepEqual(q.max,[60,60,60]);assert.equal(q.width,.12);assert.ok(m.cutEvent.removed>0);});

test("form cutters have distinct profiles and remove actual stock",()=>{
 assert.deepEqual(["chamfer","fillet","sphere"].map(t=>profileRadius(t,20,3,5)),[23,21,19]);
 for(const tool of ["chamfer","fillet","sphere"]){const m=new ManualMachine("lathe");assert.ok(m.setTool(tool));m.setProfileSize(5);m.clampStock();assert.ok(m.start());const before=m.volume();m.move(1,35);assert.ok(m.volume()<before);assert.ok(m.cutEvent.removed>0);}
});
test("compound machining preserves clamped stock, locks C while cutting, and indexes asymmetric grooves",()=>{
 const m=new ManualMachine("lathe");m.clampStock();assert.ok(m.setRPM(600));assert.ok(m.start());m.move(1,15);const turned=m.count();m.stop();
 assert.ok(m.setTool("live-mill"));assert.equal(m.rpm,0);assert.equal(m.count(),turned);assert.equal(m.clamped,true);
 assert.ok(m.setCAngle(0));m.diameter=10;assert.ok(m.start());assert.equal(m.setCAngle(90),false);assert.equal(m.setRPM(100),false);m.move(2,-30);const first=m.count();assert.ok(first<turned);m.stop();m.move(2,30);assert.ok(m.setCAngle(90));assert.ok(m.start());m.move(2,-30);assert.ok(m.count()<first);m.stop();assert.equal(m.clamped,true);
});
test("zero RPM prevents turning; C angle wraps; face mill and drill diameter affect geometry",()=>{
 const l=new ManualMachine("lathe");l.clampStock();assert.ok(l.setRPM(0));assert.equal(l.start(),false);assert.ok(l.setCAngle(-90));assert.equal(l.cAngle,270);
 assert.ok(toolsFor("mill").includes("face"));const drill=d=>{const m=new ManualMachine("mill");m.setTool("drill");m.diameter=d;m.clampStock();m.start();m.move(2,-20);return m.count();};assert.ok(drill(10)<drill(5));
 const face=new ManualMachine("mill");face.setTool("face");face.clampStock();assert.ok(face.start());const before=face.count();face.move(2,-6);assert.ok(face.count()<before);
 const precise=new ManualMachine("lathe","micron");assert.equal(precise.setTool("live-mill"),false);
});

import {WorkshopParts} from "./workshop-parts.mjs";
import {nextItem,selectedItem,canLocalAction,canLocalDial,cycleTool,takeStoredWorkpiece,storeMountedWorkpiece,detachMountedWorkpiece,selectableTools,zoomWorkpiecePose,exchangeMountedWorkpiece} from "./workshop-local-controls.mjs";
test("local inventory stores and remounts the same machined geometry",()=>{
 const m=new ManualMachine("lathe"),inv=new WorkshopParts();m.clampStock();m.start();m.move(1,25);m.stop();m.clampStock();const n=m.count(),before=m.previewPart().cadMesh;
 const stored=storeMountedWorkpiece(m,"shaft",(s,name)=>inv.add(s,name));assert.ok(stored.ok);assert.equal(m.count(),0);assert.equal(nextItem(inv.items,null).name,"shaft");
 const r=takeStoredWorkpiece(m,selectedItem(inv.items,stored.item.id),id=>inv.remove(id));assert.ok(r.ok);assert.equal(m.count(),n);assert.equal(m.previewPart().cadMesh,before);assert.equal(m.workpieceName,"shaft");assert.equal(inv.items.length,0);assert.equal(m.clamped,false);
});
test("mount rollback preserves stored item if persistence fails; store interlocks",()=>{
 const m=new ManualMachine("mill"),inv=new WorkshopParts();m.clampStock();assert.equal(storeMountedWorkpiece(m,"block",(s,n)=>inv.add(s,n)).ok,false);m.clampStock();
 const r=storeMountedWorkpiece(m,"block",(s,n)=>inv.add(s,n));assert.ok(r.ok);assert.equal(takeStoredWorkpiece(m,r.item,()=>{throw Error("save failed");}).ok,false);assert.equal(m.empty,true);assert.equal(inv.items.length,1);
});
test("local C and tool controls obey spindle state; zoom leaves geometry unchanged",()=>{
 const m=new ManualMachine("lathe");assert.equal(canLocalDial(m,3),false);m.setRPM(0);assert.ok(canLocalDial(m,3));assert.ok(m.setCAngle(90));m.clampStock();assert.equal(canLocalAction(m,"start"),false);m.setRPM(180);m.start();assert.equal(canLocalAction(m,"tool"),false);assert.equal(cycleTool(m),false);assert.ok(canLocalAction(m,"zoom"));m.stop();assert.ok(cycleTool(m));assert.equal(m.tool,"chamfer");
 const q=m.previewPart(),n=m.count(),rotation=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],zoom=zoomWorkpiecePose({x:3,z:0},q,rotation);assert.ok(zoom.factor>=2);assert.equal(m.count(),n);assert.equal(m.previewPart().cadMesh,q.cadMesh);
});

test("compound XZ lathe, XY table and spindle Z are independently retained",()=>{
 const m=new ManualMachine("lathe"),n=m.count();assert.ok(moveMachineAxis(m,1,10));assert.ok(moveMachineAxis(m,0,15));assert.ok(moveMachineAxis(m,5,20));assert.ok(moveMachineAxis(m,6,-10));assert.ok(moveMachineAxis(m,7,-12));
 const vals=()=>[1,0,5,6,7].map(a=>machineAxisValue(m,a));assert.deepEqual(vals(),[-55,15,20,-10,53]);assert.equal(m.count(),n);assert.ok(m.setTool("live-mill"));assert.deepEqual(vals(),[-55,15,20,-10,53]);assert.ok(moveMachineAxis(m,7,12));assert.deepEqual(vals(),[-55,15,20,-10,65]);assert.ok(m.setTool("turn"));assert.deepEqual(vals(),[-55,15,20,-10,65]);
});
test("dedicated upper Z dial performs milling and leaves turning feeds untouched",()=>{
 const m=new ManualMachine("lathe");assert.ok(m.setTool("live-mill"));m.clampStock();assert.ok(m.start());const n=m.count();assert.ok(moveMachineAxis(m,7,-25));assert.ok(m.count()<n);assert.equal(machineAxisValue(m,1),-65);assert.equal(machineAxisValue(m,0),0);assert.equal(moveMachineAxis(m,1,10),false);
});
test("direct exchange preserves old stock and rolls back on persistence failure",()=>{
 const m=new ManualMachine("lathe"),incoming=new ManualMachine("lathe"),inv=new WorkshopParts();incoming.clampStock();incoming.start();incoming.move(1,30);incoming.stop();incoming.clampStock();const incomingMesh=incoming.previewPart().cadMesh,item=inv.add(incoming.exportStock(),"incoming");
 m.clampStock();m.workpieceName="old";const oldMesh=m.previewPart().cadMesh;
 assert.equal(exchangeMountedWorkpiece(m,item,inv,()=>{throw Error("disk full");}).ok,false);assert.equal(m.previewPart().cadMesh,oldMesh);assert.ok(m.clamped);assert.equal(inv.items[0].id,item.id);
 const r=exchangeMountedWorkpiece(m,item,inv,()=>{});assert.ok(r.ok);assert.equal(m.previewPart().cadMesh,incomingMesh);assert.equal(m.clamped,false);assert.equal(inv.items.length,1);assert.equal(inv.items[0].name,"old");const restored=new ManualMachine("lathe");restored.clearStock();assert.ok(restored.mountStock(inv.items[0].stock).ok);assert.equal(restored.previewPart().cadMesh,oldMesh);
});

test("compound spindle starts are mutually exclusive and stops target the correct spindle",()=>{
 const m=new ManualMachine("lathe");assert.equal(m.startSpindle("mill"),false);m.clampStock();
 assert.ok(m.startSpindle("lathe"));assert.equal(m.canStartSpindle("mill"),false);assert.equal(m.startSpindle("mill"),false);assert.equal(m.stopSpindle("mill"),false);assert.ok(m.stopSpindle("lathe"));
 assert.ok(m.startSpindle("mill"));assert.equal(m.rpm,0);assert.ok(m.canStopSpindle("mill"));assert.equal(m.startSpindle("lathe"),false);assert.equal(m.stopSpindle("lathe"),false);assert.ok(m.stopSpindle("mill"));assert.ok(m.startSpindle("lathe"));
});
test("zero cut is blue contact without material loss; feed into stock removes material",()=>{
 const m=new ManualMachine("mill");m.clampStock();m.start();const initial=m.volume(),rev=m.revision;
 m.move(2,-2);assert.equal(m.cutEvent,null);m.move(2,-3);assert.equal(m.volume(),initial);assert.equal(m.revision,rev);assert.equal(m.cutEvent.zeroCut,true);assert.equal(m.cutEvent.removed,0);const id=m.cutEvent.id;
 m.move(2,-1);assert.ok(m.volume()<initial);assert.equal(m.cutEvent.zeroCut,false);assert.ok(m.cutEvent.removed>0);assert.ok(m.cutEvent.id>id);
});
test("turning zero contact preserves stock and subsequent radial feed cuts",()=>{
 const m=new ManualMachine("lathe");m.clampStock();m.start();const initial=m.volume();m.move(1,5);assert.equal(m.volume(),initial);assert.equal(m.cutEvent.zeroCut,true);m.move(1,1);assert.ok(m.volume()<initial);assert.equal(m.cutEvent.zeroCut,false);
});

test("explicit remove unlocks stopped stock, stores its shape and restores clamp if storage fails",()=>{
 const m=new ManualMachine("lathe"),inv=new WorkshopParts(),volume=m.volume();m.clampStock();
 assert.ok(canLocalAction(m,"store"));assert.equal(detachMountedWorkpiece(m,"part",()=>{throw Error("disk full");}).ok,false);assert.ok(m.clamped);assert.equal(m.volume(),volume);
 assert.ok(m.start());assert.equal(detachMountedWorkpiece(m,"part",(s,n)=>inv.add(s,n)).ok,false);m.stop();
 const r=detachMountedWorkpiece(m,"part",(s,n)=>inv.add(s,n));assert.ok(r.ok);assert.ok(m.empty);assert.equal(m.clamped,false);assert.equal(inv.items.length,1);
 assert.ok(m.mountStock(r.item.stock).ok);assert.equal(m.volume(),volume);
});
test("tool picker supports direct selection and restricts analytic tools",()=>{
 const m=new ManualMachine("lathe");assert.ok(selectableTools(m).includes("live-drill"));assert.ok(m.setTool("live-drill"));assert.equal(m.tool,"live-drill");
 const fine=new ManualMachine("lathe","micron");assert.deepEqual(selectableTools(fine),["turn"]);
});

test("custom rotary bands use their actual diameter and axial length; standard restored on ATC",async()=>{
 const {FiveAxisMachine}=await import("./manual-machining.mjs");
 const {normalizeCustomTool}=await import("./machining-custom-tool.mjs");
 const m=new FiveAxisMachine();
 assert.throws(()=>normalizeCustomTool({name:"bad",bands:[[3,8],[2,4]]}));
 assert.equal(m.setTool("live-mill"),true);
 assert.equal(m.setCustomTool({name:"T",bands:[[3,16],[20,6]]}),false);
 m.position[2]=300;
 assert.equal(m.setCustomTool({name:"T",bands:[[3,16],[20,6]]}),true);
 assert.equal(m.diameter,16);
 const hits=[];const orig=m.cutTiltedLiveSweep;
 m.cutTiltedLiveSweep=function(a,b,part){if(part){hits.push(part);return 1;}return orig.call(this,a,b);};
 assert.equal(m.cutTiltedLiveSweep([0,0,0],[1,0,0]),2);
 assert.deepEqual(hits.map(b=>[b.start,b.end,b.diameter]),[[0,3,16],[3,20,6]]);
 assert.equal(m.setTool("probe"),true);
 assert.equal(m.customTool,null);assert.equal(m.diameter,20);
});

test("wax flat fixture holds the same workpiece while cutting and requires explicit release",()=>{
 const m=new ManualMachine("mill"),id=m.individualId,inv=new WorkshopParts();
 assert.equal(m.start(),false);assert.ok(m.bondWax());assert.equal(m.waxBond.area,14400);assert.equal(m.individualId,id);
 assert.equal(m.clampStock(),false);assert.equal(m.load(),false);assert.equal(m.clearStock(),false);
 assert.equal(canLocalAction(m,"store"),false);assert.equal(detachMountedWorkpiece(m,"bonded",(s,n)=>inv.add(s,n)).ok,false);
 const other=new ManualMachine("mill"),item=inv.add(other.exportStock(),"other");
 assert.equal(exchangeMountedWorkpiece(m,item,inv,()=>{}).ok,false);
 assert.ok(m.start());assert.equal(m.releaseWax(),false);const before=m.volume();m.move(2,-10);assert.ok(m.volume()<before);m.stop();
 const mesh=m.previewPart().cadMesh;assert.ok(m.releaseWax());assert.equal(m.clamped,false);assert.equal(m.individualId,id);assert.equal(m.previewPart().cadMesh,mesh);
 assert.ok(detachMountedWorkpiece(m,"bonded",(s,n)=>inv.add(s,n)).ok);
});
test("wax fixture rejects unsupported and non-contact stock",()=>{
 const m=new ManualMachine("mill",.05);m.clampStock();assert.equal(m.bondWax(),false);m.clampStock();
 m.columns=m.columns.map(()=>[1,m.grid.n]);assert.equal(m.waxContactArea(),0);assert.equal(m.bondWax(),false);
 assert.equal(new ManualMachine("lathe").bondWax(),false);assert.equal(new ManualMachine("mill","micron").bondWax(),false);
});

import {splitComponents,harvestComponents} from "./machining-multi-part.mjs";
test("through-cut strips produce three separately recoverable parts with conserved material",()=>{
 const m=new ManualMachine("mill",.05),inv=new WorkshopParts(),g=m.grid,id=m.individualId;
 for(let y=0;y<g.n;y++)for(const x of [79,80,159,160])m.remove(x,y,0,g.n);
 const before=m.volume(),parts=splitComponents(m);assert.equal(parts.length,3);
 assert.ok(Math.abs(parts.reduce((a,c)=>a+c.volume,0)-before)<1e-6);
 m.clampStock();assert.throws(()=>splitComponents(m));m.clampStock();
 const failed=harvestComponents(m,[1,3],inv,()=>{throw Error("disk full")},"lot");assert.equal(failed.ok,false);assert.equal(inv.items.length,0);assert.equal(m.volume(),before);assert.equal(m.individualId,id);
 const r=harvestComponents(m,[1,3],inv,()=>{},"lot");assert.ok(r.ok);assert.equal(r.remaining,1);assert.equal(inv.items.length,2);assert.equal(m.individualId,id);assert.equal(splitComponents(m).length,1);
 let total=m.volume();for(const item of inv.items){const t=new ManualMachine("mill",.05);t.clearStock();assert.ok(t.mountStock(item.stock).ok);assert.notEqual(t.individualId,id);assert.equal(splitComponents(t).length,1);total+=t.volume();}
 assert.ok(Math.abs(total-before)<1e-6);assert.notEqual(inv.items[0].id,inv.items[1].id);
});
test("all separated parts are removed from original stock; stale selection and wax bond block harvesting",()=>{
 const m=new ManualMachine("mill",.05),g=m.grid,inv=new WorkshopParts(),id=m.individualId;
 assert.equal(harvestComponents(m,[1],inv,()=>{}).ok,false);
 for(let y=0;y<g.n;y++)m.remove(120,y,0,g.n);
 assert.equal(splitComponents(m).length,2);
 assert.equal(harvestComponents(m,[1,2],inv,()=>{},"lot",m.revision-1,id).ok,false);
 assert.ok(m.bondWax());assert.throws(()=>splitComponents(m));assert.ok(m.releaseWax());
 assert.ok(harvestComponents(m,[1,2],inv,()=>{},"lot").ok);assert.equal(m.count(),0);assert.ok(m.empty);assert.equal(inv.items.length,2);assert.ok(inv.items.every(i=>i.stock.sourceIndividualId===id));
});
test("components use face adjacency rather than diagonal or edge contact",()=>{
 const m=new ManualMachine("mill",.05),g=m.grid;m.columns=Array.from({length:g.n*g.n},()=>[]);m.columns[g.idx(1,1)]=[0,2,4,6];m.columns[g.idx(2,1)]=[2,4];m.columns[g.idx(2,2)]=[2,4];m.volumeCells=8;m.volumeMM=8*g.pitch**3;
 const parts=splitComponents(m);assert.equal(parts.length,3);assert.deepEqual(parts.map(c=>c.count).sort((a,b)=>a-b),[2,2,4]);
});



import {WaxHotplate,HOTPLATE_TARGET,HOTPLATE_SAFE,HOTPLATE,nearHotplate} from "./wax-hotplate.mjs";
test("hotplate requires heat and cooling before bonding or release; stock identity and geometry retained",()=>{
 const m=new ManualMachine("mill",.05),h=new WaxHotplate(m),id=m.individualId,mesh=m.previewPart().cadMesh;
 const advance=stage=>{for(let n=0;n<40&&h.stage!==stage;n++)h.tick(.5);assert.equal(h.stage,stage);};
 assert.ok(nearHotplate({x:HOTPLATE.x-1,z:HOTPLATE.z}));
 assert.equal(nearHotplate({x:0,z:0}),false);
 assert.ok(h.place());assert.equal(m.waxHotplate,true);assert.equal(m.bondWax(),false);assert.equal(m.load(),false);
 assert.equal(m.clearStock(),false);assert.equal(m.clampStock(),false);assert.equal(m.move(2,-5),false);
 assert.equal(canLocalAction(m,"mount",{}),false);assert.equal(canLocalAction(m,"store"),false);assert.throws(()=>m.exportStock());
 assert.ok(h.next());assert.equal(h.next(),false);advance("ready");assert.equal(h.temperature,HOTPLATE_TARGET);
 assert.ok(h.next());assert.equal(h.next(),false);advance("done");assert.ok(h.temperature<=HOTPLATE_SAFE);assert.equal(m.clamped,false);
 assert.ok(h.next());assert.equal(m.waxHotplate,false);assert.ok(m.waxBond);assert.ok(m.start());assert.equal(h.place(),false);m.stop();
 assert.ok(h.place());assert.equal(h.operation,"release");assert.equal(m.start(),false);assert.equal(m.releaseWax(),false);assert.ok(h.next());advance("ready");assert.ok(h.next());advance("done");assert.ok(h.next());
 assert.equal(m.waxBond,null);assert.equal(m.clamped,false);assert.equal(m.individualId,id);assert.deepEqual(m.previewPart().cadMesh,mesh);
});
test("hotplate cancel returns original clamp state, and refuses unsupported stock",()=>{
 const m=new ManualMachine("mill",.05),h=new WaxHotplate(m);
 m.clampStock();assert.equal(h.place(),false);m.clampStock();assert.ok(h.place());assert.ok(h.next());h.tick(.5);assert.ok(h.cancel());h.tick(.5);assert.equal(h.stage,"done");assert.ok(h.next());assert.equal(m.clamped,false);
 assert.ok(m.bondWax());assert.ok(h.place());assert.ok(h.cancel());h.tick(.5);assert.ok(h.next());assert.ok(m.waxBond);assert.ok(m.clamped);
 assert.equal(new WaxHotplate(new ManualMachine("lathe")).place(),false);assert.equal(new WaxHotplate(new ManualMachine("mill","micron")).place(),false);
});
