import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {ensureMiningVehicle,ensureMotorcycle,workshopObstacles,collides} from "../vehicle-fleet.mjs";
import {fleetRideCandidates,mountFleetRide,parkFleetRide,fleetRideInput} from "../fleet-ride.mjs";
const fresh=()=>{const m=new HangarBuggy();assert.equal(ensureMiningVehicle(m,()=>{}).status,"created");assert.equal(ensureMotorcycle(m,()=>{}).status,"created");return m;};
const voyageAt=(p,extra={})=>({active:true,seated:false,isGrounded:()=>true,interior:{x:p.x,z:p.z,deck:"lower"},...extra});
for(const kind of ["motorcycle","excavator"]){
 test(kind+" can be directly mounted, driven and safely parked from its free starter bay",()=>{
  const model=fresh(),fleet=model.fleet,item=fleet.vehicles.find(v=>v.kind===kind),bay=fleet.bayPose(item.bay);
  const v=voyageAt({x:bay.x+1.4,z:bay.z});
  const candidates=fleetRideCandidates(model,v,null);
  assert.ok(candidates.some(c=>c.id===item.id));
  assert.ok(mountFleetRide(model,item.id,v,null));
  assert.equal(fleet.activeId,item.id);assert.equal(fleet.drive.engine,true);
  assert.equal(v.interior.buggyMounted,true);assert.equal(v.interior.buggyQuickDrive,true);
  assert.equal(v.interior.x,bay.x);assert.equal(v.interior.z,bay.z);
  assert.equal(v.interior.buggyEyeY,item.spec.eyeHeight);
  assert.deepEqual(fleetRideCandidates(model,v,null),[]);
  const old={...fleet.drive};
  for(let i=0;i<8;i++)fleet.tick(fleetRideInput({accel:true},fleet.drive.speed),.025,{hatch:false},workshopObstacles(model));
  assert.ok(fleet.drive.speed>0);assert.ok(Math.hypot(fleet.drive.x-old.x,fleet.drive.z-old.z)>0);
  for(let i=0;i<80;i++)fleet.tick(fleetRideInput({},fleet.drive.speed),.025,{hatch:false},workshopObstacles(model));
  assert.equal(fleet.drive.speed,0);
  v.interior.canOccupy=(x,z)=>!collides({x,z,yaw:0,spec:{halfWidth:.27,halfLength:.27}},fleet.obstacles(null));
  assert.ok(parkFleetRide(model,v.interior));
  assert.equal(fleet.drive,null);assert.equal(v.interior.buggyMounted,false);assert.equal(v.interior.buggyQuickDrive,undefined);
  assert.ok(v.interior.canOccupy(v.interior.x,v.interior.z));
  assert.equal(fleet.get(item.id).id,item.id);assert.equal(fleet.vehicles.length,2);
 });
}
test("stale, distant, airborne, seated, upper-deck, factory-busy and occupied mounts are rejected",()=>{
 const m=fresh(),bike=m.fleet.vehicles.find(v=>v.kind==="motorcycle"),p=m.fleet.bayPose(bike.bay);
 const v=voyageAt(p);
 for(const bad of [voyageAt({x:100,z:100}),voyageAt(p,{isGrounded:()=>false}),voyageAt(p,{seated:true}),{...v,interior:{...v.interior,deck:"upper"}},{...v,carrierDocking:{visitor:true}}])assert.equal(mountFleetRide(m,bike.id,bad,null),false);
 assert.equal(mountFleetRide(m,bike.id,v,null,{blocked:true}),false);
 assert.equal(mountFleetRide(m,"missing",v,null),false);
 assert.ok(mountFleetRide(m,bike.id,v,null));
 assert.equal(mountFleetRide(m,bike.id,v,null),false);
 assert.equal(parkFleetRide(m,{...v.interior,canOccupy:()=>false}),false);
 assert.equal(m.fleet.activeId,bike.id);
});
test("surface rider selects only same-world parked vehicle; mount at persisted pose",()=>{
 const m=fresh(),fleet=m.fleet,bike=fleet.vehicles.find(v=>v.kind==="motorcycle");
 bike.surfacePose={bodyId:"earth",lat:35,lon:136,yaw:0,wheelAngle:1};
 const p={x:99,z:120,y:2,yaw:0,wheelAngle:1,spec:bike.spec};
 // Isolate the terrain projection (covered by buggy-surface-drive tests).
 fleet.surfacePosition=(v,c)=>v.surfacePose?.bodyId===c.bodyId?p:null;
 let place=null;const ctx={bodyId:"earth",canDrive:true,controller:{x:100,z:120,nearGround:true},placePlayer:(pos)=>{place=pos;}};
 assert.deepEqual(fleetRideCandidates(m,null,ctx).map(c=>c.id),[bike.id]);
 assert.equal(mountFleetRide(m,bike.id,null,{...ctx,bodyId:"mars"}),false);
 assert.ok(mountFleetRide(m,bike.id,null,ctx));assert.equal(fleet.surfaceActive,true);
 assert.equal(fleet.drive.x,p.x);assert.equal(fleet.drive.wheelAngle,1);
 assert.equal(place.x,p.x);assert.equal(fleet.drive.engine,true);
});
test("momentary pedals brake on release, conflict, direction change or blocked work equipment",()=>{
 assert.deepEqual(fleetRideInput({},1),{throttle:0,brake:1,reverse:false,steer:0});
 assert.deepEqual(fleetRideInput({accel:true,right:true},0),{throttle:1,brake:0,reverse:false,steer:1});
 assert.equal(fleetRideInput({back:true},2).brake,1);
 assert.equal(fleetRideInput({accel:true},-2).brake,1);
 assert.equal(fleetRideInput({accel:true,back:true},0).brake,1);
 assert.equal(fleetRideInput({accel:true,brake:true},1).throttle,0);
 assert.equal(fleetRideInput({accel:true},0,{blocked:true}).throttle,0);
 assert.equal(fleetRideInput({back:true,left:true},0).reverse,true);
 assert.equal(fleetRideInput({accel:true},0,{steer:.42}).steer,.42);
});
