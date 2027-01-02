import test from "node:test";
import assert from "node:assert/strict";
import {advanceExpression} from "../avatar-expression.mjs";
import {actorPhase} from "../avatar-human-motion.mjs";
import {advanceEyeContact,eyeContactPulse,smoothEyeShifts} from "../avatar-eye-contact.mjs";

function sample(id,fps,seconds,options=()=>({})){
 const state={},frames=[],phase=actorPhase(id);
 for(let i=1;i<=seconds*fps;i++){
  const t=i/fps;
  const face=advanceExpression(state,options(t),1/fps,phase+t,{smile:.19});
  assert.ok(face.blink>=0&&face.blink<=1);
  frames.push(face);
 }
 return frames;
}
function closures(frames,fps){
 return frames.flatMap(({blink},i)=>blink===1&&frames[i-1]?.blink!==1?[(i+1)/fps]:[]);
}

test("full blinks vary by actor and interval, with comparable timing on mobile and VR",()=>{
 const reference=closures(sample("editor",90,24),90);
 assert.ok(reference.length>=5);
 assert.notEqual(reference[0],closures(sample("navigator",90,6),90)[0]);
 assert.ok(new Set(reference.slice(1).map((t,i)=>(t-reference[i]).toFixed(1))).size>=3);
 for(const fps of [20,30,60]){
  const times=closures(sample("editor",fps,24),fps);
  assert.equal(times.length,reference.length);
  times.forEach((t,i)=>assert.ok(Math.abs(t-reference[i])<=1/fps));
 }
});

test("a pause after a sentence can trigger a blink but a short syllable cannot",()=>{
 const sentence=sample("navigator",60,2,t=>({talking:t<1.2}));
 const syllable=sample("navigator",60,2,t=>({talking:t<.28}));
 const times=closures(sentence,60);
 assert.equal(times.length,1);
 assert.ok(times[0]>1.3&&times[0]<1.6);
 assert.deepEqual(closures(syllable,60),[]);
 for(const face of sentence.slice(0,70)){
  assert.equal(face.jaw,0);
  assert.equal(face.round,0);
 }
});

test("an approaching blink waits through a startle and sleeping lids remain shut",()=>{
 const reaction=sample("editor",60,3,t=>({alert:t>=1.85}));
 assert.equal(reaction[119].mood,"surprise");
 assert.equal(reaction[119].blink,0);
 assert.ok(closures(reaction,60)[0]>2.2);
 for(const f of sample("crew",30,6,()=>({motion:"sleep"})))assert.equal(f.lids,1);
});

test("speech subtly refocuses both eyes without changing explicit lens targets",()=>{
 const gaze={},target=[.09,.03,.08,.03],offsets=[];
 const step=context=>{
  advanceEyeContact(gaze,"pilot",1/60,context);
  return smoothEyeShifts(gaze,target,1/60);
 };
 for(let i=0;i<180;i++){
  const eyes=step({talking:true,affinity:1});
  if(i>40){
   offsets.push(eyes[0]-target[0]);
   assert.ok(Math.abs(eyes[0]-target[0])<.012);
   assert.ok(Math.abs(eyes[0]-eyes[2]-.01)<.00001);
   assert.equal(eyes[1],eyes[3]);
  }
 }
 assert.ok(Math.max(...offsets)-Math.min(...offsets)>.005);
 const peripheral={fixX:.011,fixY:-.014};
 for(let i=0;i<60;i++)smoothEyeShifts(peripheral,[.18,-.196,.17,-.199],1/60);
 const [x,y,u,v]=peripheral.shifts;
 assert.ok(x<=.18&&v>=-.20);
 assert.ok(Math.abs(x-u-.01)<1e-6&&Math.abs(y-v-.003)<1e-6);
 let direct;
 for(let i=0;i<60;i++)direct=step({talking:true,direct:1});
 direct.forEach((v,i)=>assert.ok(Math.abs(v-target[i])<1e-6));
 for(let i=0;i<360;i++){
  const t=i/10;
  assert.equal(eyeContactPulse("pilot",t,{avoid:true}),0);
  assert.ok(eyeContactPulse("pilot",t,{affinity:1})>=eyeContactPulse("pilot",t,{affinity:0}));
 }
});
