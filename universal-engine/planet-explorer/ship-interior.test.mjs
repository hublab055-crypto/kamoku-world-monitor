import {SHIP_STERN} from "./ship-hangar-layout.mjs";
import {SHIP_WALK_LIMIT} from "./ship-workshop-layout.mjs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {ShipInterior,SHIP_CREW,SHIP_STATIONS} from "./ship-interior.mjs";
import {SpaceVoyage} from "./space-voyage.mjs";

test("walk from cockpit through living deck to hangar by central ramp",()=>{
 const s=new ShipInterior();
 assert.equal(s.z,-8.2);
 for(let i=0;i<110;i++)s.walk(-1,0,.08);
 assert.equal(s.deck,"lower");assert.ok(s.z>13);
 for(let i=0;i<55;i++)s.walk(-1,0,.08);
 assert.ok(s.z>18);assert.ok(s.z<=SHIP_STERN-.3);
});
test("upper deck side corridor reaches reactor, security and airlock",()=>{
 const s=new ShipInterior({x:0,z:3.9,deck:"upper"});
 for(let i=0;i<9;i++)s.walk(-1,0,.05);
 for(let i=0;i<12;i++)s.walk(0,1,.05);
 for(let i=0;i<62;i++)s.walk(-1,0,.05);
 assert.equal(s.deck,"upper");assert.ok(s.z>12);
 for(let i=0;i<12;i++)s.walk(0,-1,.05);
 for(let i=0;i<34;i++)s.walk(-1,0,.05);
 assert.ok(s.z>16);
 assert.equal(SHIP_CREW.find(c=>c.id==="security").seated,false);
 assert.ok(SHIP_CREW.find(c=>c.id==="engineer").z>4.5);
 assert.equal(SHIP_CREW.find(c=>c.id==="navigator").z,SHIP_CREW.find(c=>c.id==="companion").z);
});
test("walls and reactor physically restrict walking",()=>{
 const s=new ShipInterior();s.turn(Math.PI/2);
 for(let i=0;i<80;i++)s.walk(1,0,.08);
 assert.ok(s.x<=SHIP_WALK_LIMIT);assert.ok(s.x>6);
 const p=new ShipInterior({x:-1.55,z:8,deck:"upper"});
 for(let i=0;i<50;i++)p.walk(0,-1,.08);
 assert.ok(p.x>-3,"Reactor housing blocks movement.");
});
test("nearby crew talk is distance checked and responds to voyage status",()=>{
 const s=new ShipInterior({x:-1.5,z:-9.5});
 const reply=s.talk("navigator",{status:"preflight",fuel:95});
 assert.equal(reply.ok,true);
 assert.equal(reply.name,"航法士");
 const far=s.talk("engineer",{status:"orbit",fuel:11});
 assert.equal(far.ok,false);
 s.x=2.0;s.z=9.8;
 const low=s.talk("engineer",{fuel:8,status:"cruise"});
 assert.equal(low.ok,true);
 assert.match(low.message,/少なく/);
});
test("3D camera heading and ship location roundtrip in voyage saves",()=>{
 const flight=new SpaceVoyage({originId:"terra",destinationId:"cinder",flightDays:13});
 flight.interior.walk(-1,0,.1);
 flight.interior.turn(.6,.15);
 flight.interior.mode="cockpit";
 flight.launch();flight.tick(.08);
 const restored=SpaceVoyage.fromSnapshot(flight.snapshot());
 assert.ok(restored);
 assert.deepEqual(restored.interior.snapshot(),flight.interior.snapshot());
 assert.equal(restored.progress,flight.progress);
});
test("invalid or legacy ship location is bounded safely",()=>{
 const s=ShipInterior.fromSnapshot({schemaVersion:1,x:900,z:-999,pitch:100});
 assert.ok(Math.abs(s.x)<=SHIP_WALK_LIMIT);
 assert.ok(s.z>=-12.75);
 assert.ok(Math.abs(s.pitch)<=.8);
 const legacy=ShipInterior.fromSnapshot(null);
 assert.equal(legacy.mode,"interior");
});
