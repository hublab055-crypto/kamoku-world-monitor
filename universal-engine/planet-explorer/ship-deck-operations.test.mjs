import test from "node:test";
import assert from "node:assert/strict";
import {ShipAirlock,ShipDeckOperations,INNER_HATCH_Z,SYSTEM_STATIONS,stationNear} from "./ship-deck-operations.mjs";
import {ShipJourney} from "./ship-journey.mjs";
import {ShipInterior} from "./ship-interior.mjs";
import {DECK_RAMP,SHIP_STERN,deckHeight} from "./ship-hangar-layout.mjs";
import {SpaceCombat} from "./space-combat.mjs";
import {normalizeTurrets,aimTurret} from "./ship-turrets.mjs";
import {drivingSurface,drivePose} from "./buggy-drive.mjs";
import {sharedShipInteriorGeometry} from "./ship-shared-scene.mjs";
test("airlock requires sealed doors, suit check and complete pressure cycle",()=>{
 const a=new ShipAirlock();assert.equal(a.startCycle(0,{outer:false,ground:false,suit:true}).ok,false);
 assert.equal(a.toggleInner({outer:false,ground:false}).ok,true);
 assert.equal(a.startCycle(0,{outer:false,ground:false,suit:false}).ok,false);
 assert.equal(a.startCycle(0,{outer:false,ground:false,suit:true}).ok,true);
 assert.equal(a.toggleInner({outer:false,ground:false}).ok,false);
 for(let i=0;i<24;i++)a.tick(.1);
 assert.equal(a.pressure,0);assert.equal(a.toggleInner({outer:false,ground:false}).ok,false);
 assert.equal(a.startCycle(1,{outer:false,ground:false,suit:true}).ok,true);
 for(let i=0;i<24;i++)a.tick(.1);
 assert.equal(a.toggleInner({outer:false,ground:false}).ok,true);
});
test("orbital airlock exterior is sealed until suit and depressurization; no unsafe EVA",()=>{
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",hatchOpen:false,interior:{schemaVersion:2,deck:"lower",x:0,z:INNER_HATCH_Z+1,suitOn:false}});
 assert.equal(v.toggleHatch().ok,false);
 assert.equal(v.airlockAction("inner").ok,true);assert.equal(v.airlockAction("depress").ok,false);
 assert.equal(v.airlockAction("suit").ok,true);assert.equal(v.airlockAction("depress").ok,true);
 for(let i=0;i<24;i++)v.tick(.1);
 assert.equal(v.toggleHatch().ok,true);assert.equal(v.canDisembark(),false);
 assert.equal(v.airlockAction("suit").ok,false);
 assert.equal(v.toggleHatch().ok,true);assert.equal(v.airlockAction("press").ok,true);
 for(let i=0;i<24;i++)v.tick(.1);
 assert.equal(v.airlockAction("inner").ok,true);
 assert.equal(v.airlockAction("suit").ok,true);
});
test("airlock lower deck collision and vehicle gate",()=>{
 const i=new ShipInterior({schemaVersion:2,deck:"lower",x:0,z:INNER_HATCH_Z-.6,innerHatchOpen:false});
 assert.equal(i.canOccupy(0,INNER_HATCH_Z),false);
 i.innerHatchOpen=true;assert.equal(i.canOccupy(0,INNER_HATCH_Z),true);
 assert.equal(i.canOccupy(4,INNER_HATCH_Z),false);
 const p={...drivePose("parking"),x:0,z:INNER_HATCH_Z,yaw:0};
 assert.equal(drivingSurface(p,{innerHatch:false}),null);assert.notEqual(drivingSurface(p,{innerHatch:true}),null);
 assert.ok(SHIP_STERN-INNER_HATCH_Z>5);
});
test("forward ramp and both raised stations reachable with matching graphics",()=>{
 assert.ok(DECK_RAMP.start<6&&DECK_RAMP.end>12);
 for(const [name,s] of Object.entries(SYSTEM_STATIONS)){
  const i=new ShipInterior({schemaVersion:2,deck:"upper",x:s.x,z:s.start-.1,yaw:0});
  for(let k=0;k<25;k++)i.walk(-1,0,.08);
  assert.equal(i.deck,s.deck);assert.equal(stationNear(i),name);
  assert.ok(deckHeight(i.deck,i.z)>3.2);
  for(let k=0;k<30;k++)i.walk(1,0,.08);assert.equal(i.deck,"upper");
 }
 assert.ok(sharedShipInteriorGeometry(true).indices.length>0);
});
test("manual fire requires loading, ejection, healthy installed module and mode",()=>{
 const o=new ShipDeckOperations();assert.equal(o.manual("port","fire").ok,false);
 o.manual("port","mode","manual");assert.equal(o.manual("port","fire").ok,false);
 assert.equal(o.manual("port","load").ok,true);assert.equal(o.turrets.port.ammo,59);
 assert.equal(o.manual("port","fire").ok,true);assert.equal(o.manual("port","load").ok,false);
 assert.equal(o.manual("port","eject").ok,true);assert.equal(o.manual("port","load").ok,true);
 assert.equal(o.manual("port","fire").ok,false);o.tick(.12);o.tick(.12);o.tick(.12);o.tick(.12);o.tick(.12);
 assert.equal(o.manual("port","fire").ok,true);
});
test("faulty module removed, spare installed, removed module repaired at service bench",()=>{
 const o=new ShipDeckOperations(),c={supplies:{kits:2}};o.damage("port",80);o.manual("port","mode","manual");
 assert.equal(o.service("port","remove","workshop",c).ok,false);
 assert.equal(o.service("port","remove","turret",c).ok,true);assert.equal(o.ready("port"),false);
 assert.equal(o.service("port","replace","turret",c).ok,true);assert.equal(o.ready("port"),true);
 assert.equal(o.service("port","repair","workshop",c).ok,true);assert.equal(o.modules.port.removed,55);
 assert.equal(c.supplies.kits,1);
 const loaded=new ShipDeckOperations(o.snapshot());assert.equal(loaded.modules.port.removed,55);assert.equal(loaded.modules.port.spare,0);
 assert.equal(loaded.turrets.port.mode,"manual");
});
test("automatic conquest shot excludes out of range, damaged and manual turrets",()=>{
 const o=new ShipDeckOperations(),m=normalizeTurrets();
 o.manual("port","mode","manual");o.damage("launcher",100);
 const candidates=[{hp:100,local:[0,1,-2]},{hp:100,local:[0,1,-500]},{hp:0,local:[0,1,-80]},{hp:65,local:[10,1,-50]}];
 let shot;for(let i=0;i<25&&!shot;i++)shot=o.autoShot(m,candidates,aimTurret);
 assert.equal(shot.mount.id,"starboard");assert.equal(shot.target,candidates[3]);assert.equal(o.turrets.starboard.ammo,59);
 o.autoLanding=false;assert.equal(o.autoShot(m,candidates,aimTurret),null);
});
test("disabled barrier does not absorb game damage and operations save through SpaceCombat",()=>{
 const c=new SpaceCombat();c.deckOps.barrierOn=false;c.applyDamage(c.player,10,"player");
 assert.equal(c.player.hp,90);assert.equal(c.player.shield,100);
 const r=new SpaceCombat(c.systemSnapshot());assert.equal(r.deckOps.barrierOn,false);
});
