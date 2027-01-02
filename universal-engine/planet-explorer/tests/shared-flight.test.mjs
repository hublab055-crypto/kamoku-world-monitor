import test from "node:test";
import assert from "node:assert/strict";
import {sharedFlight,allocate,sharedFields,worldState,applyWorld} from "../shared-flight.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";

function player(id){
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:false});
 v.isCrewTest=true;
 const b=new HangarBuggy(),planet={timeDays:id},button={},label={};
 const link=sharedFlight(()=>({v,b,planet}),button,label,()=>{},()=>{});
 const p=v.interior;
 Object.assign(p,{x:0,z:8.5,deck:"lower"});
 return {id,v,b,planet,button,link,p,read(){
  const data={pose:{zone:"ship:"+p.deck,x:p.x,z:p.z,y:0,yaw:p.yaw,motion:"idle"},...link.read()};
  return {id,pose:data.pose,...sharedFields(id,data)};
 }};
}
function group(...players){
 const owners=new Map();
 return ()=>{
  const list=players.map(p=>p.read());allocate(list,owners);
  for(const a of players)a.link.sync(a.id,structuredClone(list));
  return list;
 };
}
test("crew launch to Selene mirrors clocks, pressure, flight, NPCs and independent walking",()=>{
 const h=player(1),g=player(2),sync=group(h,g);
 sync();sync();
 assert.equal(g.planet.timeDays,1);
 h.button.onclick();
 const phases=new Set();
 for(let i=0;i<2400;i++){
  h.link.frame(.05);
  if(i%6)continue;
  sync();phases.add(g.v.status);
  assert.equal(g.v.status,h.v.status);
  assert.equal(g.v.routeAlong,Math.round(h.v.routeAlong*1e6)/1e6);
  assert.equal(g.v.airlock.pressure,h.v.airlock.pressure);
  assert.equal(g.p.crew[0].seated,h.p.crew[0].seated);
  assert.equal(g.p.z,8.5);
 }
 assert.ok(phases.has("ascent")&&phases.has("cruise")&&phases.has("approach"));
 assert.equal(g.v.destinationId,"selene");
 const late=player(3);
 group(h,g,late)();assert.equal(late.v.status,h.v.status);
 g.link.reset();assert.equal(g.planet.timeDays,2);
});
test("guest carousel request is executed once, 2 seats and 1 driver are exclusive",()=>{
 const h=player(1),g=player(2),c=player(3),sync=group(h,g,c);
 sync();sync();g.b.carousel.rotate(-1);sync();sync();sync();
 assert.ok(h.b.carousel.motion);
 for(let i=0;i<40;i++){h.b.carousel.tick(.1);sync();}
 assert.equal(h.b.carousel.angle,g.b.carousel.angle);assert.ok(!h.b.carousel.motion);
 assert.ok(g.b.mount());
 for(const a of [g,h,c])Object.assign(a.p,g.b.parkedLocation);
 sync();
 assert.equal(h.b.mount(),false);
 h.button.onclick();c.button.onclick();
 const list=sync();
 assert.equal(list.filter(a=>a.seat).length,1);
 g.b.drive.z+=2;sync();h.link.frame(.1);c.link.frame(.1);
 assert.ok(h.p.sharedSeat&&!c.p.sharedSeat);
 assert.ok(Math.abs(h.p.z-g.b.drive.z)<1);
 assert.ok(h.b.visualParts().some(q=>q.id==="monitor-passenger-seat"));
 group(h,c)();assert.equal(h.p.buggyMounted,false);
});
test("ignore guest flight payloads, bad inputs and writes to a regular voyage",()=>{
 const h=player(1),w=worldState(h.v,h.b,42);
 assert.deepEqual(sharedFields(2,{world:w}),{});
 assert.equal(sharedFields(1,{world:{...w,angle:NaN}}).world,undefined);
 h.v.isCrewTest=false;w.ship.status="orbit";applyWorld(h.v,h.b,w);assert.equal(h.v.status,"docked");
});
