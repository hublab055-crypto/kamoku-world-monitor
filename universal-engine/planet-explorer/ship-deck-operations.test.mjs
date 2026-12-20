import test from "node:test";
import assert from "node:assert/strict";
import {ShipAirlock,ShipDeckOperations,INNER_HATCH_Z,ROOF_INNER_Z,ROOF_OUTER_Z,ROOF_RAMP,ROOF_DECK_Y,roofEquipmentNear,stationNear} from "./ship-deck-operations.mjs";
import {ShipJourney} from "./ship-journey.mjs";
import {normalizeAvatarRoster,AVATAR_V10_MODELS} from "./avatar-v10.mjs";
import {SHIP_CREW,ShipInterior} from "./ship-interior.mjs";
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
test("second-deck airlock, sloped roof access and local equipment service",()=>{
 assert.ok(DECK_RAMP.start<6&&DECK_RAMP.end>12);
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",hatchOpen:false,interior:{schemaVersion:2,deck:"upper",x:0,z:15.2,suitOn:false}});
 const i=v.interior,walk=(f,s,n)=>{for(let k=0;k<n;k++)i.walk(f,s,.05);};
 const original=v.airlock.snapshot();
 assert.equal(v.roofAirlockAction("outer").ok,false);
 walk(-1,0,20);assert.ok(v.roofChamber());
 assert.equal(v.roofAirlockAction("inner").ok,true);
 assert.equal(v.roofAirlockAction("depress").ok,false);
 walk(-1,0,30);assert.ok(i.z<ROOF_OUTER_Z);assert.equal(i.deck,"upper");
 // Return inside the room before operating the inner/outer door.
 walk(1,0,8);
 assert.equal(v.roofAirlockAction("suit").ok,true);
 assert.equal(v.roofAirlockAction("depress").ok,true);
 for(let k=0;k<24;k++)v.tick(.1);
 assert.equal(v.roofAirlockAction("inner").ok,false);
 assert.equal(v.roofAirlockAction("outer").ok,true);
 walk(-1,0,55);assert.equal(i.deck,"roof");assert.equal(i.floorY,ROOF_DECK_Y);
 assert.equal(v.roofAirlockAction("suit").ok,false);
 const save=new ShipJourney(v.snapshot());assert.equal(save.interior.deck,"roof");assert.equal(save.roofHatchOpen,true);
 // Walk around the slope cutout and approach the starboard turret.
 walk(0,1,20);walk(1,0,196);
 assert.equal(roofEquipmentNear(i,v.turrets),"starboard");assert.equal(stationNear(i),"turret");
 // Return using the identical slope, then seal and repressurize.
 walk(-1,0,200);walk(0,-1,20);walk(1,0,45);
 assert.equal(i.deck,"upper");assert.ok(v.roofChamber());
 assert.equal(v.roofAirlockAction("outer").ok,true);
 assert.equal(v.roofAirlockAction("press").ok,true);
 for(let k=0;k<24;k++)v.tick(.1);
 assert.equal(v.roofAirlockAction("inner").ok,true);assert.equal(v.roofAirlockAction("suit").ok,true);
 walk(1,0,24);assert.ok(i.z<ROOF_INNER_Z);
 assert.deepEqual(v.airlock.snapshot(),original);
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

test("security officer has a valid default avatar and existing saves gain the new role",()=>{
 const roster=normalizeAvatarRoster({navigator:{model:"lyra"}});
 assert.equal(roster.security.model,"noah");
 assert.ok(SHIP_CREW.every(c=>Object.hasOwn(AVATAR_V10_MODELS,roster[c.id].model)));
 assert.equal(roster.navigator.model,"lyra");
});
