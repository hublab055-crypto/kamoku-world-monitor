import test from "node:test";
import assert from "node:assert/strict";
import {stepMech,MECH_SPEC,mechVisual,boardingPose} from "./crew-mech.mjs";
import {mechFlightPoint} from "./mech-motion.mjs";
import {mechFlightSnapshot,restoreMechFlight} from "./mech-aerospace.mjs";
import {oceanFloorDepth,waterSurfaceHeight} from "./ocean-exploration.mjs";
import {atmosphereMesh} from "./m01-atmosphere.mjs";
import {mechNavigationInput,mechNavManual} from "./mech-navigation.mjs";
import {VehicleFleet} from "./vehicle-fleet.mjs";
const ready={x:0,y:0,z:0,lift:0,yaw:0,engine:true,hull:200,fuel:200,mechStance:1,spec:MECH_SPEC};
const surface={surface:true,ground:()=>0};
function run(p,input,n,world=surface){
 for(let j=0;j<n;j++)p=stepMech(p,input,.025,world);
 return p;
}
test("M01 crosses shores with its whole footprint and retains depth, buoyancy and seabed clearance",()=>{
 const ctx={surface:true,ground:(x,z)=>z<0?null:15,flightGround:()=>15,mechSurface:(x,z)=>({level:15,depth:z<0?12:0})};
 const f={drive:{...ready,y:15,z:3},get:()=>null};
 const move=(input,n)=>{for(let i=0;i<n;i++)VehicleFleet.prototype.tick.call(f,input,.025,ctx);};
 move({forward:1},70);assert.ok(f.drive.z<0&&f.drive.inWater);
 move({down:true},42);const depth=f.drive.depth;
 move({},40);assert.equal(f.drive.depth,depth);assert.equal(f.drive.y,15-depth);
 assert.equal(restoreMechFlight(mechFlightSnapshot(f.drive)).depth,depth);
 move({down:true},100);assert.equal(f.drive.y,3);assert.equal(f.drive.flightMode,"seabed");
 move({up:true},88);assert.ok(!f.drive.flightEngaged&&f.drive.depth<2);
 move({forward:-1},95);assert.ok(!f.drive.inWater&&f.drive.z>0);assert.equal(f.drive.y,15);
 move({forward:1},105);move({up:true},50);assert.ok(f.drive.flightEngaged&&f.drive.y>15);
});
test("ocean, river, lake, pond and marsh share finite terrain-relative depths",()=>{
 for(const k of ["water","river","lake","pond","marsh"]){
  const s={[k]:true,waterLevelM:83};
  const depth=oceanFloorDepth({planet:{seed:42}},30,120,s);
  assert.ok(depth>0&&depth<80);assert.equal(waterSurfaceHeight(s),83);
 }
});
test("down pitches head first, boost burns fuel, and spread brakes",()=>{
 const p={...ready,y:5000,lift:5000,vy:-30};
 const drop=run(p,{},80),dive=run(p,{down:true},80),boost=run(p,{dash:true},80);
 assert.ok(mechFlightPoint(dive,[0,5,0])[1]<mechFlightPoint(dive,[0,0,0])[1]-4);
 assert.ok(boost.vy<dive.vy&&dive.vy<drop.vy&&boost.fuel<dive.fuel);
 const brake=run({...boost,brakeRequested:true},{},100);
 assert.ok(brake.vy>drop.vy&&brake.spread>.9);
});
test("boost exceeds local escape speed both in orbit and clear of the ship",()=>{
 for(const space of [false,true]){
  const p={...ready,flightEngaged:true,z:-150,y:space?0:120000,lift:space?0:120000};
  const flight=run(p,{dash:true,forward:1},850,space?{space}:surface);
  assert.ok(-flight.vz>flight.escapeSpeed&&flight.escapeSpeed>10000);
  assert.ok(flight.fuel>0&&flight.fuel<200);
 }
});
test("run and acceleration preserve guidance while steering overrides it",()=>{
 assert.ok(!mechNavManual({dash:true})&&mechNavManual({turn:.8}));
 const goal={goal:{x:0,y:0,z:-5400},radius:4};
 assert.equal(mechNavigationInput(ready,goal,{dash:true}).input.dash,true);
 const p={...ready,y:200,lift:200,flightEngaged:true};
 const rate=dash=>mechNavigationInput(p,goal,{dash,cruiseY:200}).input.travelSpeed;
 assert.ok(rate(true)>rate(false));
});
test("shield vertices lie on one sphere and the seat never extends",()=>{
 for(const kind of ["cone","plasma"]){
  const v=atmosphereMesh(kind).positions;
  for(let i=0;i<v.length;i+=3)assert.ok(Math.abs(Math.hypot(v[i],v[i+1],2*v[i+2]-1)-1)<1e-6);
 }
 for(const t of [1,.9,.8,.72,.54,.44,.2,0]){
  const pose=boardingPose(t);
  const parts=mechVisual({id:"unit",boardTime:t,boardingProgress:pose.hatch},{...ready,mechStance:0});
  const seat=parts.flatMap(p=>p.details??[]).find(d=>d.w===.59&&d.d===.53);
  assert.equal(seat.z,.03);
 }
});
