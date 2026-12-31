import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "../ship-journey.mjs";
import {roofEquipmentNear,MACHINEGUN_AMMO,MACHINEGUN_DAMAGE} from "../ship-deck-operations.mjs";
import {normalizeTurrets,aimTurret,CIWS_MOUNT} from "../ship-turrets.mjs";
import {shipTurretGeometry} from "../ship-turret-geometry.mjs";
import {SpaceCombat,shipPointToEncounter} from "../space-combat.mjs";
import {deckFlightVisuals,turretMuzzle} from "../turret-flight.mjs";
import {installDeckOperationsUI} from "../ship-deck-operations-ui.mjs";

const id="machinegun";
function stationed(status="landed",ammo=4){
 const v=new ShipJourney({originId:"terra",status,interior:{deck:"roof",x:-5.4,z:2.15,suitOn:true}});
 v.seated=false;v.interior.seated=false;
 const c=new SpaceCombat({deckOps:{turrets:{machinegun:{ammo,mode:"manual"}}}});
 return {v,c,o:c.deckOps,t:c.deckOps.turrets[id]};
}
test("machinegun is a new accessible and repairable mount; four AA, launcher and original CIWS remain",()=>{
 const mounts=normalizeTurrets(),gun=mounts.find(m=>m.id===id);
 assert.equal(mounts.filter(m=>m.weapon==="pulse").length,4);
 assert.equal(mounts.filter(m=>m.weapon==="missile").length,1);
 assert.equal(mounts.filter(m=>m.weapon==="machinegun").length,4);
 assert.notEqual(gun.z,CIWS_MOUNT.z);
 const {v,c,o}=stationed();assert.equal(roofEquipmentNear(v.interior,mounts),id);
 assert.equal(v.interior.canOccupy(gun.x,gun.z),false);assert.equal(v.interior.canOccupy(v.interior.x,v.interior.z),true);
 assert.equal(new SpaceCombat().deckOps.turrets[id].ammo,MACHINEGUN_AMMO);
 const geometry=shipTurretGeometry("machinegun");assert.ok(geometry.emitter.indices.length>0);assert.ok(geometry.emitter.positions.every(Number.isFinite));
 assert.equal(Math.min(...geometry.emitter.positions.filter((_,k)=>k%3===2))>-2,true);
 o.damage(id,100);assert.equal(o.ready(id),false);assert.ok(o.service(id,"remove","turret",c).ok);
 assert.ok(o.service(id,"repair","workshop",c).ok);assert.ok(o.service(id,"install","turret",c).ok);
 assert.equal(o.modules[id].integrity,35);
});
test("manual game machinegun produces independent visible rounds and consumes finite ammunition in both scenes",()=>{
 for(const status of ["landed","origin-orbit"]){
  const {v,c,o,t}=stationed(status,3);
  o.damage("radar",100);o.damage("optical",100);assert.ok(o.manual(id,"load").ok);
  for(let k=0;k<3;k++){
   const result=c.manualDeckShot(id,v,{height:()=>0});
   assert.ok(result.ok,result.message);
   const shot=c.turretFlights.shots.at(-1);
   assert.equal(shot.weapon,"machinegun");assert.equal(shot.mountId,id);assert.equal(shot.damage,MACHINEGUN_DAMAGE);
   assert.ok(deckFlightVisuals(shot).some(d=>d.kind==="muzzle"));assert.ok(deckFlightVisuals(shot).some(d=>d.kind==="shell"));
   assert.equal(c.manualDeckShot(id,v).ok,false);
   for(let n=0;n<3;n++)o.tickMechanisms(.06);
  }
  assert.equal(t.chamber,"empty");assert.equal(t.ammo,0);assert.equal(c.turretFlights.sequence,3);
  assert.equal(c.manualDeckShot(id,v).ok,false);
  assert.equal(c.ciwsAmmo,600);
  const scene=v.isGrounded()?"ground":"space";
  for(let n=0;n<40;n++)c.turretFlights.advance(scene,.12);
  assert.equal(c.turretFlights.shots.length,0);assert.equal(c.turretFlights.impacts.length,0);
  assert.equal(new SpaceCombat(c.systemSnapshot()).deckOps.turrets[id].ammo,0);
 }
});
test("automatic landed machinegun is independent from the slower AA cycle and stops for sensors, damage or manual control",()=>{
 const c=new SpaceCombat({deckOps:{turrets:{machinegun:{ammo:3}}}}),o=c.deckOps;
 const m=c.turrets.find(m=>m.id===id),target={id:"raid",hp:99,local:[0,m.y+.63,-40]};
 const first=o.autoMachineGunShot(c.turrets,[target],aimTurret);assert.equal(first.mount.id,id);
 assert.equal(o.turrets[id].ammo,2);assert.equal(o.autoMachineGunShot(c.turrets,[target],aimTurret),null);
 for(let k=0;k<3;k++)o.tick(.06);
 assert.equal(o.autoMachineGunShot(c.turrets,[target],aimTurret),null); // shared auto cadence
 for(let k=0;k<4;k++)o.tick(.06);
 assert.ok(o.autoMachineGunShot(c.turrets,[target],aimTurret));assert.equal(o.turrets[id].ammo,1);
 for(let k=0;k<7;k++)o.tick(.06);
 o.damage("optical",100);assert.equal(o.autoMachineGunShot(c.turrets,[target],aimTurret),null);assert.equal(o.turrets[id].ammo,1);
 o.modules.optical.integrity=100;o.manual(id,"mode","manual");assert.equal(o.autoMachineGunShot(c.turrets,[target],aimTurret),null);
});
test("pilot rapid selection consumes the same machinegun ammunition and uses its own hardpoint",()=>{
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",seated:true}),c=new SpaceCombat({deckOps:{turrets:{machinegun:{ammo:1},"machinegun-starboard":{ammo:0},"machinegun-port-aft":{ammo:0},"machinegun-starboard-aft":{ammo:0}}}});
 const mount=c.turrets.find(m=>m.id===id),target=c.targets[0];c.voyage=v;c.locked=[target.id];c.weapon="rapid";
 target.position=shipPointToEncounter([0,mount.y+.63,-50],v);target.distance=50;
 c.updateTurrets(.12,v);assert.ok(mount.aligned);
 const first=c.fire(true);assert.ok(first.ok,first.message);assert.equal(c.deckOps.turrets[id].ammo,0);
 assert.deepEqual(c.projectiles[0].muzzle,turretMuzzle(mount,mount.yaw,mount.pitch).origin);
 c.cooldown=0;assert.equal(c.fire(true).ok,false);assert.equal(c.projectiles.length,1);
});
test("touch hold repeats only while pressed; release, cancel, walk away, and loss of power stop the repeat",t=>{
 class Element{
  style={};children=[];selectors=new Map();hidden=false;open=false;textContent="";attrs={};
  append(...items){this.children.push(...items);}
  replaceChildren(){this.children=[];}
  querySelector(key){if(!this.selectors.has(key))this.selectors.set(key,new Element());return this.selectors.get(key);}
  setAttribute(k,v){this.attrs[k]=v;}
  getBoundingClientRect(){return {left:0,top:0,width:78,height:78};}
  setPointerCapture(id){this.capture=id;}
  hasPointerCapture(id){return this.capture===id;}
  releasePointerCapture(){this.capture=null;}
 }
 const host=new Element();globalThis.document={querySelector:()=>host,createElement:()=>new Element(),hidden:false};
 t.after(()=>{delete globalThis.document;});
 const {v,c,o,t:state}=stationed("landed",12);
 const ui=installDeckOperationsUI({getVoyage:()=>v,getCombat:()=>c,notify(){},onFire:id=>c.manualDeckShot(id,v,{height:()=>0})});
 const e={button:0,pointerId:7,detail:1,stopPropagation(){},preventDefault(){}};
 const direct=host.children[1];ui.update();
 const buttons=()=>direct.children[1].children;
 buttons()[0].onclick(e);
 let fire=buttons()[1];assert.equal(fire.textContent,"連射");
 fire.onpointerdown(e);assert.equal(c.turretFlights.sequence,1);assert.equal(fire.disabled,false);
 const tick=()=>{for(let k=0;k<3;k++)o.tickMechanisms(.06);ui.update();};
 tick();tick();assert.equal(c.turretFlights.sequence,3);
 fire.onpointerup(e);fire.onclick(e);tick();assert.equal(c.turretFlights.sequence,3);
 fire.onpointerdown(e);assert.equal(c.turretFlights.sequence,4);fire.onpointercancel(e);tick();assert.equal(c.turretFlights.sequence,4);
 fire.onpointerdown(e);assert.equal(c.turretFlights.sequence,5);v.interior.z=12;tick();assert.equal(direct.hidden,true);assert.equal(c.turretFlights.sequence,5);
 v.interior.z=2.15;ui.update();fire=buttons()[1];fire.onpointerdown(e);assert.equal(c.turretFlights.sequence,6);
 v.powerOn=false;tick();v.powerOn=true;tick();assert.equal(c.turretFlights.sequence,6);assert.equal(state.ammo+(state.chamber==="loaded"?1:0),6);
 o.manual(id,"burst",true);ui.update();assert.equal(fire.textContent,"短連射");
 fire.onpointerdown(e);fire.onpointerup(e);fire.onclick(e);tick();tick();tick();
 assert.equal(c.turretFlights.sequence,9);
 fire.onpointerdown(e);fire.onpointercancel(e);tick();tick();
 assert.equal(c.turretFlights.sequence,10);
});
test("short burst setting is persisted independently per gun",()=>{
 const {c,o}=stationed();assert.ok(o.manual(id,"burst",true).ok);
 assert.equal(o.turrets[id].burst,true);assert.equal(o.turrets["machinegun-starboard"].burst,false);
 assert.equal(new SpaceCombat(c.systemSnapshot()).deckOps.turrets[id].burst,true);
});
