import test from "node:test";
import assert from "node:assert/strict";
import {createCity,buildCell,fitRoom,route,leaseRoom,endLease,moveIn,moveOut,removeFitout,dismantleCell,cityReport} from "../carrier-city.mjs";
const p=(x,z=0,deck=0)=>({x,z,deck});
const block=(s,pos,id)=>buildCell(s,pos,{id,kind:"structure"});
const room=(s,pos,kind,id)=>fitRoom(s,pos,kind,{id,kind});
function city(){
 let s=createCity("carrier-1");
 for(const [pos,id] of [[p(0),"s0"],[p(1),"s1"],[p(2),"s2"],[p(1,1),"s3"],[p(1,-1),"s4"],[p(1,0,1),"s5"],[p(2,0,1),"s6"]])s=block(s,pos,id);
 for(const [pos,kind,id] of [[p(0),"dock","r0"],[p(1),"lift","r1"],[p(2),"market","r2"],[p(1,1),"guild","r3"],[p(1,-1),"company","r4"],[p(1,0,1),"lift","r5"],[p(2,0,1),"housing","r6"]])s=room(s,pos,kind,id);
 return s;
}
test("unique blocks, connected construction, upper support and safe dismantling",()=>{
 let s=block(createCity("x"),p(0),"a");
 assert.throws(()=>block(s,p(2),"b"));
 assert.throws(()=>block(s,p(1),"a"));
 assert.throws(()=>block(s,p(1,0,1),"b"));
 s=block(s,p(1),"b");s=block(s,p(2),"c");
 assert.throws(()=>dismantleCell(s,p(1)));
 const out=dismantleCell(s,p(2));
 assert.equal(out.recovered.id,"c");assert.equal(out.state.cells.length,2);
 assert.equal(s.cells.length,3);
});
test("public paths and paired lifts link dock to upper deck",()=>{
 const s=city();
 assert.deepEqual(route(s,p(0),p(2,0,1)),["0,0,0","1,0,0","1,0,1","2,0,1"]);
 assert.equal(route(s,p(0),p(10)),null);
 assert.equal(route(removeFitout(s,p(1,0,1)).state,p(0),p(2,0,1)),null);
});
test("tenants and residents require access; occupied access cannot be removed",()=>{
 let s=city();s=leaseRoom(s,p(2),{id:"merchant",kind:"market"});
 s=leaseRoom(s,p(1,1),{id:"guild-a",kind:"guild"});
 s=leaseRoom(s,p(1,-1),{id:"company-a",kind:"company"});
 s=moveIn(s,p(2,0,1),"npc-1");
 assert.throws(()=>moveIn(s,p(2,0,1),"npc-1"));
 assert.throws(()=>leaseRoom(s,p(2),{id:"b",kind:"market"}));
 assert.throws(()=>removeFitout(s,p(1)));
 assert.throws(()=>removeFitout(s,p(2,0,1)));
 assert.throws(()=>endLease(s,p(2),"wrong"));
 assert.equal(cityReport(s).tenants,3);assert.equal(cityReport(s).population,1);
 s=moveOut(s,p(2,0,1),"npc-1");s=endLease(s,p(2),"merchant");
 assert.equal(removeFitout(s,p(2)).recovered.id,"r2");
 assert.equal(cityReport(s).readyForCity,false);
});
test("basic city readiness requires accessible essential rooms",()=>{
 let s=createCity("ready");
 for(let x=0;x<5;x++)s=block(s,p(x),"s"+x);
 for(let x=1;x<4;x++)s=block(s,p(x,1),"b"+x);
 for(let x=0;x<5;x++)s=room(s,p(x),x===0?"dock":"corridor","f"+x);
 for(const [x,kind] of [[1,"bridge"],[2,"power"],[3,"lifeSupport"]])s=room(s,p(x,1),kind,"r"+x);
 assert.equal(cityReport(s).readyForCity,true);
 assert.equal(cityReport(removeFitout(s,p(2,1)).state).readyForCity,false);
});
