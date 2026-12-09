import test from "node:test";
import assert from "node:assert/strict";
import {FiveAxisMachine,compoundStockPoint,physicalBAngle} from "./manual-machining.mjs";
import {stockPoint} from "./manual-machining-visual.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test("independent jaws require valid opposing gaps; clamped jaws cannot move",()=>{
 const m=new FiveAxisMachine(.1);assert.equal(m.chuckMode,"scroll3");assert.ok(m.setChuckMode("independent4"));
 const [a,b,c,d]=m.gripBounds();assert.ok(m.setChuckJaws([b+2,-a-2,d-1,-c+1]));
 assert.deepEqual(m.stockOffset,[2,-1]);near(m.eccentricity,Math.sqrt(5));assert.ok(m.chuckContact());assert.ok(m.clampStock());
 assert.equal(m.setChuckJaws([10,10,10,10]),false);assert.equal(m.setChuckMode("scroll3"),false);
 assert.ok(m.clampStock());const j=[...m.chuckJaws];j[0]+=.1;assert.ok(m.setChuckJaws(j));assert.equal(m.clampStock(),false);
 assert.ok(m.centerChuckJaws());near(m.eccentricity,0);assert.ok(m.clampStock());
});
test("eccentric outer turning cuts around spindle axis, not the blank centre",()=>{
 const m=new FiveAxisMachine(.1),g=m.grid;assert.ok(m.setChuckMode("independent4"));
 const [a,b,c,d]=m.gripBounds();assert.ok(m.setChuckJaws([b+2,-a-2,d,-c]));assert.ok(m.clampStock());
 m.diameter=2;const before=m.volume();assert.ok(m.start());const q=compoundStockPoint([0,0,5],m.stockSize,physicalBAngle(m));
 m.position=[q[0],q[1],q[2]+.1];assert.ok(m.moveFiveAxes({z:-.1}));m.stop();
 assert.ok(m.volume()<before);const x=g.cell(0),z=g.cell(0),has=y=>m.columns[g.idx(x,g.cell(y))].some((v,i,row)=>i%2===0&&v<=z&&z<row[i+1]);
 assert.ok(has(-6));assert.equal(has(6),false);assert.ok(has(-2));
});
test("stock translation rotates with C while chuck body remains centred",()=>{
 const pose={stock:[0,0,0],stockSize:24,bAngle:0,stockOffset:[2,-1]};
 const a=stockPoint("lathe",pose,[0,0,0],0),b=stockPoint("lathe",pose,[0,0,0],Math.PI/2);
 near(a[0],.002);near(a[1],-.001);near(b[0],.001);near(b[1],.002);
});
test("unsupported eccentric tool is blocked; load resets offsets",()=>{
 const m=new FiveAxisMachine(.1);assert.ok(m.setChuckMode("independent4"));const [a,b,c,d]=m.gripBounds();
 assert.ok(m.setChuckJaws([b+1,-a-1,d,-c]));assert.ok(m.clampStock());assert.ok(m.setTool("live-mill"));assert.equal(m.start(),false);assert.equal(m.startC(),false);
 assert.ok(m.clampStock());assert.ok(m.load(.1));near(m.eccentricity,0);assert.ok(m.chuckContact());
});