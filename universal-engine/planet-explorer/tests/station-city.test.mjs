import test from "node:test";
import assert from "node:assert/strict";
import {STATION_ID} from "../space-station.mjs";
import {CITY_ENTRY_Z,CITY_MIN_Z,CITY_BUILDINGS,CITY_SHOPS,CITY_NPCS,cityCanWalk,cityDistrict,cityResidents,cityNearby,beginCityChat,endCityChat,cityReply} from "../station-city.mjs";
import {cityWalls} from "../station-city.mjs";
import {stationCityGeometry} from "../station-city-geometry.mjs";
import {CITY_GOODS,stationCityAction,restoreCityMarket} from "../station-city-market.mjs";
import {restoreMarket} from "../workshop-market.mjs";
import {enterCarrierDeck,leaveCarrierDeck,walkCarrier,issueVisitPass,officerFor,rampFor,portNearby} from "../carrier-port.mjs";
import {restoreCarrierDocking,departCarrier} from "../carrier-docking.mjs";
import {protectedPosition} from "../large-ship.mjs";
const vessel=(station=true)=>({seated:false,hatchOpen:true,interior:{x:0,z:32,yaw:0,deck:"lower",hatchPassable:true},carrierDocking:{portId:station?STATION_ID:"fleet-carrier",stage:"docked",carrier:[0,0,0],berthId:"D-01",occupied:["D-02","D-05"]}});
function go(d,x,z){
 const p=d.visitor;
 for(let i=0;i<1600;i++){
  const distance=Math.hypot(x-p.x,z-p.z);if(distance<.31)return;
  p.yaw=Math.atan2(x-p.x,-(z-p.z));
  walkCarrier(d,Math.min(.1,distance/6),{forward:1});
 }
 assert.fail("walk blocked at "+JSON.stringify({x:p.x,z:p.z,target:[x,z]}));
}
test("docked ship disembarks, obtains port permit, walks from berth to city and shop, then back to original ship",()=>{
 const v=vessel(),d=v.carrierDocking;
 assert.equal(enterCarrierDeck(v,32).ok,true);assert.equal(departCarrier(v).ok,false);
 const o=officerFor(d);go(d,o.x,o.z);assert.ok(issueVisitPass(d).ok);
 go(d,0,-129);go(d,0,-146);go(d,12,-146);go(d,12,-166);go(d,0,-166);go(d,0,-180);
 assert.equal(cityDistrict(d.visitor),"港湾連絡通路");go(d,0,-209);go(d,-29,-209);
 assert.ok(portNearby(d,32).some(n=>n.id==="city-shop-market"&&n.available));
 assert.equal(leaveCarrierDeck(v,32).ok,false);
 const snapshot=restoreCarrierDocking(JSON.parse(JSON.stringify(d)));
 assert.equal(snapshot.visitor.z,d.visitor.z);assert.equal(snapshot.visitor.x,d.visitor.x);
 d.visitor.elapsed=d.visitor.pass.expires+1;
 go(d,0,-209);go(d,0,-166);go(d,12,-166);go(d,12,-146);go(d,0,-146);go(d,0,-129);
 const ramp=rampFor(d,32);go(d,0,ramp.z);go(d,ramp.x,ramp.z);assert.ok(leaveCarrierDeck(v,32).ok);assert.equal(d.visitor,null);
});
test("only station visitor can enter the city, without a valid pass entry is blocked, and walls cannot be crossed",()=>{
 for(const station of [false,true]){
  const v=vessel(station),d=v.carrierDocking;enterCarrierDeck(v,32);d.visitor.x=0;d.visitor.z=station?-169:-163;d.visitor.yaw=0;
  for(let i=0;i<100;i++)walkCarrier(d,.1,{forward:1});
  assert.ok(d.visitor.z>=CITY_ENTRY_Z);
 }
 assert.equal(cityCanWalk(-17,-209),true);
 assert.equal(cityCanWalk(-17,-201),false);
 assert.equal(cityCanWalk(63,-210),false);
 assert.equal(cityCanWalk(0,CITY_MIN_Z-1),false);
 assert.equal(cityCanWalk(-43,-209),false);
});
test("residents have stable identities, valid walk routes and reachable shop staff",()=>{
 assert.equal(CITY_NPCS.length,12);assert.equal(new Set(CITY_NPCS.map(n=>n.id)).size,12);
 assert.equal(CITY_SHOPS.length,4);
 for(let t=0;t<900;t+=.4){
  const residents=cityResidents(t);for(const n of residents)assert.ok(cityCanWalk(n.x,n.z,.15),n.id+":"+n.x+","+n.z+" t="+t);
 }
 const a=cityResidents(0),b=cityResidents(95);
 assert.ok(a.some((n,i)=>!n.fixed&&Math.hypot(n.x-b[i].x,n.z-b[i].z)>1));
 const staff=a.find(n=>n.id==="mio"),p={x:staff.x+1,z:staff.z,elapsed:0};
 assert.ok(cityNearby(p).find(n=>n.npc==="mio").available);
 const elena=a.find(n=>n.id==="elena"),q={x:elena.x,z:elena.z,elapsed:0};
 assert.ok(beginCityChat(q,"elena"));q.elapsed=15;const frozen=cityResidents(q.elapsed,q.cityChat,q.cityPauses).find(n=>n.id==="elena");
 assert.equal(frozen.x,elena.x);assert.equal(frozen.z,elena.z);endCityChat(q);
 const resumed=cityResidents(q.elapsed,null,q.cityPauses).find(n=>n.id==="elena");assert.equal(resumed.x,elena.x);assert.equal(resumed.z,elena.z);
 assert.equal(beginCityChat({x:0,z:-180,elapsed:0},"mio"),null);
 assert.notEqual(cityReply("mio","hello",0),cityReply("mio","hello",4));
});
test("city purchases use existing UC and finite stock; items, dialogue and use persist with rollback",()=>{
 let m=restoreMarket({balance:1000});const before=JSON.stringify(m);
 assert.equal(stationCityAction(m,"buy",{id:"coffee",shop:"cafe"},()=>{throw Error("quota");}).ok,false);
 assert.equal(JSON.stringify(m),before);
 assert.equal(stationCityAction(m,"buy",{id:"coffee",shop:"market"}).ok,false);
 assert.ok(stationCityAction(m,"buy",{id:"coffee",shop:"cafe",quantity:2}).ok);
 assert.equal(m.balance,860);assert.equal(m.stationCity.owned.coffee,2);assert.equal(m.stationCity.stock.coffee,CITY_GOODS.coffee.stock-2);
 assert.ok(stationCityAction(m,"chat",{npc:"mio",topic:"work"}).ok);assert.ok(stationCityAction(m,"consume",{id:"coffee"}).ok);
 m=restoreMarket(JSON.parse(JSON.stringify(m)));assert.equal(m.stationCity.owned.coffee,1);assert.equal(m.stationCity.social.mio,1);assert.equal(m.balance,860);
 assert.equal(stationCityAction(m,"buy",{id:"souvenir",shop:"book",quantity:3}).ok,false);
 assert.equal(stationCityAction(m,"consume",{id:"book"}).ok,false);
});
test("physical city mesh shares collision floor and wall dimensions, and large vessel exclusion covers new module",()=>{
 const g=stationCityGeometry();assert.ok(g.positions.length>0&&g.positions.every(Number.isFinite));assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
 assert.ok(g.indices.every(i=>i<g.positions.length/3&&i>=0&&i<65536));const zs=g.positions.filter((_,i)=>i%3===2);assert.ok(Math.min(...zs)<=CITY_MIN_Z&&Math.max(...zs)>=CITY_ENTRY_Z);
 assert.ok(cityWalls().length>30);assert.equal(protectedPosition([0,20,-360],{length:180}),true);assert.equal(protectedPosition([410,0,-430],{length:330}),false);
});
