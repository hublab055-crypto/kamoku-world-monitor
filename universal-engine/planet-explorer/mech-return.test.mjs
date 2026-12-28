import test from "node:test";
import assert from "node:assert/strict";
import {MECH_SPEC,restoreMechGear,stepMech,mechVisual} from "./crew-mech.mjs";
import {restoreMechSystems,MECH_FUEL_MAX} from "./mech-mission.mjs";
import {planMechReturn,advanceMechReturn,mechTelemetry} from "./mech-return.mjs";
import {shipLocalToWorld,shipWorldToLocal} from "./shipboard.mjs";
import {SURFACE_HANDOFF_Z,canEnterRamp,approachingRamp} from "./buggy-surface-drive.mjs";
import {UPPER_Y,HATCH_HEIGHT,EXIT_RAMP} from "./ship-hangar-layout.mjs";
import {ROOF_DECK_Y,ROOF_HULL_Y,SECURITY_HANGAR_PADS,roofFixtureBlocked,accessHeight,ROOF_RAMP} from "./ship-deck-operations.mjs";
const pose=(frame,x,z)=>({...shipLocalToWorld(frame.x,frame.z,frame.yaw,x,z),y:0,yaw:.1,spec:MECH_SPEC,hull:200,lift:0,engine:true,standRequested:true,fuel:200});
test("automatic approach walks around bow and sides and aligns at ramp for rotated ships",()=>{
 for(const yaw of [0,1.2,-2.4])for(const [x,z] of [[0,-25],[14,4],[-14,4],[0,55],[3,36],[0,34.5]]){
  const frame={x:500,z:-400,yaw};let p=pose(frame,x,z),job=planMechReturn(p,frame);assert.ok(job);
  let result;
  for(let k=0;k<3000;k++){result=advanceMechReturn(p,job,.025,{ground:()=>0});p=result.pose;assert.ok(!result.failed,JSON.stringify({yaw,x,z,p}));if(result.done)break;}
  assert.ok(result.done,JSON.stringify({yaw,x,z}));const local=shipWorldToLocal(frame.x,frame.z,frame.yaw,p.x,p.z);assert.ok(Math.abs(local.x)<.01);assert.ok(Math.abs(local.z-SURFACE_HANDOFF_Z)<.01);assert.ok(canEnterRamp(p,frame,true));
 }
});
test("blocked approach stops and airborne or distant robots cannot enter",()=>{
 const frame={x:0,z:0,yaw:0},p=pose(frame,0,55),j=planMechReturn(p,frame);
 assert.equal(planMechReturn({...p,lift:2},frame),null);assert.equal(planMechReturn({...p,z:500},frame),null);
 advanceMechReturn(p,j,.025,{ground:()=>null});assert.equal(advanceMechReturn(p,j,.025,{ground:()=>null}).failed,true);
 const a={...pose(frame,0,SURFACE_HANDOFF_Z+.9),yaw:0},b={...a,z:SURFACE_HANDOFF_Z+.4};assert.ok(approachingRamp(b,a,frame,true));assert.equal(approachingRamp({...b,yaw:1},a,frame,true),false);
});
test("fuel migration doubles capacity exactly once without changing ammunition",()=>{
 const legacy=restoreMechSystems();legacy.version=2;legacy.fuel=39;legacy.equipment.autocannon.loaded=34;
 const s=restoreMechSystems(legacy);assert.equal(s.fuel,139);assert.equal(s.equipment.autocannon.loaded,34);assert.equal(restoreMechSystems(s).fuel,139);assert.equal(restoreMechSystems().fuel,MECH_FUEL_MAX);
});
test("standing mech fits both hatches and raised deck; independent equipment stays unique",()=>{
 let p=pose({x:0,z:0,yaw:0},0,0);for(let k=0;k<60;k++)p=stepMech(p,{},.025,{ground:()=>0});
 assert.ok(p.spec.eyeHeight>4.3&&p.spec.eyeHeight<HATCH_HEIGHT&&HATCH_HEIGHT<UPPER_Y);
 const gear=restoreMechGear({hand:"autocannon",left:"autocannon"});assert.notEqual(gear.hand,gear.left);
 const parts=mechVisual({id:"m",gear},{...p,mechStance:1});assert.ok(parts.some(q=>q.id.endsWith("leftGear")));assert.ok(parts.some(q=>q.id.endsWith("handGear")));
 assert.equal(ROOF_DECK_Y-ROOF_HULL_Y,1);assert.equal(accessHeight("roof-ramp",ROOF_RAMP.end),ROOF_DECK_Y);
 for(const pad of SECURITY_HANGAR_PADS){assert.ok(roofFixtureBlocked({},pad.x,pad.z));assert.ok(!roofFixtureBlocked({},0,pad.z));}
});
test("HUD shows genuine relative bearing distance and climb",()=>{
 const p={x:0,y:100,z:0,yaw:0,vx:3,vz:4,vy:5,lift:20};
 const t=mechTelemetry(p,[{id:"enemy",x:10,y:100,z:0}],{x:0,y:100,z:-20});
 assert.equal(t.climb,45);assert.equal(t.speedKmh,Math.hypot(5,5)*3.6);assert.equal(t.altitude,100);assert.equal(t.agl,20);assert.equal(t.home.bearing,0);assert.equal(t.home.distance,20);assert.equal(t.contacts[0].bearing,90);assert.equal(t.contacts[0].distance,10);
});
import {HangarBuggy} from "./hangar-buggy.mjs";
import {ShipJourney} from "./ship-journey.mjs";
import {beginParking,advanceParking} from "./hangar-parking.mjs";
import {SurfaceStarship} from "./surface-starship.mjs";
import {geoLocal} from "./geo.mjs";
test("M-01 from staging completes existing real two-door parking cycle",()=>{
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech"));assert.ok(f.mount(item.id,{deck:"lower",...f.bayPose(item.bay)}));
 Object.assign(f.drive,{x:0,z:SURFACE_HANDOFF_Z,yaw:0,y:-2,speed:0,mechStance:1,standRequested:true});
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:true,interior:{deck:"lower",x:0,z:SURFACE_HANDOFF_Z}});
 const job=beginParking(m,v,true);assert.ok(job);let result;
 for(let n=0;n<850&&f.drive;n++){Object.assign(v.interior,{x:f.drive.x,z:f.drive.z,deck:"lower"});result=advanceParking(job,m,v,.05,()=>-2,()=>{});assert.ok(!(v.hatchOpen&&v.airlock.inner));if(!result.endsWith("中"))break;}
 assert.equal(result,"駐機完了");assert.equal(v.hatchOpen,false);assert.equal(v.airlock.inner,true);
});
test("surface hatch distances share the precise geodetic frame near date line",()=>{
 const s=new SurfaceStarship({lat:35,lon:-179.999,yaw:1.2,bodyId:"terra",flight:"parked"}),origin={lat:35,lon:179.999},r=6371000;
 const at=geoLocal(origin.lat,origin.lon,s.lat,s.lon,r),toe=shipLocalToWorld(at.eastM,at.northM,s.yaw,0,EXIT_RAMP.end),door=shipLocalToWorld(at.eastM,at.northM,s.yaw,0,EXIT_RAMP.start);
 assert.ok(s.offsetFromCoords(origin,toe.x,toe.z,r).distanceM<.001);assert.ok(s.offsetFromCoords(origin,door.x,door.z,r).distanceM<.001);
});
