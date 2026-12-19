import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "./ship-journey.mjs";
import {SpaceCombat,shipContactDistance,shipContactPosition,combatEligible} from "./space-combat.mjs";
import {CARRIER_ID,CARRIER_BERTH,requestCarrierDocking,departCarrier,dockingPosition,dockingPoint} from "./carrier-docking.mjs";
import {spacecraftGroundGeometry} from "./spacecraft-ground-geometry.mjs";
const carrierOf=m=>m.nonHostiles.find(c=>c.id===CARRIER_ID);
test("actual journey and combat share the dock world pose, keep space status and restore saved berth",()=>{
 let v=new ShipJourney({originId:"terra",status:"origin-orbit",seated:true,hatchOpen:false,fuel:100,autopilot:false,throttle:0});
 const model=new SpaceCombat();
 model.advance(.1,v);const carrier=carrierOf(model),stable=[...carrier.position];
 model.advance(.1,v);assert.deepEqual(carrier.position,stable);
 assert.equal(requestCarrierDocking(v,carrier).ok,true);assert.equal(combatEligible(v),false);
 assert.equal(v.setWarp(true).ok,false);assert.equal(v.enterAtmosphere().ok,false);assert.equal(v.stand().ok,false);
 for(let i=0;i<3500&&v.carrierDocking?.stage!=="docked";i++){v.tick(.1);model.advance(.1,v);}
 assert.equal(v.carrierDocking.stage,"docked");assert.equal(v.isGrounded(),false);assert.equal(v.canDisembark(),false);
 assert.equal(v.status,"origin-orbit");assert.equal(v.gearDown,true);
 assert.deepEqual(carrier.position,stable);
 const target=dockingPoint(v.carrierDocking,CARRIER_BERTH);
 assert.ok(Math.hypot(...dockingPosition(v).map((n,i)=>n-target[i]))<1e-5);
 assert.ok(Math.abs(shipContactDistance(carrier,v)-Math.hypot(...CARRIER_BERTH))<1e-5);
 assert.ok(Math.abs(shipContactPosition(carrier,v)[1]+12)<1e-5);
 const saved=v.snapshot();v=ShipJourney.fromSnapshot(saved);assert.equal(v.carrierDocking.stage,"docked");
 const resumed=new SpaceCombat();resumed.advance(.1,v);assert.deepEqual(carrierOf(resumed).position,stable);
 assert.equal(departCarrier(v).ok,true);
 for(let i=0;i<3500&&v.carrierDocking;i++){v.tick(.1);resumed.advance(.1,v);}
 assert.equal(v.carrierDocking,null);assert.equal(combatEligible(v),true);
 assert.deepEqual(carrierOf(resumed).position,stable);
});
test("all revised hull variants preserve finite vertices and index bounds",()=>{
 for(const open of [true,false])for(const gear of [true,false]){
  const g=spacecraftGroundGeometry(open,gear);
  assert.ok(g.positions.every(Number.isFinite));assert.equal(g.positions.length,g.normals.length);
  assert.ok(g.indices.every(i=>i<g.positions.length/3&&i<65536));
 }
});
