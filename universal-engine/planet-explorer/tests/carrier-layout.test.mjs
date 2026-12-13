import test from "node:test";
import assert from "node:assert/strict";
import {CARRIER,deckLocalToShip,fitsCarrierBay,carrierManeuverPermission} from "../carrier-layout.mjs";
test("two decks retain distinct floor heights and fit within hull",()=>{
 assert.deepEqual(deckLocalToShip(1,{x:1,y:0,z:2}),{x:1,y:0,z:2});
 assert.deepEqual(deckLocalToShip(2,{x:1,y:0,z:2}),{x:1,y:4.6,z:2});
 assert.throws(()=>deckLocalToShip(1,{x:0,y:4.6,z:0}));
 for(const d of CARRIER.decks){
  assert.ok(d.y+d.clearance<=CARRIER.hullHeight);
  for(const z of d.zones){assert.ok(Math.abs(z.x)+z.width/2<=CARRIER.width/2);assert.ok(Math.abs(z.z)+z.depth/2<=CARRIER.length/2);}
 }
});
test("hangar bay accepts only matching vehicles at true size",()=>{
 assert.ok(fitsCarrierBay("rover",{kind:"ground-vehicle",width:2.2,depth:3.4,height:1.8}));
 assert.equal(fitsCarrierBay("rover",{kind:"ground-vehicle",width:4,depth:3.4,height:1.8}),false);
 assert.equal(fitsCarrierBay("suit",{kind:"spacecraft",width:2,depth:3,height:2}),false);
});
test("carrier flight interlock prevents maneuvers with unsecured cargo or crew",()=>{
 const ready={engineReady:true,hatchesClosed:true,cargoSecured:true,vehiclesSecured:true,crewRestrained:true,environment:"atmosphere",terrainClearanceM:3000,steeringAuthority:true,gearDown:false,autopilot:false};
 assert.ok(carrierManeuverPermission(ready,"barrel-roll").ok);
 for(const k of ["engineReady","hatchesClosed","cargoSecured","vehiclesSecured","crewRestrained"])assert.equal(carrierManeuverPermission({...ready,[k]:false},"barrel-roll").ok,false);
 assert.equal(carrierManeuverPermission({...ready,terrainClearanceM:100},"barrel-roll").ok,false);
 assert.equal(carrierManeuverPermission({...ready,gearDown:true},"steep-climb").ok,false);
 assert.equal(carrierManeuverPermission({...ready,autopilot:true},"barrel-roll").ok,false);
 assert.ok(carrierManeuverPermission({...ready,environment:"space"},"axis-roll").ok);
 assert.equal(carrierManeuverPermission({...ready,environment:"space"},"barrel-roll").ok,false);
 assert.ok(carrierManeuverPermission({...ready,environment:"ground",gearDown:true,crewRestrained:false,inertialCompensationReady:true},"vtol").ok);
});
