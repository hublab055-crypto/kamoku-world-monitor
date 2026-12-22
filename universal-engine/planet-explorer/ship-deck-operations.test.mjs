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
 walk(0,1,35);walk(1,0,196);walk(0,-1,8);
 assert.equal(roofEquipmentNear(i,v.turrets),"starboard");assert.equal(stationNear(i),"turret");
 // Return using the identical slope, then seal and repressurize.
 walk(0,1,8);walk(-1,0,200);walk(0,-1,35);walk(1,0,45);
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


test("four individually serviceable AA mounts plus existing launcher, including legacy saved IDs",()=>{
 const old=[{id:"port",x:-2.4,z:-2,enabled:false},{id:"starboard",x:2.4,z:-3},{id:"launcher",x:.25,z:6}];
 const m=normalizeTurrets(old);assert.equal(m.length,5);assert.equal(m.filter(q=>q.weapon==="pulse").length,4);
 assert.equal(m.find(q=>q.id==="launcher").z,6);assert.equal(m[0].enabled,false);
 const o=new ShipDeckOperations({modules:{port:{integrity:53}},turrets:{port:{ammo:17,mode:"manual"}}});
 for(const id of ["port-aft","starboard-aft"]){assert.equal(o.ready(id),true);assert.equal(o.turrets[id].ammo,60);}
 assert.equal(o.modules.port.integrity,53);assert.equal(o.turrets.port.ammo,17);
 for(const mount of m.filter(q=>q.weapon==="pulse")){
  const i=new ShipInterior({deck:"roof",suitOn:true,x:mount.x+(mount.x<0?-1.4:1.4),z:mount.z,roofMounts:m});
  assert.equal(i.canOccupy(i.x,i.z),true);assert.equal(roofEquipmentNear(i,m),mount.id);assert.equal(i.canOccupy(mount.x,mount.z),false);
 }
});
test("manual launcher cycle runs on real frame time with world paused and conserves rounds",()=>{
 const c=new SpaceCombat({deckOps:{turrets:{"port-aft":{mode:"manual",ammo:3}}}}),o=c.deckOps,id="port-aft";
 assert.ok(o.manual(id,"load").ok);assert.equal(o.turrets[id].ammo,2);
 for(let n=0;n<3;n++){
  assert.ok(o.manual(id,"fire").ok);assert.equal(o.turrets[id].chamber,"spent");
  assert.equal(o.manual(id,"fire").ok,false);
  for(let k=0;k<5;k++)c.syncVisibility([],0,{eligible:false,mechanismDt:.1});
  assert.equal(o.turrets[id].cooldown,0);
  assert.equal(o.turrets[id].chamber,n===2?"empty":"loaded");
 }
 assert.equal(o.turrets[id].ammo,0);assert.equal(c.elapsed,0);
 assert.equal(o.manual(id,"fire").ok,false);
});
test("optional manual-only ejection and reload remain separate",()=>{
 const o=new ShipDeckOperations(),id="starboard-aft";assert.ok(o.manual(id,"mode","manual").ok);
 assert.ok(o.manual(id,"auto-cycle",false).ok);assert.ok(o.manual(id,"load").ok);assert.ok(o.manual(id,"fire").ok);
 for(let k=0;k<10;k++)o.tick(0,.1);
 assert.equal(o.turrets[id].chamber,"spent");
 assert.ok(o.manual(id,"eject").ok);assert.ok(o.manual(id,"load").ok);assert.ok(o.manual(id,"fire").ok);
 assert.equal(new ShipDeckOperations(o.snapshot()).turrets[id].autoCycle,false);
});
test("auto landing defense alternates independent available gun mounts",()=>{
 const o=new ShipDeckOperations(),m=normalizeTurrets().filter(m=>m.weapon==="pulse"),target={hp:100,local:[0,2,-50]},fired=[];
 for(let k=0;k<80&&fired.length<4;k++){o.tick(.12);const hit=o.autoShot(m,[target],aimTurret);if(hit)fired.push(hit.mount.id);}
 assert.equal(new Set(fired).size,4);
 for(const mount of m)assert.equal(o.turrets[mount.id].ammo,59);
});
test("recoil kicks along the animated barrel and returns at half a second",async()=>{
 const {turretShotVisual}=await import("./ship-deck-operations.mjs");
 const o=new ShipDeckOperations(),t=o.turrets.port;o.markShot("port");
 assert.equal(turretShotVisual(t).flash,1);
 o.tick(0,.055);const peak=turretShotVisual(t);assert.ok(peak.recoil>.30);
 o.tick(0,.12);assert.ok(turretShotVisual(t).recoil<peak.recoil);assert.equal(turretShotVisual(t).flash,0);
 for(let k=0;k<4;k++)o.tick(0,.12);assert.equal(turretShotVisual(t).recoil,0);assert.equal(turretShotVisual(t).smoke,0);
});
test("manual roof controls keep C/B side-by-side and unlock the same fire button after recovery",async t=>{
 const {installDeckOperationsUI}=await import("./ship-deck-operations-ui.mjs");
 class Element{
  style={};children=[];selectors=new Map();hidden=false;open=false;textContent="";attrs={};
  append(...items){this.children.push(...items);}
  replaceChildren(){this.children=[];}
  querySelector(key){if(!this.selectors.has(key))this.selectors.set(key,new Element());return this.selectors.get(key);}
  setAttribute(k,v){this.attrs[k]=v;}
  getBoundingClientRect(){return {left:0,top:0,width:78,height:78};}
  setPointerCapture(){}
 }
 const host=new Element();globalThis.document={querySelector:()=>host,createElement:()=>new Element()};
 t.after(()=>{delete globalThis.document;});
 const v=new ShipJourney({originId:"terra",status:"landed",interior:{deck:"roof",x:4.1,z:4.4,suitOn:true}}),c=new SpaceCombat(),o=c.deckOps,id="starboard-aft";
 o.manual(id,"mode","manual");o.manual(id,"load");
 const ui=installDeckOperationsUI({getVoyage:()=>v,getCombat:()=>c,notify(){},onFire:id=>o.manual(id,"fire")});
 ui.update();const root=host.children[0],content=root.querySelector("[data-content]");
 assert.ok(root.open);assert.equal(o.selected,id);
 const all=()=>{const get=e=>[e,...e.children.flatMap(get)];return get(content);};
 const knob=all().find(e=>e.attrs["aria-label"]==="C 旋回 ダイヤル");
 const pitch=all().find(e=>e.attrs["aria-label"]==="B 仰角 ダイヤル");assert.ok(knob&&pitch);
 const evt=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
 knob.onpointerdown(evt(39,0));knob.onpointermove(evt(78,39));knob.onpointerup(evt(78,39));
 assert.ok(Math.abs(o.turrets[id].yaw-Math.PI/2)<.001);
 pitch.onkeydown({key:"ArrowUp",preventDefault(){},stopPropagation(){}});assert.ok(o.turrets[id].pitch>0);
 const fire=()=>all().find(e=>e.textContent==="発射");const click=()=>fire().onclick({stopPropagation(){}});
 assert.equal(fire().disabled,false);click();assert.equal(fire().disabled,true);
 for(let k=0;k<5;k++)o.tick(0,.1);ui.update();assert.equal(fire().disabled,false);click();assert.equal(o.turrets[id].chamber,"spent");
});
