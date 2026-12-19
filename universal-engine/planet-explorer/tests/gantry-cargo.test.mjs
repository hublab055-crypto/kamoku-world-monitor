import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {HangarHandling,handlingAction,CRANE_TRAVEL} from "../hangar-handling.mjs";
import {ManualMachine} from "../manual-machining.mjs";
import {WorkshopParts} from "../workshop-parts.mjs";
import {GANTRY_STATIONS,pickCargo,placeCargo,sourceItems} from "../gantry-cargo.mjs";
const stock=()=>{const m=new ManualMachine("mill");return m.exportStock();};
function setup(){
 const m=new HangarBuggy(),inventory=new WorkshopParts(),items={assembly:[],machine:[]};let fail=false,saved=null;
 const ledger={inventory,save(data){if(fail)throw Error("save failure");saved=structuredClone(data);},gantry:{
  items(k){return items[k];},read(k,id){return items[k].find(i=>i.id===id);},ownedIds(){return Object.values(items).flat().map(p=>p.id);},
  take(k,id){const i=items[k].findIndex(p=>p.id===id);if(i<0)throw Error("missing");items[k].splice(i,1);},
  put(k,p){items[k].push(p);},capture(){return structuredClone(items);},restore(s){Object.assign(items,s);},
  save(data){ledger.save(data);}
 }};
 const item=inventory.add(stock(),"試験ワーク");m.handling.selectHand("jaw2");
 const go=k=>{assert.equal(handlingAction(m,ledger,h=>h.gotoStation(k)).ok,true);for(let i=0;m.handling.transit&&i<200;i++)m.handling.tick(.2);assert.equal(m.handling.transit,null);};
 return {m,ledger,item,items,go,failSave:()=>{fail=true;},saved:()=>saved};
}
test("all five station handoffs keep a single workpiece ID; carried shape reloads",()=>{
 const {m,ledger,item,items,go,saved}=setup(),id=item.id;
 for(const [from,to] of [["shelf","floor"],["floor","service"],["service","assembly"],["assembly","machine"],["machine","shelf"]]){
  const r=pickCargo(m,ledger,from,id);assert.equal(r.ok,true,r.message);
  assert.equal(m.handling.cargo.id,id);assert.equal(sourceItems(m,ledger,from).some(p=>p.id===id),false);
  const restored=new HangarHandling(saved().handling);assert.equal(restored.cargo.id,id);assert.ok(restored.cargoGeometry.w>0);
  go(to);const result=placeCargo(m,ledger,to);assert.equal(result.ok,true,result.message);
  assert.equal(m.handling.cargo,null);
  assert.equal(sourceItems(m,ledger,to).filter(p=>p.id===id).length,1);
 }
 assert.equal(ledger.inventory.items.length,1);assert.equal(ledger.inventory.items[0].id,id);assert.equal(items.machine.length,0);
});
test("save failure restores the original source and crane custody",()=>{
 const {m,ledger,item,failSave}=setup(),before=m.snapshot();failSave();
 const r=pickCargo(m,ledger,"shelf",item.id);assert.equal(r.ok,false);
 assert.deepEqual(m.snapshot(),before);assert.equal(ledger.inventory.items[0].id,item.id);
});
test("failed destination save retains carried item and does not clone it",()=>{
 const {m,ledger,item,items,go,failSave}=setup();assert.ok(pickCargo(m,ledger,"shelf",item.id).ok);go("assembly");failSave();
 assert.equal(placeCargo(m,ledger,"assembly").ok,false);assert.equal(m.handling.cargo.id,item.id);assert.equal(items.assembly.length,0);
});
test("transport checks, stop, and destination timing",()=>{
 const {m,ledger,item}=setup();assert.ok(pickCargo(m,ledger,"shelf",item.id).ok);
 assert.throws(()=>m.handling.selectHand("jaw3"));assert.equal(placeCargo(m,ledger,"assembly").ok,false);
 m.handling.gotoStation("assembly");assert.ok(m.handling.transit);
 m.handling.stopped=true;const before=m.handling.transit.elapsed;m.handling.tick(.2);assert.equal(m.handling.transit.elapsed,before);
 assert.equal(placeCargo(m,ledger,"assembly").ok,false);m.handling.stopped=false;
 for(let i=0;m.handling.transit&&i<200;i++)m.handling.tick(.2);assert.ok(placeCargo(m,ledger,"assembly").ok);
});
test("all station centers are in travel; three-jaw and rigid arm meshes are present",()=>{
 const h=new HangarHandling(),m=new HangarBuggy();
 for(const p of Object.values(GANTRY_STATIONS)){assert.ok(p.x>=CRANE_TRAVEL.minX&&p.x<=CRANE_TRAVEL.maxX);assert.ok(p.z>=CRANE_TRAVEL.minZ&&p.z<=CRANE_TRAVEL.maxZ);}
 h.selectHand("jaw3");assert.equal(h.visuals(m.floor).filter(p=>p.id.startsWith("crane-jaw")).length,3);
});
