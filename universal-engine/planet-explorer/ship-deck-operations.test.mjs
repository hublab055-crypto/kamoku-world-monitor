import test from "node:test";
import assert from "node:assert/strict";
import {ShipAirlock,ShipDeckOperations,INNER_HATCH_Z,ROOF_INNER_Z,ROOF_OUTER_Z,ROOF_RAMP,ROOF_DECK_Y,roofEquipmentNear,stationNear} from "./ship-deck-operations.mjs?v=20261223-defense-watch";
import {ShipJourney} from "./ship-journey.mjs?v=20261223-defense-watch";
import {normalizeAvatarRoster,AVATAR_V10_MODELS} from "./avatar-v10.mjs?v=20261223-defense-watch";
import {SHIP_CREW,ShipInterior} from "./ship-interior.mjs?v=20261223-defense-watch";
import {DECK_RAMP,SHIP_STERN,EXIT_RAMP,deckHeight} from "./ship-hangar-layout.mjs?v=20261223-defense-watch";
import {SpaceCombat} from "./space-combat.mjs?v=20261224-deck-sight";
import {normalizeTurrets,aimTurret} from "./ship-turrets.mjs?v=20261223-defense-watch";
import {drivingSurface,drivePose} from "./buggy-drive.mjs?v=20261223-defense-watch";
import {sharedShipInteriorGeometry} from "./ship-shared-scene.mjs?v=20261224-deck-sight";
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
test("manual fire requires loading, recovery, a healthy installed module and mode",()=>{
 const o=new ShipDeckOperations();assert.equal(o.manual("port","fire").ok,false);
 o.manual("port","mode","manual");assert.equal(o.manual("port","fire").ok,false);
 assert.equal(o.manual("port","load").ok,true);assert.equal(o.turrets.port.ammo,59);
 assert.equal(o.manual("port","fire").ok,true);assert.equal(o.manual("port","load").ok,true);assert.equal(o.turrets.port.reloadRequested,true);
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
 const {installDeckOperationsUI}=await import("./ship-deck-operations-ui.mjs?v=20261224-deck-sight");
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


test("four individually serviceable AA mounts, four machineguns plus existing launcher, including legacy saved IDs",()=>{
 const old=[{id:"port",x:-2.4,z:-2,enabled:false},{id:"starboard",x:2.4,z:-3},{id:"launcher",x:.25,z:6}];
 const m=normalizeTurrets(old);assert.equal(m.length,9);assert.equal(m.filter(q=>q.weapon==="machinegun").length,4);assert.equal(m.filter(q=>q.weapon==="missile").length,1);assert.equal(m.filter(q=>q.weapon==="pulse").length,4);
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
 const {turretShotVisual}=await import("./ship-deck-operations.mjs?v=20261223-defense-watch");
 const o=new ShipDeckOperations(),t=o.turrets.port;o.markShot("port",1000);
 assert.equal(turretShotVisual(t,1000).flash,1);
 o.tick(0,.055);const peak=turretShotVisual(t,1055);assert.ok(peak.recoil>.30);
 o.tick(0,.12);assert.ok(turretShotVisual(t,1175).recoil<peak.recoil);assert.equal(turretShotVisual(t,1175).flash,0);
 for(let k=0;k<4;k++)o.tick(0,.12);assert.equal(turretShotVisual(t,1655).recoil,0);assert.equal(turretShotVisual(t,1655).smoke,0);
});
test("shot visuals expire without frames and never survive a save or legacy snapshot",async()=>{
 const {turretShotVisual}=await import("./ship-deck-operations.mjs?v=20261223-defense-watch");
 const o=new ShipDeckOperations(),t=o.turrets.port;
 o.markShot("port",1000);const stale={...t};
 assert.ok(turretShotVisual(stale,1060).flash>0);
 assert.equal(turretShotVisual(stale,1121).flash,0);
 for(const k of ["recoil","flash","smoke"])assert.equal(turretShotVisual(stale,1501)[k],0,k);
 const saved=o.snapshot();for(const k of ["recoil","flash","shotAt"])assert.equal(k in saved.turrets.port,false);
 const restored=new ShipDeckOperations({turrets:{port:{recoil:.5,flash:.12}}});
 assert.equal(turretShotVisual(restored.turrets.port,2000).smoke,0);
 assert.equal(turretShotVisual({recoil:.5,flash:.12},2000).flash,0);
 o.markShot("port",2000);assert.equal(turretShotVisual(t,2000).flash,1);
});
test("manual roof controls keep C/B side-by-side and unlock the same fire button after recovery",async t=>{
 const {installDeckOperationsUI}=await import("./ship-deck-operations-ui.mjs?v=20261224-deck-sight");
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
 const ui=installDeckOperationsUI({getVoyage:()=>v,getCombat:()=>c,notify(){},onFire:id=>c.manualDeckShot(id,v,{height:()=>0})});
 ui.update();const root=host.children[0],content=host.children[1];
 assert.equal(root.hidden,true);assert.equal(content.hidden,false);assert.equal(o.selected,id);assert.equal(o.turrets[id].mode,"auto");
 const all=()=>{const get=e=>[e,...e.children.flatMap(get)];return get(content);};
 const knob=all().find(e=>e.attrs["aria-label"]==="C 旋回 ダイヤル");
 const pitch=all().find(e=>e.attrs["aria-label"]==="B 仰角 ダイヤル");assert.ok(knob&&pitch);
 const actions=content.children[1];assert.deepEqual(actions.children.map(e=>e.textContent),["装填","発射","排莢","整備"]);
 assert.equal(content.children[2].hidden,true);assert.equal(content.children[3].hidden,true);
 const evt=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
 knob.onpointerdown(evt(39,0));knob.onpointermove(evt(78,39));knob.onpointerup(evt(78,39));
 assert.ok(Math.abs(o.turrets[id].yaw-Math.PI/2)<.001);assert.equal(o.turrets[id].mode,"manual");
 pitch.onkeydown({key:"ArrowUp",preventDefault(){},stopPropagation(){}});assert.ok(o.turrets[id].pitch>0);
 const fire=()=>all().find(e=>e.textContent==="発射");const click=()=>fire().onclick({stopPropagation(){}});
 const load=actions.children[0];assert.equal(fire().disabled,true);load.onclick({stopPropagation(){}});
 const original=fire();o.manual(id,"auto-cycle",false);assert.equal(fire().disabled,false);click();assert.equal(fire().disabled,true);assert.equal(c.turretFlights.sequence,1);assert.equal(content.children[4].hidden,false);assert.match(content.children[4].textContent,/発射/);
 assert.equal(load.textContent,"次弾装填");assert.equal(load.disabled,false);load.onclick({stopPropagation(){}});assert.equal(load.textContent,"装填中");
 for(let k=0;k<5;k++)o.tick(0,.1);ui.update();assert.equal(fire(),original);assert.equal(fire().disabled,false);click();assert.equal(o.turrets[id].chamber,"spent");assert.equal(c.turretFlights.sequence,2);
 actions.children[3].onclick({stopPropagation(){}});assert.equal(content.children[2].hidden,false);
 const auto=all().find(e=>e.textContent==="自動へ");auto.onclick({stopPropagation(){}});assert.equal(o.turrets[id].mode,"auto");
 v.interior.x=0;v.interior.z=12;ui.update();assert.equal(content.hidden,true);assert.equal(content.children.length,0);
});

test("radar/optical equipment are independent physical modules and migrate through old saves",async()=>{
 const {RADAR_MOUNT,OPTICAL_MOUNT}=await import("./ship-deck-operations.mjs?v=20261223-defense-watch");
 const c=new SpaceCombat(),o=c.deckOps;
 for(const m of [RADAR_MOUNT,OPTICAL_MOUNT]){
  const x=m.id==="radar"?m.x+1.5:1.5;
  const i=new ShipInterior({deck:"roof",suitOn:true,x,z:m.z,roofMounts:normalizeTurrets()});
  assert.equal(roofEquipmentNear(i),m.id);assert.equal(stationNear(i),m.id);
  assert.equal(i.canOccupy(m.x,m.z),false);
  o.damage(m.id,100);assert.equal(c.lockSensorsReady(),false);
  assert.equal(o.service(m.id,"remove",m.id,c).ok,true);
  assert.equal(c.repairPart(m.id).ok,false);assert.equal(o.service(m.id,"repair","workshop",c).ok,true);
  assert.equal(o.service(m.id,"install",m.id,c).ok,true);assert.equal(c.lockSensorsReady(),true);
  assert.equal(o.modules[m.id].integrity,35);
 }
 const v=new ShipJourney({originId:"terra",radarHologram:false,radarRange:5000});
 const restored=new ShipJourney(v.snapshot());assert.equal(restored.radarHologram,false);assert.equal(restored.radarRange,5000);
 const re=new SpaceCombat(c.systemSnapshot());assert.equal(re.deckOps.modules.radar.integrity,35);assert.equal(re.deckOps.modules.optical.integrity,35);
});
test("each sensor failure breaks an existing lock and blocks auto, gaze, manual-assisted lock, and automatic ground defense",()=>{
 for(const part of ["radar","optical"]){
  const v=new ShipJourney({originId:"terra",status:"origin-orbit",seated:true}),c=new SpaceCombat();
  c.advance(.1,v);c.fireControl=true;
  c.syncVisibility([],0,{eligible:true,voyage:v});assert.ok(c.locked.length>0);
  const id=c.locked[0];
  c.deckOps.damage(part,100);
  c.syncVisibility([{id,onScreen:true,u:.5,v:.5}],.12,{vr:true,eligible:true,voyage:v});
  for(let k=0;k<10;k++)c.syncVisibility([{id,onScreen:true,u:.5,v:.5}],.12,{vr:true,eligible:true,voyage:v});
  assert.equal(c.locked.length,0);assert.equal(c.acquire(id),false);assert.equal(c.lockContact(id,v),false);assert.equal(c.fire(true).ok,false);
  assert.equal(c.deckOps.autoShot(normalizeTurrets(),[{hp:100,local:[0,0,-50]}],aimTurret),null);
  // If only the optical tracker is broken the radar still sees contacts.
  assert.equal(c.radarContacts(v,5000).length>0,part==="optical");
  const m=c.turrets[0],i=v.interior;i.seated=false;v.seated=false;i.deck="roof";i.suitOn=true;i.x=m.x-1.4;i.z=m.z;
  c.deckOps.manual(m.id,"mode","manual");c.deckOps.manual(m.id,"load");
  assert.equal(c.manualSpaceShot(m.id,v).ok,true);
  assert.equal(c.repairPart(part).ok,true);assert.equal(c.lockSensorsReady(v),true);
 }
});
test("radar points use three-dimensional ship-relative coordinates and filter by true radial distance",async()=>{
 const {radarPoint,radarGridGeometry,RADAR_RADIUS,opticalPoint}=await import("./ship-radar.mjs?v=20261223-defense-watch");
 const {shipPointToEncounter}=await import("./space-combat.mjs?v=20261224-deck-sight");
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",attitudeYawDeg:46,pitchDeg:20,seated:true}),c=new SpaceCombat();
 const target=c.targets[0];target.position=shipPointToEncounter([300,402,-200],v);
 let hits=c.radarContacts(v,1500),hit=hits.find(h=>h.id===target.id);assert.ok(hit);
 assert.ok(Math.abs(hit.point[0]-.06)<1e-8);assert.ok(Math.abs(hit.point[1]-.08)<1e-8);assert.ok(Math.abs(hit.point[2]+.04)<1e-8);
 assert.equal(c.radarContacts(v,500).some(h=>h.id===target.id),false);
 assert.equal(radarPoint([0,0,1501],1500),null);
 assert.deepEqual(radarPoint([0,0,1500],1500).point,[0,0,RADAR_RADIUS]);
 const grid=radarGridGeometry();assert.ok(grid.indices.length>1000);
 for(let k=0;k<grid.positions.length;k+=3)assert.ok(Math.abs(Math.hypot(...grid.positions.slice(k,k+3))-RADAR_RADIUS)<1e-8);
 assert.deepEqual(opticalPoint([0,0,-100]),{x:0,y:-0,distance:100});
 assert.equal(opticalPoint([0,0,100]),null);assert.ok(Math.abs(opticalPoint([-100,0,0],Math.PI/2).x)<1e-8);
});
test("ground radar does not show unrelated space contacts; power and warp block sensors",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed"}),c=new SpaceCombat();
 c.groundRadarContacts=[{id:"raid",hp:30,name:"奪還兵",relative:[20,0,8],faction:"hostile"},{id:"dead",hp:0,relative:[1,0,1]}];
 assert.deepEqual(c.radarContacts(v,1500).map(c=>c.id),["raid"]);
 v.powerOn=false;assert.equal(c.radarContacts(v,1500).length,0);assert.equal(c.lockSensorsReady(v),false);
 v.powerOn=true;const warp=new ShipJourney({originId:"terra",status:"cruise",warpEngaged:true});assert.equal(c.radarContacts(warp,1500).length,0);assert.equal(c.lockSensorsReady(warp),false);
});
test("unshielded combat damage can destroy either sensor and repair consumes a finite kit",()=>{
 for(const [id,elapsed] of [["radar",.4],["optical",.5]]){
  const c=new SpaceCombat();c.elapsed=elapsed;c.player.shield=0;c.locked=["pirate-alpha"];
  c.applyDamage(c.player,70,"player");
  assert.equal(c.deckOps.modules[id].integrity,0);assert.equal(c.lockSensorsReady(),false);assert.equal(c.locked.length,0);
  const kits=c.supplies.kits;assert.ok(c.repairPart(id).ok);assert.equal(c.supplies.kits,kits-1);assert.equal(c.deckOps.modules[id].integrity,35);
 }
});

test("request next round during recoil, recover even with no frame update, repeat until empty",()=>{
 const o=new ShipDeckOperations({turrets:{port:{mode:"manual",autoCycle:false,ammo:3}}}),t=o.turrets.port;
 assert.equal(o.manual("port","load").ok,true);
 for(let i=0;i<3;i++){
  assert.equal(o.manual("port","fire").ok,true);
  assert.equal(o.manual("port","fire").ok,false);
  if(i<2){
   assert.equal(o.manual("port","load").ok,true);
   assert.equal(t.reloadRequested,true);
   assert.equal(t.chamber,"spent");
   const ammo=t.ammo;
   assert.equal(o.manual("port","load").ok,true);
   assert.equal(t.ammo,ammo);
   o.settleMechanism("port",t.shotAt+501);
   assert.equal(t.cooldown,0);assert.equal(t.chamber,"loaded");assert.equal(t.ammo,ammo-1);
  }
 }
 assert.equal(t.ammo,0);assert.equal(o.manual("port","load").ok,false);
});
test("manual roof shot remains visible and reaches its impact after leaving the station, even without lock",async()=>{
 const {shipPointToEncounter}=await import("./space-combat.mjs?v=20261224-deck-sight"),{turretMuzzle,flightPoint}=await import("./turret-flight.mjs?v=20261224-deck-sight");
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",interior:{deck:"roof",x:-4.1,z:-3,suitOn:true}});
 v.seated=false;v.interior.seated=false;const c=new SpaceCombat(),t=c.deckOps.turrets.port,m=c.turrets.find(m=>m.id==="port");
 assert.equal(c.manualEligible(v),true);
 c.deckOps.manual("port","mode","manual");c.deckOps.manual("port","load");c.deckOps.damage("radar",100);
 const {origin,direction}=turretMuzzle(m,t.yaw,t.pitch,-.39);
 const target=c.targets[0];target.position=shipPointToEncounter(origin.map((n,k)=>n+direction[k]*180),v);c.targets.slice(1).forEach(q=>q.hp=0);
 const shield=target.shield;
 assert.equal(c.manualSpaceShot("port",v).ok,true);
 const shot=c.turretFlights.shots[0];assert.equal(shot.targetId,target.id);assert.deepEqual(flightPoint(shot),shot.origin);
 c.turretFlights.track=true;assert.ok(c.turretFlights.tracked("space"));
 v.interior.x=0;v.interior.z=13;assert.equal(c.manualEligible(v),false);
 c.advance(0,v,.1);assert.equal(target.shield,shield);assert.notDeepEqual(flightPoint(shot),shot.origin);
 for(let k=0;k<8;k++)c.advance(0,v,.1);
 assert.ok(target.shield<shield);assert.equal(c.turretFlights.shots.length,0);
 assert.equal(c.turretFlights.impacts[0].kind,"hit");assert.equal(c.turretFlights.tracked("space").impact,true);
 for(let k=0;k<8;k++)c.advance(0,v,.1);
 assert.equal(c.turretFlights.tracked("space"),null);
 v.interior.x=-4.1;v.interior.z=-3;c.targets.forEach(q=>q.hp=0);
 assert.equal(c.manualSpaceShot("port",v).ok,true);
 assert.equal(c.turretFlights.shots[0].targetId,null);
 assert.equal(c.turretFlights.shots[0].scene,"space");
});
test("manual launcher preserves enemy interception and produces an impact effect",async()=>{
 const {shipPointToEncounter}=await import("./space-combat.mjs?v=20261224-deck-sight"),{turretMuzzle}=await import("./turret-flight.mjs?v=20261224-deck-sight");
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",interior:{deck:"roof",x:1.25,z:5,suitOn:true}});
 v.seated=false;v.interior.seated=false;const c=new SpaceCombat(),mount=c.turrets.find(m=>m.id==="launcher"),t=c.deckOps.turrets.launcher;
 c.deckOps.manual("launcher","mode","manual");c.deckOps.manual("launcher","load");
 const {origin,direction}=turretMuzzle(mount,t.yaw,t.pitch);
 const target=c.targets[0];target.position=shipPointToEncounter(origin.map((n,k)=>n+direction[k]*50),v);
 target.ciwsAmmo=3;target.flareAmmo=0;c.targets.slice(1).forEach(q=>q.hp=0);
 const shield=target.shield;assert.equal(c.manualSpaceShot("launcher",v).ok,true);
 c.advance(0,v,.1);assert.equal(target.ciwsAmmo,0);assert.equal(target.shield,shield);
 assert.equal(c.turretFlights.shots.length,0);assert.equal(c.turretFlights.impacts[0].kind,"intercept");
});

test("landed roof manual firing works without a capture point, target or saved landing site",async()=>{
 const {deckFlightVisuals}=await import("./turret-flight.mjs?v=20261224-deck-sight");
 for(const status of ["docked","landed"]){
  const v=new ShipJourney({originId:"terra",status}),c=new SpaceCombat();
  v.seated=false;v.interior.seated=false;v.interior.deck="roof";v.interior.suitOn=true;
  for(const mount of c.turrets.filter(m=>["port","starboard","port-aft","starboard-aft"].includes(m.id))){
   const id=mount.id,t=c.deckOps.turrets[id];v.interior.x=mount.x*.65;v.interior.z=mount.z;
   assert.equal(roofEquipmentNear(v.interior,c.turrets),id);
   c.deckOps.manual(id,"mode","manual");c.deckOps.manual(id,"auto-cycle",false);c.deckOps.manual(id,"load");
   const count=c.turretFlights.sequence;
   v.powerOn=false;assert.equal(c.manualDeckShot(id,v).ok,false);assert.equal(t.chamber,"loaded");v.powerOn=true;
   const result=c.manualDeckShot(id,v,{height:()=>{throw new Error("terrain unavailable");}});
   assert.equal(result.ok,true);assert.equal(result.shotId,count+1);
   const flight=c.turretFlights.shots.at(-1);
   assert.equal(flight.scene,"ground");assert.equal(flight.targetId,null);assert.equal(flight.mountId,id);
   assert.ok(deckFlightVisuals(flight).some(d=>d.kind==="muzzle"));
   assert.ok(deckFlightVisuals(flight).some(d=>d.kind==="shell"));
   assert.equal(c.manualDeckShot(id,v).ok,false);
   c.deckOps.manual(id,"load");c.deckOps.settleMechanism(id,t.shotAt+520);
   assert.equal(c.manualDeckShot(id,v).ok,true);assert.equal(c.turretFlights.sequence,count+2);
  }
  for(let k=0;k<25;k++)c.turretFlights.advance("ground",.12);
  assert.equal(c.turretFlights.shots.length,0);assert.equal(c.turretFlights.impacts.length,0);
 }
});

test("automatic deck game fire is paced globally while maintaining independent ammo",()=>{
 const o=new ShipDeckOperations(),mounts=normalizeTurrets(),target={hp:100,faction:"hostile",local:[0,1,-50]};const aim=m=>{m.aligned=true;};
 const first=o.autoMachineGunShots(mounts,[target],aim);assert.equal(first.length,1);assert.equal(first[0].damage,4);
 assert.equal(o.autoMachineGunShots(mounts,[target],aim).length,0);for(let i=0;i<4;i++)o.tick(.12);
 const second=o.autoMachineGunShots(mounts,[target],aim);assert.equal(second.length,1);assert.notEqual(second[0].mount.id,first[0].mount.id);
 const cannon=o.autoShot(mounts,[target],aim);assert.equal(cannon.damage,18);assert.equal(o.autoShot(mounts,[target],aim),null);
});
