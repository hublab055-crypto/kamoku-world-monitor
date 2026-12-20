import {SHIP_STERN,EXIT_RAMP,BUGGY_TURNTABLE,HATCH_SWITCH} from "../ship-hangar-layout.mjs";
import test from "node:test";
import {ShipInterior} from "../ship-interior.mjs";
import assert from "node:assert/strict";
import {drivePose,stepDrive,drivingSurface,vehiclePoint,steeringInput,DRIVE} from "../buggy-drive.mjs";
import {HangarBuggy,buggyMaintenanceState,buggyOnTurntable} from "../hangar-buggy.mjs";
const ground=()=>-2;
const full={throttle:1,brake:0,steer:0};
test("engine to chain ratio drives actual wheel rotation and distance; brakes stop it",()=>{
 let p={...drivePose("parking"),x:0,z:0,yaw:Math.PI,engine:true};
 for(let n=0;n<80;n++)p=stepDrive(p,full,.05,{hatch:false,ground});
 assert.ok(p.z>0&&p.speed>0&&p.rpm>=DRIVE.idleRPM&&p.wheelAngle!==0);
 const z=p.z;for(let n=0;n<40;n++)p=stepDrive(p,{brake:1},.05,{hatch:false,ground});
 assert.equal(p.speed,0);assert.ok(p.z>=z);
});
test("closed hatch prevents driving through wall; open ramp reaches terrain and returns",()=>{
 let p={...drivePose("parking"),x:0,z:SHIP_STERN-3,yaw:Math.PI,engine:true};
 for(let n=0;n<200;n++)p=stepDrive(p,full,.05,{hatch:false,ground});
 assert.ok(p.z<=SHIP_STERN-1);assert.equal(p.speed,0);
 for(let n=0;n<250&&p.z<EXIT_RAMP.end+1;n++)p=stepDrive(p,full,.05,{hatch:true,ground});
 assert.ok(p.z>EXIT_RAMP.end);assert.equal(p.y,-2);
 for(let n=0;n<300&&p.z>EXIT_RAMP.end-2;n++)p=stepDrive(p,{...full,reverse:true},.05,{hatch:true,ground});
 assert.ok(p.z<EXIT_RAMP.end);
 assert.equal(drivingSurface({...p,x:4,z:SHIP_STERN+2},{hatch:true,ground}),null);
 assert.equal(drivingSurface({...p,x:0,z:EXIT_RAMP.end+5},{hatch:true,ground:()=>null}),null);
});
test("incomplete vehicles cannot mount; mounted vehicles cannot enter maintenance",()=>{
 const m=new HangarBuggy();assert.ok(m.moveTo("service"));assert.ok(m.bolt("engine",-1));assert.equal(m.mount(),false);
 assert.ok(m.bolt("engine",1));assert.ok(m.moveTo("parking"));assert.ok(m.mount());assert.equal(m.moveTo("service"),false);assert.ok(m.park());
});

test("sample buggy can stop and dismount in a safe hangar spot, retaining pose after reload",()=>{
 const m=new HangarBuggy();assert.ok(m.mount());
 m.drive={...m.drive,x:-2,z:10,yaw:.3,speed:1};
 assert.equal(m.dismount(()=>true),null);assert.ok(m.drive);
 m.drive.speed=0;assert.equal(m.dismount(()=>false),null);assert.ok(m.drive);
 const spot=m.dismount(()=>true);assert.ok(spot);assert.equal(m.drive,null);
 assert.ok(Math.hypot(spot.x+2,spot.z-10)>1);
 const restored=new HangarBuggy(m.snapshot());
 assert.equal(restored.parkedLocation.x,-2);assert.equal(restored.parkedLocation.z,10);
 assert.equal(restored.visualParts().find(p=>p.id==="frame").yaw,-.3);
 assert.ok(restored.mount());assert.equal(restored.drive.yaw,.3);
 restored.drive={...restored.drive,x:0,z:EXIT_RAMP.end+2,y:-2};
 assert.equal(restored.dismount(()=>true),null);
});
test("left and right steering inputs turn a moving buggy in opposite directions",()=>{
 const p={...drivePose("parking"),x:-2,z:10,yaw:0,engine:true,speed:1};
 const left=stepDrive(p,{...full,steer:-1},.05,{hatch:false});
 const right=stepDrive(p,{...full,steer:1},.05,{hatch:false});
 assert.ok(left.yaw<0&&right.yaw>0);
});

test("seamless maintenance command availability follows proximity, bay and bolt state",()=>{
 const m=new HangarBuggy(),id="engine",state=(near=true)=>buggyMaintenanceState(m,id,near);
 assert.equal(state(false).service,false);
 assert.equal(state().service,true);
 assert.equal(state().loosen,false);
 assert.ok(m.moveTo("service"));
 assert.equal(state().parking,true);
 assert.equal(state().loosen,true);
 assert.equal(state(false).loosen,false);
 assert.equal(state().detach,false);
 for(let n=0;n<4;n++)assert.ok(m.bolt(id,-1));
 assert.equal(state().loosen,false);
 assert.equal(state().detach,false); // bolt extraction is visibly in progress
 for(let n=0;n<12;n++)m.tickRemoval(.1);
 assert.equal(state().detach,true);
 assert.equal(state().parking,false);
 assert.ok(m.detach(id));
 assert.equal(state().fit,true);assert.equal(state().tighten,false);
 const detached=m.visualParts().filter(p=>p.id===id);
 assert.equal(detached.length,1);assert.equal(detached[0].detached,true);
 const restored=new HangarBuggy(m.snapshot());
 assert.equal(buggyMaintenanceState(restored,id,true).fit,true);
 assert.ok(m.fit(id));
 assert.equal(state().fit,false);
 assert.equal(state().tighten,true);
 for(let n=0;n<4;n++)assert.ok(m.bolt(id,1));
 assert.equal(state().parking,false);
 for(let n=0;n<12;n++)m.tickRemoval(.1);
 assert.equal(state().parking,true);
 assert.ok(m.moveTo("parking"));assert.ok(m.mount());
 assert.equal(state().available,false);
});

const nearAngle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<1e-8;
test("the parking turntable defaults to a heading aimed at the stern hatch",()=>{
 const m=new HangarBuggy(),t=BUGGY_TURNTABLE;
 assert.ok(nearAngle(m.parkedLocation.yaw,t.yaw));assert.ok(m.mount());
 const distance=(SHIP_STERN-t.z)/(-Math.cos(m.drive.yaw));
 assert.ok(distance>0);assert.ok(Math.abs(t.x+Math.sin(m.drive.yaw)*distance)<1e-8);
});
test("dismount on the turntable rotates the floor and actual buggy, pausing when occupied",()=>{
 const m=new HangarBuggy(),t=BUGGY_TURNTABLE;assert.ok(m.mount());
 m.drive={...m.drive,x:t.x+.2,z:t.z,yaw:0,speed:0};
 assert.ok(buggyOnTurntable(m.drive));assert.equal(m.dismount(()=>false),null);
 const spot=m.dismount(()=>true);assert.ok(spot);
 assert.ok(Math.hypot(spot.x-t.x,spot.z-t.z)>t.radius+.25);
 assert.ok(m.turntableMotion);assert.equal(m.mount(),false);assert.equal(m.moveTo("service"),false);
 const start=m.parkedLocation,angle=m.turntableAngle;
 m.tickTurntable(.1,true);assert.deepEqual(m.parkedLocation,start);assert.equal(m.turntableAngle,angle);
 m.tickTurntable(.1);assert.notEqual(m.parkedLocation.yaw,start.yaw);assert.notEqual(m.turntableAngle,angle);
 assert.ok(Math.abs(Math.hypot(m.parkedLocation.x-t.x,m.parkedLocation.z-t.z)-.2)<1e-8);
 assert.equal(m.visualParts().filter(p=>p.id==="frame").length,1);
 const restored=new HangarBuggy(m.snapshot());assert.ok(nearAngle(restored.parkedLocation.yaw,t.yaw));assert.equal(restored.turntableMotion,null);
 for(let n=0;n<60;n++)m.tickTurntable(.1);
 assert.equal(m.turntableMotion,null);assert.ok(nearAngle(m.parkedLocation.yaw,t.yaw));
 assert.ok(nearAngle(m.visualParts().find(p=>p.id==="frame").yaw,-t.yaw));
 assert.ok(m.mount());assert.ok(nearAngle(m.drive.yaw,t.yaw));
});
test("a partially parked or moving vehicle cannot use the turntable",()=>{
 const m=new HangarBuggy(),t=BUGGY_TURNTABLE;assert.ok(m.mount());
 m.drive={...m.drive,x:t.x+.8,z:t.z,yaw:0,speed:0};
 assert.equal(m.onTurntable,false);assert.equal(m.dismount(()=>true),null);assert.equal(m.park(),false);
 m.drive={...m.drive,x:t.x,z:t.z,speed:1};
 assert.equal(m.dismount(()=>true),null);assert.equal(m.park(),false);
});
test("older turntable parking saves align outward but other parking positions are preserved",()=>{
 const t=BUGGY_TURNTABLE,m=new HangarBuggy({parkedPose:{x:t.x,z:t.z,yaw:0}});
 assert.ok(nearAngle(m.parkedLocation.yaw,t.yaw));
 const away=new HangarBuggy({parkedPose:{x:-2,z:10,yaw:.3}});
 assert.ok(nearAngle(away.parkedLocation.yaw,.3));assert.equal(away.parkedLocation.z,10);
});
test("vehicle nose, camera heading and zero-steer travel agree at every heading",()=>{
 for(const yaw of [0,.5,Math.PI/2,Math.PI,BUGGY_TURNTABLE.yaw]){
  const p={...drivePose("parking"),x:-2,z:10,yaw,engine:true,speed:1};
  const [x,z]=vehiclePoint(p,0,-1),q=stepDrive(p,full,.05,{hatch:false});
  assert.ok(Math.abs(q.yaw-yaw)<1e-12);
  assert.ok(Math.abs((q.x-p.x)*(z-p.z)-(q.z-p.z)*(x-p.x))<1e-9);
  assert.ok((q.x-p.x)*(x-p.x)+(q.z-p.z)*(z-p.z)>0);
 }
 assert.equal(steeringInput(.08),0);assert.equal(steeringInput(1),1);
});
test("turntable aligns the rendered front axle and motion toward the hatch",()=>{
 const m=new HangarBuggy(),p=m.parkedLocation,front=m.visualParts().filter(q=>q.id==="wheel00"||q.id==="wheel10");
 const x=(front[0].x+front[1].x)/2-p.x,z=(front[0].z+front[1].z)/2-p.z;
 assert.ok(Math.abs(x-.76*Math.sin(p.yaw))<1e-8);assert.ok(Math.abs(z+.76*Math.cos(p.yaw))<1e-8);
});
test("wider hatch admits a vehicle off centre; reverse and higher speed are available",()=>{
 const p={...drivePose("parking"),x:1.2,z:SHIP_STERN+1,y:-.25,yaw:Math.PI,engine:true,speed:0};
 assert.ok(Number.isFinite(drivingSurface(p,{hatch:true,ground})));assert.equal(drivingSurface(p,{hatch:false,ground}),null);
 let q={...p,x:-2,z:10,y:0,yaw:0};for(let n=0;n<50;n++)q=stepDrive(q,{...full,reverse:true},.05,{hatch:false});
 assert.ok(q.speed< -2&&q.z>10);
 q={...p,x:-2,z:10,y:0,yaw:0};for(let n=0;n<65;n++)q=stepDrive(q,full,.05,{hatch:false});
 assert.ok(q.speed>3.5&&q.z<10);
});

test("mounted camera turns without changing vehicle heading or walking position",()=>{
 const i=new ShipInterior({x:-2,z:10,deck:"lower",yaw:.5});i.buggyMounted=true;i.buggyHeading=.5;i.buggyLookYaw=0;
 i.turn(.45,.2);assert.ok(Math.abs(i.yaw-.95)<1e-9);assert.equal(i.pitch,.2);assert.equal(i.buggyHeading,.5);
 assert.equal(i.walk(1,0,.1),false);assert.equal(i.x,-2);assert.equal(i.z,10);
});
test("enlarged hatch collision admits pedestrians when open but not closed",()=>{
 const i=new ShipInterior({x:0,z:SHIP_STERN-2,deck:"lower",hatchPassable:true});
 assert.equal(i.canOccupy(1.8,SHIP_STERN+1,{deck:"lower"}),true);
 assert.equal(i.canOccupy(2.5,SHIP_STERN+1,{deck:"lower"}),false);
 i.hatchPassable=false;assert.equal(i.canOccupy(1.8,SHIP_STERN+1,{deck:"lower"}),false);
 assert.ok(HATCH_SWITCH.x>EXIT_RAMP.halfWidth);
});


test("living-area staircase leaves clearance for the buggy at the central hangar aisle",()=>{
 const p={...drivePose("parking"),x:0,z:0,yaw:Math.PI/2,engine:true};
 const world={hatch:false,ground};
 assert.equal(drivingSurface(p,world),0);
 assert.ok(stepDrive(p,full,.05,world).speed>0);
});
