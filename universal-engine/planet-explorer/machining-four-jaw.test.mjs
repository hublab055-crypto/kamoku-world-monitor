import test from "node:test";
import assert from "node:assert/strict";
import {FiveAxisMachine,compoundStockPoint,physicalBAngle} from "./manual-machining.mjs";
import {stockPoint} from "./manual-machining-visual.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test("independent jaws require valid opposing gaps; clamped jaws cannot move",()=>{
 const m=new FiveAxisMachine(.1);assert.equal(m.chuckMode,"scroll3");assert.ok(m.setChuckMode("independent4"));
 const [a,b,c,d]=m.gripBounds();assert.ok(m.setChuckJaws([b+2,-a-2,d-1,-c+1]));
 near(m.stockOffset[0],2);near(m.stockOffset[1],-1);near(m.eccentricity,Math.sqrt(5));assert.ok(m.chuckContact());assert.ok(m.clampStock());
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
test("dial gauge samples actual grid at fixed radial direction and covers full turn",()=>{
 const m=new FiveAxisMachine(.1);assert.ok(m.setChuckMode("independent4"));const [a,b,c,d]=m.gripBounds();assert.ok(m.setChuckJaws([b+2,-a-2,d,-c]));assert.ok(m.clampStock());
 assert.ok(m.attachRunout(0));near(m.runoutReadout().reading,0);assert.equal(m.start(),false);assert.equal(m.startC(),false);assert.equal(m.moveFiveAxes({x:1}),false);assert.equal(m.moveFiveAxes({b:1}),false);
 assert.ok(m.moveFiveAxes({c:180}));assert.ok(Math.abs(m.runoutReadout().reading+4)<.15);assert.ok(m.moveFiveAxes({c:180}));
 const s=m.runoutReadout();assert.equal(s.coverage,72);assert.ok(s.complete);assert.ok(Math.abs(s.tir-4)<.3);
 assert.equal(m.shiftChuckPair("y",-.01),false);assert.ok(m.clampStock());assert.ok(m.shiftChuckPair("y",-1));assert.ok(m.chuckContact());near(m.stockOffset[0],1);assert.equal(m.runoutReadout().coverage,1);assert.ok(m.zeroRunout());near(m.runoutReadout().reading,0);
 assert.ok(m.detachRunout());assert.ok(m.clampStock());assert.ok(m.start());m.stop();
});
test("gauge detects missing surface at selected axial position and records shape rather than offset alone",()=>{
 const m=new FiveAxisMachine(.1);assert.ok(m.setChuckMode("independent4"));assert.equal(m.attachRunout(100),false);
 const g=m.grid,x=g.cell(0);for(let y=0;y<g.n;y++)if(g.center(y)>5)m.remove(x,y,0,g.n);
 assert.ok(m.attachRunout(0));const g0=m.runoutGauge.reading;assert.ok(g0<6);assert.ok(m.moveFiveAxes({c:180}));assert.ok(m.runoutGauge.reading>10);assert.ok(m.runoutReadout().tir>4);
});
