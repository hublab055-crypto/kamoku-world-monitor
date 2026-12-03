import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine,rotaryPoint} from "./manual-machining.mjs";
import {stockPoint,machinePose} from "./manual-machining-visual.mjs";
const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8));
test("A/C coordinate rotation is invertible and uses the same displayed frame",()=>{
 const p=[2,3,4],q=rotaryPoint(p,40,60);near(rotaryPoint(q,40,60,true),p);
 near(rotaryPoint([0,1,0],90,0),[0,0,1]);
 near(rotaryPoint([1,0,0],0,90),[0,1,0]);
 const pose=machinePose("mill",{x:3,z:0},[0,0,0],12,"mill");
 near(stockPoint("mill",pose,p,0,40,60),[pose.stock[0]+q[0]*.001,pose.stock[1]+q[2]*.001,pose.stock[2]-q[1]*.001]);
});
test("indexed rotary drilling removes stock only with clamp and spindle enabled",()=>{
 const m=new ManualMachine("mill",.05);m.diameter=2;m.setTool("drill");
 const v=m.volume();assert.ok(m.moveFive([0,0,8],90,0));assert.equal(m.volume(),v);
 assert.equal(m.start(),false);m.clampStock();assert.ok(m.start());
 assert.ok(m.moveFive([0,0,4],90,0));assert.ok(m.volume()<v);assert.equal(m.aAngle,90);
});
test("simultaneous XYZAC feed removes material and unsupported modes reject",()=>{
 const m=new ManualMachine("mill",.5);m.diameter=4;m.setTool("drill");
 assert.ok(m.moveFive([0,0,61],0,0));m.clampStock();assert.ok(m.start());
 const v=m.volume();assert.ok(m.moveFive([1,1,58],2,3));assert.ok(m.volume()<v);assert.deepEqual(m.position,[1,1,58]);assert.equal(m.aAngle,2);assert.equal(m.cAngle,3);
 assert.equal(m.moveFive([1,1,58],91,3),false);
 const micron=new ManualMachine("mill","micron");assert.equal(micron.setAAngle(10),false);
 const lathe=new ManualMachine("lathe");assert.equal(lathe.setAAngle(10),false);
});
