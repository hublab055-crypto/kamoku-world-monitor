import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "../ship-journey.mjs";
import {INNER_HATCH_Z,ROOF_INNER_Z} from "../ship-deck-operations.mjs";
import {SHIP_STERN,EXIT_RAMP} from "../ship-hangar-layout.mjs";

test("one button exits from inner hatch approach in orbit with locked outer hatch and stopped world clock",()=>{
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",hatchLocked:true,hatchOpen:false,
  interior:{deck:"lower",x:.6,z:INNER_HATCH_Z-.65,suitOn:false}}),i=v.interior;
 assert.ok(v.airlockAction("auto-exit").ok);
 for(let n=0;n<240;n++){v.tick(0,{airlockDt:.1});assert.ok(!(v.hatchOpen&&v.airlock.inner));}
 assert.equal(v.hatchLocked,false);assert.ok(i.suitOn);assert.ok(i.z>SHIP_STERN+4);assert.equal(i.floorY,0);
 assert.equal(v.airlockSequence,null);assert.equal(v.airlockWalk,null);
 assert.ok(v.airlockAction("walk-in").ok);
 for(let n=0;n<150;n++)v.tick(0,{airlockDt:.1});
 assert.ok(v.inChamber());assert.ok(v.toggleHatch().ok);assert.ok(v.airlockAction("press").ok);
 for(let n=0;n<24;n++)v.tick(0,{airlockDt:.1});
 assert.ok(v.airlockAction("inner").ok);
});
test("one button exits to roof from near closed inner hatch with low chamber pressure",()=>{
 const v=new ShipJourney({originId:"terra",status:"cruise",roofAirlock:{inner:false,pressure:0},
  interior:{deck:"upper",x:.4,z:ROOF_INNER_Z-.65,suitOn:false}}),i=v.interior;
 assert.ok(v.roofAirlockAction("auto-exit").ok);
 for(let n=0;n<240;n++){v.tick(0,{airlockDt:.1});assert.ok(!(v.roofHatchOpen&&v.roofAirlock.inner));}
 assert.equal(i.deck,"roof");assert.ok(i.suitOn);assert.equal(v.airlockSequence,null);
});
test("one button exits landed ship from the inner door and reaches actual ground ramp toe",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",hatchOpen:false,hatchLocked:true,
  interior:{deck:"lower",x:.9,z:INNER_HATCH_Z-.7}}),i=v.interior;
 assert.ok(v.airlockAction("auto-exit").ok);
 for(let n=0;n<240;n++){v.tick(0,{airlockDt:.1});assert.ok(!(v.hatchOpen&&v.airlock.inner));}
 assert.ok(i.z>EXIT_RAMP.end-.08);assert.ok(v.canDisembark());assert.equal(v.hatchLocked,false);
});
