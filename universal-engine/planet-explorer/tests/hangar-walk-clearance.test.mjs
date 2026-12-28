import test from "node:test";
import assert from "node:assert/strict";
import {CAROUSEL,atHub,carouselSlot} from "../hangar-carousel.mjs";
import {DECK_RAMP,CAROUSEL_CONSOLE} from "../ship-hangar-layout.mjs";
import {INNER_HATCH_Z} from "../ship-deck-operations.mjs";
import {SHIP_HALF_WIDTH,SHIP_WALK_LIMIT} from "../ship-workshop-layout.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {collides} from "../vehicle-fleet.mjs";
import {footprint,drivingSurface,vehiclePoint} from "../buggy-drive.mjs";
import {driveSpec} from "../buggy-spec.mjs";
import {purchasedSpec} from "../purchased-vehicle.mjs";
import {surfaceHullBlocked} from "../buggy-surface-drive.mjs";

test("widened fixed hub, pads and hull preserve real walk clearance at every rotation",()=>{
 assert.ok(CAROUSEL.radius>6.82&&CAROUSEL.hub>2.14);
 assert.ok(CAROUSEL.orbit-CAROUSEL.padRadius>CAROUSEL.hub);
 assert.ok(SHIP_HALF_WIDTH-CAROUSEL.radius>=1.19);
 assert.ok(CAROUSEL.z+CAROUSEL.radius<INNER_HATCH_Z-.5);
 assert.ok(atHub({x:DECK_RAMP.x,z:DECK_RAMP.end+.6}));
 assert.ok(atHub(CAROUSEL_CONSOLE));
 const truck=purchasedSpec("excavator");
 for(let k=0;k<72;k++){
  const p={...carouselSlot(3,k*Math.PI/36),spec:truck,trailerAngle:0};
  for(const [x,z] of footprint(p)){
   const r=Math.hypot(x-CAROUSEL.x,z-CAROUSEL.z);
   assert.ok(r>=CAROUSEL.hub+.12);
   assert.ok(r<CAROUSEL.radius);
  }
 }
});
test("all six indexed orientations can be walked from slope exit to both sides of the actual heavy vehicle",()=>{
 const model=new HangarBuggy(),fleet=model.fleet;
 for(const kind of ["excavator","motorcycle","buggy","buggy","buggy"])fleet.purchase(kind);
 const heavy=fleet.vehicles.find(v=>v.kind==="excavator");
 const start={x:DECK_RAMP.x,z:DECK_RAMP.end+.08};
 for(let k=0;k<6;k++){
  model.carousel.angle=k*Math.PI/3;
  const obstacles=[...fleet.obstacles(null),{...model.parkedLocation,spec:driveSpec(model.spec)}];
  const interior=new ShipInterior({deck:"lower",...start});
  interior.vehicleBlocked=(x,z)=>collides({x,z,yaw:0,spec:{halfWidth:.27,halfLength:.27}},obstacles);
  const pose={...fleet.bayPose(heavy.bay),spec:heavy.spec};
  assert.ok(interior.canOccupy(start.x,start.z,{ignoreCrew:true}));
  // Flood-fill avatar-sized traversable cells, not merely distance between slot centers.
  const cell=.20,queue=[[0,0]],visited=new Set(["0,0"]);
  const reachable=(x,z)=>visited.has(Math.round((x-start.x)/cell)+","+Math.round((z-start.z)/cell));
  for(let h=0;h<queue.length;h++){
   const [i,j]=queue[h];
   for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const a=i+di,b=j+dj,key=a+","+b,x=start.x+a*cell,z=start.z+b*cell;
    if(visited.has(key)||Math.abs(x)>SHIP_WALK_LIMIT||z< -1||z>INNER_HATCH_Z-.3||!interior.canOccupy(x,z,{ignoreCrew:true}))continue;
    visited.add(key);queue.push([a,b]);
   }
  }
  for(const side of [-1,1]){
   const [x,z]=vehiclePoint(pose,side*(heavy.spec.halfWidth+.65),0);
   assert.ok(reachable(x,z),"heavy vehicle side unreachable at index "+k);
   assert.ok(Math.hypot(x-pose.x,z-pose.z)<2.5);
  }
 }
});
test("v4 slope saves keep relative position on raised deck and v5 saves round-trip",()=>{
 for(const t of [.1,.5,.9]){
  const p=new ShipInterior({deck:"ramp",layoutVersion:4,x:0,z:5.1+3.4*t});
  assert.equal(p.deck,"ramp");assert.ok(Math.abs(p.floorY-5.6*(1-t))<1e-8);
  assert.equal(new ShipInterior(p.snapshot()).z,p.z);
 }
});
test("vehicle driving and outside-hull collision recognize the new expanded width",()=>{
 const pose={x:8.5,z:12,yaw:0,spec:purchasedSpec("buggy")};
 assert.equal(drivingSurface(pose,{hatch:false}),0);
 assert.equal(drivingSurface({...pose,x:SHIP_HALF_WIDTH},{hatch:false}),null);
 assert.ok(surfaceHullBlocked(pose,{x:0,z:0,yaw:0}));
 assert.ok(!surfaceHullBlocked({...pose,x:SHIP_HALF_WIDTH+2},{x:0,z:0,yaw:0}));
});
