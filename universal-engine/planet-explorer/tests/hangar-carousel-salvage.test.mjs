import assert from "node:assert/strict";
import test from "node:test";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {CAROUSEL,CAROUSEL_SLOTS,OVERSIZE_BERTH,HangarCarousel,carouselClear} from "../hangar-carousel.mjs";
import {recoverVehicle,SAMPLE_ID,salvageCandidates} from "../vehicle-salvage.mjs";
import {restoreMarket} from "../workshop-market.mjs";
import {pedestrianRampEntry,pedestrianRampExit,walkingShipYaw,walkingWorldYaw} from "../pedestrian-ship-ramp.mjs";
import {EXIT_RAMP} from "../ship-hangar-layout.mjs";
import {shipLocalToWorld} from "../shipboard.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {drivingSurface,footprint} from "../buggy-drive.mjs";
const surface={bodyId:"earth",lat:10,lon:20,yaw:0,wheelAngle:0};
test("three independent child pads fit main turntable and remain inside lower deck",()=>{
 const c=new HangarCarousel();
 for(const angle of [0,Math.PI/3,Math.PI,Math.PI*1.7]){c.angle=angle;for(let i=0;i<3;i++){const a=c.slot(i);assert.ok(Math.hypot(a.x-CAROUSEL.x,a.z-CAROUSEL.z)+CAROUSEL.padRadius<=CAROUSEL.radius);assert.ok(a.x-CAROUSEL.padRadius>=-6.48&&a.x+CAROUSEL.padRadius<3.2);
 for(let j=i+1;j<3;j++)assert.ok(Math.hypot(a.x-c.slot(j).x,a.z-c.slot(j).z)>2*CAROUSEL.padRadius);}}
});
test("parent rotates complete parked vehicles and child rotates only its own vehicle; reload preserves indexed positions",()=>{
 const m=new HangarBuggy(),id=m.fleet.purchase("buggy"),large=m.fleet.purchase("excavator"),v=m.fleet.get(id),p=m.fleet.bayPose(v.bay),sample=m.parkedLocation;
 assert.ok(!m.canIndex({x:CAROUSEL.x,z:CAROUSEL.z}));assert.ok(m.canIndex({x:0,z:19}));assert.ok(m.carousel.rotate(1));assert.ok(!m.mount());
 const start=m.carousel.currentAngle;m.carousel.tick(.1,true);assert.equal(m.carousel.currentAngle,start);
 for(let n=0;n<40;n++)m.carousel.tick(.1,false);
 assert.notDeepEqual(m.fleet.bayPose(v.bay),p);assert.notDeepEqual(m.parkedLocation,sample);assert.deepEqual(m.fleet.bayPose(m.fleet.get(large).bay),OVERSIZE_BERTH);
 const before=m.parkedLocation,old=m.fleet.bayPose(v.bay);assert.ok(m.carousel.rotateChild(v.bay+1,1));
 for(let n=0;n<20;n++)m.carousel.tick(.1,false);
 assert.deepEqual(m.parkedLocation,before);assert.equal(m.fleet.bayPose(v.bay).x,old.x);assert.notEqual(m.fleet.bayPose(v.bay).yaw,old.yaw);
 const restored=new HangarBuggy(m.snapshot());assert.deepEqual(restored.fleet.bayPose(v.bay),m.fleet.bayPose(v.bay));assert.deepEqual(restored.parkedLocation,m.parkedLocation);
});
test("salvage charges once and preserves all IDs and the allocated berth; failed save or incompatible planet is atomic",()=>{
 const m=new HangarBuggy({surfacePose:surface}),market=restoreMarket({balance:50000}),id=m.fleet.purchase("excavator"),v=m.fleet.get(id);v.surfacePose={...surface};v.arm.dump=20;
 assert.equal(salvageCandidates(m,"mars").length,0);assert.equal(salvageCandidates(m,"earth").length,2);
 assert.equal(recoverVehicle(m,market,id,"mars",()=>{}).ok,false);
 assert.ok(!recoverVehicle(m,market,id,"earth",()=>{throw Error("disk");}).ok);
 assert.equal(market.balance,50000);assert.deepEqual(v.surfacePose,surface);assert.equal(v.arm.dump,20);
 assert.ok(recoverVehicle(m,market,id,"earth",()=>{}).ok);assert.equal(v.id,id);assert.equal(v.bay,2);assert.equal(v.surfacePose,null);assert.equal(market.balance,30000);
 assert.ok(!recoverVehicle(m,market,id,"earth",()=>{}).ok);assert.equal(market.balance,30000);
 assert.ok(recoverVehicle(m,market,SAMPLE_ID,"earth",()=>{}).ok);assert.equal(m.surfacePose,null);assert.equal(market.balance,25000);
 assert.equal(new HangarBuggy(m.snapshot()).fleet.get(id).surfacePose,null);
});
test("surface parked fleet vehicle is not duplicated in the ship and remains owned after reload",()=>{
 const m=new HangarBuggy(),id=m.fleet.purchase("buggy"),v=m.fleet.get(id);v.surfacePose={...surface};
 assert.equal(m.fleet.visualParts().length,0);assert.equal(m.fleet.obstacles(null).length,0);assert.equal(m.fleet.mount(id,m.fleet.bayPose(v.bay)),false);
 const restored=new HangarBuggy(m.snapshot());assert.deepEqual(restored.fleet.get(id).surfacePose,surface);assert.equal(restored.fleet.get(id).id,id);
});
test("pedestrian foot ramp entry crosses only inwards within open ramp and yaw roundtrips",()=>{
 const frame={x:120,z:75,yaw:.7},a=shipLocalToWorld(frame.x,frame.z,frame.yaw,.2,EXIT_RAMP.end+.3),b=shipLocalToWorld(frame.x,frame.z,frame.yaw,.2,EXIT_RAMP.end-.25);
 const p=pedestrianRampEntry(a,b,frame,true);assert.ok(p);assert.ok(Math.abs(p.x-.2)<1e-8);
 assert.equal(pedestrianRampEntry(b,a,frame,true),null);assert.equal(pedestrianRampEntry(a,b,frame,false),null);
 const far=shipLocalToWorld(frame.x,frame.z,frame.yaw,3,EXIT_RAMP.end-.25);assert.equal(pedestrianRampEntry(a,far,frame,true),null);
 const out=pedestrianRampExit(frame,p,walkingShipYaw(.43,frame.yaw));assert.ok(Math.abs(out.yaw-.43)<1e-8);
 assert.ok(Math.abs(walkingWorldYaw(walkingShipYaw(.43,.7),.7)-.43)<1e-8);
 const i=new ShipInterior({x:p.x,z:p.z,deck:"lower",hatchPassable:true,yaw:0});assert.ok(i.walk(1,0,.1));assert.ok(i.z<p.z);
 i.yaw=Math.PI;for(let n=0;n<5;n++)i.walk(1,0,.1);assert.equal(i.z,EXIT_RAMP.end);
});
