import {MACHINES} from "./manual-machining.mjs";
import {HOTPLATE} from "./wax-hotplate.mjs";
import {SHIP_WALK_LIMIT} from "./ship-workshop-layout.mjs";
import {ASSEMBLY_BENCH} from "./ship-modeling-bench.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {ShipInterior} from "./ship-interior.mjs?v=20261223-defense-watch";
import {applyShipVRWalk} from "./ship-vr-walk.mjs?v=20261223-defense-watch";

const newShip=(options={})=>({
 interior:new ShipInterior({x:0,z:0,yaw:0,...options}),
 seated:Boolean(options.seated)
});

test("Wax hotplate blocks walking while its front and center aisle stay accessible",()=>{
 const h=HOTPLATE,ship=newShip({deck:"lower",x:h.x-1.05,z:h.z});assert.equal(ship.interior.x,h.x-1.05);
 assert.equal(ship.interior.canOccupy(h.x,h.z),false);
 assert.equal(ship.interior.canOccupy(0,h.z),true);
 const relocated=newShip({deck:"lower",x:h.x+.1,z:h.z+.1});assert.equal(relocated.interior.x,0);assert.equal(relocated.interior.z,-8.2);
});

test("Quest immersive stick moves player inside ship coordinates",()=>{
 const ship=newShip();
 const result=applyShipVRWalk(ship,0.1,{forward:1,strafe:0,turn:0});
 assert.ok(ship.interior.z<-.2);
 assert.equal(result.indoor,true);
 assert.equal(result.onShip,true);
 assert.ok(result.traveledM>.2);
 assert.equal(result.blocked,false);
});
test("Quest strafe is applied to the ship-local actor rather than vessel",()=>{
 const ship=newShip();
 applyShipVRWalk(ship,0.1,{forward:0,strafe:-1,turn:0});
 assert.ok(ship.interior.x<-.2);
 assert.equal(ship.interior.z,0);
});
test("Ship walls block XR movement and expose the blocked diagnostic",()=>{
 // Clear starboard wall segment, beyond the workshop equipment and cargo banks.
 const x=SHIP_WALK_LIMIT-.08,z=-8.2,ship=newShip({x,z});
 assert.equal(ship.interior.x,x);assert.equal(ship.interior.z,z);
 const result=applyShipVRWalk(ship,.1,{forward:0,strafe:1,turn:0});
 assert.equal(result.traveledM,0);
 assert.equal(result.blocked,true);
});
test("Pilot seat locks walking but does not alter flight input or ship position",()=>{
 const ship=newShip({seated:true});
 const before=ship.interior.snapshot();
 const result=applyShipVRWalk(ship,.1,{forward:1,strafe:1,turn:1});
 assert.equal(result.traveledM,0);
 assert.equal(result.blocked,false);
 assert.equal(result.seated,true);
 assert.deepEqual(ship.interior.snapshot(),before);
});
test("Ship-local turn and input validation prevent NaN propagation",()=>{
 const ship=newShip();
 const result=applyShipVRWalk(ship,.05,{forward:NaN,strafe:0,turn:1});
 assert.equal(result.traveledM,0);
 assert.ok(ship.interior.yaw>.05);
 assert.ok(Number.isFinite(ship.interior.x));
 assert.ok(Number.isFinite(ship.interior.z));
});

test("Workshop machine cabinets block walking without blocking center aisle",()=>{const {mill,lathe}=MACHINES,ship=newShip({deck:"lower",x:mill.x-1.15,z:mill.z});assert.equal(ship.interior.canOccupy(mill.x,mill.z),false);assert.equal(ship.interior.canOccupy(0,mill.z),true);assert.equal(ship.interior.canOccupy(lathe.x,lathe.z),false);const result=applyShipVRWalk(ship,.1,{forward:0,strafe:1,turn:0});assert.ok(ship.interior.x<2.1);});

test("Assembly desk blocks XR movement but allows its front access and main aisle",()=>{
 const {x,z,width}=ASSEMBLY_BENCH,front=x-width/2-.32,ship=newShip({deck:"lower",x:front,z});
 assert.equal(ship.interior.x,front);assert.equal(ship.interior.z,z);
 const result=applyShipVRWalk(ship,.1,{forward:0,strafe:1,turn:0});
 assert.equal(result.traveledM,0);assert.equal(result.blocked,true);
 assert.equal(ship.interior.canOccupy(0,z),true);
 const relocated=newShip({deck:"lower",x,z});assert.equal(relocated.interior.x,0);assert.equal(relocated.interior.z,-8.2);
});
