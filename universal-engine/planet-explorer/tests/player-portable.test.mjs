import test from 'node:test';
import assert from 'node:assert/strict';
import {SecurityArmory,SurfaceEncounter,PORTABLE_GEAR} from '../surface-security.mjs';
import {SurfaceStarship} from '../surface-starship.mjs';
import {playerPortableZone,playerPortableTargets,PLAYER_ARMORY_POSITION} from '../player-portable.mjs';
const rack={atRack:true},combat={combat:true};
const total=(a,key)=>a.stock[key]+Object.values(a.members).filter(m=>m.equipped===key).reduce((n,m)=>n+m.ammo,0)+(a.player.equipped===key?a.player.ammo+a.player.reserve:0);
test('player and security crew draw from the same finite stock, swap and return without cloning',()=>{
 const a=new SecurityArmory();assert.equal(a.playerEquip('smg').ok,false);assert.equal(a.checkout('security'),true);
 assert.equal(a.playerEquip('smg',rack).ok,true);assert.equal(a.player.ammo,12);assert.equal(a.player.reserve,24);assert.equal(total(a,'smg'),PORTABLE_GEAR.smg.stock);
 const snapshot=a.snapshot();assert.equal(a.playerEquip('aa').ok,false);assert.deepEqual(a.snapshot(),snapshot);
 assert.equal(a.playerEquip('aa',rack).ok,true);assert.equal(total(a,'smg'),120);assert.equal(total(a,'aa'),18);
 assert.equal(a.playerReturn().ok,false);assert.equal(a.playerReturn(rack).ok,true);assert.equal(a.playerReturn(rack).ok,false);assert.equal(total(a,'aa'),18);
});
test('out-of-stock choice retains old equipped item, all five choices support acquisition and return',()=>{
 const a=new SecurityArmory({stock:{aa:0}});assert.equal(a.playerEquip('smg',rack).ok,true);const snapshot=a.snapshot();
 assert.equal(a.playerEquip('aa',rack).ok,false);assert.deepEqual(a.snapshot(),snapshot);
 const b=new SecurityArmory();for(const key of Object.keys(PORTABLE_GEAR)){assert.equal(b.playerEquip(key,rack).ok,true);assert.equal(b.player.equipped,key);assert.equal(b.playerReturn(rack).ok,true);assert.equal(b.stock[key],PORTABLE_GEAR[key].stock);}
});
test('player fires only while ready, in combat, with compatible confirmed live contact; reload spends carried reserve',()=>{
 const a=new SecurityArmory(),e=new SurfaceEncounter();e.start();a.playerEquip('smg',rack);const u=e.units[0],drone=e.units[1];
 const fire=(t,ctx=combat)=>a.playerFire(t,{...ctx,damage:(target,p)=>e.damage(target,p)});
 assert.equal(fire(u).ok,false);assert.equal(a.playerReady(true).valueOf(),false);assert.equal(a.playerReady(true,combat),true);
 assert.equal(fire(u).ok,false);u.faction='hostile';drone.faction='hostile';assert.equal(fire(drone).ok,false);assert.equal(fire(u,{}).ok,false);
 assert.equal(a.playerFire(u,{...combat,damage:()=>false}).ok,false);assert.equal(a.player.ammo,12);
 assert.equal(fire(u).ok,true);assert.equal(u.hp,28);assert.equal(a.player.ammo,11);assert.equal(fire(u).ok,false);assert.equal(a.playerReload(combat).ok,false);
 for(let i=0;i<30;i++)a.playerTick(.1,combat);
 assert.equal(a.playerReload(combat).ok,true);assert.equal(a.player.ammo,12);assert.equal(a.player.reserve,23);assert.equal(total(a,'smg'),119);
 a.playerTick(.1,{combat:false});assert.equal(a.player.ready,false);assert.equal(fire(u).ok,false);
});
test('player weapon persists on surface save/restore, re-landing and takeoff; readiness is not restored',()=>{
 const s=new SurfaceStarship();s.place('terra',1,2);s.securityArmory.playerEquip('drone',rack);s.securityArmory.playerReady(true,combat);
 const old=s.securityArmory.snapshot();const r=SurfaceStarship.fromSnapshot(s.snapshot());assert.deepEqual(r.securityArmory.snapshot(),old);assert.equal(r.securityArmory.player.ready,false);
 r.takeOff();r.place('terra',3,4);assert.deepEqual(r.securityArmory.snapshot(),old);
 const legacy=new SurfaceStarship({});assert.equal(legacy.securityArmory.player.equipped,null);
});
test('rack proximity and valid scene mode gate player combat: no firing from cabins, vehicles or guests',()=>{
 const rackPosition={...PLAYER_ARMORY_POSITION,deck:'upper'};assert.equal(playerPortableZone({shipActive:true,interior:rackPosition}),'rack');
 assert.equal(playerPortableZone({shipActive:true,interior:{...rackPosition,x:0}}),'none');
 const i={deck:'roof',suitOn:true,x:0,z:0};assert.equal(playerPortableZone({shipActive:true,grounded:true,interior:i}),'combat');
 for(const patch of [{grounded:false},{guest:true},{blocked:true},{interior:{...i,suitOn:false}},{interior:{...i,buggyMounted:true}},{interior:{...i,deck:'roof-ramp'}}])assert.equal(playerPortableZone({shipActive:true,grounded:true,interior:i,...patch}),'none');
 assert.equal(playerPortableZone({groundAllowed:true}),'combat');assert.equal(playerPortableZone({groundAllowed:true,blocked:true}),'none');
});
test('selectable contacts are true hostiles in the game scene; compatibility and current values retained',()=>{
 const base={hp:10,x:5,z:5,kind:'infantry',faction:'hostile'};
 const data=[{...base,id:'a'},{...base,id:'b',faction:'unknown'},{...base,id:'c',faction:'friendly'},{...base,id:'d',hp:0},{...base,id:'e',x:500},{...base,id:'f',kind:'aircraft'}];
 const list=playerPortableTargets(data,{x:0,z:0},'sniper');assert.deepEqual(list.map(t=>[t.id,t.compatible]),[['a',true],['f',false]]);
 assert.deepEqual(playerPortableTargets(data,null,'sniper'),[]);assert.deepEqual(playerPortableTargets(data,{x:0,z:0},'invalid'),[]);
});
