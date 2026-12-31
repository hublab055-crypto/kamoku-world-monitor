import test from 'node:test';
import assert from 'node:assert/strict';
import {SecurityArmory,PORTABLE_GEAR} from '../surface-security.mjs';
import {GEAR_DESIGNS,GEAR_FINISHES,GEAR_ACCENTS,GEAR_OWNERS,gearAppearance,appearanceColors,appearanceLabel} from '../gear-appearance.mjs';
const rack={atRack:true};
test('seven fictional model families, compatible alternatives and distinct cosmetic profiles',()=>{
 assert.equal(new Set(Object.values(GEAR_DESIGNS).flat().map(m=>m.id)).size,7);
 assert.equal(GEAR_DESIGNS.smg.length,3);
 assert.ok(Object.keys(PORTABLE_GEAR).every(k=>appearanceLabel(k).startsWith('UE-')));
 for(const key of Object.keys(PORTABLE_GEAR))assert.ok(appearanceColors(key).body.every(v=>v>=0&&v<=1));
});
test('appearance is independent for player, crew and gear keys, persisted and normalized',()=>{
 const a=new SecurityArmory(),style={design:'ward',finish:'ceramic',accent:'violet'};
 assert.equal(a.customize('player','smg',style).ok,false);
 assert.equal(a.customize('player','aa',style,rack).ok,false);
 assert.equal(a.customize('invalid','smg',style,rack).ok,false);
 assert.equal(a.customize('player','smg',style,rack).ok,true);
 const b=new SecurityArmory(a.snapshot());
 assert.deepEqual(b.appearance('player','smg'),style);
 assert.deepEqual(b.appearance('security','smg'),gearAppearance('smg'));
 assert.deepEqual(b.appearance('player','aa'),gearAppearance('aa'));
 assert.deepEqual(new SecurityArmory({appearances:{player:{smg:{...style,finish:'invalid'}}}}).appearance('player','smg'),gearAppearance('smg'));
 for(const owner of GEAR_OWNERS.slice(1))assert.equal(b.customize(owner,'smg',{design:'bastion',finish:'navy',accent:'amber'},rack).ok,true);
 assert.equal(b.checkout('security'),true);
 assert.equal(b.customize('security','smg',style,rack).ok,false);
 assert.equal(b.putBack('security'),true);
 assert.equal(b.customize('security','smg',style,rack).ok,true);
});
test('customization never changes stock, equipment, charges or actual game balance',()=>{
 const a=new SecurityArmory();a.playerEquip('smg',rack);
 const before=a.snapshot(),balance=JSON.stringify(PORTABLE_GEAR);
 for(const finish of Object.keys(GEAR_FINISHES))for(const accent of Object.keys(GEAR_ACCENTS))
  assert.equal(a.customize('player','smg',{design:'bastion',finish,accent},rack).ok,true);
 const after=a.snapshot();
 assert.deepEqual(after.stock,before.stock);assert.deepEqual(after.player,before.player);assert.deepEqual(after.members,before.members);
 assert.equal(JSON.stringify(PORTABLE_GEAR),balance);
 assert.equal(a.playerReturn(rack).ok,true);a.playerEquip('smg',rack);
 assert.equal(a.appearance('player','smg').design,'bastion');
});
