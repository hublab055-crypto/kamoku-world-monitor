import test from "node:test";
import assert from "node:assert/strict";
import {newShipyard,restoreShipyard,shipyardAction,activeYardShip,shipLength,YARD_SLOTS,YARD_MATERIALS,YARD_MAX_LENGTH,shipRatings,allInstalled,jobProgress} from "../shipyard.mjs";
import {shipyardGeometry,shipyardCraneGeometry,shipyardShipGeometry} from "../shipyard-geometry.mjs";
import {portNearby,issueVisitPass,SHIPYARD_SERVICE} from "../carrier-port.mjs";
import {STATION_ID} from "../space-station.mjs";
import {restoreMarket} from "../workshop-market.mjs";
let time=1000;
const wallet=()=>({balance:500000,shipyard:newShipyard()});
function act(m,k,args={},persist=()=>{}){const r=shipyardAction(m,k,args,persist,time);assert.equal(r.ok,true,r.message);return r;}
function finish(m){assert.ok(m.shipyard.job);time=m.shipyard.job.end+1;act(m,"tick");}
function build(m,template="cargo"){
 act(m,"new",{template,name:"UE 試験艦"});const id=activeYardShip(m.shipyard).id;
 for(let i=0;i<3;i++){act(m,"structure");assert.equal(activeYardShip(m.shipyard).structure,i);finish(m);assert.equal(activeYardShip(m.shipyard).structure,i+1);}
 for(const slot of Object.keys(YARD_SLOTS)){
  act(m,"fabricate",{slot,variant:"standard"});finish(m);const p=m.shipyard.spares.find(p=>p.slot===slot);
  act(m,"fit",{id:p.id});assert.ok(!m.shipyard.spares.some(x=>x.id===p.id));finish(m);assert.equal(activeYardShip(m.shipyard).modules[slot].id,p.id);
 }
 act(m,"commission");assert.ok(activeYardShip(m.shipyard).commissioned);assert.equal(activeYardShip(m.shipyard).id,id);return id;
}
test("old workshop market gets one starter kit and can construct a full individual 180m ship without free duplication",()=>{
 const m=restoreMarket({balance:10000});const id=build(m);
 assert.equal(shipLength(activeYardShip(m.shipyard)),180);
 assert.equal(m.balance,10000);assert.deepEqual(m.shipyard.materials,{structural:2,equipment:3,electronics:3});
 assert.equal(new Set(Object.values(activeYardShip(m.shipyard).modules).map(p=>p.id)).size,5);
 const restored=restoreMarket(JSON.parse(JSON.stringify(m)));assert.equal(activeYardShip(restored.shipyard).id,id);
 assert.deepEqual(restored.shipyard.materials,m.shipyard.materials);
});
test("paid material and job transactions roll back together on storage failure or poor balance",()=>{
 const m=wallet(),before=JSON.stringify(m);assert.equal(shipyardAction(m,"buy",{material:"structural",quantity:2},()=>{throw Error("storage");},time).ok,false);
 assert.equal(JSON.stringify(m),before);act(m,"buy",{material:"structural",quantity:2});assert.equal(m.balance,500000-2*YARD_MATERIALS.structural.price);
 m.balance=1;assert.equal(shipyardAction(m,"buy",{material:"electronics",quantity:1},()=>{},time).ok,false);
 act(m,"new",{template:"cargo"});const previous=JSON.stringify(m);assert.equal(shipyardAction(m,"structure",{},()=>{throw Error("storage");},time).ok,false);assert.equal(JSON.stringify(m),previous);
});
test("a pending job restores without consuming twice or duplicating a reserved part",()=>{
 const m=wallet();act(m,"new",{template:"cargo"});for(let i=0;i<3;i++){act(m,"structure");finish(m);}
 act(m,"fabricate",{slot:"propulsion",variant:"standard"});finish(m);
 const part=m.shipyard.spares[0];act(m,"fit",{id:part.id});
 assert.equal(jobProgress(m.shipyard.job,time),0);assert.equal(m.shipyard.spares.length,0);
 assert.equal(shipyardAction(m,"fit",{id:part.id},()=>{},time).ok,false);
 m.shipyard=restoreShipyard(JSON.parse(JSON.stringify(m.shipyard)));assert.equal(m.shipyard.job.part.id,part.id);
 finish(m);assert.equal(activeYardShip(m.shipyard).modules.propulsion.id,part.id);
 assert.equal(shipyardAction(m,"tick",{},()=>{throw Error("should not save");},time).changed,false);
 assert.equal(m.shipyard.spares.length,0);
});
test("upgrading returns original serialized module and permits reuse after removal",()=>{
 const m=wallet();build(m);const before=activeYardShip(m.shipyard),old=before.modules.propulsion;
 act(m,"buy",{material:"structural",quantity:10});act(m,"buy",{material:"equipment",quantity:10});act(m,"buy",{material:"electronics",quantity:10});
 act(m,"fabricate",{slot:"propulsion",variant:"enhanced"});finish(m);
 const enhanced=m.shipyard.spares.find(p=>p.variant==="enhanced");act(m,"fit",{id:enhanced.id});finish(m);
 let ship=activeYardShip(m.shipyard);assert.equal(ship.modules.propulsion.id,enhanced.id);assert.equal(m.shipyard.spares[0].id,old.id);assert.equal(shipRatings(ship).propulsion,195);
 act(m,"remove",{slot:"propulsion"});finish(m);assert.equal(allInstalled(activeYardShip(m.shipyard)),false);
 assert.equal(m.shipyard.spares.length,2);
 act(m,"fit",{id:old.id});finish(m);ship=activeYardShip(m.shipyard);assert.equal(ship.modules.propulsion.id,old.id);assert.equal(shipRatings(ship).propulsion,130);
 assert.deepEqual(m.shipyard.spares.map(p=>p.id),[enhanced.id]);
});
test("extension, reinforcement, storage and recall persist the same vessel and limits",()=>{
 const m=wallet();const id=build(m);act(m,"buy",{material:"structural",quantity:60});act(m,"buy",{material:"equipment",quantity:20});
 for(let i=0;i<5;i++){act(m,"extend");finish(m);}
 assert.equal(shipLength(activeYardShip(m.shipyard)),YARD_MAX_LENGTH);
 assert.equal(shipyardAction(m,"extend",{},()=>{},time).ok,false);
 act(m,"reinforce");finish(m);const ship=activeYardShip(m.shipyard);assert.equal(shipRatings(ship).integrity,135);assert.equal(shipRatings(ship).cargo,13500);
 act(m,"store");assert.equal(activeYardShip(m.shipyard),null);act(m,"new",{template:"colony"});const draft=activeYardShip(m.shipyard).id;
 act(m,"store");act(m,"recall",{id});assert.equal(activeYardShip(m.shipyard).id,id);assert.equal(shipLength(activeYardShip(m.shipyard)),330);
 act(m,"store");act(m,"recall",{id:draft});act(m,"cancel-plan");assert.equal(m.shipyard.ships.length,1);
});
test("station-only yard access is gated by visitor pass and proximity",()=>{
 const p={x:0,z:SHIPYARD_SERVICE.z,elapsed:0,pass:null};const d={portId:STATION_ID,berthId:"D-01",visitor:p};
 assert.equal(portNearby(d,32).find(n=>n.id==="shipyard").available,false);p.pass={expires:100};
 assert.equal(portNearby(d,32).find(n=>n.id==="shipyard").available,true);p.x=20;
 assert.equal(portNearby(d,32).find(n=>n.id==="shipyard").available,false);
 assert.ok(!portNearby({...d,portId:"fleet-carrier"},32).some(n=>n.id==="shipyard"));
});
test("drydock and crane have finite geometry, and shell geometry reflects structure and real components",()=>{
 const m=wallet();act(m,"new",{template:"cargo"});act(m,"structure");finish(m);
 const keel=shipyardShipGeometry(activeYardShip(m.shipyard));act(m,"structure");finish(m);
 const frame=shipyardShipGeometry(activeYardShip(m.shipyard));act(m,"structure");finish(m);
 const hull=shipyardShipGeometry(activeYardShip(m.shipyard));
 act(m,"fabricate",{slot:"bridge",variant:"standard"});finish(m);act(m,"fit",{id:m.shipyard.spares[0].id});finish(m);
 const outfitted=shipyardShipGeometry(activeYardShip(m.shipyard));
 assert.ok(keel.indices.length<frame.indices.length&&hull.indices.length<outfitted.indices.length);
 for(const g of [shipyardGeometry(),shipyardCraneGeometry(),keel,frame,hull,outfitted]){
  assert.ok(g.positions.every(Number.isFinite));assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
  assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3&&i<65536));
  assert.ok(Math.max(...g.positions.filter((_,i)=>i%3===1))<62);
 }
});
