import test from "node:test";
import assert from "node:assert/strict";
import {dialAngle,dialFeed} from "./manual-machining-dials.mjs";
const rect={left:10,top:20,width:100,height:100};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test("clockwise and counterclockwise quarter turns",()=>{near(dialFeed(dialAngle(60,20,rect),dialAngle(110,70,rect),10),2.5);near(dialFeed(dialAngle(110,70,rect),dialAngle(60,20,rect),10),-2.5);});
test("wrap crossing and complete revolution",()=>{near(dialFeed(Math.PI-.1,-Math.PI+.1,10),.2*10/(2*Math.PI));for(const r of [.001,.05,1,10,50,100,200]){const angles=[0,Math.PI/2,Math.PI,-Math.PI/2,0];near(angles.slice(1).reduce((n,a,i)=>n+dialFeed(angles[i],a,r),0),r);}});
test("center dead zone, re-entry and unsupported rate",()=>{assert.equal(dialAngle(60,70,rect),null);assert.equal(dialFeed(null,1,10),0);assert.equal(dialFeed(1,null,10),0);assert.equal(dialFeed(1,2,300),0);});

import {ManualMachine,machineAxisValue,moveMachineAxis} from "./manual-machining.mjs";
import {coordinateState,setCoordinateMode,coordinateValue,axisCaption,isDoubleTap} from "./machining-coordinates.mjs";
import {zoomToolCoordinates} from "./machining-inspection.mjs";
test("ABS remains immutable, INT zeros all linear banks and resets without moving stock",()=>{
 const m=new ManualMachine("lathe"),other=new ManualMachine("mill"),before=m.position.slice(),abs=machineAxisValue(m,1);
 setCoordinateMode(m,"INT");assert.equal(coordinateValue(m,1),0);assert.equal(coordinateValue(m,7),0);assert.deepEqual(m.position,before);
 moveMachineAxis(m,1,2.5);assert.equal(coordinateValue(m,1),2.5);assert.equal(machineAxisValue(m,1),abs+2.5);
 assert.equal(coordinateValue(m,4),m.rpm);assert.equal(coordinateState(other).mode,"ABS");
 setCoordinateMode(m,"INT");assert.equal(coordinateValue(m,1),0);
 setCoordinateMode(m,"ABS");assert.equal(coordinateValue(m,1),abs+2.5);assert.equal(axisCaption(m,0),"刃物 Y");
});
test("double tap requires two nearby taps inside time window",()=>{const a={time:100,x:20,y:20};assert.ok(isDoubleTap(a,{time:400,x:22,y:23}));assert.equal(isDoubleTap(a,{time:500,x:20,y:20}),false);assert.equal(isDoubleTap(a,{time:200,x:60,y:20}),false);});
test("live zoom tool follows stock coordinates and indexed lathe rotation",()=>{const m=new ManualMachine("mill");m.position=[2,3,4];assert.deepEqual(zoomToolCoordinates(m).tip,[2,3,4]);m.position=[100,100,100];assert.equal(zoomToolCoordinates(m),null);const l=new ManualMachine("lathe");l.position=[0,-10,0];l.visualStockPhase=Math.PI/2;const q=zoomToolCoordinates(l);assert.ok(Math.abs(q.tip[1])<1e-9);assert.equal(q.tip[2],10);});

import "./five-axis-indexed.test.mjs";
