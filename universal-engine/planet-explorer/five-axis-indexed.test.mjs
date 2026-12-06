import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine,moveMachineAxis,machineAxisValue} from "./manual-machining.mjs";
import {resetAbsolute,setCoordinateMode,coordinateValue} from "./machining-coordinates.mjs";
import {machinePoseFor,stockPoint} from "./manual-machining-visual.mjs";
test("ABS reset preserves physical position and INT offset is independent",()=>{const m=new ManualMachine("lathe");const p=m.position.slice();resetAbsolute(m);assert.equal(coordinateValue(m,1),0);assert.deepEqual(m.position,p);moveMachineAxis(m,1,2);assert.equal(coordinateValue(m,1),2);setCoordinateMode(m,"INT");assert.equal(coordinateValue(m,1),0);setCoordinateMode(m,"ABS");assert.equal(coordinateValue(m,1),2);});
test("B axis indexes with stopped spindle and cuts tilted stock",()=>{const m=new ManualMachine("lathe",.05);assert.equal(m.setBAngle(30),false);m.setTool("live-mill");assert.ok(moveMachineAxis(m,8,45));assert.equal(machineAxisValue(m,8),45);m.clampStock();assert.ok(m.start());assert.equal(m.setBAngle(10),false);const before=m.volume();assert.ok(m.move(2,-12));assert.ok(m.volume()<before);});
test("detached toolpost turns using the XYZ bank and can reattach",()=>{const m=new ManualMachine("lathe");assert.ok(m.setToolPostAttached(false));assert.equal(moveMachineAxis(m,1,1),false);const x=m.position[1];assert.ok(moveMachineAxis(m,6,1));assert.equal(m.position[1],x+1);assert.ok(m.setToolPostAttached(true));assert.ok(moveMachineAxis(m,1,1));});
test("B rotates stock point around CAD Y",()=>{const m=new ManualMachine("lathe");m.setTool("live-mill");m.setBAngle(90);const p=machinePoseFor(m,{x:0,z:0});const q=stockPoint("lathe",p,[10,0,0]);assert.ok(Math.abs(q[1]-p.stock[1]+.01)<1e-9);assert.ok(Math.abs(q[2]-p.stock[2])<1e-9);});
