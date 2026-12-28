import test from "node:test";
import assert from "node:assert/strict";
import {HABITAT_RADIUS as R,HABITAT_CENTER as C,HABITAT_ENTRY as ENTRY,HABITAT_OMEGA} from "../rotating-habitat.mjs";
import {RING_IDS,RING_HALF,RING_SPACING,ringOffset,ringSign,ringStop,ringAction,ringElevation,ringCanWalk,ringBuildings,beginRingTransfer,transferPose,finishRingTransfer,RING_WALK_X} from "../station-rings.mjs";
import {WATER_RADIUS,WATER_CAPACITY_M3,SHAFT_VOID_HALF,SHAFT_HOLLOW_FRACTION,FISH_PENS,INNER_TRANSFER_RADIUS,innerSyncSpeed,innerSyncAcceleration,RADIAL_LIFT_SECONDS,SYNC_SECONDS,TRANSFER_SECONDS,coreFishPose} from "../station-water-core.mjs";
import {waterCoreGeometry,waterCoreCageGeometry,innerTransferGuideGeometry,coreFishGeometry} from "../station-water-core-geometry.mjs";
import {fixedHabitatShaftGeometry} from "../rotating-habitat-geometry.mjs";
import {restoreVisitor} from "../carrier-port.mjs";
const close=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+" vs "+b);
const person=(id,x,z)=>({habitatRing:id,x,z,yaw:0,pitch:0,elapsed:0,pass:{expires:9999}});
test("five wide stripes fit sphere with independent rotation and uninterrupted edge paths",()=>{
 assert.equal(RING_IDS.length,5);assert.equal(RING_HALF*2,200);assert.ok(RING_SPACING>2*RING_HALF);
 for(const id of RING_IDS){assert.ok(Math.abs(ringOffset(id))+RING_HALF<R);assert.ok(restoreVisitor(person(id,RING_WALK_X,ENTRY-500),"orbital-station"));for(const z of [ENTRY-800,ENTRY-1700,ENTRY-3300])assert.ok(ringCanWalk(id,RING_WALK_X,z));}
 assert.deepEqual(RING_IDS.map(ringSign),[1,-1,1,-1,1]);
});
test("new buildings have diverse heights and level foundations across raised districts",()=>{
 for(const id of RING_IDS){const b=ringBuildings(id);assert.ok(b.length>100);assert.ok(new Set(b.map(v=>v.h)).size>10);
 for(const v of b)for(const a of [-1,1])for(const c of [-1,1])assert.ok(Math.abs(ringElevation(id,v.x,v.z)-ringElevation(id,v.x+a*v.rx,v.z+c*v.rz))<.07);}
 assert.ok(ringElevation(1,80,ENTRY-3350)>ringElevation(1,0,ENTRY-50));
});
test("transfer rises inward, reverses at smaller radius, and returns to the destination ground",()=>{
 for(const id of RING_IDS.slice(0,-1)){const p=person(id,RING_WALK_X,ENTRY-700),s=100;assert.ok(beginRingTransfer(p,id+1,s).ok);
 const a=transferPose(p,s),b=transferPose(p,s+RADIAL_LIFT_SECONDS),c=transferPose(p,s+RADIAL_LIFT_SECONDS+SYNC_SECONDS/2),d=transferPose(p,s+TRANSFER_SECONDS);
 assert.ok(a.radius>INNER_TRANSFER_RADIUS);close(b.radius,INNER_TRANSFER_RADIUS);close(c.radius,INNER_TRANSFER_RADIUS);assert.ok(d.radius>INNER_TRANSFER_RADIUS);
 assert.ok(c.radius>WATER_RADIUS);assert.ok(innerSyncSpeed()<a.radius*HABITAT_OMEGA);assert.ok(innerSyncAcceleration()>0);
 assert.ok(finishRingTransfer(p,s+TRANSFER_SECONDS));assert.equal(p.habitatRing,id+1);}
});
test("hollow central shaft and isolated food fish remain inside water sphere",()=>{
 close(SHAFT_VOID_HALF/R,.75);close(SHAFT_HOLLOW_FRACTION,.75);close(WATER_CAPACITY_M3,4*Math.PI*150**3/3);assert.equal(FISH_PENS.length,6);
 for(const [i,pen] of FISH_PENS.entries()){assert.ok(Math.hypot(...pen.center)+pen.radius<WATER_RADIUS);
 for(let k=0;k<8;k++)for(const t of [0,60,300,3600]){const fish=coreFishPose(t,i,k);assert.ok(Math.hypot(...fish.position.map((v,j)=>v-C[j]-pen.center[j]))<pen.radius);}}
 const shaft=fixedHabitatShaftGeometry();for(let i=2;i<shaft.positions.length;i+=3)assert.ok(Math.abs(shaft.positions[i]-C[2])>=SHAFT_VOID_HALF-1e-5);
 const p=person(0,3,ringStop(0));assert.ok(ringAction(p,"ring-water",0).message.includes("養殖区画6基"));
});
test("water and guide geometries are finite and valid for 16-bit indices",()=>{
 const guides=innerTransferGuideGeometry();assert.equal(guides.length,4);for(const g of [waterCoreGeometry(),waterCoreCageGeometry(),coreFishGeometry(),...guides]){assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);assert.ok(g.positions.every(Number.isFinite));assert.ok(g.indices.every(i=>i>=0&&i<65536&&i<g.positions.length/3));}
});
