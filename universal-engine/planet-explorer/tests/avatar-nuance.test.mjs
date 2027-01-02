import test from "node:test";
import assert from "node:assert/strict";
import {advanceExpression} from "../avatar-expression.mjs";
import {advanceEyeContact,smoothEyeShifts} from "../avatar-eye-contact.mjs";
import {actingSpec,attention,gestureFixation} from "../avatar-acting.mjs";

const face=(state,model,expression,extra={})=>
 advanceExpression(state,{fit:{model},expression,...extra},1/60,.2,{smile:.12});

test("the leading smile corner varies by actor and relaxes after the smile",()=>{
 const a={},b={};
 face(a,"type34","neutral");
 face(b,"type35","neutral");
 const early=face(a,"type34","grin");
 const other=face(b,"type35","grin");
 assert.ok(early.nuance[1]<-.18&&early.nuance[1]>-.8);
 assert.equal(other.nuance[1],-early.nuance[1]);
 for(let i=0;i<80;i++)face(a,"type34","grin");
 assert.ok(a.trailingCorner>1.4&&b.trailingCorner<.2);
 const release=face(a,"type34","neutral");
 for(let i=0;i<80;i++)face(a,"type34","neutral");
 const rest=face(a,"type34","neutral");
 assert.ok(release.nuance[2]>rest.nuance[2]+.5);
 assert.ok(Math.abs(rest.nuance[1])<.1);
});

test("speech takes over the mouth and sleeping faces have no lateral offsets",()=>{
 const a={};
 face(a,"type36","bellyLaugh");
 for(const extra of [{talking:true},{viseme:"o"}]){
  const x=face(a,"type36","bellyLaugh",extra);
  assert.equal(Math.abs(x.nuance[1]),0);
  assert.equal(x.jaw,0);
  assert.equal(x.round,0);
  assert.ok(x.nuance[2]>.1);
 }
 const asleep=face(a,"type36","grin",{motion:"sleep"});
 for(const i of [0,1,3])assert.equal(Math.abs(asleep.nuance[i]),0);
});

test("eyes acquire a direct look before the head and settle when released",()=>{
 for(const fps of [30,60,90]){
  const s={};
  function step(direct){
   const amount=advanceEyeContact(s,"crew",1/fps,{direct});
   return smoothEyeShifts(s,[amount,0,amount,0],1/fps)[0];
  }
  for(let i=0;i<fps/6;i++)step(1);
  assert.ok(s.shifts[0]>s.headContact&&s.headContact>0);
  for(let i=0;i<fps;i++)step(1);
  assert.ok(s.headContact>.99);
  for(let i=0;i<fps*2;i++)step(0);
  assert.ok(s.shifts[0]<.001&&s.headContact<.001);
 }
});

test("a downward glance precedes a sip or bow and returns within the clip",()=>{
 for(const motion of ["drink","eat","sadness","formalBow","nod"]){
  const at=time=>gestureFixation({motion,time});
  assert.equal(attention({motion,time:.45}),0);
  assert.ok(at(.45)[1]<-.035);
  for(const time of [0,actingSpec(motion).seconds])assert.ok(at(time).every(v=>v===0));
  for(let i=0;i<200;i++)assert.ok(at(i/50).every(v=>Math.abs(v)<.10));
 }
 assert.equal(gestureFixation({motion:"cameraLook",time:.5}),null);
 assert.equal(gestureFixation({motion:"eat"}),null);
});
