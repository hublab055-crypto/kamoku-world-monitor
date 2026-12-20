import test from "node:test";
import assert from "node:assert/strict";
import {FloorFabrication} from "../floor-fabrication.mjs";
import {HangarHandling,LIFT,handlingAction} from "../hangar-handling.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {SHIP_STERN,SHIP_LENGTH,DECK_RAMP,EXIT_RAMP,deckHeight,UPPER_Y} from "../ship-hangar-layout.mjs";
import {createShipGeometry} from "../ship-interior-3d.mjs";
import {spacecraftGroundGeometry} from "../spacecraft-ground-geometry.mjs";
test("extended hull and ramp endpoints agree inside and outside",()=>{
 assert.ok(SHIP_LENGTH>34);assert.ok(DECK_RAMP.end-DECK_RAMP.start<13.9);assert.equal(deckHeight("ramp",DECK_RAMP.start),UPPER_Y);assert.equal(deckHeight("ramp",DECK_RAMP.end),0);assert.equal(deckHeight("lower",EXIT_RAMP.end),-2);
 const g=createShipGeometry(true,false);let max=-Infinity;for(let i=2;i<g.length;i+=9)max=Math.max(max,g[i]);assert.ok(Math.abs(max-EXIT_RAMP.end)<.1);
 const o=spacecraftGroundGeometry(true);let ext=-Infinity;for(let i=2;i<o.positions.length;i+=3)ext=Math.max(ext,o.positions[i]);assert.ok(Math.abs(ext-EXIT_RAMP.end)<.1);
});
test("crane lifts and moves a bolted group without changing IDs, then lowers to lift",()=>{
 const f=new FloorFabrication(),h=new HangarHandling(),a=f.create("A","cube",.4,.1,.4),b=f.create("B","cube",.4,.1,.4);f.mate(a,b,"y");f.bolt(a,b,1);h.grab(f,a);h.move(f,0,.4,0);assert.throws(()=>h.release(f));h.move(f,LIFT.x-f.get(a).x,0,LIFT.z-f.get(a).z);h.lower(f);h.release(f);h.lift(f,.3);assert.ok(Math.abs(f.get(a).y-.3)<1e-8);assert.ok(Math.abs(f.get(b).y-.4)<1e-8);assert.equal(f.group(a).length,2);assert.equal(new HangarHandling(h.snapshot()).height,.3);
});
test("handling save failure rolls back part pose and platform state",()=>{
 const m=new HangarBuggy(),id=m.floor.create("part","cube",.3,.1,.3);m.handling.grab(m.floor,id);const before=m.snapshot();
 const r=handlingAction(m,{inventory:{items:[]},save(){throw Error("save");}},(h,f)=>h.move(f,0,.2,0));assert.equal(r.ok,false);assert.deepEqual(m.snapshot(),before);assert.equal(m.handling.hook,id);
});
