import test from "node:test";
import assert from "node:assert/strict";
import {machinePose,machinePoseFor,stockPoint,spindleState,chipParticles} from "./manual-machining-visual.mjs";
const station={x:3,z:0},near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test("lathe axial and cross-feed match physical tool coordinates",()=>{const a=machinePose("lathe",station,[0,0,0]),b=machinePose("lathe",station,[20,-10,5]);near(b.tip[2]-a.tip[2],.02);near(b.tip[0]-a.tip[0],-.01);near(b.tip[1]-a.tip[1],.005);assert.deepEqual(a.stock,b.stock);const q=stockPoint("lathe",a,[10,20,0],Math.PI/2);near(q[0],a.stock[0]);near(q[1],a.stock[1]+.02);near(q[2],a.stock[2]+.01);});
test("mill table moves opposite tool-relative XY; Z moves only the spindle",()=>{const a=machinePose("mill",station,[0,0,0]),b=machinePose("mill",station,[25,10,30]);near(b.stock[0]-a.stock[0],-.025);near(b.stock[2]-a.stock[2],.01);near(b.tip[0],a.tip[0]);near(b.tip[1]-a.tip[1],.03);assert.deepEqual(stockPoint("mill",b,[25,10,30]),b.tip);});
test("spindle rotation stops without phase jump, indexed drilling, cut-only chips",()=>{const m={kind:"lathe",tool:"turn",running:true,clamped:true};const a=spindleState(null,m,0),b=spindleState(a,m,50);assert.ok(b.stock>0);assert.equal(b.tool,0);m.running=false;assert.equal(spindleState(b,m,100).stock,b.stock);m.tool="drill";m.running=true;const c=spindleState(b,m,100);assert.equal(c.stock,0);assert.ok(c.tool>0);assert.equal(chipParticles(null,[0,0,0],.1).length,0);const e={id:1,removed:50};assert.ok(chipParticles(e,[0,0,0],.1).length>0);assert.equal(chipParticles(e,[0,0,0],1).length,0);});

test("compound XY stage and C orientation share the cutter coordinate transform",()=>{
 const pose=machinePose("lathe",station,[25,10,30],120,"live-mill");
 near(pose.stock[0],pose.origin[0]-.01);near(pose.stock[2],pose.origin[2]-.025);
 const hit=stockPoint("lathe",pose,[25,30,-10],Math.PI/2);
 hit.forEach((v,i)=>near(v,pose.tip[i]));
 const m={kind:"lathe",tool:"live-mill",running:true,clamped:true,rpm:0,cAngle:90};
 near(spindleState(null,m,0).stock,Math.PI/2);
});

import {ManualMachine,moveMachineAxis} from "./manual-machining.mjs";
test("upper spindle moves independently even with turning tool selected",()=>{const m=new ManualMachine("lathe"),a=machinePoseFor(m,station);moveMachineAxis(m,7,10);const b=machinePoseFor(m,station);near(b.millTip[1]-a.millTip[1],.01);assert.deepEqual(a.latheTip,b.latheTip);assert.deepEqual(a.stock,b.stock);moveMachineAxis(m,5,15);const c=machinePoseFor(m,station);near(c.stock[2]-b.stock[2],-.015);near(c.latheTip[2]-b.latheTip[2],-.015);assert.deepEqual(c.millTip,b.millTip);moveMachineAxis(m,0,10);const d=machinePoseFor(m,station);near(d.latheTip[2]-c.latheTip[2],.01);assert.deepEqual(c.millTip,d.millTip);});

test("zero-cut particles are blue and actual-cut particles are red",()=>{
 const blue=chipParticles({id:1,removed:0,zeroCut:true},[0,0,0],.1),red=chipParticles({id:2,removed:5,zeroCut:false},[0,0,0],.1);
 assert.ok(blue.length>0&&red.length>0);assert.ok(blue.every(c=>c.color[2]>c.color[0]));assert.ok(red.every(c=>c.color[0]>c.color[2]));
});
