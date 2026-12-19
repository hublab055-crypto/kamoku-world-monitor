import test from "node:test";
import assert from "node:assert/strict";
import {CARRIER_GATE,CARRIER_BERTH,CARRIER_DECK_Y,CARRIER_ID,requestCarrierDocking,tickCarrierDocking,departCarrier,cancelCarrierDocking,toggleCarrierAssist,dockingPosition,dockingVelocity,dockingPoint,restoreCarrierDocking} from "./carrier-docking.mjs";
import {carrierGeometry,carrierGateGeometry} from "./carrier-geometry.mjs";
const v=()=>({canTranslate:true,seated:true,inWarp:false,fuel:100,engineRunning:true,powerOn:true,radioEnabled:true,hatchOpen:false,status:"origin-orbit",crossTrack:0,routeVertical:0,routeAlong:0,routeVelocity:{along:0,cross:0},verticalVelocity:0,elapsedSeconds:0,attitudeYawDeg:0,pitchDeg:0,rollDeg:0,gearMode:"auto",autopilot:true,throttle:.7});
const carrier={id:CARRIER_ID,faction:"friendly",position:[-850,240,760]};
const advance=(v,until,max=3000)=>{for(let i=0;i<max;i++){if(until(v))return;tickCarrierDocking(v,.1);}assert.fail("Timed out: "+JSON.stringify(v));};
const equalPoint=(actual,expected)=>assert.ok(Math.hypot(...actual.map((n,i)=>n-expected[i]))<1e-5);
test("clearance checks communication, seating, range, speed and fuel",()=>{
 for(const patch of [{radioEnabled:false},{seated:false},{inWarp:true},{fuel:1},{hatchOpen:true},{routeVelocity:{along:.03,cross:0}}]) assert.equal(requestCarrierDocking(Object.assign(v(),patch),carrier).ok,false);
 assert.equal(requestCarrierDocking(v(),{...carrier,position:[0,0,10000]}).ok,false);
 assert.equal(requestCarrierDocking(v(),{...carrier,faction:"hostile"}).ok,false);
});
test("countdown and smooth assisted approach, capture, descent, docking and departure",()=>{
 const ship=v();assert.equal(requestCarrierDocking(ship,carrier).ok,true);
 for(let i=0;i<49;i++) tickCarrierDocking(ship,.1);
 assert.equal(ship.carrierDocking.stage,"countdown");
 assert.ok(ship.carrierDocking.countdown<.2);
 advance(ship,x=>x.carrierDocking.stage==="approach");
 advance(ship,x=>x.carrierDocking.stage==="align");
 advance(ship,x=>x.carrierDocking.stage==="descend");
 advance(ship,x=>x.carrierDocking.stage==="docked");
 equalPoint(dockingPosition(ship),dockingPoint(ship.carrierDocking,CARRIER_BERTH));
 assert.deepEqual(dockingVelocity(ship),[0,0,0]);assert.equal(ship.gearMode,"down");assert.equal(ship.status,"origin-orbit");
 ship.throttle=1;ship.attitudeYawDeg=42;ship.seated=false;tickCarrierDocking(ship,.1);
 assert.equal(ship.attitudeYawDeg,0);assert.equal(ship.throttle,0);
 assert.equal(departCarrier(ship).ok,false);ship.seated=true;
 assert.equal(departCarrier(ship).ok,true);
 advance(ship,x=>!x.carrierDocking);
 equalPoint(dockingPosition(ship),carrier.position.map((n,i)=>n+CARRIER_GATE[i]));
 assert.equal(ship.gearMode,"auto");
});
test("manual approach does not auto capture until near the correct gate and slow",()=>{
 const ship=v();requestCarrierDocking(ship,carrier);toggleCarrierAssist(ship);
 advance(ship,x=>x.carrierDocking.stage==="approach");
 assert.equal(tickCarrierDocking(ship,.1),null);
 const gate=dockingPoint(ship.carrierDocking,CARRIER_GATE);
 [ship.crossTrack,ship.routeVertical,ship.routeAlong]=gate.map(n=>n/12000);
 ship.routeVelocity.along=.02;assert.equal(tickCarrierDocking(ship,.1),null);
 ship.routeVelocity.along=0;assert.ok(tickCarrierDocking(ship,.1));assert.equal(ship.carrierDocking.stage,"align");
 assert.equal(cancelCarrierDocking(ship).ok,true);assert.equal(ship.carrierDocking.stage,"depart-rise");
 advance(ship,x=>!x.carrierDocking);
});
test("saved docking state round trips; invalid stages and coordinates rejected",()=>{
 const ship=v();requestCarrierDocking(ship,carrier);advance(ship,x=>x.carrierDocking.stage==="descend");
 ship.carrierDocking=restoreCarrierDocking(JSON.parse(JSON.stringify(ship.carrierDocking)));
 advance(ship,x=>x.carrierDocking.stage==="docked");
 assert.equal(restoreCarrierDocking({stage:"teleport",carrier:[0,0,0]}),null);
 assert.equal(restoreCarrierDocking({stage:"docked",carrier:[0,NaN,0]}),null);
});
test("carrier and gate are finite valid 3D meshes; deck and gate share docking coordinates",()=>{
 for(const g of [carrierGeometry(),carrierGateGeometry()]){
  assert.equal(g.positions.length,g.colors.length);assert.equal(g.positions.length,g.normals.length);
  assert.ok(g.positions.every(Number.isFinite));assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3&&i<65536));
 }
 const hull=carrierGeometry();const zs=hull.positions.filter((_,i)=>i%3===2);
 assert.ok(Math.max(...zs)-Math.min(...zs)>=360);
 const gate=carrierGateGeometry();const gz=gate.positions.filter((_,i)=>i%3===2);
 assert.ok(Math.min(...gz)<-CARRIER_GATE[2]&&Math.max(...gz)>-CARRIER_GATE[2]);
 assert.equal(CARRIER_BERTH[1],CARRIER_DECK_Y+2);
});
