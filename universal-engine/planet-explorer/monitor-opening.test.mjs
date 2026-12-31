import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "./ship-journey.mjs";
import {cabinPath} from "./monitor-tutorial.mjs";
import {deckTransition} from "./ship-hangar-layout.mjs";
import {newOpening,advanceOpening,dialogue,aperture,planetDistance,placeBedside,openingSystems} from "./monitor-opening.mjs";

test("wake, rise and helm wait for player input",()=>{
 const o=newOpening();
 for(const line of ["・・・ちょう","船長","もうすぐスイングバイです。"]){
  assert.equal(dialogue(o)[2],line);assert.equal(aperture(o),0);advanceOpening(o,3);
 }
 advanceOpening(o,100);assert.equal(o.phase,"stand");assert.equal(aperture(o),1);
 advanceOpening(o,0,"rise");advanceOpening(o,1.3);advanceOpening(o,200);assert.equal(o.phase,"walk");
 const i=new ShipJourney({originId:"terra",status:"orbit"}).interior;
 placeBedside(i);
 for(const p of [i,i.crew.find(c=>c.id==="navigator")]){
  assert.ok(i.canOccupy(p.x,p.z,{deck:"upper"}));
  assert.ok(cabinPath({x:p.x,z:p.z,deck:"upper",canOccupy:i.canOccupy.bind(i)},q=>Math.hypot(q.x,q.z+9.7)<1.55,deckTransition)?.length);
 }
});
for(const order of [0,1])test("approach, saved blackout and landing, order "+order,()=>{
 const v=new ShipJourney({originId:"terra",status:"orbit",seated:true,hatchOpen:false});
 v.monitorIntro=true;
 let o={phase:"walk",time:0};
 advanceOpening(o,0,"approach");
 let d=Infinity;
 for(const [dt,text] of [[0,"あれが"],[10,"亜光速"],[10,"重力圏"],[10,"スイングバイ"],[1,"9"],[1,"8"],[1,"なんだ"],[1,"エネルギー"],[1,"スラスター"]]){
  advanceOpening(o,dt);openingSystems(v,o);assert.ok(dialogue(o)[2].startsWith(text));assert.ok(planetDistance(o)<d);d=planetDistance(o);
 }
 assert.equal(v.powerPlant.available,false);assert.equal(aperture(o),0);
 advanceOpening(o,2);o=JSON.parse(JSON.stringify(o));advanceOpening(o,300);assert.equal(o.phase,"decision");
 o.order=order;advanceOpening(o,0,"recovery");
 for(const text of ["予備エネルギー","軌道","大気圏","総員"]){
  advanceOpening(o,2);openingSystems(v,o);assert.ok(dialogue(o)[2].startsWith(text));assert.ok(v.powerPlant.available);
 }
 assert.equal(v.status,"entry");assert.equal(v.pitchDeg,-78);
 for(let k=0;k<2000&&v.status!=="landed";k++){
  if(v.status==="atmosphere"){v.gearMode="down";assert.ok(v.beginVTOL().ok);}
  v.tick(.05);
 }
 assert.equal(v.status,"landed");assert.equal(v.powerPlant.failed,true);
});
