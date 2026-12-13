import test from "node:test";
import assert from "node:assert/strict";
import {newYard,restoreYard,fabricate,install,recover,changeOccupancy,commitYard} from "../carrier-yard.mjs";
const p=(x,z=0,deck=0)=>({x,z,deck});
const make=(y,pos,kind,id)=>install(fabricate(y,kind,id),pos,id);
test("yard consumes a uniquely manufactured item and recovers the same item",()=>{
 let y=fabricate(newYard(),"structure","a");
 assert.throws(()=>fabricate(y,"structure","a"));
 assert.throws(()=>install(y,p(1),"a"));
 assert.equal(y.inventory.length,1);
 y=install(y,p(0),"a");
 assert.equal(y.inventory.length,0);
 assert.throws(()=>fabricate(y,"structure","a"));
 y=make(y,p(0),"dock","b");
 y=recover(y,p(0));assert.deepEqual(y.inventory,[{id:"b",kind:"dock"}]);
 y=recover(y,p(0));assert.deepEqual(y.inventory,[{id:"b",kind:"dock"},{id:"a",kind:"structure"}]);
});
test("yard storage restores layout, inventory and occupancy without duplicate identities",()=>{
 let y=newYard();
 y=make(y,p(0),"structure","s0");y=make(y,p(1),"structure","s1");
 y=make(y,p(0),"dock","d");y=make(y,p(1),"market","m");
 y=changeOccupancy(y,p(1),"lease","company-1");
 y=fabricate(y,"housing","h");
 assert.deepEqual(restoreYard(JSON.stringify(y)),y);
 assert.throws(()=>recover(y,p(1)));
 const invalid=structuredClone(y);invalid.inventory.push({id:"s0",kind:"structure"});
 assert.throws(()=>restoreYard(JSON.stringify(invalid)));
 assert.throws(()=>restoreYard("bad json"));
});
test("yard save errors do not mutate the prior inventory or city",()=>{
 const old=newYard(),next=fabricate(old,"structure","a");
 assert.throws(()=>commitYard({setItem(){throw Error("quota");}},"key",next),/quota/);
 assert.equal(old.inventory.length,0);
 const storage=new Map();
 assert.equal(commitYard({setItem:(k,v)=>storage.set(k,v)},"key",next),next);
 assert.deepEqual(restoreYard(storage.get("key")),next);
});

test("restore remains valid after removing an early block with an alternative connection",()=>{
 let y=newYard();
 for(const [pos,id] of [[p(0),"a"],[p(1),"b"],[p(2),"c"],[p(2,1),"d"],[p(1,1),"e"],[p(0,1),"f"]])y=make(y,pos,"structure",id);
 y=recover(y,p(1));
 assert.deepEqual(restoreYard(JSON.stringify(y)),y);
});
