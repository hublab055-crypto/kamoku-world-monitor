import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney,ESCAPE_ALTITUDE_M} from "../ship-journey.mjs";
import {SpaceCombat,shipContactDistance,combatEligible} from "../space-combat.mjs";
import {STATION_ID,STATION_CONTACTS,dockPortId} from "../space-station.mjs";
import {shipSensorContacts} from "../ship-space-visuals.mjs";
import {requestCarrierDocking,restoreCarrierDocking} from "../carrier-docking.mjs";
import {routeDirection,routeLegPose,scheduledStarwayContacts,STARWAY_ROUTES} from "../starway-traffic.mjs";
const ship=(data={})=>new ShipJourney({originId:"terra",status:"atmosphere",airAltitude:ESCAPE_ALTITUDE_M-1,seated:true,hatchOpen:false,airSpeed:180,airVerticalVelocity:10,horizon:false,pitchDeg:75,throttle:1,fuel:100,...data});
const port=c=>c.nonHostiles.find(n=>n.id===STATION_ID);
test("one distant charted station, selectable during climb, persists across save and escape without weapon contacts",()=>{
 let v=ship(),c=new SpaceCombat();c.anchorEncounter(v);
 const all=shipSensorContacts(v,c),s=all.find(x=>x.id===STATION_ID);
 assert.equal(STATION_CONTACTS.length,1);assert.ok(s.charted&&!s.visual&&s.rangeM>23000);
 assert.ok(all.some(x=>x.id==="star:aster"));assert.ok(all.some(x=>x.id==="body:cinder"));
 assert.equal(all.some(x=>x.faction==="hostile"),false);assert.equal(combatEligible(v),false);
 assert.equal(v.selectNavigationTarget(port(c)),true);
 const position=port(c).position.slice();
 assert.equal(requestCarrierDocking(v,port(c)).ok,false);
 v=ShipJourney.fromSnapshot(v.snapshot());c=new SpaceCombat();c.anchorEncounter(v);
 assert.deepEqual(port(c).position,position);
 v.tick(.12);assert.equal(v.status,"origin-orbit");assert.equal(v.navigationTarget.id,STATION_ID);
 assert.deepEqual(v.navigationTarget.position,position);
 assert.ok(shipSensorContacts(v,c).find(x=>x.id===STATION_ID).visual);
 assert.equal(requestCarrierDocking(v,port(c)).ok,false);
 v.setAutopilot(true);
 for(let i=0;i<1600&&v.autopilot;i++)v.tick(.1);
 assert.equal(v.autopilot,false);assert.ok(shipContactDistance(port(c),v)<700);
 assert.ok(requestCarrierDocking(v,port(c)).ok);
});
test("stellar destination can be reserved before escape without altering local body gravity or skipping atmosphere",()=>{
 let v=ship({airAltitude:1000});const gravity=v.gravityMps2;
 assert.ok(v.chooseDestination("aster-vale",30,{fromStar:true}).ok);
 assert.equal(v.status,"atmosphere");assert.equal(v.flightBodyId,"terra");assert.equal(v.gravityMps2,gravity);
 assert.equal(v.setWarp(true).ok,false);assert.equal(v.startTransfer().ok,false);
 v=ShipJourney.fromSnapshot(v.snapshot());assert.equal(v.pendingDestination.id,"aster-vale");
 v.airAltitude=ESCAPE_ALTITUDE_M-1;v.tick(.12);
 assert.equal(v.status,"origin-orbit");assert.equal(v.destinationId,"aster-vale");assert.equal(v.pendingDestination,null);
 assert.equal(v.setWarp(true).ok,true);
});
test("retired station saves migrate to ASTRA-01 instead of a phantom carrier",()=>{
 for(const id of ["orbital-station-pyramid","orbital-station-polyhedron"]){
  const d=restoreCarrierDocking({portId:id,stage:"docked",carrier:[10,20,30]});
  assert.equal(d.portId,STATION_ID);assert.equal(dockPortId(d),STATION_ID);assert.deepEqual(d.carrier,[10,20,30]);
 }
});
test("stellar route traffic uses catalogue direction, moves continuously, leaves each endpoint before reaching the other",()=>{
 const a=[10,20,30],from="terra",to="aster-vale",dir=routeDirection(from,to);
 assert.ok(Math.abs(Math.hypot(...dir)-1)<1e-10);
 const p=routeLegPose(from,to,from,.12,a),q=routeLegPose(from,to,from,.20,a);
 assert.ok(q.position.reduce((n,x,i)=>n+(x-p.position[i])*dir[i],0)>100);
 assert.equal(routeLegPose(from,to,to,.20,a),null);assert.equal(routeLegPose(from,to,from,.50,a),null);
 assert.equal(routeLegPose(from,to,to,.50,a),null);assert.equal(routeLegPose(from,to,from,.85,a),null);
 assert.ok(routeLegPose(from,to,to,.85,a));
 const contacts=scheduledStarwayContacts(from,a,0),next=scheduledStarwayContacts(from,a,1);
 assert.equal(STARWAY_ROUTES.length,3);assert.ok(contacts.length>0);
 for(const c of contacts){
  assert.equal(c.hull,"cargo");assert.match(c.name,/スターウェイ貨物船/);
  const n=next.find(x=>x.id===c.id);if(n){assert.notDeepEqual(n.position,c.position);assert.ok(n.velocity.every(Number.isFinite));}
 }
});
