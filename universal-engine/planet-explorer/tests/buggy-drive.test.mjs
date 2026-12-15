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
 let p={...drivePose("parking"),x:0,z:10,yaw:Math.PI,engine:true};
 for(let n=0;n<200;n++)p=stepDrive(p,full,.05,{hatch:false,ground});
 assert.ok(p.z<=12);assert.equal(p.speed,0);
 for(let n=0;n<200&&p.z<20;n++)p=stepDrive(p,full,.05,{hatch:true,ground});
 assert.ok(p.z>19);assert.equal(p.y,-2);
 for(let n=0;n<240&&p.z>17;n++)p=stepDrive(p,{...full,reverse:true},.05,{hatch:true,ground});
 assert.ok(p.z<18.7);
 assert.equal(drivingSurface({...p,x:4,z:15},{hatch:true,ground}),null);
 assert.equal(drivingSurface({...p,x:0,z:24},{hatch:true,ground:()=>null}),null);
});
test("incomplete vehicles cannot mount; mounted vehicles cannot enter maintenance",()=>{
 const m=new HangarBuggy();assert.ok(m.moveTo("service"));assert.ok(m.bolt("engine",-1));assert.equal(m.mount(),false);
 assert.ok(m.bolt("engine",1));assert.ok(m.moveTo("parking"));assert.ok(m.mount());assert.equal(m.moveTo("service"),false);assert.ok(m.park());
});
