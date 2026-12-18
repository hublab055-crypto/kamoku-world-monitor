import test from "node:test";
import assert from "node:assert/strict";
import {drivePose} from "../buggy-drive.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {EXIT_RAMP} from "../ship-hangar-layout.mjs";
import {SURFACE_HANDOFF_Z,shipToSurfacePose,surfaceToShipPose,canExitRamp,canEnterRamp,approachingRamp,surfaceHullBlocked,stepSurfaceDrive,restoreSurfacePose,surfacePoseSnapshot} from "../buggy-surface-drive.mjs";
const full={throttle:1};
const start=()=>({...drivePose("parking"),x:0,z:0,y:100,yaw:Math.PI,engine:true});
const run=(p,ground,n,input=full,blocked=()=>false)=>{for(let i=0;i<n;i++)p=stepSurfaceDrive(p,input,.05,{ground,blocked});return p;};
test("planetary land drive traverses kilometers without the ship's 100 m fence",()=>{
 const p=run(start(),()=>100,6000);
 assert.ok(p.z>1500, p.z);assert.ok(p.speed>0);assert.notEqual(p.wheelAngle,0);
 const stopped=run(p,()=>100,100,{brake:1});assert.equal(stopped.speed,0);
 const back=run(stopped,()=>100,100,{throttle:1,reverse:true});assert.ok(back.z<stopped.z);
});
test("planetary drive respects coastlines, cliffs and existing obstacles",()=>{
 const coast=run(start(),(x,z)=>z<120?100:null,1000);
 assert.ok(coast.z>100&&coast.z<120);assert.equal(coast.speed,0);
 const cliff=run(start(),(x,z)=>z<85?100:110,1000);
 assert.ok(cliff.z<85);assert.equal(cliff.speed,0);
 const wall=run(start(),()=>100,1000,full,(a,b)=>b.z>70);
 assert.ok(wall.z<=70);assert.equal(wall.speed,0);
});
test("ship and surface seam preserve identity, speed and heading through rotated landing",()=>{
 const frame={x:200,z:-500,yaw:.71},local={...start(),x:.2,z:SURFACE_HANDOFF_Z,y:-2,speed:2.8,wheelAngle:1.3};
 assert.ok(canExitRamp(local));assert.ok(!canExitRamp({...local,z:EXIT_RAMP.end}));
 const p=shipToSurfacePose(local,frame,()=>100);
 const q=surfaceToShipPose(p,frame,()=>-2);
 for(const k of ["x","z","yaw","speed","wheelAngle"])assert.ok(Math.abs(q[k]-local[k])<1e-9,k);
 assert.equal(p.y,100);assert.equal(q.y,-2);
 assert.ok(canEnterRamp(p,frame,true));assert.ok(!canEnterRamp(p,frame,false));
 const outside=shipToSurfacePose({...local,z:local.z+1},frame,()=>100);
 assert.ok(approachingRamp(p,outside,frame,true));assert.ok(!approachingRamp(outside,p,frame,true));
 const inside=shipToSurfacePose({...local,z:EXIT_RAMP.start+1},frame,()=>100);
 assert.ok(surfaceHullBlocked(inside,frame));assert.ok(!surfaceHullBlocked(p,frame));
});
test("surface location survives reload and prevents duplicate buggy in hangar",()=>{
 const m=new HangarBuggy(),p=start();
 m.surfacePose=surfacePoseSnapshot(p,{locationAt:()=>({lat:35,lon:136})},"earth");
 const restored=new HangarBuggy(m.snapshot());
 assert.deepEqual(restored.surfacePose,m.surfacePose);assert.equal(restored.drive,null);
 assert.equal(restored.visualParts().some(p=>p.id==="frame"),false);
 assert.ok(restored.sampleVisualParts(p).some(p=>p.id==="frame"));
 assert.equal(restored.mount(),false);assert.equal(restored.moveTo("service"),false);
 assert.equal(restoreSurfacePose({bodyId:"earth",lat:Infinity,lon:0,yaw:0}),null);
});
