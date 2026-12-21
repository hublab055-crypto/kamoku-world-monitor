import test from "node:test";
import assert from "node:assert/strict";
import {ShipAirlock,ShipDeckOperations,INNER_HATCH_Z,ROOF_INNER_Z,ROOF_OUTER_Z,ROOF_RAMP,ROOF_DECK_Y,roofEquipmentNear,stationNear} from "./ship-deck-operations.mjs";
import {ShipJourney} from "./ship-journey.mjs";
import {normalizeAvatarRoster,AVATAR_V10_MODELS} from "./avatar-v10.mjs";
import {SHIP_CREW,ShipInterior} from "./ship-interior.mjs";
import {DECK_RAMP,SHIP_STERN,EXIT_RAMP,deckHeight} from "./ship-hangar-layout.mjs";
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
 assert.ok(DECK_RAMP.start>-4.8&&DECK_RAMP.openingEnd<7.6);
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

test("orbital stern exit is a traversable level work platform and restores outside save",()=>{
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",hatchOpen:false,interior:{deck:"lower",x:0,z:INNER_HATCH_Z+2.5,suitOn:true}}),i=v.interior;
 assert.equal(v.startAirlockWalk("hangar",true).ok,false);
 assert.equal(v.airlockAction("inner").ok,true);assert.equal(v.airlockAction("depress").ok,true);
 for(let n=0;n<24;n++)v.tick(.1);
 assert.equal(v.toggleHatch().ok,true);
 assert.equal(v.startAirlockWalk("hangar",true).ok,true);
 for(let n=0;n<150;n++)v.tick(.1);
 assert.ok(i.z>SHIP_STERN+3);assert.ok(i.z<=EXIT_RAMP.end-.27);assert.equal(i.floorY,0);assert.equal(v.canDisembark(),false);
 assert.equal(v.toggleHatch().ok,false);assert.equal(v.airlockAction("suit").ok,false);assert.equal(v.setWarp(true).ok,false);
 const restored=new ShipJourney(v.snapshot());
 assert.equal(restored.interior.deck,"lower");assert.ok(restored.interior.z>SHIP_STERN);assert.equal(restored.interior.floorY,0);
 assert.equal(restored.startAirlockWalk("hangar",false).ok,true);
 for(let n=0;n<150;n++)restored.tick(.1);
 assert.ok(restored.inChamber());assert.equal(restored.toggleHatch().ok,true);
 assert.equal(restored.airlockAction("press").ok,true);
 for(let n=0;n<24;n++)restored.tick(.1);
 assert.equal(restored.airlockAction("inner").ok,true);assert.equal(restored.airlockAction("suit").ok,true);
});
test("upper pressure chamber guided exit reaches roof and returns without a teleport",()=>{
 const v=new ShipJourney({originId:"terra",status:"cruise",interior:{deck:"upper",x:0,z:17.8,suitOn:true}}),i=v.interior;
 assert.equal(v.roofAirlockAction("inner").ok,true);assert.equal(v.roofAirlockAction("depress").ok,true);
 for(let n=0;n<24;n++)v.tick(.1);
 assert.equal(v.roofAirlockAction("outer").ok,true);assert.equal(v.roofAirlockAction("walk-out").ok,true);
 for(let n=0;n<160;n++){const x=i.x,z=i.z;v.tick(.1);assert.ok(Math.hypot(i.x-x,i.z-z)<=.261);}
 assert.equal(i.deck,"roof");assert.equal(i.floorY,ROOF_DECK_Y);assert.ok(i.x>1.3);
 assert.equal(v.roofAirlockAction("walk-in").ok,true);
 for(let n=0;n<160;n++)v.tick(.1);
 assert.ok(v.roofChamber());assert.equal(v.roofAirlockAction("outer").ok,true);
});
test("ground pressure chamber exit walks all the way along the existing ground ramp",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",hatchOpen:false,interior:{deck:"lower",x:0,z:SHIP_STERN-2,suitOn:false}}),i=v.interior;
 assert.equal(v.airlockAction("inner").ok,true);assert.equal(v.toggleHatch().ok,true);
 assert.equal(v.airlockAction("walk-out").ok,true);
 for(let n=0;n<150;n++)v.tick(.1);
 assert.ok(i.z>=EXIT_RAMP.end-.08);assert.ok(v.canDisembark());
});

test("airlock HUD does not depend on combat and exposes outbound and return controls",async t=>{
 const {installDeckOperationsUI}=await import("./ship-deck-operations-ui.mjs");
 class Element{
  style={};children=[];selectors=new Map();hidden=false;open=false;textContent="";
  append(...items){this.children.push(...items);}
  replaceChildren(){this.children=[];}
  querySelector(key){if(!this.selectors.has(key))this.selectors.set(key,new Element());return this.selectors.get(key);}
 }
 const host=new Element();globalThis.document={querySelector:()=>host,createElement:()=>new Element()};
 t.after(()=>{delete globalThis.document;});
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",hatchOpen:false,interior:{deck:"lower",x:0,z:SHIP_STERN-2,suitOn:true}});
 const ui=installDeckOperationsUI({getVoyage:()=>v,getCombat:()=>null,notify(){},onAirlock:a=>v.airlockAction(a),onRoofAirlock:a=>v.roofAirlockAction(a),onOuter:()=>v.toggleHatch()});
 ui.update();const root=host.children[0],content=root.querySelector("[data-content]");
 assert.equal(root.hidden,false);assert.equal(root.open,true);
 assert.equal(content.children.some(e=>e.textContent==="船外へ"),false);
 assert.ok(content.children.some(e=>e.textContent==="船外へ（安全手順）"));
 assert.ok(v.airlockAction("inner").ok);assert.ok(v.airlockAction("depress").ok);for(let n=0;n<24;n++)v.tick(.1);
 assert.ok(v.toggleHatch().ok);ui.update();
 const exit=content.children.find(e=>e.textContent==="船外へ");assert.ok(exit);exit.onclick({stopPropagation(){}});
 assert.ok(v.airlockWalk);for(let n=0;n<150;n++)v.tick(.1);ui.update();
 assert.ok(content.children.some(e=>e.textContent==="減圧室へ戻る"));
});

test("one button exits from inner hatch approach in orbit with locked outer hatch and stopped world clock",()=>{
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",hatchLocked:true,hatchOpen:false,
  interior:{deck:"lower",x:.6,z:INNER_HATCH_Z-.65,suitOn:false}}),i=v.interior;
 assert.ok(v.airlockAction("auto-exit").ok);
 for(let n=0;n<240;n++){v.tick(0,{airlockDt:.1});assert.ok(!(v.hatchOpen&&v.airlock.inner));}
 assert.equal(v.hatchLocked,false);assert.ok(i.suitOn);assert.ok(i.z>SHIP_STERN+4);assert.equal(i.floorY,0);
 assert.equal(v.airlockSequence,null);assert.equal(v.airlockWalk,null);
 assert.ok(v.airlockAction("walk-in").ok);
 for(let n=0;n<150;n++)v.tick(0,{airlockDt:.1});
 assert.ok(v.inChamber());assert.ok(v.toggleHatch().ok);assert.ok(v.airlockAction("press").ok);
 for(let n=0;n<24;n++)v.tick(0,{airlockDt:.1});
 assert.ok(v.airlockAction("inner").ok);
});
test("one button exits to roof from near closed inner hatch with low chamber pressure",()=>{
 const v=new ShipJourney({originId:"terra",status:"cruise",roofAirlock:{inner:false,pressure:0},
  interior:{deck:"upper",x:.4,z:ROOF_INNER_Z-.65,suitOn:false}}),i=v.interior;
 assert.ok(v.roofAirlockAction("auto-exit").ok);
 for(let n=0;n<240;n++){v.tick(0,{airlockDt:.1});assert.ok(!(v.roofHatchOpen&&v.roofAirlock.inner));}
 assert.equal(i.deck,"roof");assert.ok(i.suitOn);assert.equal(v.airlockSequence,null);
});
test("one button exits landed ship from the inner door and reaches actual ground ramp toe",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",hatchOpen:false,hatchLocked:true,
  interior:{deck:"lower",x:.9,z:INNER_HATCH_Z-.7}}),i=v.interior;
 assert.ok(v.airlockAction("auto-exit").ok);
 for(let n=0;n<240;n++){v.tick(0,{airlockDt:.1});assert.ok(!(v.hatchOpen&&v.airlock.inner));}
 assert.ok(i.z>EXIT_RAMP.end-.08);assert.ok(v.canDisembark());assert.equal(v.hatchLocked,false);
});
