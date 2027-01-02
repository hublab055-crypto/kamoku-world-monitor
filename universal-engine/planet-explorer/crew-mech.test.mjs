import {test} from "node:test";
import assert from "node:assert/strict";
import {MECH_SPEC,restoreMechGear,MECH_GEAR,stepMech,mechTarget,mechCanUse,mechVisual} from "./crew-mech.mjs";
const pose=()=>({x:0,y:0,z:0,yaw:0,speed:0,engine:true,spec:{...MECH_SPEC},charge:100,lift:0,mechStance:0});
const surface={surface:true,ground:()=>0},hangar={surface:false,ground:()=>0};
test("folded walking fits hangar and only surface supports jump",()=>{
 const p=stepMech(pose(),{forward:1,up:true},.05,hangar);
 assert.ok(p.z<0);assert.equal(p.lift,0);assert.equal(p.spec.eyeHeight,2.18);
 const shipParts=mechVisual({id:"m",gear:restoreMechGear()},p);
 assert.ok(shipParts.every(part=>part.details.every(d=>d.y+d.h/2<2.90)));
});
test("forward, strafe, reverse and positive turn are independent",()=>{
 let p=stepMech(pose(),{side:1},.05,hangar);assert.ok(p.x>0);assert.equal(p.z,0);
 p=stepMech(pose(),{forward:-1},.05,hangar);assert.ok(p.z>0);assert.ok(p.speed<0);
 p=stepMech(pose(),{turn:1},.05,hangar);assert.ok(p.yaw>0);assert.equal(p.speed,0);
});
test("bounded thrust consumes charge and gravity lands safely",()=>{
 let p=pose();for(let i=0;i<170;i++)p=stepMech(p,{up:true},.05,surface);
 assert.ok(p.lift>24);assert.ok(p.charge<100);assert.equal(mechCanUse(p,true),true);
 p=stepMech(p,{endFlight:true},.05,surface);for(let i=0;i<400;i++)p=stepMech(p,{},.05,surface);assert.equal(p.lift,0);assert.ok(p.charge>25);assert.equal(mechCanUse(p,true),true);
});
test("drive cannot pass blocked geometry or missing land",()=>{
 let p=stepMech(pose(),{forward:1},.05,{...surface,blocked:()=>true});assert.equal(p.z,0);assert.equal(p.speed,0);
 p=stepMech(pose(),{forward:1},.05,{...surface,ground:(x,z)=>z<0?null:0});assert.equal(p.z,0);
});
test("equipment categories, default restoration and hostile-only contact",()=>{
 assert.equal(Object.keys(MECH_GEAR).length,10);assert.deepEqual(restoreMechGear({hand:"missile",shoulder:"drill"}),{hand:"drill",left:"grapple",shoulder:"none"});
 assert.deepEqual(restoreMechGear({hand:"hammer",left:"grapple",shoulder:"cannon"}),{hand:"hammer",left:"grapple",shoulder:"cannon"});
 const enemy={faction:"hostile",hp:10,x:.1,z:-3},ally={faction:"friendly",hp:10,x:0,z:-1};
 assert.equal(mechTarget(pose(),[ally,enemy],5),enemy);
 assert.equal(mechTarget(pose(),[enemy],2),null);
 assert.equal(mechTarget(pose(),[{...enemy,z:3}],5),null);
});
test("boarding hatch differs from closed and upright carries equipped modules",()=>{
 const v={id:"m",gear:{hand:"sword",shoulder:"cannon"}};
 const shut=mechVisual(v,pose()),open=mechVisual({...v,boarding:true},pose());
 const screen=parts=>parts.find(x=>x.id.endsWith("hatch")).details.find(q=>q.w===.52);
 assert.ok(screen(open).y>screen(shut).y&&screen(open).z<screen(shut).z);
 assert.notDeepEqual(shut.find(x=>x.id.endsWith("hatch")),open.find(x=>x.id.endsWith("hatch")));
 const stand=mechVisual(v,{...pose(),mechStance:1,thrust:true});
 assert.ok(stand.some(x=>x.id.endsWith("handGear")));assert.ok(stand.some(x=>x.id.endsWith("shoulderGear")));
});
import {HangarBuggy} from "./hangar-buggy.mjs";
import {ensureMech,ensureMiningVehicle,ensureMotorcycle} from "./vehicle-fleet.mjs";
import {beginParking,advanceParking,autoEntryReady} from "./hangar-parking.mjs";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs";
import {salvageCandidates,recoverVehicle} from "./vehicle-salvage.mjs";
test("free starter uses one vacant carousel pad and persists equipment without duplication",()=>{
 const m=new HangarBuggy();
 assert.equal(ensureMiningVehicle(m,()=>{}).status,"created");
 assert.equal(ensureMotorcycle(m,()=>{}).status,"created");
 const created=ensureMech(m,()=>{});assert.equal(created.status,"created");
 assert.equal(ensureMech(m,()=>{}).status,"exists");
 const v=m.fleet.get(created.id);v.gear={hand:"hammer",left:"grapple",shoulder:"cannon"};
 const restored=new HangarBuggy(m.snapshot());
 assert.deepEqual(restored.fleet.get(v.id).gear,v.gear);
 assert.equal(restored.fleet.vehicles.filter(x=>x.kind==="mech").length,1);
 const i={...restored.fleet.bayPose(v.bay),deck:"lower"};
 assert.ok(restored.fleet.mount(v.id,i));
 assert.equal(restored.fleet.drive.spec.mech,true);
});
test("existing automatic return parks the crouched mech in its assigned slot",()=>{
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech"));
 assert.ok(f.mount(item.id,{deck:"lower",...f.bayPose(item.bay)}));
 Object.assign(f.drive,{x:0,z:EXIT_RAMP.end+2,yaw:0,y:-2,speed:1.5,mechStance:0});
 const v={active:true,isGrounded:()=>true,hatchOpen:true};
 assert.ok(autoEntryReady(m,v));
 const job=beginParking(m,v,true);assert.ok(job);
 let result;for(let n=0;n<600&&f.drive;n++)result=advanceParking(job,m,v,.05,()=>-2,()=>{});
 assert.equal(result,"駐機完了");assert.equal(f.drive,null);
});
test("salvage fee is defined and recovers the same robot to its vacant pad",()=>{
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech"));
 item.surfacePose={bodyId:"terra",lat:0,lon:0,yaw:0};
 assert.equal(salvageCandidates(m,"terra").find(x=>x.id===item.id).fee,30000);
 const market={balance:40000};
 assert.ok(recoverVehicle(m,market,item.id,"terra",()=>{}).ok);
 assert.equal(market.balance,10000);assert.equal(item.surfacePose,null);
});
test("single tap supplies a useful jump impulse and releasing lands",()=>{
 let p=stepMech(pose(),{up:true},.05,surface),highest=p.lift;
 for(let i=0;i<100;i++){p=stepMech(p,{},.05,surface);highest=Math.max(highest,p.lift);}
 assert.ok(highest>1);assert.equal(p.lift,0);
});
import {installVehicleFleet} from "./vehicle-fleet-ui.mjs";
test("actual approach UI opens hatch before setting mounted and uses normal stick movement",t=>{
 class El {
  style={};children=[];selectors=new Map();dataset={};value="";open=false;
  append(...items){for(const i of items)if(typeof i==="object")i.parentNode=this;this.children.push(...items);}
  replaceChildren(...items){this.children=[];this.append(...items);}
  addEventListener(k,f){this[k]=f;}
  querySelectorAll(){return [];}
  querySelector(k){if(!this.selectors.has(k))this.selectors.set(k,new El());return this.selectors.get(k);}
 }
 globalThis.document={createElement:()=>new El(),hidden:false};
 globalThis.Option=class{constructor(name,value){this.value=value;}};
 t.after(()=>{delete globalThis.document;delete globalThis.Option;});
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech")),i={deck:"lower",...f.bayPose(item.bay)};
 const v={active:true,interior:i,isGrounded:()=>true,hatchOpen:true};
 const panel=new El(),container=new El();let movement={},groundContext=null;
 const ui=installVehicleFleet(panel,m,{save(){}},()=>v,()=>0,()=>{},null,{container,halt(){},getMechMove:()=>movement,getSteer:()=>0,readPedals:()=>({}),getSurfaceContext:()=>groundContext});
 ui.update(.01);
 const popup=container.children.find(e=>e.id==="fleet-approach");
 popup.click({stopPropagation(){},target:{closest:()=>popup.querySelector("[data-mount]")}});
 assert.equal(item.boarding,true);assert.equal(f.drive,null);
 for(let n=0;n<40;n++)ui.update(.05);
 assert.ok(item.boardTime>.5&&item.boardingProgress===1&&!f.drive);
 for(let n=0;n<33;n++)ui.update(.05);
 assert.equal(item.boarding,false);assert.equal(f.drive?.engine,false);assert.ok(i.buggyMounted);
 const bootUI=container.children.find(e=>e.id==="mech-boot");
 const controls=container.children.filter(e=>["mech-control","mech-visor","mech-sticks"].includes(e.id));
 assert.equal(controls.length,3);assert.ok(!bootUI.hidden&&controls.every(e=>e.hidden));
 movement={forward:1};const parked=f.drive.z;for(let n=0;n<60;n++)ui.update(.05);
 assert.equal(f.drive.z,parked);assert.equal(f.drive.engine,false);
 for(let n=0;n<45;n++)ui.update(.05);
 assert.ok(bootUI.hidden&&controls.every(e=>!e.hidden));
 assert.ok(f.drive.engine);assert.equal(f.drive.standRequested,false);assert.equal(f.drive.z,parked);
 const mechPanel=container.children.find(e=>e.id==="mech-control");
 mechPanel.click({stopPropagation(){},target:{closest:q=>q==="[data-mech]"?{dataset:{mech:"stand"}}:null}});
 assert.equal(f.drive.standRequested,true);
 for(const name of ["M-02","M-01"]){
  mechPanel.click({stopPropagation(){},target:{closest:q=>q==="[data-mech]"?{dataset:{mech:"frame"}}:null}});
  assert.ok(f.drive.spec.name.startsWith(name));
  const press=mech=>mechPanel.click({stopPropagation(){},target:{closest:q=>q==="[data-mech]"?{dataset:{mech}}:null}});
  if(name==="M-02"){
   for(let i=0;i<4;i++)press("salvo");
   assert.equal(f.drive.missileSalvo,12);
  }else{
   press("gatherMode");assert.equal(item.mechSystems.gatherMode,"organic");
  }
 }
 movement={forward:1};const old=f.drive.z;ui.update(.05);
 assert.ok(Math.abs(f.drive.z-old)>0.001);
 movement={};ui.update(.05);assert.equal(f.drive.speed,0);
 const run=n=>{for(let j=0;j<n;j++)ui.update(.05);};
 run(18);ui.driveAction("park");run(12);
 assert.ok(f.drive.mechStance>0&&f.drive.mechStance<.8&&item.boardingProgress===0);
 run(28);assert.equal(f.drive.mechStance,0);assert.equal(item.boardingProgress,1);
 run(61);assert.equal(f.drive,null);assert.equal(i.buggyMounted,false);
 popup.click({stopPropagation(){},target:{closest:()=>popup.querySelector("[data-mount]")}});
 run(40);assert.equal(item.boardingProgress,1);assert.equal(f.drive,null);
 run(34);assert.ok(f.drive&&i.buggyMounted);
 // Continue on a small planet with a parked surface mech.
 f.abort();v.active=false;
 const controller={nearGround:true,x:0,z:-2,origin:{lat:0,lon:0},locationAt:()=>({lat:0,lon:0}),
  terrain:{planet:{id:"moon",radiusM:100000,seed:2},sample:()=>({elevationM:100})}};
 groundContext={controller,bodyId:"moon",canDrive:true,flightGround:()=>100,placePlayer(q){controller.x=q.x;controller.z=q.z;}};
 item.surfacePose={bodyId:"moon",lat:0,lon:0,yaw:0};
 const section=panel.children.find(el=>el.querySelector?.("[data-v-vehicle]").value===item.id);
 const ride=()=>section.click({stopPropagation(){},target:{closest:()=>({dataset:{vAction:"mount"}})}});
 run(2);ride();run(40);
 assert.equal(item.boardingProgress,1);assert.equal(f.drive,null);
 run(34);assert.ok(f.drive.mechStance<.05&&f.drive.bootRemaining>0);
 run(110);assert.equal(f.drive.mechStance,1);
 ui.driveAction("park");run(40);assert.equal(f.drive.mechStance,0);assert.equal(item.boardingProgress,1);
 run(61);assert.equal(f.drive,null);assert.equal(f.surfacePosition(item,groundContext).mechStance,0);
 ride();run(40);assert.equal(item.boardingProgress,1);assert.equal(f.drive,null);
 run(34);assert.ok(f.drive.bootRemaining>0);
});

import {restoreMechSystems,mechEquipmentCommand,mechReady,mechParkYaw,mountMechPose,stepMechEVA,mechAimTarget,MECH_EVA_RADIUS} from "./mech-mission.mjs";
test("pilot equipment stores finite ammunition, ejects, reloads, faults and repairs persistently",()=>{
 const s=restoreMechSystems(),g=s.equipment.shotgun;
 assert.equal(mechEquipmentCommand(s,"shotgun","fire").ok,true);assert.equal(g.loaded,7);assert.equal(g.spent,true);
 assert.equal(mechEquipmentCommand(s,"shotgun","fire").ok,false);
 assert.equal(mechEquipmentCommand(s,"shotgun","eject").ok,true);
 assert.equal(mechEquipmentCommand(s,"shotgun","reload").ok,true);assert.equal(g.loaded,8);assert.equal(g.reserve,15);
 g.condition=0;g.jam=true;assert.equal(mechEquipmentCommand(s,"shotgun","fire").ok,false);
 assert.equal(mechEquipmentCommand(s,"shotgun","repair").ok,true);assert.equal(g.condition,45);assert.equal(s.kits,3);
 const m=new HangarBuggy(),v=m.fleet.get(m.fleet.purchase("mech"));v.mechSystems=s;
 assert.deepEqual(new HangarBuggy(m.snapshot()).fleet.get(v.id).mechSystems,s);
});
test("boot rotates from staircase toward hatch and ignores movement for five seconds",()=>{
 const parking={...pose(),x:6,z:8.5},yaw=mechParkYaw(parking);let p=mountMechPose({...parking,yaw},false,Math.PI);
 assert.equal(mechReady(p),false);assert.ok(Math.abs(yaw+Math.PI/2)<1e-6);
 for(let i=0;i<99;i++)p=stepMech(p,{forward:1,turn:1},.05,hangar);
 assert.equal(p.x,6);assert.equal(p.bootRemaining>0,true);assert.equal(p.engine,false);
 p=stepMech(p,{forward:1},.05,hangar);assert.equal(p.engine,true);assert.equal(p.standRequested,false);
 assert.equal(p.x,6);assert.ok(Math.abs(Math.cos(p.yaw)+1)<1e-6);
 assert.equal(stepMech(p,{forward:1},.05,hangar).z,p.z);
});
test("space suit flies in three dimensions, collision and tether limit are enforced",()=>{
 let p={...pose(),space:true,standRequested:true};
 p=stepMechEVA(p,{forward:1,up:true,turn:1,look:1},.05);
 assert.ok(p.z<0&&p.y>0&&p.yaw>0&&p.aimPitch>0);assert.equal(mechCanUse(p,false),true);
 const q=stepMechEVA(p,{forward:1},.05,{blocked:()=>true});
 assert.equal(q.x,p.x);assert.equal(q.z,p.z);
 const edge={...p,x:MECH_EVA_RADIUS-.01,y:0,z:0,yaw:0};
 assert.equal(stepMechEVA(edge,{side:1},.05).x,edge.x);
});
test("aim checks vertical separation, forward view and faction for moving/airborne tools",()=>{
 const p={...pose(),y:10,space:true,spec:{...MECH_SPEC,eyeHeight:4.42}},low={x:0,z:-3,y:0,hp:10,faction:"hostile"},ahead={x:0,z:-3,y:14.42,hp:10,faction:"hostile"};
 assert.equal(mechAimTarget(p,[low,ahead],5,0,0),ahead);
 const rock={...ahead,faction:"resource"};assert.equal(mechAimTarget(p,[rock,ahead],5,0,0,{faction:"resource"}),rock);
 assert.equal(mechAimTarget(p,[ahead],5,0,1.2),null);
});
test("mech movement unlocks only externally, weapon remains locked in hangar",()=>{
 assert.equal(mechCanUse(pose(),false),false);
 assert.equal(mechCanUse({...pose(),speed:5,lift:7},true),true);
 assert.equal(mechCanUse({...pose(),space:true,bootRemaining:1},false),false);
});
import {ShipJourney} from "./ship-journey.mjs";
import {SpaceCombat,shipContactPosition} from "./space-combat.mjs";
test("live orbit UI boards at pad, runs real airlock, releases EVA and returns",t=>{
 class El {
  style={};children=[];selectors=new Map();dataset={};value="";open=false;
  append(...items){for(const i of items)if(typeof i==="object")i.parentNode=this;this.children.push(...items);}
  replaceChildren(...items){this.children=[];this.append(...items);}
  addEventListener(k,f){this[k]=f;}
  querySelectorAll(k){if(k==="[data-hold]"||k.startsWith('[data-hold="up"]'))return ["up","down","dash"].map(h=>{const b=this.querySelector('[data-hold="'+h+'"]');b.dataset.hold=h;return b;});return [];}
  setAttribute(){}
  querySelector(k){if(!this.selectors.has(k))this.selectors.set(k,new El());return this.selectors.get(k);}
 }
 globalThis.document={createElement:()=>new El(),hidden:false};
 globalThis.Option=class{constructor(name,value){this.value=value;}};
 t.after(()=>{delete globalThis.document;delete globalThis.Option;});
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech")),at=f.bayPose(item.bay);
 const v=new ShipJourney({originId:"terra",status:"orbit",interior:{deck:"lower",x:at.x,z:at.z}});
 const panel=new El(),container=new El();let actionCount=0,firedCount=0,lastLock=null,contacts=[],destinations=[],movement={};const cameraMode={thirdPerson:true,toggle(){this.thirdPerson=!this.thirdPerson;}};
 const ui=installVehicleFleet(panel,m,{save(){}},()=>v,()=>0,()=>{},null,{container,halt(){},getMechMove:()=>movement,getSteer:()=>0,readPedals:()=>({}),cameraMode,getSurfaceContext:()=>({canDrive:true,mechContacts:()=>contacts,mechDestinations:()=>destinations,mechAction(gear,pose,yaw,pitch,lock){actionCount++;firedCount=gear.count;lastLock=lock;return {ok:true};}})});
 ui.update(.01);const popup=container.children.find(e=>e.id==="fleet-approach");
 popup.click({stopPropagation(){},target:{closest:()=>popup.querySelector("[data-mount]")}});
 for(let n=0;n<178;n++)ui.update(.05);
 assert.equal(f.drive.engine,true);
 const mechPanel=container.children.find(e=>e.id==="mech-control");
 const click=(key,value="mech")=>mechPanel.click({stopPropagation(){},target:{closest:q=>q==="[data-"+value+"]"?{dataset:{[value]:key}}:null}});
 click("stand");
 Object.assign(f.drive,{x:0,z:21.7,y:0,yaw:Math.PI,speed:0});
 ui.update(.05);
 click("inner");assert.equal(v.airlock.inner,false);
 click("pressure");assert.equal(v.interior.suitOn,true);
 for(let j=0;j<200;j++)v.tickAirlock(.05);
 assert.equal(v.airlock.pressure,0);
 click("outer");assert.equal(v.interior.orbitalExterior,true);
 Object.assign(f.drive,{x:0,z:EXIT_RAMP.end-1.9,y:0,speed:0});ui.update(.05);
 const up=mechPanel.querySelector('[data-hold="up"]'),event={pointerId:1,stopPropagation(){},preventDefault(){}};
 const startZ=f.drive.z;up.pointerdown(event);up.pointerup(event);ui.update(.05);
 assert.equal(f.drive.space,true);assert.equal(v.interior.mechEVA,true);assert.ok(f.drive.z>startZ&&f.drive.z<EXIT_RAMP.end);
 for(let n=0;n<14;n++)ui.update(.05);assert.ok(f.drive.z>EXIT_RAMP.end+2);assert.equal(f.drive.flightEngaged,false);
 up.pointerdown(event);for(let n=0;n<8;n++)ui.update(.05);up.pointerup(event);ui.update(.05);
 assert.equal(f.drive.flightEngaged,true);assert.equal(v.interior.mechEVA,true);
 click("level");ui.update(.05);
 assert.equal(f.drive.cruiseThrottle,1);
 const slider=mechPanel.querySelector("[data-cruise]");
 slider.value="50";slider.input();ui.update(.05);
 assert.equal(f.drive.cruiseThrottle,.5);
 assert.ok(Math.abs(f.drive.speed-12)<1e-6);
 click("level");ui.update(.05);
 assert.equal(f.drive.cruiseThrottle,0);assert.equal(f.drive.speed,0);
 const p=f.drive;
 contacts=[{id:"near",name:"近距離機",x:p.x+5,y:p.y+4.42,z:p.z-10,hp:50,faction:"hostile"},{id:"far",name:"遠距離機",x:p.x+10,y:p.y+4.42,z:p.z-80,hp:50,faction:"hostile"}];
 item.gear.hand="autocannon";item.gear.shoulder="missile";ui.update(.05);
 ui.updateMechTargets(t=>({onScreen:true,u:t.id==="near"?.3:.7,v:.4}));
 const marker=mechPanel.querySelector("[data-target-markers]").children.find(b=>b.dataset.target==="far");
 assert.ok(marker);marker.click({stopPropagation(){}});assert.equal(f.drive.lockId,"far");
 const ammo=item.mechSystems.equipment.autocannon.loaded;click("hand","use");
 assert.equal(item.mechSystems.equipment.autocannon.loaded,ammo);assert.equal(actionCount,0);

 click("salvo");click("salvo");click("salvo");assert.equal(f.drive.missileSalvo,8);
 click("shoulder","use");assert.equal(actionCount,1);assert.equal(firedCount,8);assert.equal(lastLock,"far");
 assert.equal(item.mechSystems.equipment.missile.loaded,0);
 const near=mechPanel.querySelector("[data-target-markers]").children.find(b=>b.dataset.target==="near");
 near.click({stopPropagation(){}});assert.equal(f.drive.lockId,"near");click("hand","use");
 assert.equal(actionCount,2);assert.equal(lastLock,"near");assert.equal(item.mechSystems.equipment.autocannon.loaded,ammo-1);
 contacts=[];ui.update(.05);ui.updateMechTargets(()=>null);assert.equal(f.drive.lockId,null);

 click("flare");click("jam");assert.equal(item.mechSystems.defense.flares,7);assert.equal(item.mechSystems.defense.jamTime,5);
 const visor=container.children.find(e=>e.id==="mech-visor");assert.equal(visor.hidden,false);assert.equal(visor.querySelector("[data-cockpit]").hidden,true);
 assert.equal(up.hidden,true);
 assert.match(mechPanel.querySelector('[data-use="hand"]').textContent,/右手/);
 assert.match(mechPanel.querySelector('[data-use="left"]').textContent,/左手/);
 click("hud");ui.update(.05);assert.equal(visor.querySelector("[data-nav]").hidden,true);
 click("hud");ui.update(.05);assert.equal(visor.querySelector("[data-telemetry]").hidden,true);
 click("hud");click("camera");ui.update(.05);assert.equal(visor.querySelector("[data-cockpit]").hidden,false);
 click("follow");assert.equal(f.drive.followPath,false);click("follow");click("camera");
 const snap=v.interior.snapshot();assert.equal(snap.x,0);assert.ok(snap.z<EXIT_RAMP.start);
 const initial=f.drive;
 destinations=[{id:"nav:ore",name:"鉱石",x:initial.x+30,y:initial.y+5,z:initial.z+35,radius:3},{id:"nav:home",name:"母艦・船尾",home:true,x:0,y:2,z:EXIT_RAMP.end,approach:{x:0,y:0,z:EXIT_RAMP.end+1.5},radius:.45}];
 ui.update(.05);ui.updateMechTargets(t=>({onScreen:true,u:t.id==="nav:ore"?.65:.3,v:.65}));
 const ore=mechPanel.querySelector("[data-destination-markers]").children.find(b=>b.dataset.destination==="nav:ore");
 assert.ok(ore);ore.click({stopPropagation(){}});ui.update(.05);assert.ok(f.drive.x>initial.x);
 movement={side:.4};ui.update(.05);movement={};assert.match(mechPanel.querySelector("[data-nav-state]").textContent,/誘導中止/);
 ore.click({stopPropagation(){}});for(let n=0;n<220;n++)ui.update(.05);
 assert.ok(Math.hypot(f.drive.x-destinations[0].x,f.drive.y-destinations[0].y,f.drive.z-destinations[0].z)<3.4);assert.ok(f.drive.speed<.1);
 ui.updateMechTargets(t=>({onScreen:true,u:t.id==="nav:home"?.3:.65,v:.65}));
 const home=mechPanel.querySelector("[data-destination-markers]").children.find(b=>b.dataset.destination==="nav:home");home.click({stopPropagation(){}});
 for(let n=0;n<230;n++)ui.update(.05);
 assert.ok(Math.hypot(f.drive.x,f.drive.y,f.drive.z-EXIT_RAMP.end-1.5)<.8);assert.ok(f.drive.speed<.1);click("eva");
 assert.equal(f.drive.space,false);assert.equal(v.interior.mechEVA,false);
});
test("EVA anchors encounter once and shares actual asteroid resource ledger",()=>{
 const v=new ShipJourney({originId:"terra",status:"orbit",interior:{deck:"lower",x:0,z:21.7}});
 const c=new SpaceCombat();c.anchorEncounter(v);
 const contact=c.nonHostiles.find(t=>t.faction==="resource");const old=[...contact.position];
 c.anchorEncounter(v);assert.deepEqual(old,contact.position);
 const [x,y,z]=shipContactPosition(contact,v),p={...pose(),x,y:y-4.42,z:z+2,spec:{...MECH_SPEC,eyeHeight:4.42},space:true};
 const hit=mechAimTarget(p,[{x,y,z,faction:"resource",id:contact.id}],4.5,0,0,{faction:"resource"});
 assert.equal(hit?.id,contact.id);
 const r=c.industry.mine(hit.id,{weapon:"rapid",distance:2});assert.ok(r.ok);assert.ok(c.industry.cargoKg>0);
});

import {coolMechSystems,mechLockTarget} from "./mech-mission.mjs";
import {mechCargoAction,mechCargoMass,MECH_CARGO_LIMIT} from "./mech-cargo.mjs";
test("held jump blends into fast thrust flight, then exactly one kneeling landing and recovery",()=>{
 let p=pose();for(let i=0;i<20;i++)p=stepMech(p,{up:true,forward:1},.05,surface);
 assert.equal(p.flightMode,"powered");assert.ok(p.lift>1&&p.speed>9);
 let events=0;p=stepMech(p,{endFlight:true},.05,surface);
 for(let i=0;i<180;i++){const old=p;p=stepMech(p,{},.05,surface);if(p.landingSerial!==old.landingSerial){events++;assert.equal(p.flightMode,"landing");assert.ok(p.mechStance<.4);assert.equal(mechCanUse(p,true),false);assert.ok(mechVisual({id:"m",gear:restoreMechGear()},p).some(q=>q.id.endsWith("landingFx")));}}
 assert.equal(events,1);assert.equal(p.flightMode,"walk");assert.ok(p.mechStance>.98);assert.ok(mechCanUse(p,true));
});
test("automatic weapon heat interlock survives snapshots and cools with hysteresis",()=>{
 const s=restoreMechSystems();for(let n=0;n<15;n++){assert.ok(mechEquipmentCommand(s,"autocannon","fire").ok);assert.ok(mechEquipmentCommand(s,"autocannon","eject").ok);}
 const g=s.equipment.autocannon;assert.equal(g.overheat,true);assert.equal(g.heat,100);
 assert.equal(mechEquipmentCommand(s,"autocannon","fire").ok,false);
 const copy=restoreMechSystems(s);coolMechSystems(copy,4);assert.equal(copy.equipment.autocannon.overheat,true);
 coolMechSystems(copy,2);assert.equal(copy.equipment.autocannon.overheat,false);assert.ok(mechEquipmentCommand(copy,"autocannon","fire").ok);
});
test("lock acquires only hostile live contacts; range, identity and view are revalidated",()=>{
 const p=pose(),t={id:"enemy",x:0,z:-10,y:2.18,faction:"hostile",hp:20},ally={...t,id:"ally",faction:"ally",z:-5};
 assert.equal(mechLockTarget(p,[ally,t],20,0,0)?.id,"enemy");
 assert.equal(mechLockTarget(p,[t],20,.65,0),null);
 assert.equal(mechLockTarget(p,[t],20,.65,0,"enemy")?.id,"enemy");
 assert.equal(mechLockTarget(p,[{...t,hp:0}],20,0,0,"enemy"),null);
 assert.equal(mechLockTarget(p,[t],4,0,0,"enemy"),null);
 assert.equal(mechLockTarget(p,[t],20,0,0,"missing"),null);
});
test("heavy cargo preserves actual floor identity, validates weight and rolls back failed save",()=>{
 const m=new HangarBuggy(),v=m.fleet.get(m.fleet.purchase("mech")),f=m.floor,id=f.create("大型部品","cube",.4,.4,.4),part=f.get(id),p={...pose(),x:part.x,z:part.z};
 assert.ok(mechCargoMass(part)<MECH_CARGO_LIMIT);
 assert.equal(mechCargoAction(m,v,p,()=>{throw Error("保存失敗");}).ok,false);
 assert.ok(m.floor.get(id));assert.equal(v.mechCargo,null);
 assert.equal(mechCargoAction(m,v,p,()=>{}).ok,true);assert.equal(m.floor.get(id),undefined);assert.equal(v.mechCargo.part.id,id);
 const loaded=new HangarBuggy(m.snapshot()),same=loaded.fleet.get(v.id);assert.equal(same.mechCargo.part.id,id);assert.equal(loaded.floor.get(id),undefined);
 assert.equal(mechCargoAction(loaded,same,p,()=>{}).ok,true);assert.equal(same.mechCargo,null);assert.ok(loaded.floor.get(id));
 const heavy=loaded.floor.create("過重量","cube",1,1,1),q=loaded.floor.get(heavy);
 assert.equal(mechCargoAction(loaded,same,{...p,x:q.x,z:q.z},()=>{}).ok,false);assert.ok(loaded.floor.get(heavy));
});

import {mechHangarLocation} from "./hangar-carousel-ui.mjs";
test("starter M-01 uses another safe vacant pad when the first pad is occupied by the avatar",()=>{
 const m=new HangarBuggy();ensureMiningVehicle(m,()=>{});ensureMotorcycle(m,()=>{});
 const preferred=m.fleet.freeBay("mech"),avatar=m.fleet.bayPose(preferred);
 const r=ensureMech(m,()=>{}, {avatar});
 assert.equal(r.status,"created");assert.notEqual(m.fleet.get(r.id).bay,preferred);
 assert.equal(ensureMech(m,()=>{}).status,"exists");
 assert.equal(m.fleet.vehicles.filter(v=>v.kind==="mech").length,1);
});
test("starter M-01 waits for NPC mining, retries after recall, and never duplicates or deletes other vehicles",()=>{
 const m=new HangarBuggy(),old=ensureMiningVehicle(m,()=>{}).id;m.fleet.npcId=old;
 assert.equal(ensureMech(m,()=>{}).status,"blocked");
 assert.equal(m.fleet.vehicles.length,1);m.fleet.npcId=null;
 const r=ensureMech(m,()=>{});assert.equal(r.status,"created");assert.ok(m.fleet.get(old));
 assert.equal(ensureMech(m,()=>{}).id,r.id);
});
test("M-01 locator reports bay, direction, and surface state without inventing a second robot",()=>{
 const m=new HangarBuggy(),avatar={x:0,z:8.5,yaw:0},r=ensureMech(m,()=>{}),item=m.fleet.get(r.id);
 let where=mechHangarLocation(m,avatar,"terra");assert.equal(where.kind,"hangar");assert.match(where.text,/M-01 B枠/);
 assert.equal(m.carousel.align(item.bay+1),true);for(let i=0;i<50;i++)m.carousel.tick(.1,false);
 where=mechHangarLocation(m,avatar,"terra");assert.equal(where.aft,true);assert.match(where.text,/後/);
 item.surfacePose={bodyId:"terra",lat:0,lon:0,yaw:0};assert.equal(mechHangarLocation(m,avatar,"terra").kind,"surface");
 assert.equal(ensureMech(m,()=>{}).status,"exists");
 const full=new HangarBuggy();ensureMiningVehicle(full,()=>{});for(let i=0;i<4;i++)full.fleet.purchase("buggy");
 assert.equal(ensureMech(full,()=>{}).status,"blocked");assert.match(mechHangarLocation(full,avatar,"terra").text,/空き駐車枠なし/);
});

import {installCarouselUI} from "./hangar-carousel-ui.mjs";
test("M-01 location is shown in the console and actual align button moves the owned robot to the hatch",t=>{
 const nodes=new Map();function el(name){if(!nodes.has(name))nodes.set(name,{style:{},dataset:{},open:false,closest(){return this;},hasAttribute(attr){return name==="["+attr+"]";},setAttribute(attr,val){this[attr]=val;},addEventListener(event,fn){this[event]=fn;},querySelector:el,querySelectorAll(){return [];}});return nodes.get(name);}
 globalThis.document={createElement:el};t.after(()=>delete globalThis.document);
 const m=new HangarBuggy(),r=ensureMech(m,()=>{}),v={active:true,interior:{deck:"lower",x:0,z:8.5,yaw:0},canOpenHatch:()=>true};let saved=0;
 const ui=installCarouselUI({container:{append(){}},model:m,ledger:{save(){saved++;}},getVoyage:()=>v,getBodyId:()=>"terra",log(){}});
 ui.update();assert.match(el("[data-mech-location]").textContent,/M-01 B枠/);
 assert.equal(el("[data-mech-align]").disabled,false);ui.updateSpatial(()=>({onScreen:true,u:.5,v:.4}));assert.equal(el("span").hidden,false);
 el("div").click({target:el("[data-mech-align]"),stopPropagation(){}});
 assert.equal(saved,1);assert.equal(m.carousel.moving,true);
 for(let i=0;i<30;i++)m.carousel.tick(.1,false);
 ui.update();assert.match(el("[data-mech-align]").textContent,/到着/);assert.equal(m.fleet.get(r.id).kind,"mech");
});

import {mechGaitLegs} from "./mech-motion.mjs";
import {launchMechShot,launchMechCase,advanceMechShots,clearMechEffects} from "./mech-projectiles.mjs";
import {SurfaceEncounter} from "./surface-security.mjs";
import {ConquestSystem} from "./conquest-system.mjs";
import {resupplyMech} from "./mech-mission.mjs";
test("walk and run have opposite leg phases and actual planted/swing steps",()=>{
 let p={...pose(),mechStance:1};for(let i=0;i<30;i++)p=stepMech(p,{forward:1},.025,surface);
 assert.ok(p.gaitBlend>.9);
 const [a,b]=mechGaitLegs(p).legs;assert.notEqual(a.foot[2],b.foot[2]);assert.ok(a.plant||b.plant);
 for(let i=0;i<40;i++)p=stepMech(p,{forward:1,dash:true},.025,surface);
 assert.equal(p.flightMode,"run");assert.ok(p.runBlend>.95);assert.ok(mechCanUse(p,true));
});
test("held jump enters persistent powered mode, strafes without turning, drains fuel then lands",()=>{
 let p={...pose(),mechStance:1,fuel:20};for(let i=0;i<30;i++)p=stepMech(p,{up:true,dash:true,forward:1},.05,surface);
 assert.equal(p.flightMode,"powered");const before=p;
 for(let i=0;i<20;i++)p=stepMech(p,{side:1},.05,surface);
 assert.equal(p.flightMode,"powered");assert.ok(p.x>before.x+5);assert.equal(p.yaw,before.yaw);assert.ok(p.fuel<before.fuel);assert.ok(mechCanUse(p,true));
 p={...p,fuel:.04};for(let i=0;i<180;i++)p=stepMech(p,{},.05,surface);
 assert.equal(p.fuel,0);assert.equal(p.lift,0);assert.ok(p.landingSerial>0);assert.equal(p.flightEngaged,false);
});
test("fuel and hull restore and resupply without free flight refill",()=>{
 const s=restoreMechSystems({fuel:13.5,hull:49});const p=mountMechPose({...pose(),fuel:s.fuel,hull:s.hull},true);
 assert.equal(p.fuel,13.5);assert.equal(p.hull,49);resupplyMech(s);assert.equal(s.fuel,200);assert.equal(s.hull,200);
 const q=stepMech({...pose(),fuel:0,hull:0},{up:true,forward:1},.05,surface);assert.equal(q.lift,0);assert.equal(mechCanUse(q,true),false);
});
test("projectiles travel, sweep hostile contacts, do not hit friendlies or double hit",()=>{
 const p={...pose(),mechStance:1},gear={...MECH_GEAR.autocannon,id:"autocannon"};
 launchMechShot(p,gear,0,0,null);launchMechCase(p,"hand",0);
 const friend={id:"friendly",x:1.14,y:3.55,z:-3,radius:1,hp:100,faction:"friendly"},enemy={...friend,id:"enemy",z:-10,faction:"hostile"};
 let hits=0;const hit=(target)=>{assert.equal(target.id,"enemy");hits++;return true;};
 advanceMechShots(p,.025,[friend,enemy],hit,()=>0);assert.equal(hits,0);assert.ok(p.shots.length);
 for(let i=0;i<20;i++)advanceMechShots(p,.025,[friend,enemy],hit,()=>0);
 assert.equal(hits,1);assert.equal(p.shots.length,0);assert.ok(p.cases.length);clearMechEffects(p);assert.equal(p.cases.length,0);
});
test("large robot practice WAVE advances 1/2/3 and enemy can damage mounted target",()=>{
 const encounter=new SurfaceEncounter({auto:false});assert.ok(encounter.startWaves("mech"));assert.equal(encounter.living[0].kind,"mech");
 const u=encounter.living[0];let hits=0;for(let i=0;i<100;i++)encounter.advance(.1,{mechTarget:{x:0,z:0,lift:0,hp:200},onMechAttack:()=>hits++});
 assert.ok(hits>0);assert.equal(encounter.snapshot().wave.mode,"mech");
 encounter.damage(u,200);encounter.advance(.1);for(let i=0;i<81;i++)encounter.advance(.1);assert.equal(encounter.living.length,2);
 for(const t of encounter.living)encounter.damage(t,200);encounter.advance(.1);for(let i=0;i<81;i++)encounter.advance(.1);assert.equal(encounter.living.length,3);
 const a={id:"demo"};new ConquestSystem().makeWave(a,3);assert.equal(a.units.at(-1).kind,"mech");assert.equal(a.units.at(-1).hp,160);
});

import {flightAir,landingEffect,sonicState,mechFlightSnapshot,restoreMechFlight} from "./mech-aerospace.mjs";
import {TEST_ENEMIES,BattleTest} from "./battle-test.mjs";
test("boosted M-01 crosses from ground into planet-relative space on one fuel tank",()=>{
 let p={...pose(),mechStance:1,fuel:100};let frames=0;
 while(!p.freeSpace&&frames++<4000)p=stepMech(p,{up:true,dash:true},.05,surface);
 assert.equal(p.freeSpace,true);assert.equal(p.flightMode,"space");assert.ok(p.lift>=100000&&p.fuel>0);assert.equal(p.sonicSerial,1);
 const old=p.lift;for(let i=0;i<100;i++)p=stepMech(p,{up:true,dash:true},.05,surface);
 assert.ok(p.lift>old+5000);assert.equal(p.sonicSerial,1);
});
test("Mach crossing triggers once, rearms only below hysteresis, never in vacuum",()=>{
 const env={pressure:1,temperatureC:16};let p=sonicState({x:0,y:0,z:0},400,0,env,.05);
 assert.equal(p.sonicSerial,1);p=sonicState(p,450,0,env,.05);assert.equal(p.sonicSerial,1);
 p=sonicState(p,330,0,env,.05);p=sonicState(p,400,0,env,.05);assert.equal(p.sonicSerial,1);
 p=sonicState(p,300,0,env,.05);p=sonicState(p,400,0,env,.05);assert.equal(p.sonicSerial,2);
 assert.equal(sonicState({},1800,100001,env,.05).sonicSerial,0);
 assert.equal(sonicState({},1800,10,{pressure:0},.05).sonicSerial,0);
 assert.equal(flightAir(100001,env).density,0);
});
test("landing shock and damage depend on actual impact velocity, not altitude",()=>{
 const soft=landingEffect(3),ordinary=landingEffect(6),hard=landingEffect(40);
 assert.equal(soft.landingStrength,0);assert.equal(ordinary.landingStrength,0);assert.ok(ordinary.dustStrength>0);
 assert.ok(hard.landingStrength>0&&hard.impactRadius>ordinary.impactRadius&&hard.impactDamage>0);
 const q=stepMech({...pose(),lift:.2,y:.2,vy:-4,mechStance:1}, {},.05,surface);
 assert.equal(q.lift,0);assert.equal(q.landingStrength,0);
 const high=stepMech({...pose(),lift:1,y:1,vy:-40,mechStance:1}, {},.05,surface);
 assert.equal(high.lift,0);assert.ok(high.landingStrength>0);assert.ok(high.hull<200);
});
test("fuel exhaustion cuts thrust and planet gravity brings airborne mech back",()=>{
 let p={...pose(),fuel:.001,lift:100200,y:100200,vy:0,vx:0,vz:0,flightEngaged:true,mechStance:1};
 p=stepMech(p,{},.05,surface);assert.equal(p.fuel,0);assert.equal(p.flightEngaged,false);
 for(let i=0;i<14000&&p.lift>0;i++)p=stepMech(p,{},.05,surface);
 assert.equal(p.lift,0);assert.equal(p.freeSpace,false);assert.ok(p.landingSerial>0);
});
test("airborne save roundtrip resumes the owned M-01 with fuel, velocity and height",()=>{
 const model=new HangarBuggy(),r=ensureMech(model,()=>{}),v=model.fleet.get(r.id);
 v.mechSystems.fuel=48;v.mechSystems.hull=155;
 v.surfacePose={bodyId:"terra",lat:0,lon:0,yaw:.4,mechFlight:mechFlightSnapshot({lift:110000,vy:85,vx:40,vz:-30,flightEngaged:true,aimPitch:.2})};
 const restored=new HangarBuggy(model.snapshot()),c={origin:{lat:0,lon:0},terrain:{planet:{radiusM:6371000}}};
 assert.ok(restored.fleet.resumeMechFlight({canDrive:true,bodyId:"terra",controller:c,flightGround:()=>0,flightEnvironment:{pressure:1}}));
 const p=restored.fleet.drive;assert.equal(p.lift,110000);assert.equal(p.vy,85);assert.equal(p.fuel,48);assert.equal(p.hull,155);assert.equal(p.freeSpace,true);assert.equal(restored.fleet.resumeMechFlight({}),false);
 assert.equal(restoreMechFlight({lift:-1}),null);
});
test("conquest mech is separate from seven legacy sandbox enemies",()=>{
 assert.equal(Object.keys(TEST_ENEMIES).length,7);const battle=new BattleTest(),c={x:0,z:0,yaw:0,altitudeM:2.5,jumpY:0};
 assert.equal(battle.spawn(c,"mech").ok,false);assert.equal(battle.spawn(c,"mech",{allowLarge:true}).enemy.type,"mech");
});
import {advanceMechWeaponCycle,mechWeaponState,repairMechHull,mechLockedContact,mechRadarTargets} from "./mech-mission.mjs";
import {collectMechGroundContacts,mechConquestRetain} from "./mech-ground-combat.mjs";
import {shipLocalToWorld} from "./shipboard.mjs";
test("M-01 surface walking is doubled and running tripled; folded hangar speed is unchanged",()=>{
 const p=pose();
 assert.ok(Math.abs(stepMech(p,{forward:1},.05,surface).speed-6.7)<1e-9);
 assert.ok(Math.abs(stepMech(p,{forward:1,dash:true},.05,surface).speed-29.1)<1e-9);
 assert.ok(Math.abs(stepMech(p,{forward:1},.05,hangar).speed-1.8)<1e-9);
});
test("powered horizontal and lateral boost can cross Mach 3 from hover in seven seconds",()=>{
 for(const input of [{forward:1},{side:1}]){
  let p={...pose(),lift:50,y:50,flightEngaged:true,boostMode:true,standRequested:true,fuel:100,mechStance:1};
  for(let i=0;i<140;i++)p=stepMech(p,{...input,dash:true},.05,surface);
  assert.ok(p.mach>=3);assert.ok(p.fuel<100&&p.fuel>90);assert.ok(p.boostMode);assert.equal(p.sonicSerial,1);
  if(input.side)assert.ok(p.x>1000);else assert.ok(p.z< -1000);
 }
});
test("loaded ammunition, ejection and automatic reload survive restoration without duplicating ammo",()=>{
 let s=restoreMechSystems();s.equipment.autocannon.loaded=1;
 assert.ok(mechEquipmentCommand(s,"autocannon","fire").ok);
 s=restoreMechSystems(s);assert.equal(mechWeaponState(s,"autocannon"),"排莢中");
 assert.equal(advanceMechWeaponCycle(s,"autocannon",.2),"eject");
 assert.equal(advanceMechWeaponCycle(s,"autocannon",.05),"reload-start");
 s=restoreMechSystems(s);assert.equal(advanceMechWeaponCycle(s,"autocannon",1),"reload");
 assert.equal(s.equipment.autocannon.loaded,100);assert.equal(s.equipment.autocannon.reserve,100);
 s.equipment.autocannon.jam=true;assert.equal(advanceMechWeaponCycle(s,"autocannon",10),null);
 assert.equal(mechEquipmentCommand(s,"autocannon","fire").ok,false);
 s.hull=0;assert.ok(repairMechHull(s).ok);assert.equal(s.hull,65);assert.equal(s.kits,3);
});
test("ground contacts share rotated scene positions, rendered heights, hostile filtering and live conquest IDs",()=>{
 const frame={x:900,z:-300,yaw:1.25},u={id:"a",x:10,z:-12,kind:"mech",name:"敵",hp:160,maxHp:160,faction:"hostile"};
 const enemies=[{id:2,x:3,z:4,hp:80,maxHp:80,type:"bandit",height:2},{id:3,x:0,z:0,hp:80,faction:"friendly"},{id:4,x:0,z:0,hp:80,conquestAssault:"stale"},{id:5,x:0,z:0,hp:50,conquestAssault:"a",conquestUnit:"u"}];
 const ts=collectMechGroundContacts({frame,patrols:[u,{...u,id:"ally",faction:"friendly"}],patrolGround:()=>15,ground:()=>20,enemies,assault:{id:"a",units:[{id:"u",hp:50}]}});
 const q=shipLocalToWorld(frame.x,frame.z,frame.yaw,u.x,u.z);
 assert.deepEqual(ts.map(t=>t.id),["patrol:a","battle:2","conquest:5"]);assert.equal(ts[0].x,q.x);assert.equal(ts[0].z,q.z);assert.equal(ts[0].y,17.45);
 const p={...pose(),x:q.x,z:q.z+12,y:15};assert.equal(mechLockedContact(p,ts,36,"patrol:a"),ts[0]);assert.equal(mechRadarTargets(p,ts,36)[0],ts[0]);assert.equal(mechLockedContact(p,ts,2,"patrol:a"),null);
});
test("airborne conquest manoeuvres retain the live assault without accruing capture time",()=>{
 const c=new ConquestSystem(undefined,{terra:"union"}),member={id:"federation"};
 c.advance({body:"terra",site:"city",member,eligible:true,delta:0});
 c.advance({body:"terra",site:"city",member,eligible:true,delta:.5});
 const id=c.active.id;
 assert.ok(mechConquestRetain({lift:80},100,c.active));
 c.advance({body:"terra",site:"city",member,eligible:mechConquestRetain({lift:80},100,c.active),delta:0});
 assert.equal(c.active.id,id);assert.equal(c.active.held,.5);
 assert.equal(mechConquestRetain({lift:151},100,c.active),false);assert.equal(mechConquestRetain({lift:40},201,c.active),false);
});
test("real encounter completes all three large robot waves using lock, projectile hits, finite ammunition, cooling and field repair",()=>{
 const encounter=new SurfaceEncounter();assert.ok(encounter.startWaves("mech"));
 const p={...pose(),x:0,z:0,y:2,lift:2,mechStance:1,standRequested:true,spec:{...MECH_SPEC,eyeHeight:4.42}},s=restoreMechSystems(),frame={x:0,z:0,yaw:0};
 const cooldown={autocannon:0,cannon:0};let hits=0,shots=0,attacks=0;
 for(let i=0;i<16000&&encounter.waveRunning;i++){
  const dt=.05;encounter.advance(dt,{mechTarget:{x:0,z:0,lift:p.lift,hp:s.hull},onMechAttack:()=>{attacks++;s.hull=Math.max(0,s.hull-6);}});
  if(s.hull<=80&&s.kits>0)repairMechHull(s);
  coolMechSystems(s,dt);
  const contacts=collectMechGroundContacts({frame,patrols:encounter.living,patrolGround:()=>0});
  advanceMechShots(p,dt,contacts,(target,damage)=>{hits++;return encounter.damage(target.patrol,damage);},()=>0);
  for(const id of Object.keys(cooldown)){
   const gear={...MECH_GEAR[id],id};cooldown[id]=Math.max(0,cooldown[id]-dt);
   advanceMechWeaponCycle(s,id,dt);
   const target=mechRadarTargets(p,contacts,gear.range)[0];if(!target||cooldown[id]>0)continue;
   const lock=mechLockedContact(p,contacts,gear.range,target.id);if(!lock)continue;
   const g=s.equipment[id];if(g.jam||g.condition<1){if(s.kits)mechEquipmentCommand(s,id,"repair");continue;}
   if(!mechEquipmentCommand(s,id,"fire").ok)continue;
   const yaw=Math.atan2(lock.x-p.x,-(lock.z-p.z));launchMechShot(p,gear,yaw,0,lock);cooldown[id]=gear.cooldown;shots++;
  }
 }
 assert.equal(encounter.wave.phase,"complete");assert.ok(hits>0&&shots>=hits&&attacks>0);assert.equal(encounter.living.length,0);assert.ok(s.hull>0);
});

import {mechSalvoTargets} from "./mech-mission.mjs";
import {launchIncomingMechMissile,mechDefenseCommand,stepMechDefense} from "./mech-defense.mjs";
import {mechFlightPoint} from "./mech-motion.mjs";
import {buggyChaseCamera} from "./buggy-camera.mjs";
test("8-round selectable salvo consumes exactly finite magazine and tracks multiple hostile contacts",()=>{
 const p={...pose(),hull:200,y:0,mechStance:1,spec:{...MECH_SPEC,eyeHeight:4.42}},s=restoreMechSystems();
 const units=[{id:"a",x:0,y:4,z:-22,hp:400,faction:"hostile",radius:2},{id:"b",x:8,y:4,z:-24,hp:400,faction:"hostile",radius:2},{id:"c",x:0,y:4,z:-10,hp:400,faction:"friendly",radius:2}];
 const result=mechEquipmentCommand(s,"missile","fire",8);
 assert.equal(result.fired,8);assert.equal(s.equipment.missile.loaded,0);assert.equal(s.equipment.missile.reserve,16);
 const targets=mechSalvoTargets(p,units,140,result.fired,"b");assert.equal(targets.length,8);assert.equal(targets[0].id,"b");assert.ok(targets.every(t=>t.id!=="c"));
 targets.forEach((t,i)=>launchMechShot(p,{...MECH_GEAR.missile,id:"missile"},0,0,t,i,targets.length));
 assert.equal(p.shots.length,8);assert.equal(new Set(p.shots.map(q=>q.id)).size,8);assert.equal(new Set(p.shots.map(q=>q.position.join(","))).size,8);
 const landed=new Map();for(let i=0;i<160;i++){units[1].x+=.015;advanceMechShots(p,.05,units,(t,damage)=>{t.hp-=damage;landed.set(t.id,(landed.get(t.id)??0)+1);return true;},()=>0);}
 assert.equal(landed.get("a"),4);assert.equal(landed.get("b"),4);assert.equal(landed.has("c"),false);
 assert.deepEqual(mechSalvoTargets(p,[units[2]],140,8),[]);
 assert.ok(!mechEquipmentCommand(s,"missile","fire",8).ok);
 advanceMechWeaponCycle(s,"missile",.2);advanceMechWeaponCycle(s,"missile",.1);advanceMechWeaponCycle(s,"missile",1);assert.equal(s.equipment.missile.loaded,8);assert.equal(s.equipment.missile.reserve,8);
 s.equipment.missile.loaded=3;const partial=mechEquipmentCommand(s,"missile","fire",8);assert.equal(partial.fired,3);
});
test("one-time capacity migration preserves expended ammo and resupply gives 300 gun rounds",()=>{
 const migrated=restoreMechSystems({equipment:{autocannon:{loaded:25,reserve:55},missile:{loaded:2,reserve:3}}});
 assert.equal(migrated.equipment.autocannon.loaded,85);assert.equal(migrated.equipment.autocannon.reserve,175);
 assert.equal(migrated.equipment.missile.loaded,6);assert.equal(migrated.equipment.missile.reserve,11);
 assert.deepEqual(restoreMechSystems(migrated),migrated);
 resupplyMech(migrated);assert.equal(migrated.equipment.autocannon.loaded+migrated.equipment.autocannon.reserve,300);
 assert.equal(migrated.equipment.missile.loaded+migrated.equipment.missile.reserve,24);
});
test("unguarded incoming game missile hits, flare decoys it and active JAM breaks lock",()=>{
 for(const mode of ["none","flare","jam"]){
  const p={...pose(),hull:200},s=restoreMechSystems();let damage=0;
  assert.ok(launchIncomingMechMissile(p,[0,2.7,-18],12));
  if(mode!=="none"){assert.ok(mechDefenseCommand(s,p,mode).ok);assert.ok(!mechDefenseCommand(s,p,mode).ok);}
  for(let i=0;i<170;i++)stepMechDefense(p,s,.05,n=>damage+=n,()=>0);
  assert.equal(damage,mode==="none"?12:0);assert.equal(p.incoming.length,0);
  assert.equal(s.defense.flares,mode==="flare"?7:8);assert.equal(s.defense.jamTime,0);
  if(mode==="jam")assert.ok(s.defense.jamCooldown>0);
  assert.deepEqual(restoreMechSystems(s).defense,s.defense);
 }
});
test("streamlined flight tilts rigid joints and retains the hand weapon while the chase sight points forward",()=>{
 let p={...pose(),y:60,lift:60,flightEngaged:true,boostMode:true,standing:true,mechStance:1};
 for(let i=0;i<120;i++)p=stepMech(p,{forward:1,dash:true},.05,surface);
 assert.ok(p.flightLean>1.2);
 const parts=mechVisual({id:"m",gear:{hand:"autocannon",shoulder:"missile"}},p),gun=parts.find(q=>q.id.endsWith("handGear")),leg=parts.find(q=>q.id.endsWith("rightLeg"));
 assert.ok(gun&&leg&&gun.pitch< -1.2);assert.equal(gun.pitch,leg.pitch);
 const root=mechFlightPoint(p,[0,2.71,0]);assert.ok(Math.abs(root[1]-(p.y+2.71))<1e-6);
 const rack=parts.find(q=>q.id.endsWith("shoulderGear"));assert.equal(rack.details.length,10);
 const camera=buggyChaseCamera(p,{lookYaw:0,lookPitch:.25});
 assert.ok(camera.target[2]<p.z-30&&camera.target[1]>p.y+4&&camera.eye[2]>p.z);
});

test("new M01 starts with work units; refit is confined to the stationary berth",async()=>{
 const {mechCanRefit,MECH_WORK_LOADOUT,MECH_DEFENSE_LOADOUT}=await import("./crew-mech.mjs");
 const {restoreMechSystems,mechEquipmentCommand}=await import("./mech-mission.mjs");
 assert.deepEqual(restoreMechGear(),MECH_WORK_LOADOUT);assert.deepEqual(restoreMechGear(MECH_DEFENSE_LOADOUT),MECH_DEFENSE_LOADOUT);
 assert.equal(mechEquipmentCommand(restoreMechSystems(),"none","fire").ok,false);
 const fleet={bayPose:()=>({x:1,z:2})},item={kind:"mech",bay:0},p={x:1,z:2,speed:0,engine:true};
 assert.equal(mechCanRefit(fleet,item,p),true);assert.equal(mechCanRefit(fleet,item,{...p,space:true}),false);assert.equal(mechCanRefit(fleet,item,{...p,x:10}),false);assert.equal(mechCanRefit(fleet,{...item,mechCargo:{}},p),false);
});
test("M01 tool motion is isolated to the active wrist",()=>{
 const model=(actionSlot,actionTime)=>mechVisual({id:"m",gear:{hand:"drill",left:"grapple",shoulder:"none"}},{...pose(),mechStance:1,actionSlot,actionTime});
 const wrist=(parts,slot)=>parts.find(q=>q.id==="m-mech-"+slot+"Gear").details;
 const idle=model(null,0),drilling=model("hand",.275),gripping=model("left",.425);
 assert.deepEqual(wrist(idle,"hand"),wrist(gripping,"hand"));
 assert.deepEqual(wrist(idle,"left"),wrist(drilling,"left"));
 assert.notEqual(wrist(idle,"hand").at(-1).ry,wrist(drilling,"hand").at(-1).ry);
 assert.ok(wrist(gripping,"left").at(-1).x<wrist(idle,"left").at(-1).x);
});
test("M01 separates armor, polished rods and satin frame from lights and markings",()=>{
 const parts=mechVisual({id:"m",gear:restoreMechGear()},{...pose(),mechStance:1,thrust:true});
 const details=parts.flatMap(p=>p.details);
 for(const type of ["plate","polished","satin"])assert.ok(details.some(q=>q.metal===type));
 for(const q of details){
  if(q.metal)assert.ok(Math.min(q.w,q.h,q.d)>0);
  if(["0.15,0.6,0.72","0.9,0.57,0.15"].includes(q.color.join()))assert.equal(q.metal,undefined);
 }
});
