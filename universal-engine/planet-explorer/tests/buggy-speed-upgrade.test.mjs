import test from "node:test";
import assert from "node:assert/strict";
import {driveSpec,SPEED_UPGRADE_PRESET,vehiclePerformanceLimits,SURFACE_SPEED_CAP} from "../buggy-spec.mjs";
import {drivePose,stepDrive} from "../buggy-drive.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {ensureMiningVehicle} from "../vehicle-fleet.mjs";
import {OVERSIZE_BERTH} from "../hangar-carousel.mjs";

const full={throttle:1,brake:0,steer:0};
const flat={surface:true,ground:()=>0};
const run=(p,world=flat,input=full,steps=1600)=>{
 for(let i=0;i<steps;i++)p=stepDrive(p,input,.025,world);
 return p;
};
test("engine tuning increases top speed beyond the old 12 m/s cap; stock stays unchanged",()=>{
 const stock=driveSpec(),upgraded=driveSpec(SPEED_UPGRADE_PRESET);
 assert.equal(stock.maxSpeed,12);
 assert.ok(upgraded.maxSpeed>stock.maxSpeed*1.5);
 const standard=run({...drivePose("parking"),x:0,z:0,y:0,yaw:0,engine:true});
 const tuned=run({...drivePose("parking",SPEED_UPGRADE_PRESET),x:0,z:0,y:0,yaw:0,engine:true});
 assert.equal(standard.speed,stock.maxSpeed);
 assert.equal(tuned.speed,upgraded.maxSpeed);
 assert.ok(Math.abs(tuned.z)>Math.abs(standard.z));
 assert.ok(driveSpec({torque:55,maxRPM:9000,mass:180}).maxSpeed<=SURFACE_SPEED_CAP);
});
test("gearing can restrict speed, light vehicles gain speed, and reverse stays bounded",()=>{
 const spec={torque:36,maxRPM:8000,mass:260,wheelRadius:.32};
 assert.ok(vehiclePerformanceLimits({...spec,ratio:30}).maxSpeed<vehiclePerformanceLimits({...spec,ratio:6}).maxSpeed);
 assert.ok(vehiclePerformanceLimits({...spec,ratio:6,mass:180}).maxSpeed>vehiclePerformanceLimits({...spec,ratio:6,mass:400}).maxSpeed);
 const tuned={...drivePose("parking",SPEED_UPGRADE_PRESET),x:0,z:0,y:0,yaw:0,engine:true};
 assert.equal(run(tuned,flat,{...full,reverse:true}).speed,-3.2);
 const hangar=stepDrive({...tuned,x:0,z:10,speed:20},full,.025,{hatch:false});
 assert.equal(hangar.speed,4.5);
});
test("starter mining vehicle is a single permanent identity in the oversize berth",()=>{
 const m=new HangarBuggy();let saved,writes=0;
 const place=()=>ensureMiningVehicle(m,s=>{saved=s;writes++;});
 const first=place();
 assert.equal(first.status,"created");assert.equal(writes,1);
 assert.equal(m.fleet.vehicles.length,1);assert.equal(m.fleet.get(first.id).kind,"excavator");
 assert.deepEqual(m.fleet.bayPose(2),OVERSIZE_BERTH);
 assert.equal(place().id,first.id);assert.equal(writes,1);
 const reopened=new HangarBuggy(saved);
 assert.equal(ensureMiningVehicle(reopened,()=>assert.fail("duplicate write")).id,first.id);
 assert.equal(reopened.fleet.vehicles.length,1);
 assert.ok(reopened.fleet.visualParts().length>10);
});
test("owned or surface-parked mining vehicle is not duplicated; blocked berth and failed save are atomic",()=>{
 const owned=new HangarBuggy(),id=owned.fleet.purchase("excavator");
 owned.fleet.get(id).surfacePose={bodyId:"earth",lat:10,lon:20,yaw:0,wheelAngle:0};
 assert.equal(ensureMiningVehicle(owned,()=>assert.fail("already owned")).id,id);
 assert.equal(owned.fleet.visualParts().length,0);
 const m=new HangarBuggy();
 assert.equal(ensureMiningVehicle(m,()=>assert.fail("berth occupied"),{avatar:OVERSIZE_BERTH}).status,"blocked");
 assert.equal(ensureMiningVehicle(m,()=>{throw Error("disk");}).status,"failed");
 assert.equal(m.fleet.vehicles.length,0);
 assert.equal(ensureMiningVehicle(m,()=>{}).status,"created");
});
test("speed preset is a physical rebuild: remove parts, configure, reassemble, save and mount",()=>{
 const m=new HangarBuggy();assert.ok(m.moveTo("service"));
 assert.equal(m.configure(SPEED_UPGRADE_PRESET).ok,false);
 for(const id of ["engine","chain","driveSprocket"]){
  while(m.parts[id].bolts)assert.ok(m.bolt(id,-1));
  assert.ok(m.detach(id));
 }
 assert.equal(m.configure(SPEED_UPGRADE_PRESET).ok,true);
 assert.equal(m.mount(),false);
 const restored=new HangarBuggy(m.snapshot());
 for(const id of ["engine","chain","driveSprocket"]){
  assert.ok(restored.fit(id));
  for(let n=0;n<4;n++)if(restored.parts[id].fasteners.some(x=>!x))assert.ok(restored.bolt(id,1));
 }
 for(let n=0;n<12;n++)restored.tickRemoval(.1);
 assert.ok(restored.moveTo("parking"));assert.ok(restored.mount());
 assert.equal(restored.drive.spec.maxSpeed,driveSpec(SPEED_UPGRADE_PRESET).maxSpeed);
});
