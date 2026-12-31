import test from "node:test";
import assert from "node:assert/strict";
import {STATION_ID,STATION_CONTACT,STATION_OCCUPIED} from "./space-station.mjs";
import {CARRIER_ID,CARRIER_GATE,requestCarrierDocking,restoreCarrierDocking,departCarrier,dockingPosition,dockingPoint,carrierBerth,tickCarrierDocking} from "./carrier-docking.mjs";
import {PORT_BERTHS,enterCarrierDeck,leaveCarrierDeck,officerFor,issueVisitPass,stationService,rampFor} from "./carrier-port.mjs";
import {carrierGeometry,stationGeometry} from "./carrier-geometry.mjs";
import {ShipJourney} from "./ship-journey.mjs";
import {SpaceCombat,shipContactDistance,combatEligible} from "./space-combat.mjs";
import {shipSensorContacts} from "./ship-space-visuals.mjs";
const ship=()=>new ShipJourney({originId:"terra",status:"origin-orbit",seated:true,hatchOpen:false,fuel:100,autopilot:false,throttle:0});
const station=m=>m.nonHostiles.find(c=>c.id===STATION_ID),carrier=m=>m.nonHostiles.find(c=>c.id===CARRIER_ID);
const near=(a,b)=>assert.ok(Math.hypot(...a.map((n,i)=>n-b[i]))<1e-5);
const tickUntil=(v,m,predicate)=>{for(let i=0;i<5000;i++){if(predicate())return;v.tick(.1);m.advance(.1,v);}assert.fail("Dock timeout "+JSON.stringify(v.carrierDocking));};
function approach(v,m){
 const target=station(m);assert.ok(v.selectNavigationTarget(target));v.setAutopilot(true);
 tickUntil(v,m,()=>shipContactDistance(target,v)<3000&&Math.hypot(v.routeVelocity.along,v.routeVelocity.cross,v.verticalVelocity)*12000<=150);
}
test("independent stationary friendly station visible to HUD and selectable for navigation",()=>{
 const v=ship(),m=new SpaceCombat();m.advance(.1,v);
 const a=[...station(m).position],b=[...carrier(m).position];
 assert.notDeepEqual(a,b);m.advance(.1,v);
 assert.deepEqual(station(m).position,a);assert.deepEqual(carrier(m).position,b);
 assert.ok(shipSensorContacts(v,m).some(c=>c.id===STATION_ID&&c.visual&&c.faction==="friendly"));
 assert.equal(v.selectNavigationTarget(station(m)),true);
 assert.equal(v.navigationTarget.id,STATION_ID);
});
test("station own berth occupancy, full port rejection and old save compatibility",()=>{
 const v=ship();const contact={...STATION_CONTACT,position:[0,0,500]};
 assert.equal(requestCarrierDocking(v,{...contact,occupiedBerths:PORT_BERTHS.map(b=>b.id)}).ok,false);
 assert.equal(requestCarrierDocking(v,contact).ok,true);
 assert.equal(v.carrierDocking.portId,STATION_ID);assert.equal(v.carrierDocking.berthId,"D-01");
 assert.deepEqual(v.carrierDocking.occupied,STATION_OCCUPIED);
 const restored=restoreCarrierDocking(JSON.parse(JSON.stringify(v.carrierDocking)));assert.equal(restored.portId,STATION_ID);
 const old=restoreCarrierDocking({stage:"docked",carrier:[0,0,0]});assert.equal(old.portId,CARRIER_ID);
});
test("real voyage: station docking, restore other contact location and depart via gate",()=>{
 let v=ship(),m=new SpaceCombat();m.advance(.1,v);
 const a=[...station(m).position],b=[...carrier(m).position];
 assert.equal(requestCarrierDocking(v,station(m)).ok,false);approach(v,m);assert.equal(requestCarrierDocking(v,station(m)).ok,true);assert.equal(combatEligible(v),false);
 tickUntil(v,m,()=>v.carrierDocking?.stage==="docked");
 assert.equal(v.status,"origin-orbit");assert.equal(v.isGrounded(),false);
 near(dockingPosition(v),dockingPoint(v.carrierDocking,carrierBerth(v.carrierDocking)));
 assert.ok(shipContactDistance(station(m),v)<150);
 v=ShipJourney.fromSnapshot(v.snapshot());assert.equal(v.carrierDocking.portId,STATION_ID);
 m=new SpaceCombat();m.advance(.1,v);near(station(m).position,a);near(carrier(m).position,b);
 assert.equal(departCarrier(v).ok,true);
 tickUntil(v,m,()=>!v.carrierDocking);
 assert.equal(combatEligible(v),true);near(dockingPosition(v),a.map((n,i)=>n+CARRIER_GATE[i]));near(station(m).position,a);near(carrier(m).position,b);
});
test("station visitor can request port pass, service ship, save and reboard",()=>{
 const v=ship(),m=new SpaceCombat();m.advance(.1,v);approach(v,m);assert.ok(requestCarrierDocking(v,station(m)).ok);tickUntil(v,m,()=>v.carrierDocking?.stage==="docked");
 assert.equal(stationService(v,m).ok,false);
 const end=32;v.seated=false;v.hatchOpen=true;v.interior.z=end;
 assert.equal(enterCarrierDeck(v,end).ok,true);
 assert.equal(departCarrier(v).ok,false);
 const d=v.carrierDocking,o=officerFor(d);Object.assign(d.visitor,{x:o.x,z:o.z});
 assert.equal(stationService(v,m).ok,false);assert.equal(issueVisitPass(d).ok,true);
 v.fuel=18;m.parts.engine=33;m.parts.hull=27;m.player.hp=42;m.supplies={fuel:0,kits:0};
 assert.equal(stationService(v,m).ok,true);assert.equal(v.fuel,100);assert.equal(m.parts.engine,100);
 assert.equal(v.shipSystems.parts.hull,100);assert.equal(v.shipSystems.player.hp,100);assert.equal(v.shipSystems.supplies.kits,12);
 const snap=ShipJourney.fromSnapshot(v.snapshot());assert.equal(snap.carrierDocking.portId,STATION_ID);assert.equal(snap.fuel,100);
 Object.assign(d.visitor,rampFor(d,end));assert.equal(leaveCarrierDeck(v,end).ok,true);
});
test("distinct station mesh has berth-compatible deck, open approach corridor and solar wings",()=>{
 const g=stationGeometry();assert.notDeepEqual(g.positions,carrierGeometry().positions);assert.ok(g.positions.every(Number.isFinite));
 assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
 assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3&&i<65536));
 const xs=g.positions.filter((_,i)=>i%3===0),ys=g.positions.filter((_,i)=>i%3===1);
 assert.ok(Math.max(...xs)-Math.min(...xs)>450);
 assert.ok(Math.max(...ys)<62);
 // Rear aperture stays open at aisle height: no hull vertex in the aperture.
 const points=Array.from({length:g.positions.length/3},(_,i)=>g.positions.slice(i*3,i*3+3));
 assert.ok(!points.some(([x,y,z])=>Math.abs(x)<24&&y>18&&y<36&&z>170));
});
