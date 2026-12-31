import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceMusic,assessThreat,loopBuffer} from './adaptive-audio.mjs';
const start=()=>({hold:0,intensity:0,master:0});
const step=(s,sec,opts)=>{for(let i=0;i<sec*10;i++)s=advanceMusic(s,.1,opts);return s;};
test('combat rises over time and stays bounded',()=>{
 const calm=step(start(),5,{}), first=step(calm,1,{threat:.9}), later=step(first,9,{threat:.9});
 assert.ok(first.combat>calm.combat&&later.combat>first.combat&&later.calm<first.calm);
 assert.ok(later.combat<=1);
});
test('brief absence retains music then restores exploration',()=>{
 const s=step(start(),10,{threat:1}), held=step(s,3,{}), ended=step(held,25,{});
 assert.ok(held.combat>.35&&ended.combat<.01&&ended.calm>.3);
});
test('duck, pause and volume zero fade audio without abrupt jumps',()=>{
 const s=step(start(),10,{threat:1}), duck=step(s,1,{threat:1,duck:true}), paused=step(s,5,{active:false}), muted=step(s,5,{volume:0});
 assert.ok(duck.combat<s.combat*.35&&paused.master<.001&&muted.master<.001);
});
test('threat distinguishes warning, action, and peace',()=>{
 assert.equal(assessThreat(),0);
 assert.ok(assessThreat({radar:[1]})<assessThreat({groundEnemies:[1]}));
 assert.ok(assessThreat({shots:true})>assessThreat({groundEnemies:[1]}));
});
test('loop crossfade end meets opening sample',()=>{
 const fake=(n,length,rate)=>{const data=Array.from({length:n},()=>new Float32Array(length));return {length,sampleRate:rate,numberOfChannels:n,getChannelData:i=>data[i]};};
 const ctx={createBuffer:fake},b=fake(1,100,20);b.getChannelData(0).set(Array.from({length:100},(_,i)=>i));
 const out=loopBuffer(ctx,b),d=out.getChannelData(0);assert.equal(out.length,91);assert.ok(Math.abs(d.at(-1)-d[0])<=1);
});
