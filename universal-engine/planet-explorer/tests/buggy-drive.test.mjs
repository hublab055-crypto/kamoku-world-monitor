import {SHIP_STERN,EXIT_RAMP} from "../ship-hangar-layout.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {drivePose,stepDrive,drivingSurface,DRIVE} from "../buggy-drive.mjs";
import {HangarBuggy,buggyMaintenanceState} from "../hangar-buggy.mjs";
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
 m.drive={...m.drive,x:0,z:10,yaw:.3,speed:1};
 assert.equal(m.dismount(()=>true),null);assert.ok(m.drive);
 m.drive.speed=0;assert.equal(m.dismount(()=>false),null);assert.ok(m.drive);
 const spot=m.dismount(()=>true);assert.ok(spot);assert.equal(m.drive,null);
 assert.ok(Math.hypot(spot.x,spot.z-10)>1);
 const restored=new HangarBuggy(m.snapshot());
 assert.equal(restored.parkedLocation.x,0);assert.equal(restored.parkedLocation.z,10);
 assert.equal(restored.visualParts().find(p=>p.id==="frame").yaw,.3);
 assert.ok(restored.mount());assert.equal(restored.drive.yaw,.3);
 restored.drive={...restored.drive,x:0,z:EXIT_RAMP.end+2,y:-2};
 assert.equal(restored.dismount(()=>true),null);
});
test("left and right steering inputs turn a moving buggy in opposite directions",()=>{
 const p={...drivePose("parking"),x:0,z:10,yaw:0,engine:true,speed:1};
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
 assert.equal(state().parking,true);
 assert.ok(m.moveTo("parking"));assert.ok(m.mount());
 assert.equal(state().available,false);
});
