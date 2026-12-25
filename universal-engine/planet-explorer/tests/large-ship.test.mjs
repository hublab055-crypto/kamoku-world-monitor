import test from "node:test";
import assert from "node:assert/strict";
import {newShipyard,shipyardAction,shipRatings,restoreShipyard,shipLength,shipDesign,activeYardShip,YARD_SLOTS,phaseRecipe} from "../shipyard.mjs";
import {createLargeSession,stepLargeShip,largeAction,largeLayout,largeNearby,flightSpeed,speedLimit,canLeaveLargeShip,protectedPosition,LARGE_DOCK,LARGE_GATE} from "../large-ship.mjs";
import {largeInteriorGeometry} from "../large-ship-geometry.mjs";
import {shipyardShipGeometry} from "../shipyard-geometry.mjs";
import {restoreVisitor,leaveCarrierDeck} from "../carrier-port.mjs";
const spec={id:"Y-S-1",length:180,width:50,propulsion:130};
const ready=(template="cargo")=>{
 const y=newShipyard(),s={id:"Y-S-1",name:"試験艦",template,structure:3,extensions:0,commissioned:true,reinforced:false,modules:Object.fromEntries(Object.keys(YARD_SLOTS).map((slot,i)=>[slot,{id:"Y-P-"+(i+2),slot,variant:"standard"}]))};
 y.ships=[s];y.dockId=s.id;y.sequence=6;return {balance:100000,shipyard:y};
};
function run(s,sp,until,max=12000,input={}){for(let i=0;i<max&&!until();i++)stepLargeShip(s,sp,.1,input);assert.ok(until(),s.stage+" "+s.position);}
function helm(s,sp){const l=largeLayout(sp);s.person={...l.helm,yaw:0,pitch:0};assert.ok(largeAction(s,sp,"sit").ok);}
test("walk through deck partitions, use central lift, and board helm only in reach",()=>{
 const s=createLargeSession(spec);assert.ok(canLeaveLargeShip(s,spec));assert.equal(largeAction(s,spec,"sit").ok,false);
 run(s,spec,()=>largeNearby(s,spec).lift,200,{forward:1});assert.ok(largeAction(s,spec,"lift").ok);
 assert.equal(s.person.deck,1);run(s,spec,()=>largeNearby(s,spec).helm,200,{forward:1});assert.ok(largeAction(s,spec,"sit").ok);assert.equal(canLeaveLargeShip(s,spec),false);
});
test("partition collision blocks side paths and walls; center doorway remains usable",()=>{
 const s=createLargeSession(spec),l=largeLayout(spec);s.person.x=6;
 for(let i=0;i<250;i++)stepLargeShip(s,spec,.1,{forward:1});
 assert.ok(s.person.z>l.partitions[1]);s.person.x=0;
 run(s,spec,()=>s.person.z<l.partitions[1]-2,20,{forward:1});
 for(let i=0;i<400;i++)stepLargeShip(s,spec,.1,{forward:1});assert.ok(s.person.z>=-l.end+.5);
});
test("all sizes can depart, translate and steer, brake and safely return without duplicating the ship",()=>{
 for(const sp of [spec,{...spec,length:330,width:84}]){
  const s=createLargeSession(sp);helm(s,sp);assert.ok(largeAction(s,sp,"launch").ok);
  run(s,sp,()=>s.stage==="manual");assert.deepEqual(s.position,LARGE_GATE);assert.equal(protectedPosition(s.position,sp),false);
  for(let i=0;i<100;i++)stepLargeShip(s,sp,.1,{forward:1,lift:1,turn:.3});
  assert.ok(flightSpeed(s)>10&&flightSpeed(s)<=speedLimit(sp)+1);assert.ok(s.fuel<100);assert.ok(s.yaw>.2);
  run(s,sp,()=>flightSpeed(s)<.1,100,{forward:1,brake:true});
  assert.ok(largeAction(s,sp,"return").ok);run(s,sp,()=>s.stage==="docked");
  assert.deepEqual(s.position,LARGE_DOCK);assert.ok(largeAction(s,sp,"stand").ok);assert.equal(canLeaveLargeShip(s,sp),false);
 }
});
test("manual collision envelope blocks station approach and automatic low-fuel return succeeds",()=>{
 const s=createLargeSession(spec);helm(s,spec);largeAction(s,spec,"launch");run(s,spec,()=>s.stage==="manual");
 for(let i=0;i<800;i++)stepLargeShip(s,spec,.1,{forward:-1});
 assert.equal(protectedPosition(s.position,spec),false);assert.ok(s.position[2]<-290);
 s.fuel=7;stepLargeShip(s,spec,.1,{});assert.equal(s.stage,"return-vertical");run(s,spec,()=>s.stage==="docked");
});
test("ledger restores live vessel session, rejects refit while aboard and persists fuel on leaving",()=>{
 const m=ready();assert.ok(shipyardAction(m,"board").ok);const s=m.shipyard.session;const initial=s.shipId;
 assert.equal(shipyardAction(m,"store").ok,false);assert.equal(shipyardAction(m,"remove",{slot:"bridge"}).ok,false);
 s.fuel=54;let saved;assert.ok(shipyardAction(m,"large-save",{},()=>saved=JSON.stringify(m.shipyard)).ok);
 m.shipyard=restoreShipyard(JSON.parse(saved));assert.equal(m.shipyard.session.shipId,initial);assert.equal(m.shipyard.session.fuel,54);
 assert.equal(shipyardAction(m,"large-leave",{},()=>{throw Error("save");}).ok,false);assert.ok(m.shipyard.session);
 assert.ok(shipyardAction(m,"large-leave").ok);assert.equal(m.shipyard.session,null);assert.equal(activeYardShip(m.shipyard).fuel,54);
 assert.ok(shipyardAction(m,"board").ok);assert.equal(m.shipyard.session.fuel,54);
});
test("visitor restoration preserves boarding and prevents leaving the original dock",()=>{
 const visitor=restoreVisitor({x:-40,z:122,yaw:0,pitch:0,largeShipBoarded:true});assert.equal(visitor.largeShipBoarded,true);
 assert.equal(leaveCarrierDeck({carrierDocking:{visitor,berthId:"D-05"}},31.2).ok,false);
});
test("parametric plan validates and changes material cost and generated hull dimensions",()=>{
 const m={balance:100000,shipyard:newShipyard()};shipyardAction(m,"new",{template:"cargo"});
 let s=activeYardShip(m.shipyard);assert.equal(phaseRecipe(s).structural,3);
 assert.equal(shipyardAction(m,"design",{length:340,width:80,bow:60,stern:80}).ok,false);
 assert.ok(shipyardAction(m,"design",{length:260,width:72,bow:60,stern:80}).ok);
 s=activeYardShip(m.shipyard);assert.equal(shipLength(s),260);assert.equal(shipRatings(s).width,72);assert.ok(phaseRecipe(s).structural>3);
 const restored=activeYardShip(restoreShipyard(m.shipyard));assert.deepEqual(shipDesign(restored),shipDesign(s));
 for(const deck of [0,1]){
  const g=largeInteriorGeometry(shipRatings(s),deck);assert.ok(g.indices.length>0&&g.positions.every(Number.isFinite));assert.equal(g.positions.length,g.normals.length);assert.ok(g.indices.every(i=>i<g.positions.length/3&&i<65536));
 }
 const g=shipyardShipGeometry({...s,structure:3});assert.ok(Math.max(...g.positions.filter((_,i)=>i%3===0))>=36);
 assert.ok(shipyardAction(m,"structure",{},()=>{},1000).ok);assert.equal(shipyardAction(m,"design",{length:180,width:50,bow:32,stern:66}).ok,false);
});
