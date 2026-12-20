import test from "node:test";
import assert from "node:assert/strict";
import {FactoryRunner,FACTORY_NODES,factoryRecipe} from "../factory-program.mjs";
import {factoryAdapter} from "../factory-ui.mjs";
import {createFactoryMachine} from "../factory-machine.mjs";
import {HangarHandling} from "../hangar-handling.mjs";
import {FloorFabrication} from "../floor-fabrication.mjs";
import {FiveAxisMachine} from "../manual-machining.mjs";
import {WorkshopParts} from "../workshop-parts.mjs";
import {cubeStock100} from "../workshop-starter-stock.mjs";
const nc={kind:"line",axis:"x",length:5,comp:"center",depth:1,step:1,feed:1000};
function setup(count=1){
 const m=new FiveAxisMachine();m.setToolPostAttached(false);m.clearStock();
 const inventory=new WorkshopParts(),ids=Array.from({length:count},(_,i)=>inventory.add(cubeStock100(),"素材"+i).id);
 const state={locked:false,result:null},model={handling:new HangarHandling(),floor:new FloorFabrication(),spec:{},snapshot(){return {handling:this.handling.snapshot()};}};
 const ready=()=>!m.automation&&!m.clamped&&!m.running&&!m.cRunning&&!m.pendingHolder;
 const machine=createFactoryMachine({m,state,ready,close(){},programs:()=>[],currentNC:()=>({...nc})});
 let saves=0;
 const ledger={inventory,save(){saves++;},gantry:{
  ownedIds:()=>[m.individualId],
  items:station=>station==="machine"&&ready()&&!m.empty?[{id:m.individualId,name:m.workpieceName}]:[],
  read(station,id){assert.equal(station,"machine");assert.equal(id,m.individualId);assert.ok(ready());return {id,name:m.workpieceName,stock:m.exportStock()};},
  take(station,id){this.read(station,id);assert.ok(m.clearStock());},
  put(station,item){assert.equal(station,"machine");assert.ok(ready()&&m.empty);const r=m.mountStock(item.stock);if(!r.ok)throw Error(r.message);m.workpieceName=item.name;},
  capture:()=>({...m}),restore:v=>Object.assign(m,v),save(){saves++;}
 }};
 const runner=new FactoryRunner(factoryAdapter(model,ledger,machine));
 const recipe={ids,shape:"box",dest:"shelf",nc};
 function tick(){if(m.automation){const r=m.advanceAutomation(.1);if(r)state.result=r;}model.handling.tick(.1);runner.tick();}
 function until(condition,limit=5000){for(let i=0;i<limit&&!condition();i++)tick();assert.ok(condition(),runner.message);}
 return {m,state,model,ledger,runner,recipe,tick,until,get saves(){return saves;}};
}
test("factory validates duplicate IDs and single-place service destinations",()=>{
 assert.throws(()=>factoryRecipe({ids:["a","a"],shape:"box",dest:"shelf",nc}),/重複/);
 assert.throws(()=>factoryRecipe({ids:["a","b"],shape:"box",dest:"service",nc}),/整備台/);
 assert.throws(()=>factoryRecipe({ids:["a"],shape:"box",dest:"shelf",nc:{kind:"program"}}),/NC/);
});
test("two individual starter cubes use real gantry, probe, ATC and NC operations",()=>{
 const f=setup(2);f.runner.start(f.recipe);f.until(()=>!f.runner.running);
 assert.equal(f.runner.state,"complete",f.runner.message);assert.equal(f.runner.completed,2);
 assert.equal(f.state.locked,false);assert.equal(f.model.handling.cargo,null);assert.ok(f.m.empty);
 assert.deepEqual(f.ledger.inventory.items.map(p=>p.id).sort(),[...f.recipe.ids].sort());
 for(const p of f.ledger.inventory.items){assert.equal(p.stock.individualId,p.id);assert.equal(p.stock.kind,"lathe");const n=new FiveAxisMachine();n.clearStock();assert.ok(n.mountStock(p.stock).ok);assert.ok(n.volume()<p.stock.initialVolume);}
 assert.ok(f.saves>8);
});
test("inspection fault preserves the clamped part and never returns an unqualified part",()=>{
 const f=setup();f.runner.start({...f.recipe,tolerance:{width:1,plusMinus:.001}});f.until(()=>!f.runner.running);
 assert.equal(f.runner.state,"fault",f.runner.message);assert.match(f.runner.message,/外形幅検査不合格/);assert.equal(f.runner.completed,0);
 assert.equal(f.m.individualId,f.recipe.ids[0]);assert.ok(f.m.clamped);assert.equal(f.ledger.inventory.items.length,0);assert.equal(f.state.locked,false);
});
test("stop during NC stops spindle and leaves single owned workpiece",()=>{
 const f=setup();f.runner.start(f.recipe);f.until(()=>f.m.automation?.kind==="nc");
 f.runner.stop();assert.equal(f.runner.state,"stopped");assert.equal(f.m.automation,null);assert.equal(f.m.running,false);
 assert.equal(f.m.individualId,f.recipe.ids[0]);assert.equal(f.ledger.inventory.items.length,0);assert.equal(f.state.locked,false);
});
test("stop during transit leaves the crane stopped with the in-flight part",()=>{
 const f=setup();f.runner.start(f.recipe);f.until(()=>!!f.model.handling.cargo&&!!f.model.handling.transit);
 f.runner.stop();assert.equal(f.runner.state,"stopped");assert.ok(f.model.handling.stopped);
 assert.equal(f.model.handling.cargo.id,f.recipe.ids[0]);assert.equal(f.ledger.inventory.items.length,0);assert.ok(f.m.empty);
});
test("pause waits for the current node and resumes without executing twice",()=>{
 let ended=false,seen=[],released=false;
 const r=new FactoryRunner({acquire(){},execute(op){seen.push(op);if(op==="source")return ()=>ended;},release(){released=true;}});
 r.start({ids:["a"],shape:"box",dest:"shelf",nc});r.tick();r.pause();r.tick();assert.deepEqual(seen,["source"]);
 ended=true;r.tick();r.tick();assert.deepEqual(seen,["source"]);r.pause();for(let i=0;i<FACTORY_NODES.length;i++)r.tick();
 assert.equal(r.state,"complete");assert.equal(seen.length,FACTORY_NODES.length);assert.ok(released);
});
