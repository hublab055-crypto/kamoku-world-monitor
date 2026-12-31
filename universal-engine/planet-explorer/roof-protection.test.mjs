import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "./ship-journey.mjs";
import {advanceRoof} from "./roof-protection.mjs";
import {roofLeaves,roofShieldGeometry} from "./spacecraft-ground-geometry.mjs";
const ship=status=>new ShipJourney({originId:"terra",status});
test("six independent panels reconstruct the closed shell",()=>{
 assert.equal(roofLeaves.length,6);
 const vertices=g=>g.positions.reduce((a,x,i)=>{if(i%3===0)a.push(g.positions.slice(i,i+3).join());return a},[]);
 assert.deepEqual(roofLeaves.flatMap(l=>vertices(roofShieldGeometry(l))).sort(),vertices(roofShieldGeometry()).sort());
});
test("save during closure, finish, then reverse on landing",()=>{
 const v=ship("orbit");v.status="entry";
 for(let i=0;i<12;i++)v.tick(.1);
 assert.ok(Math.abs(v.roofProtection.travel-.5)<1e-6);
 const restored=new ShipJourney(v.snapshot());
 assert.equal(restored.roofProtection.temperature,v.roofProtection.temperature);
 assert.equal(restored.roofProtection.travel,v.roofProtection.travel);
 for(let i=0;i<13;i++)restored.tick(.1);
 assert.equal(restored.roofProtection.travel,1);
 restored.status="landed";for(let i=0;i<25;i++)restored.tick(.1);
 assert.equal(restored.roofProtection.travel,0);
 assert.equal(restored.roofProtection.drag,0);
});
test("closed roof reduces heating and drag and cools after landing",()=>{
 const a=ship("entry"),b=ship("entry");a.roofProtection.travel=0;
 for(const v of [a,b]){v.stageProgress=.45;advanceRoof(v,.1)}
 assert.ok(a.roofProtection.drag>b.roofProtection.drag);
 assert.ok(a.roofProtection.temperature>b.roofProtection.temperature);
 const hot=b.roofProtection.temperature;b.status="landed";advanceRoof(b,.1);
 assert.ok(b.roofProtection.temperature<hot);
});
test("manual flight responds to exposed drag",()=>{
 const run=travel=>{const v=ship("atmosphere");v.roofProtection.travel=travel;v.airSpeed=160;v.airAltitude=500;v.tick(.1);return v.airSpeed};
 assert.ok(run(0)<run(1));
});
