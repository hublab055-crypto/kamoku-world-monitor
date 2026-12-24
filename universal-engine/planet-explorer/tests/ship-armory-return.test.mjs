import test from 'node:test';
import assert from 'node:assert/strict';
import {ShipInterior,SHIP_CREW} from '../ship-interior.mjs';
import {ShipJourney} from '../ship-journey.mjs';
import {SpaceCombat} from '../space-combat.mjs';
import {ARMORY_POSITION,ARMORY_SLOTS,ARMORY_SHELVES,armoryNear} from '../ship-armory-layout.mjs';
import {playerPortableZone} from '../player-portable.mjs';
import {ROOF_RAMP,ROOF_INNER_Z,upperDoorHalfWidth} from '../ship-deck-operations.mjs';
import {createShipGeometry} from '../ship-interior-3d.mjs';
import {sharedShipInteriorGeometry} from '../ship-shared-scene.mjs';

function walkTo(i,x,z){
 for(let n=0;n<500;n++){
  const dx=x-i.x,dz=z-i.z,d=Math.hypot(dx,dz);
  if(d<.04)return true;
  i.yaw=Math.atan2(dx,-dz);i.walk(1,0,Math.min(.05,d/2.6));
 }
 return false;
}
test('walk from the cockpit beside the widened staircase, through security and along the whole armory aisle',()=>{
 const i=new ShipInterior({x:0,z:-8.2,deck:'upper'});
 assert.equal(upperDoorHalfWidth(7.6),2.4);
 for(const [x,z] of [[0,3.9],[-1.5,4.9],[-1.5,8.2],[0,12.3],[0,14.97],[ARMORY_POSITION.x,ARMORY_POSITION.z],[-9.5,14.97],[-4.1,14.97]]){
  assert.ok(walkTo(i,x,z),'blocked at '+x+','+z);assert.equal(i.deck,'upper');
 }
 assert.equal(playerPortableZone({shipActive:true,interior:i}),'rack');
 for(const slot of ARMORY_SLOTS)assert.ok(i.canOccupy(slot.x,ARMORY_POSITION.z));
 for(const rack of ARMORY_SHELVES)assert.equal(i.canOccupy(rack.x,rack.z),false);
 assert.equal(armoryNear({x:0,z:14.97,deck:'upper'}),false);
 assert.equal(ARMORY_SLOTS.length,5);
 assert.ok(sharedShipInteriorGeometry().indices.length<=65535);
 assert.ok(createShipGeometry().length>0);
});
test('legacy idle security members move away from the armory aisle without relocating active crew',()=>{
 const i=new ShipInterior({deck:'upper',x:0,z:14.97,crew:[{id:'security',x:-3.5,z:14.7,deck:'upper'},{id:'security-3',x:-2.1,z:15.3,deck:'upper'}]});
 assert.equal(i.crew.find(m=>m.id==='security').z,14.1);
 assert.equal(i.crew.find(m=>m.id==='security-3').z,15.65);
 assert.ok(walkTo(i,ARMORY_POSITION.x,ARMORY_POSITION.z));
});
const roofStart={deck:'roof',x:2.2,z:ROOF_RAMP.end+.32,suitOn:true};
const make=(status='landed',outer=false)=>new ShipJourney({status,originId:'terra',roofHatchOpen:outer,roofAirlock:{inner:!outer,pressure:outer?0:1},interior:roofStart});
const check=(v)=>{assert.equal(v.roofHatchOpen&&v.roofAirlock.inner,false);if(v.roofHatchOpen)assert.ok(v.roofAirlock.pressure<=.01);if(v.roofAirlock.inner)assert.ok(v.roofAirlock.pressure>=.99);};
test('return from roof with closed and pressurized outer hatch, or initially open hatch, using actual walking and both interlocks',()=>{
 for(const status of ['landed','cruise'])for(const outer of [false,true]){
  const v=make(status,outer),i=v.interior;
  assert.ok(v.roofAirlockAction('auto-return').ok);
  for(let n=0;n<350&&v.airlockSequence;n++){
   const x=i.x,z=i.z;v.tickAirlock(.1);check(v);assert.ok(Math.hypot(x-i.x,z-i.z)<=.261);
  }
  assert.equal(v.airlockSequence,null);assert.equal(i.deck,'upper');assert.ok(i.z<ROOF_INNER_Z-.28);
  assert.equal(v.roofHatchOpen,false);assert.equal(v.roofAirlock.pressure,1);assert.equal(v.roofAirlock.inner,true);assert.ok(i.suitOn);
  assert.ok(v.roofAirlockAction('suit').ok);
 }
});
test('return waits in the exterior side lane while a crew member uses the shared chamber',()=>{
 const v=make(),i=v.interior,s=i.security,c=new SpaceCombat();
 const step=()=>{v.tickAirlock(.08);s.advance(.08,v,c,SHIP_CREW,{alert:true});check(v);};
 s.request('deploy');
 for(let n=0;n<400&&!v.securityTransit;n++)step();
 assert.ok(v.securityTransit);
 assert.ok(v.roofAirlockAction('auto-return').ok);
 for(let n=0;n<650&&v.airlockSequence;n++)step();
 assert.equal(v.airlockSequence,null,v.airlockMessage+' '+s.phase);assert.equal(i.deck,'upper');assert.ok(i.z<ROOF_INNER_Z-.28);
 assert.ok(v.roofAirlock.inner);assert.equal(v.roofHatchOpen,false);
});
test('manual exterior panel only opens a safe chamber; invalid or unsuited player cannot start return',()=>{
 const v=make();assert.equal(v.roofAirlockAction('outer').ok,false);
 v.roofAirlock.inner=false;v.roofAirlock.pressure=0;v.syncAirlock();
 assert.ok(v.roofAirlockAction('outer').ok);assert.equal(v.roofHatchOpen,true);
 assert.equal(v.roofAirlockAction('outer').ok,false);check(v);
 assert.ok(v.roofAirlockAction('auto-return').ok);assert.ok(v.roofAirlockAction('cancel-walk').ok);
 v.interior.suitOn=false;assert.equal(v.roofAirlockAction('auto-return').ok,false);
});
