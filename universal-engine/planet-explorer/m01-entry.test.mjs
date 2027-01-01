import test from "node:test";
import assert from "node:assert/strict";
import {stepMech,mechVisual,MECH_SPEC,boardingPose} from "./crew-mech.mjs";
import {mechNavigationInput,mechNavigationCandidates} from "./mech-navigation.mjs";
import {mechFlightPoint} from "./mech-motion.mjs";
import {launchMechShot} from "./mech-projectiles.mjs";
import {atmosphereMesh} from "./m01-atmosphere.mjs";
import {alignCockpitTracer,projectScreen} from "./render.mjs";
import {buggyChaseCamera} from "./buggy-camera.mjs";
const base={x:0,y:120,z:0,yaw:0,vy:0,vx:0,vz:0,lift:120,mechStance:1,engine:true,flightEngaged:true,fuel:100,spec:MECH_SPEC};
const world={surface:true,ground:()=>0};
const tick=(p,input={},w=world)=>stepMech(p,input,.025,w);
test("cruise turns, holds altitude and stops over a distant goal",()=>{
 const [target]=mechNavigationCandidates(base,[{id:"remote",waypoint:true,x:3000,z:4000,y:0}]);
 let p=base;
 for(let i=0;i<1800;i++){
  const g=mechNavigationInput(p,target,{ground:world.ground,cruiseY:120});
  assert.equal(p.y,120);
  if(g.arrived){
   assert.ok(Math.hypot(p.x-3000,p.z-4000)<4&&Math.abs(p.speed)<1.5&&p.flightEngaged);
   return;
  }
  p=tick(p,g.input);
 }
 assert.fail("did not arrive");
});
test("cruise anticipates high terrain and brakes",()=>{
 const {input}=mechNavigationInput(base,{goal:{x:0,y:0,z:-600},radius:2},{ground:(x,z)=>z< -90?170:0,cruiseY:120});
 assert.ok(input.vertical>0&&input.travelSpeed<=40);
});
test("seated body tracks the sliding cushion and stays grounded on approach",()=>{
 for(let i=0;i<=100;i++){
  const b=boardingPose(i/100);
  if(i<38)assert.equal(b.y,0);
  if(b.sit>0)assert.equal(b.turn,Math.PI);
  if(b.enter>0)assert.ok(b.sit===1&&Math.abs(b.z-b.seatZ)<.04);
 }
});
test("both barrels match world-space shot origins including lean and off-axis aim",()=>{
 for(const slot of ["hand","left"])for(const flightLean of [0,1.42]){
  const p={...base,x:17,flightLean,flightVisualYaw:1.31,gunYaw:.77,gunPitch:-.62};
  const gun=mechVisual({id:"test",gear:{[slot]:"autocannon"}},p).find(a=>a.id.endsWith(slot+"Gear"));
  const q=gun.details.at(-1),d=q.d/2;
  const tip=mechFlightPoint(p,[q.x-d*Math.sin(q.ry)*Math.cos(q.rx),q.y+d*Math.sin(q.rx),q.z-d*Math.cos(q.ry)*Math.cos(q.rx)]);
  const shot=launchMechShot(p,{slot,id:"autocannon",range:100},p.gunYaw,p.gunPitch);
  shot.position.forEach((x,i)=>assert.ok(Math.abs(x-tip[i])<1e-6));
 }
});
test("cockpit tracer meets the sighted muzzle without moving its far endpoint",()=>{
 const m=[1,0,0,0,0,1,0,0,.1,.2,1,5,1,-1,0,6],tip={u:.58,v:.76};
 const end=projectScreen(m,[0,0,.5]);
 alignCockpitTracer(m,tip,0,12);
 const start=projectScreen(m,[0,0,-.5]);
 assert.ok(Math.abs(start.u-tip.u)+Math.abs(start.v-tip.v)<1e-6);
 assert.deepEqual(projectScreen(m,[0,0,.5]),end);
});
test("reentry glows in air and spread braking loses more speed only in air",()=>{
 const drop={...base,flightEngaged:false,y:41000,lift:41000,vy:-1250};
 const fall=(p,w)=>{for(let i=0;i<60;i++)p=tick(p,{},w);return p;};
 const closed=fall(drop),open=fall({...drop,brakeRequested:true});
 assert.ok(open.plasma>.6&&open.spread>.95&&open.vy>closed.vy);
 const vacuum={...world,environment:{pressure:0}};
 const q=fall({...drop,brakeRequested:true},vacuum);
 assert.equal(q.vy,fall(drop,vacuum).vy);
 assert.equal(q.plasma,0);
});
test("Mach crossing makes one pulse, opens chase framing and leaves a pair of trails",()=>{
 let p={...base,y:9000,lift:9000,vz:-270,boostTime:1};
 let seen=false;
 for(let i=0;i<50;i++){
  p=tick(p,{dash:true,forward:1});
  if(p.sonicTime>.4){
   const parts=mechVisual({id:"a"},p);
   for(const kind of ["cone","wave"])assert.ok(parts.some(q=>q.id.endsWith("shotFx-"+kind)));
   seen=true;
  }
 }
 assert.ok(seen&&p.sonicSerial===1&&p.cameraPull>.65);
 assert.ok(buggyChaseCamera(p).eye[2]-p.z>17);
 assert.ok(mechVisual({id:"a"},p).some(a=>a.id.includes("vapor")&&a.details.length===2));
 for(const kind of ["cone","wave","plasma"]){
  const m=atmosphereMesh(kind);
  assert.ok(m.positions.every(Number.isFinite)&&Math.max(...m.indices)<m.positions.length/3);
 }
});
