import test from "node:test";
import assert from "node:assert/strict";
import {ShipInterior} from "../ship-interior.mjs";
import {deckHeight,deckTransition,UPPER_Y,DECK_RAMP,EXIT_RAMP} from "../ship-hangar-layout.mjs";
import {HangarBuggy,BUGGY_PARTS} from "../hangar-buggy.mjs";
import {nearMachine,MACHINES} from "../manual-machining.mjs";
import {createShipGeometry} from "../ship-interior-3d.mjs";
test("ship has continuous upper-to-lower ramp with directional floor transitions",()=>{
 assert.equal(deckTransition("upper",4.5,5,4.5,5.2),"ramp");
 assert.equal(deckTransition("ramp",4.5,DECK_RAMP.end-.1,4.5,DECK_RAMP.end+.1),"lower");
 assert.equal(deckTransition("lower",4.5,DECK_RAMP.end+.1,4.5,DECK_RAMP.end-.1),"ramp");
 assert.equal(deckTransition("ramp",4.5,5.2,4.5,5),"upper");
 assert.equal(deckTransition("upper",2,8,3.2,8),null);
 assert.equal(deckHeight("ramp",5.1),UPPER_Y);
 assert.equal(deckHeight("ramp",DECK_RAMP.end),0);
 assert.ok(deckHeight("lower",EXIT_RAMP.end)<0);
});
test("avatar traverses ramp and keeps deck on reload",()=>{
 const i=new ShipInterior({x:4.5,z:4.98,yaw:Math.PI,deck:"upper",hatchPassable:true});
 for(let n=0;n<35;n++)i.walk(1,0,.16);
 assert.equal(i.deck,"lower");assert.ok(i.z>=DECK_RAMP.end);assert.ok(i.canOccupy(0,7,{deck:"lower",ignoreCrew:true}));
 assert.equal(ShipInterior.fromSnapshot(i.snapshot()).deck,"lower");
 const m=MACHINES.lathe;assert.equal(nearMachine({x:m.x,z:m.z,deck:"upper"},"lathe"),false);
 assert.equal(nearMachine({x:m.x,z:m.z,deck:"lower"},"lathe"),true);
});
test("floor buggy is modular and cannot move while bolts are removed",()=>{
 const m=new HangarBuggy();assert.ok(m.complete);assert.equal(m.visualParts().filter(p=>BUGGY_PARTS.some(q=>q.id===p.id)).length,BUGGY_PARTS.length);
 assert.equal(m.bolt("engine",-1),false);assert.ok(m.moveTo("service"));
 assert.equal(m.detach("engine"),false);
 for(let n=0;n<4;n++)assert.ok(m.bolt("engine",-1));
 assert.ok(m.detach("engine"));assert.equal(m.moveTo("parking"),false);
 assert.equal(m.visualParts().filter(p=>p.id==="engine").length,1);
 assert.ok(m.visualParts().find(p=>p.id==="engine").detached);
 const restored=new HangarBuggy(m.snapshot());assert.ok(restored.parts.engine.detached);
 assert.ok(restored.fit("engine"));
 for(let n=0;n<4;n++)assert.ok(restored.bolt("engine",1));
 assert.ok(restored.complete);assert.ok(restored.moveTo("parking"));
});
test("shared hull has both floor levels and remains under index budget",()=>{
 for(const open of [false,true]){const g=createShipGeometry(open,false);assert.ok(g.length/9<65535);
 let min=Infinity,max=-Infinity;for(let i=1;i<g.length;i+=9){min=Math.min(min,g[i]);max=Math.max(max,g[i]);}
 assert.ok(max>6);assert.ok(min<0);}
});
