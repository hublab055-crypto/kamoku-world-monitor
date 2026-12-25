import test from 'node:test';
import assert from 'node:assert/strict';
import {armoryDisplayHits,pickArmoryDisplay} from '../armory-display.mjs';
import {ARMORY_POSITION,ARMORY_SLOTS} from '../ship-armory-layout.mjs';
import {SecurityArmory,PORTABLE_GEAR} from '../surface-security.mjs';
import {playerPortableZone} from '../player-portable.mjs';
const height=3.2,rect={left:20,top:30,width:400,height:300},person={...ARMORY_POSITION,deck:'upper'};
const project=([x,y,z])=>{const u=(x+10)/6,v=(6-y)/3;return {u,v,onScreen:u>=0&&u<=1&&v>=0&&v<=1,depth:z};};
const tap=p=>[rect.left+p.u*rect.width,rect.top+p.v*rect.height];
test('both visual display levels pick the exact existing in-game item on a touch-size viewport',()=>{
 const hits=armoryDisplayHits(project,person,height);
 assert.equal(hits.length,ARMORY_SLOTS.length*2);
 for(const p of hits)assert.equal(pickArmoryDisplay(hits,rect,...tap(p)),p.key);
 assert.equal(pickArmoryDisplay(hits,rect,rect.left-1,rect.top+100),null);
 assert.equal(pickArmoryDisplay(hits,rect,rect.left+200,rect.top+2),null);
});
test('display selection is limited to the walkable armory aisle and actual visible projections',()=>{
 for(const bad of [{...person,deck:'roof'},{...person,x:0},{...person,seated:true},{...person,buggyMounted:true}])assert.deepEqual(armoryDisplayHits(project,bad,height),[]);
 assert.deepEqual(armoryDisplayHits(p=>({...project(p),onScreen:false}),person,height),[]);
 assert.equal(pickArmoryDisplay([],rect,100,150),null);
 assert.equal(pickArmoryDisplay([{key:'unlisted',u:.5,v:.5,minU:0,maxU:1,minV:0,maxV:1}],rect,220,180),null);
});
test('a chosen display key uses the existing armory checkout and return with no stock duplication',()=>{
 const a=new SecurityArmory(),hits=armoryDisplayHits(project,person,height);
 const pick=k=>pickArmoryDisplay(hits,rect,...tap(hits.find(p=>p.key===k)));
 const atRack=playerPortableZone({shipActive:true,interior:person})==='rack';
 assert.equal(a.playerEquip(pick('smg'),{atRack}).ok,true);
 assert.equal(a.player.equipped,'smg');
 assert.equal(a.stock.smg+a.player.ammo+a.player.reserve,PORTABLE_GEAR.smg.stock);
 assert.equal(a.playerEquip(pick('drone'),{atRack}).ok,true);
 assert.equal(a.player.equipped,'drone');
 assert.equal(a.stock.smg,PORTABLE_GEAR.smg.stock);
 assert.equal(a.playerReturn({atRack}).ok,true);
 assert.equal(a.stock.drone,PORTABLE_GEAR.drone.stock);
});
