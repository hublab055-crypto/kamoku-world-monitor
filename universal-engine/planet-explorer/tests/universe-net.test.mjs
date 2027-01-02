import {test} from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "../ship-journey.mjs";
import {SolarSystem,createCelestialPlanet} from "../solar-system.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {applyWorld} from "../shared-flight.mjs";
import {geoLocal} from "../geo.mjs";
import {safeNav,sampleNav,canBoard,relativeShip,formationPad,cabinRoster,ramp,routeTo,forViewer} from "../universe-net.mjs";
import {evaluateStarshipPad} from "../surface-starship-landing.mjs";
import {prepareShipArrivalTerrain} from "../ship-arrival-terrain.mjs";

function context(id="terra"){
 const planet=createCelestialPlanet(id),sys=new SolarSystem({currentId:id});
 const ship={present:k=>k===id,lat:28,lon:42,padElevationM:110,yaw:0,hatchOpen:true};
 const origin=ramp(ship,planet.radiusM);
 const ctl={origin,x:0,z:0,...origin,travelMode:"walk",altitudeM:2.5};
 return {planet,sys,b:new HangarBuggy(),ctl,ship};
}
const nav=(c,i=1,allow=true)=>sampleNav(c,String(i).repeat(16),allow,true);
test("same planet, open ramp and owner consent; parked ship stays separate from pilot",()=>{
 const a=context(),b=context();
 assert.ok(canBoard(a,nav(a),nav(b,2)));
 assert.ok(!canBoard(a,nav(a),nav(b,2,false)));
 b.ship.hatchOpen=false;assert.ok(!canBoard(a,nav(a),nav(b,2)));
 assert.ok(!canBoard(a,nav(a),nav(context("selene"),2)));
 a.ctl.x=50;assert.ok(!canBoard(a,nav(a),nav(context(),2)));
 assert.equal(nav(a).pad.y,110);
});
test("crew cannot appear on unrelated ships, on a different planet or outside the owned cabin",()=>{
 const a=context(),b=context();
 const list=[1,2,3].map(id=>({id,nav:nav(a,id),pose:{zone:"ship:upper"}}));
 assert.equal(cabinRoster(list,1)[1].pose,null);
 list[1].nav.visit=list[0].nav.key;
 assert.ok(cabinRoster(list,1)[1].pose);assert.ok(cabinRoster(list,2)[0].pose);assert.equal(cabinRoster(list,2)[2].pose,null);
 list[1].nav=nav(context("selene"),2);list[1].pose.zone="ground:selene";assert.equal(cabinRoster(list,1)[1].pose,null);
});
test("orbit rendezvous, route lock, interstellar warp and independent voyage persistence",()=>{
 const a=context(),b=context();
 for(const c of [a,b])c.v=new ShipJourney({originId:"terra",status:"origin-orbit",seated:false});
 const x=nav(a),y=nav(b,2);
 assert.ok(canBoard(a,x,y));assert.ok(Math.hypot(...relativeShip(x,y,1,2))>100);
 assert.equal(relativeShip(x,{...y,body:"nix"},1,2),null);
 a.v.seated=true;routeTo(a,nav(context("selene"),2));
 assert.equal(a.v.destinationId,"selene");assert.equal(a.v.status,"cruise");assert.ok(a.v.autopilot);
 const original=JSON.stringify(a.v.snapshot());
 const guest=new ShipJourney({originId:"terra",status:"docked"});guest.isCrewTest=true;
 applyWorld(guest,b.b,nav(a).world);assert.equal(guest.destinationId,"selene");assert.ok(!guest.seated);
 assert.equal(JSON.stringify(a.v.snapshot()),original);
 b.v.seated=true;routeTo(b,nav(context("aster-vale"),2));assert.ok(b.v.warpEngaged);
});
test("room transports only the visited interior and never serializes personal possessions",()=>{
 const c=context();c.v=new ShipJourney({originId:"terra",status:"docked"});
 c.v.privateInventory="PRIVATE";
 const list=Array.from({length:8},(_,i)=>({id:i+1,nav:nav(c,i+1)}));list[0].nav.visit=list[3].nav.key;
 const visible=forViewer(list,1);
 assert.deepEqual(visible.filter(m=>m.nav.world).map(m=>m.id),[4]);
 assert.ok(JSON.stringify(visible).length<9000);assert.ok(!JSON.stringify(visible).includes("PRIVATE"));
 assert.equal(safeNav({...nav(c),body:"unknown"}),null);
 assert.equal(safeNav({...nav(c),pad:{lat:Infinity}}).pad,null);
});
test("real M01 surface and EVA positions are independent of other saves",()=>{
 const c=context();
 c.ctl.locationAt=(x,z)=>({lat:x,lon:z});
 c.b.fleet={get:()=>({kind:"mech"}),activeId:"my-unit",surfaceActive:true,drive:{x:5,y:6,z:7,yaw:0,spec:{mech:true},speed:1}};
 const m=nav(c);assert.equal(m.mech.frame,"M01");assert.equal(m.ground.lat,5);assert.equal(m.pad.lat,28);
 c.v=new ShipJourney({originId:"terra",status:"orbit"});c.v.interior.mechEVA=true;
 c.b.fleet.surfaceActive=false;c.b.fleet.drive.space=true;
 assert.ok(nav(c).mech.space);assert.equal(nav(c).ground,null);
});
test("actual destination terrain yields a second safe pad separated from the first",()=>{
 const {terrain,site}=prepareShipArrivalTerrain({destinationId:"selene",days:5});
 const pad=formationPad(terrain,site,evaluateStarshipPad,2);assert.ok(pad?.safe);
 const d=geoLocal(site.lat,site.lon,pad.lat,pad.lon,terrain.planet.radiusM);
 assert.ok(Math.hypot(d.eastM,d.northM)>100);
});
test("save reload matches owned mech serial without cloning another player's machine",async()=>{
 const {savedMechs,restoreMechs}=await import("../universe-net.mjs");
 const f=new HangarBuggy().fleet;f.purchase("mech"); const u=f.vehicles.find(a=>a.kind==="mech");
 u.mechSystems.fuel=37;
 const rows=JSON.parse(JSON.stringify(savedMechs(f)));u.mechSystems.fuel=60;
 assert.equal(restoreMechs(f,[{...rows[0],id:"foreign"}]),0);assert.equal(u.mechSystems.fuel,60);
 assert.equal(restoreMechs(f,rows),1);assert.equal(u.mechSystems.fuel,37);
});
