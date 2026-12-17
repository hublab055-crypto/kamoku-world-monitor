import {SHIP_STERN,EXIT_RAMP} from "../ship-hangar-layout.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {drivePose,stepDrive,drivingSurface,DRIVE} from "../buggy-drive.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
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
