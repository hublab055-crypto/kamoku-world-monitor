import test from "node:test";
import assert from "node:assert/strict";
import {GroundDefenseRadar} from "../ground-defense-radar.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {SpaceCombat} from "../space-combat.mjs";
import {SHIP_CREW} from "../ship-interior.mjs";
import {MACHINEGUN_IDS} from "../ship-deck-operations.mjs";
import {aimTurret} from "../ship-turrets.mjs";
test("rotating ground radar discovers an actual contact on sweep, alerts once, and clears after failure/removal",()=>{
 const r=new GroundDefenseRadar(),contact={id:"contact",faction:"unknown",hp:20,relative:[0,0,30]};
 assert.deepEqual(r.advance(.1,[contact]),[]);assert.equal(r.active,false);
 let found=0;for(let k=0;k<130;k++)found+=r.advance(.1,[contact]).length;
 assert.equal(found,1);assert.equal(r.active,true);assert.match(r.alert,/未識別/);
 assert.equal(r.contacts[0].id,"contact");r.advance(.1,[]);assert.equal(r.active,false);
 for(let k=0;k<60;k++)r.advance(.1,[contact]);assert.equal(r.active,true);
 const a=r.angle;r.advance(.1,[contact],false);assert.equal(r.active,false);assert.equal(r.angle,a);assert.equal(r.contacts.length,0);
});
test("four actual crew traverse the interlocked roof chamber, occupy distinct guns and return",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",seated:true}),c=new SpaceCombat(),s=v.interior.security;
 const step=()=>{v.tickAirlock(.08);s.advance(.08,v,c,SHIP_CREW,{alert:true});assert.equal(v.roofHatchOpen&&v.roofAirlock.inner,false);};
 const until=fn=>{for(let k=0;k<2500&&!fn();k++)step();assert.ok(fn(),s.status+" "+s.phase);};
 until(()=>s.occupied(v,c.turrets).size===4);
 assert.deepEqual([...s.occupied(v,c.turrets)].sort(),[...MACHINEGUN_IDS].sort());
 assert.ok(s.outside(v.interior));assert.equal(v.interior.crew.filter(m=>m.deck==="roof"&&m.suitOn).length,4);
 s.request("recall");until(()=>!s.outside(v.interior)&&!s.activeId);
 assert.equal(v.interior.crew.filter(m=>m.id.startsWith("security")&&m.deck==="upper"&&!m.suitOn).length,4);
});
test("unknown and friendly contacts cannot trigger automatic machinegun fire",()=>{
 const c=new SpaceCombat(),target={id:"unknown",hp:100,local:[0,7,-40],faction:"unknown"};
 const ammo=c.machineGunRounds;
 assert.equal(c.deckOps.autoMachineGunShots(c.turrets,[target],aimTurret).length,0);
 assert.equal(c.deckOps.autoShot(c.turrets,[target],aimTurret),null);
 assert.equal(c.machineGunRounds,ammo);
 target.faction="hostile";
 const shots=c.deckOps.autoMachineGunShots(c.turrets,[target],aimTurret,new Set(["machinegun"]));
 assert.equal(shots.length,1);assert.equal(shots[0].mount.id,"machinegun");
});
