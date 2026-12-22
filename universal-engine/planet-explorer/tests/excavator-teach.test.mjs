import test from "node:test";
import assert from "node:assert/strict";
import {ARM_LIMITS} from "../excavator-work.mjs";
import {DEFAULT_ARM} from "../purchased-vehicle.mjs";
import {advanceArmProgram,rememberArmPoint,restoreArmPrograms,MAX_ARM_POINTS} from "../excavator-teach.mjs";
import {VehicleFleet} from "../vehicle-fleet.mjs";

test("teaching stores bounded independent vehicle recipes with legacy-save compatibility",()=>{
 const fleet=new VehicleFleet(),id=fleet.purchase("excavator"),v=fleet.get(id);
 assert.deepEqual(v.armPrograms,{});
 const points=[];assert(rememberArmPoint(points,DEFAULT_ARM));assert(rememberArmPoint(points,DEFAULT_ARM));
 assert.equal(points.length,1);
 assert(rememberArmPoint(points,{...DEFAULT_ARM,boom:0,bucket:-45}));
 v.armPrograms={scoop:points,load:[{...DEFAULT_ARM,slew:180}],unload:[{...DEFAULT_ARM,dump:40}]};
 const restored=new VehicleFleet(fleet.snapshot());
 assert.deepEqual(restored.get(id).armPrograms,v.armPrograms);
 restored.get(id).armPrograms.scoop[0].boom=3;assert.equal(v.armPrograms.scoop[0].boom,22);
 const old=fleet.snapshot();delete old[0].armPrograms;assert.deepEqual(new VehicleFleet(old).get(id).armPrograms,{});
 const invalid=restoreArmPrograms({scoop:[{...DEFAULT_ARM,boom:999}],load:[DEFAULT_ARM],unload:Array(MAX_ARM_POINTS+1).fill(DEFAULT_ARM),unknown:[DEFAULT_ARM]});
 assert.deepEqual(invalid,{load:[DEFAULT_ARM]});
 const max=Array(MAX_ARM_POINTS).fill({...DEFAULT_ARM});assert(!rememberArmPoint(max,{...DEFAULT_ARM,boom:10}));
 assert.equal(max.length,MAX_ARM_POINTS);
});
test("replay follows recorded poses in order, at bounded joint speeds, without teleporting",()=>{
 const points=[{...DEFAULT_ARM,boom:0},{...DEFAULT_ARM,boom:36,slew:180},{...DEFAULT_ARM,dump:40}];
 let arm={...DEFAULT_ARM},index=0,seen=new Set();
 for(let i=0;i<2000&&index<points.length;i++){
  const r=advanceArmProgram(arm,{points,index},.03);
  for(const [k,[,,rate]] of Object.entries(ARM_LIMITS))assert(Math.abs(r.arm[k]-arm[k])<=rate*.03+1e-8);
  if(r.index>index)seen.add(index);
  index=r.index;arm=r.arm;
 }
 assert.deepEqual([...seen],[0,1,2]);assert.deepEqual(arm,points.at(-1));
 const halted=advanceArmProgram(arm,{points,index:0},0);assert.deepEqual(halted.arm,arm);
});
