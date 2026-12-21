import {BUGGY_PARTS_RACK} from "../ship-hangar-layout.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {ShipInterior} from "../ship-interior.mjs";
import {deckHeight,deckTransition,UPPER_Y,DECK_RAMP,EXIT_RAMP} from "../ship-hangar-layout.mjs";
import {HangarBuggy,BUGGY_PARTS,buggyDetails} from "../hangar-buggy.mjs";
import {nearMachine,MACHINES} from "../manual-machining.mjs";
import {createShipGeometry} from "../ship-interior-3d.mjs";
test("ship has continuous upper-to-lower ramp with directional floor transitions",()=>{
 const {x,start,end}=DECK_RAMP;
 assert.equal(deckTransition("upper",x,start-.1,x,start+.1),"ramp");
 assert.equal(deckTransition("ramp",x,end-.1,x,end+.1),"lower");
 assert.equal(deckTransition("lower",x,end+.1,x,end-.1),"ramp");
 assert.equal(deckTransition("ramp",x,start+.1,x,start-.1),"upper");
 assert.equal(deckTransition("upper",2,start+1,x,start+1),null);
 assert.equal(deckHeight("ramp",start),UPPER_Y);
 assert.equal(deckHeight("ramp",DECK_RAMP.end),0);
 assert.ok(deckHeight("lower",EXIT_RAMP.end)<0);
});
test("avatar traverses ramp and keeps deck on reload",()=>{
 const i=new ShipInterior({x:DECK_RAMP.x,z:DECK_RAMP.start-.12,yaw:Math.PI,deck:"upper",hatchPassable:true});
 for(let n=0;n<Math.ceil((DECK_RAMP.end-DECK_RAMP.start+.2)/(.16*2.6));n++)i.walk(1,0,.16);
 assert.equal(i.deck,"lower");assert.ok(i.z>=DECK_RAMP.end);assert.ok(i.canOccupy(0,DECK_RAMP.end+.15,{deck:"lower",ignoreCrew:true}));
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

test("sample ATV has four centered tires, hubs and an open modular chassis",()=>{
 const m=new HangarBuggy(),parts=m.visualParts(),wheels=parts.filter(p=>/^wheel[01][01]$/.test(p.id));
 assert.equal(wheels.length,4);
 for(const p of wheels){
  assert.ok(p.details.length>=4);assert.equal(p.y,p.w/2);
  assert.ok(p.details.every(q=>[q.x,q.y,q.z,q.w,q.h,q.d].every(Number.isFinite)));
  assert.ok(p.details.some(q=>q.axis==="x"&&q.h===p.h&&q.w<p.w));
 }
 const left=wheels.find(p=>p.id==="wheel00"),right=wheels.find(p=>p.id==="wheel10");
 // Track width and axle alignment are measured in the vehicle's local frame,
 // independent of the parking turntable's heading in the ship.
 const yaw=m.parkedLocation.yaw,dx=right.x-left.x,dz=right.z-left.z;
 assert.ok(Math.abs(Math.hypot(dx,dz)-m.spec.track)<1e-9);
 assert.ok(Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw)-m.spec.track)<1e-9);
 assert.ok(Math.abs(-dx*Math.sin(yaw)+dz*Math.cos(yaw))<1e-9);
 assert.equal(parts.find(p=>p.id==="frame").details.filter(q=>q.d>1.8).length,2);
 assert.ok(parts.find(p=>p.id==="engine").details.length>5);
 assert.equal(buggyDetails({id:"engine",cadMesh:{}}),null);
 assert.ok(m.moveTo("service"));
 for(let i=0;i<4;i++)assert.ok(m.bolt("wheel00",-1));
 assert.ok(m.detach("wheel00"));
 const restored=new HangarBuggy(m.snapshot()),detached=restored.visualParts().filter(p=>p.id==="wheel00");
 assert.equal(detached.length,1);assert.ok(detached[0].detached);assert.equal(detached[0].y,BUGGY_PARTS_RACK.levels[1]+detached[0].w/2);
 assert.ok(restored.fit("wheel00"));for(let i=0;i<4;i++)assert.ok(restored.bolt("wheel00",1));
 assert.ok(restored.complete);
});

