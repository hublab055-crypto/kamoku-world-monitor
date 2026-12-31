import test from "node:test";
import assert from "node:assert/strict";
import {joystickMovement,portJoystickMovement} from "../stick-input.mjs";
import {PortWalkControls} from "../port-walk-controls.mjs";
import {STATION_ID,STATION_CONTACTS,isStationPort,stationHasShipyard,dockPortId,dockPortName} from "../space-station.mjs";
import {CARRIER_ID,requestCarrierDocking,tickCarrierDocking,restoreCarrierDocking,departCarrier,dockingPosition,carrierBerth,dockingPoint,CARRIER_GATE} from "../carrier-docking.mjs";
import {PORT_BERTHS,portServices,portNearby,enterCarrierDeck,leaveCarrierDeck,restoreVisitor,portStaff,beginPortStaffChat,endPortStaffChat,officerFor,issueVisitPass,rampFor} from "../carrier-port.mjs";
import {SpaceCombat,shipContactDistance} from "../space-combat.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {shipSensorContacts} from "../ship-space-visuals.mjs";
import {stationExteriorGeometry} from "../station-exterior-geometry.mjs";
import {stationGeometry} from "../carrier-geometry.mjs";
import {CITY_NPCS,CITY_BUILDINGS,CITY_SHOPS,CITY_MIN_Z,CITY_ENTRY_Z,cityCanWalk,cityResidents,cityNearby,beginCityChat} from "../station-city.mjs";
import {CITY_GOODS,stationCityAction} from "../station-city-market.mjs";
import {restoreMarket} from "../workshop-market.mjs";
import {portAvatarProfile} from "../port-avatar-profiles.mjs";
const fresh=()=>new ShipJourney({originId:"terra",status:"origin-orbit",seated:true,hatchOpen:false,fuel:100,autopilot:false,throttle:0});
const point=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const until=(v,m,pred)=>{for(let i=0;i<6000;i++){if(pred())return;v.tick(.1);m.advance(.1,v);}assert.fail("dock timeout: "+JSON.stringify(v.carrierDocking));};
test("raw right and left touch axes move screen-right and screen-left at arbitrary yaw; ground remains unchanged",()=>{
 for(const id of [CARRIER_ID,...STATION_CONTACTS.map(s=>s.id)])for(const yaw of [0,Math.PI/2,Math.PI,-1.3]){
  const w=new PortWalkControls(),d={portId:id,berthId:"D-01",occupied:[],visitor:{x:0,z:0,yaw,pitch:0,elapsed:0}};
  const p=d.visitor;
  w.update(d,.1,portJoystickMovement({x:1,y:0}));
  assert.ok(p.x*Math.cos(yaw)+p.z*Math.sin(yaw)>.59);
  w.update(d,.1,portJoystickMovement({x:-1,y:0}));
  assert.ok(Math.hypot(p.x,p.z)<1e-8);
  w.update(d,.1,portJoystickMovement({x:0,y:-1}));
  assert.ok(p.x*Math.sin(yaw)-p.z*Math.cos(yaw)>.59);
 }
 assert.equal(joystickMovement({x:1,y:0}).strafe,-1);
 assert.equal(portJoystickMovement({x:1,y:0}).strafe,1);
});
test("only ASTRA-01 is an active selectable distant orbital station",()=>{
 const v=fresh(),m=new SpaceCombat();m.advance(.1,v);
 assert.equal(STATION_CONTACTS.length,1);assert.equal(STATION_CONTACTS[0].id,STATION_ID);assert.equal(STATION_CONTACTS[0].distance,24000);
 const positions=STATION_CONTACTS.map(s=>m.nonHostiles.find(n=>n.id===s.id).position.slice());
 assert.equal(m.nonHostiles.filter(n=>n.type==="station").length,1);
 for(const s of STATION_CONTACTS){
  const c=m.nonHostiles.find(n=>n.id===s.id);
  assert.ok(isStationPort(s.id)&&s.name===dockPortName(s.id));
  assert.ok(v.selectNavigationTarget(c));assert.equal(v.navigationTarget.id,s.id);
  assert.ok(shipSensorContacts(v,m).some(n=>n.id===s.id&&n.icon==="🛰️"));
 }
 m.advance(.1,v);assert.deepEqual(STATION_CONTACTS.map(s=>m.nonHostiles.find(n=>n.id===s.id).position),positions);
});
test("ASTRA-01 requires approach, restores its exact identity, disembarks, admits visitor and safely departs",()=>{
 for(const s of STATION_CONTACTS){
  let v=fresh(),m=new SpaceCombat();m.advance(.1,v);
  const c=m.nonHostiles.find(n=>n.id===s.id),pos=[...c.position];
  assert.equal(requestCarrierDocking(v,c).ok,false);v.selectNavigationTarget(c);v.setAutopilot(true);until(v,m,()=>shipContactDistance(c,v)<3000&&Math.hypot(v.routeVelocity.along,v.routeVelocity.cross,v.verticalVelocity)*12000<=150);
  assert.ok(requestCarrierDocking(v,c).ok);until(v,m,()=>v.carrierDocking?.stage==="docked");
  const d=v.carrierDocking;assert.equal(d.portId,s.id);assert.ok(!d.occupied.includes(d.berthId));
  assert.ok(shipContactDistance(c,v)<150);
  v.seated=false;v.hatchOpen=true;v.interior.z=32;assert.ok(enterCarrierDeck(v,32).ok);
  Object.assign(d.visitor,officerFor(d));assert.ok(issueVisitPass(d).ok);
  d.visitor.x=0;d.visitor.z=CITY_ENTRY_Z-5;
  assert.ok(restoreVisitor(d.visitor,s.id));assert.equal(restoreCarrierDocking(JSON.parse(JSON.stringify(d))).portId,s.id);
  assert.equal(portServices(d).some(n=>n.id==="shipyard"),stationHasShipyard(s.id));
  v=ShipJourney.fromSnapshot(v.snapshot());m=new SpaceCombat();m.advance(.1,v);
  assert.equal(dockPortId(v.carrierDocking),s.id);
  assert.deepEqual(m.nonHostiles.find(n=>n.id===s.id).position,pos);
  Object.assign(v.carrierDocking.visitor,rampFor(v.carrierDocking,32));assert.ok(leaveCarrierDeck(v,32).ok);
  v.seated=true;v.hatchOpen=false;assert.ok(departCarrier(v).ok);until(v,m,()=>!v.carrierDocking);
  assert.ok(Math.hypot(...dockingPosition(v).map((n,i)=>n-pos[i]-CARRIER_GATE[i]))<1e-4);
 }
});
test("exterior meshes are distinct finite solid silhouettes, separated from docking and shipyard approach corridors",()=>{
 const shapes=["sphere","pyramid","polyhedron"].map(shape=>stationExteriorGeometry(shape));
 assert.equal(new Set(shapes.map(g=>JSON.stringify(g.positions))).size,3);
 for(const [i,g] of shapes.entries()){
  assert.ok(g.positions.length>1000);
  assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
  assert.ok(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite)&&g.colors.every(Number.isFinite));
  assert.ok(g.indices.every(n=>n>=0&&n<g.positions.length/3&&n<65536));
  for(let j=0;j<g.positions.length;j+=3){
   const [x,y,z]=g.positions.slice(j,j+3);assert.ok(y>=41.999&&z<=-215&&Math.abs(x)<=185.001);
  }
  assert.ok(Math.max(...g.positions.filter((_,k)=>k%3===1))>300);
  const dock=stationGeometry(STATION_ID);
  assert.ok(!Array.from({length:dock.positions.length/3},(_,k)=>dock.positions.slice(k*3,k*3+3)).some(([x,y,z])=>Math.abs(x)<24&&y>18&&y<36&&z>170));
 }
});
test("expanded city has 20 accessible buildings, eight stocked shops and 37 residents with valid schedules",()=>{
 assert.equal(CITY_BUILDINGS.length,20);assert.equal(CITY_SHOPS.length,8);assert.equal(CITY_NPCS.length,37);
 for(const b of CITY_BUILDINGS){
  assert.ok(cityCanWalk(b.side*29,b.z));assert.ok(cityCanWalk(b.side*17,b.z));
  assert.ok(!cityCanWalk(b.side*17,b.z+8));
 }
 for(let t=0;t<1800;t+=2)for(const n of cityResidents(t))assert.ok(cityCanWalk(n.x,n.z,.2),n.id+" "+t);
 for(const s of CITY_SHOPS)if(s.shop!=="hardware")assert.ok(Object.values(CITY_GOODS).some(g=>g.shop===s.shop));
 const m=restoreMarket({balance:10000});assert.ok(stationCityAction(m,"buy",{shop:"bakery",id:"bread"}).ok);assert.ok(stationCityAction(m,"consume",{id:"bread"}).ok);
 assert.ok(stationCityAction(m,"buy",{shop:"electronics",id:"sensor"}).ok);
 assert.ok(stationCityAction(m,"chat",{npc:"aoi",topic:"work"}).ok);
 const saved=restoreMarket(JSON.parse(JSON.stringify(m)));assert.equal(saved.stationCity.social.aoi,1);assert.equal(saved.stationCity.owned.sensor,1);
});
test("eight additional dock crew walk on safe side lanes and pause in face-to-face conversation",()=>{
 for(const id of [CARRIER_ID,...STATION_CONTACTS.map(s=>s.id)]){
  const d={portId:id,berthId:"D-01",occupied:["D-02"],visitor:{x:0,z:0,yaw:0,pitch:0,elapsed:15}},p=d.visitor;
  const crew=portStaff(p);assert.equal(crew.length,8);assert.ok(crew.some(n=>n.moving));
  for(let t=0;t<1000;t+=7){p.elapsed=t;for(const n of portStaff(p)){assert.ok(Math.abs(n.x)<=13&&n.z>=-124&&n.z<=162);assert.ok(portAvatarProfile(n.id).model);}}
  const n=portStaff(p)[0];Object.assign(p,{x:n.x+1,z:n.z});
  assert.ok(portNearby(d,32).find(x=>x.id===n.id&&x.available));assert.ok(beginPortStaffChat(p,n.id));
  p.elapsed+=15;assert.equal(portStaff(p)[0].moving,false);assert.ok(point(portStaff(p)[0],n)<1e-9);
  endPortStaffChat(p);assert.ok(point(portStaff(p)[0],n)<1e-8);
 }
});
