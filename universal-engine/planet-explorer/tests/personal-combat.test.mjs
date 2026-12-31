import test from 'node:test';
import assert from 'node:assert/strict';
import {SecurityArmory,SurfaceEncounter,PORTABLE_GEAR} from '../surface-security.mjs';
import {PersonalShield} from '../personal-shield.mjs';
import {playerPortableTargets} from '../player-portable.mjs';
const rack={atRack:true},combat={combat:true};
test('two hands independently equip, fire, cool down, save and return finite stock',()=>{
 const a=new SecurityArmory();assert.ok(a.playerEquip('blade',rack).ok);assert.ok(a.playerEquip('pistol',{...rack,side:'left'}).ok);
 assert.ok(a.playerReady(true,combat));assert.ok(a.playerFireEmpty({...combat,side:'left'}).ok);assert.equal(a.left.ammo,11);
 assert.ok(a.playerFireEmpty(combat).ok);assert.equal(a.player.ammo,1);assert.equal(a.playerFireEmpty(combat).ok,false);
 const b=new SecurityArmory(a.snapshot());assert.equal(b.left.ammo,11);assert.equal(b.player.ready,false);
 assert.equal(b.playerEquip('smg',rack).ok,false);assert.ok(b.playerReturn({...rack,side:'left'}).ok);
 assert.equal(b.stock.pistol,PORTABLE_GEAR.pistol.stock-1);assert.ok(b.playerReturn(rack).ok);assert.equal(b.stock.blade,PORTABLE_GEAR.blade.stock);
});
test('shield collapse absorbs the triggering hit, next hit incapacitates; guard timing only reflects energy',()=>{
 const s=new PersonalShield();s.setGuard(true);assert.equal(s.hit(20,{energy:true,canGuard:true}),'reflect');
 s.tick(.21);assert.equal(s.hit(20,{energy:true,canGuard:true}),'block');assert.equal(s.charge,100);
 assert.equal(s.hit(100,{energy:false,canGuard:true}),'shield');assert.equal(s.charge,0);
 assert.equal(s.hit(1),'down');s.tick(30);assert.equal(s.charge,0);s.recover();assert.equal(s.charge,100);
 s.hit(20);s.tick(4);assert.equal(s.charge,80);s.tick(1.1);assert.ok(s.charge>80);
});
test('blade requires close range and refuses same-hand strike during guard',()=>{
 const a=new SecurityArmory();a.playerEquip('blade',rack);a.playerReady(true,combat);
 const t={id:'x',kind:'infantry',hp:36,faction:'hostile',x:4,z:0};
 assert.equal(playerPortableTargets([t],{x:0,z:0},'blade')[0].compatible,false);
 assert.equal(a.playerFire({...t,distance:4},{...combat,damage:()=>true}).ok,false);
 a.shield.setGuard(true);assert.equal(a.playerFire({...t,distance:2},{...combat,damage:()=>true}).ok,false);
 a.shield.setGuard(false);assert.equal(a.playerFire({...t,distance:2},{...combat,damage:()=>true}).ok,true);
});
test('personal wave shields, telegraphed enemy attack, defeat and save restoration; standard wave remains unchanged',()=>{
 const e=new SurfaceEncounter();assert.ok(e.startWaves('personal'));const u=e.units[0];assert.equal(u.shield.charge,100);
 let strikes=0;for(let i=0;i<30;i++)e.advance(.1,{personalTarget:{x:u.x,z:u.z},onPersonalAttack:()=>strikes++});assert.ok(strikes>0);
 e.damage(u,100);assert.equal(u.hp,36);assert.equal(u.shield.charge,0);
 const b=new SurfaceEncounter(e.snapshot());assert.equal(b.wave.mode,'personal');assert.equal(b.units[0].shield.charge,0);
 b.damage(b.units[0],1);assert.equal(b.units[0].hp,0);
 const old=new SurfaceEncounter();old.startWaves();assert.equal(old.units[0].shield,undefined);
});
