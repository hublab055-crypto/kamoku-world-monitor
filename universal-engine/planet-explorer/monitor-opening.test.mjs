import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "./ship-journey.mjs";
import {cabinPath} from "./monitor-tutorial.mjs";
import {deckTransition} from "./ship-hangar-layout.mjs";
import {entryPose,glidePose,entryRate,emergencyPitch,skidMotion,flightNoise,approachCenter,cabinLight,glideLine,glideStep,glideNorth,newOpening,advanceOpening,dialogue,aperture,planetDistance,placeBedside,openingSystems} from "./monitor-opening.mjs";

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
 assert.equal(v.powerPlant.available,false);assert.equal(aperture(o),1);
 advanceOpening(o,2);o=JSON.parse(JSON.stringify(o));advanceOpening(o,4.99);assert.equal(o.phase,"decision");
 o.order=order;advanceOpening(o,0,"recovery");
 for(const text of ["予備エネルギー","軌道","大気圏","総員"]){
  advanceOpening(o,2);openingSystems(v,o);assert.ok(dialogue(o)[2].startsWith(text));assert.ok(v.powerPlant.available);
 }
 assert.equal(v.status,"entry");assert.equal(v.pitchDeg,-6);
 for(let k=0;k<2000&&v.status!=="landed";k++){
  if(v.status==="atmosphere")glideStep(v,o,.05);
  v.tick(.05);
 }
 assert.equal(v.status,"landed");assert.equal(v.powerPlant.failed,true);
});

test("clear limb, two light dips and continuous view through power failure",()=>{
 const at=time=>({phase:"approach",time});
 assert.ok(approachCenter(at(32))[0]<-600);
 assert.deepEqual([32,32.2,32.45,32.65,32.9,33].map(t=>cabinLight(at(t))>.5),[true,false,true,false,true,false]);
 assert.equal(aperture({phase:"decision"}),1);
 assert.deepEqual(approachCenter({phase:"decision"}),approachCenter({phase:"recovery",time:0}));
 assert.equal(approachCenter({phase:"recovery",time:6})[0],0);
});
test("glide dialogue, save and approach to the original pad",()=>{
 const v=new ShipJourney({originId:"terra",status:"atmosphere",seated:true,airAltitude:700});
 let l={},north=glideNorth(0);
 const speakers=[];
 for(let k=0;k<240;k++){
  glideStep(v,l,.05);
  const speaker=glideLine(l.glideTime)[1];
  if(speakers.at(-1)!==speaker)speakers.push(speaker);
  assert.ok(v.airNorth>north);north=v.airNorth;
  if(k===100)l=JSON.parse(JSON.stringify(l));
  v.tick(.05);
 }
 assert.deepEqual(speakers,["操縦士","機関士","操縦士","機関士","副官"]);
 assert.equal(v.status,"atmosphere");assert.equal(v.gearDown,false);assert.equal(v.airAltitude,0);
 assert.equal(v.airNorth,-112);assert.equal(v.airSpeed,48);
 let prev=v.airSpeed;
 for(let j=0;j<141&&v.status==="atmosphere";j++){
  glideStep(v,l,.05);v.tick(.05);assert.ok(v.airSpeed<=prev);prev=v.airSpeed;
 }
 assert.equal(v.status,"touchdown");assert.equal(v.airNorth,0);assert.equal(v.airSpeed,0);
});

test("effects bus crossfades rumble to wind and stops on landing",()=>{
 const gains=[],filters=[];
 const param=()=>({setTargetAtTime(x){this.value=x;}});
 const node={connect(){},disconnect(){}};
 const ctx={state:"running",currentTime:0,sampleRate:8000,
  createGain(){const gain=param();gains.push(gain);return {...node,gain};},
  createBiquadFilter(){const frequency=param();filters.push(frequency);return {...node,frequency,Q:param()};},
  createBuffer(_,size){return {getChannelData:()=>new Float32Array(size)};},
  createBufferSource(){return source;}};
 const source={...node,context:ctx,start(){this.started=true;},stop(){this.stopped=true;}};
 const update=flightNoise();
 update(ctx,{status:"entry",stageProgress:.8},.7);
 assert.ok(source.started&&gains[1].value>0);assert.equal(gains[2].value,0);
 update(ctx,{status:"entry",stageProgress:.93,airSpeed:280},.7);
 assert.ok(gains[1].value>0&&gains[2].value>0);
 update(ctx,{status:"atmosphere",airSpeed:90},.7);
 assert.equal(gains[1].value,0);assert.ok(gains[2].value>0);
 const high=filters[1].value;
 update(ctx,{status:"atmosphere",airSpeed:20},.7);
 assert.ok(filters[1].value<high);
 update(ctx,{status:"atmosphere",skidTime:0,airSpeed:48},.7);assert.ok(gains[3].value>0);assert.equal(gains[2].value,0);
 update(ctx,{status:"touchdown"},.7);assert.ok(source.stopped);assert.equal(gains[0].value,0);
});

test("entry steepens gradually, then flares; vibration decays as the hull stops",()=>{
 assert.deepEqual([0,.275,.55,1].map(emergencyPitch),[-6,-38.5,-71,-17]);
 assert.ok(skidMotion(0).shake>skidMotion(1).shake);
 assert.ok(skidMotion(7).shake<.001);
});

test("keep the planet to port and turn left until lined up for the skid",()=>{
 for(let i=0;i<=430;i++){
  const o=i<=370?{phase:"approach",time:i/10}:{phase:"recovery",time:(i-370)/10};
  const [x,y,z]=approachCenter(o);
  assert.ok(x<=0&&y<0&&z<0);
 }
 let previous=entryPose(0);
 for(let i=1;i<=2200;i++){
  const next=i<=1000?entryPose(i/1000):glidePose((i-1000)/100);
  assert.ok(next.attitudeYawDeg<=previous.attitudeYawDeg&&next.attitudeYawDeg>=0);
  assert.ok(next.rollDeg>=0&&next.airNorth>previous.airNorth);
  assert.ok(next.airAltitude<previous.airAltitude&&next.airSpeed<previous.airSpeed);
  previous=next;
 }
 assert.equal(previous.attitudeYawDeg,0);
});
test("entry and glide match position, velocity, heading, bank and pitch rate at handoff",()=>{
 const end=entryPose(1),start=glidePose(0),dt=.0001;
 const before=entryPose(1-entryRate*dt),after=glidePose(dt);
 for(const key of Object.keys(end)){
  assert.ok(Math.abs(end[key]-start[key])<1e-8,key);
  if(key!=="airVerticalVelocity")assert.ok(Math.abs((end[key]-before[key])/dt-(after[key]-start[key])/dt)<.02,key);
 }
 const v=new ShipJourney({originId:"terra",seated:true,status:"entry",stageProgress:.999});
 v.monitorBelly=true;v.monitorIntro=true;v.tick(.05);
 assert.equal(v.status,"atmosphere");
 for(const key of Object.keys(end))assert.equal(v[key],end[key],key);
});

import {BridgeDecisions} from "./bridge-decisions.mjs";
test("unanswered blackout expires at five seconds and resumes without a captain order",()=>{
 const o={phase:"decision",time:0,order:null};
 for(let i=0;i<299;i++)advanceOpening(o,1/60);
 assert.equal(o.phase,"decision");
 advanceOpening(o,1/60);
 assert.equal(o.phase,"recovery");assert.equal(o.order,null);
 assert.match(dialogue(o)[2],/自動/);
 advanceOpening(o,2);assert.match(dialogue(o)[2],/予備エネルギー/);
 advanceOpening(o,8);assert.equal(o.phase,"complete");
});
test("navigation expires without changing course or accepting a late answer",()=>{
 const b=new BridgeDecisions({pending:{navigation:{remaining:null}},navigationOffered:true});
 const voyage={status:"orbit",seated:true,interior:{}};
 b.advance(4.99,{voyage});assert.equal(b.items.length,1);
 const restored=new BridgeDecisions(b.snapshot());
 restored.advance(.01,{voyage});restored.advance(1,{voyage});
 assert.equal(restored.items.length,0);
 assert.equal(restored.answer("navigation","manual",voyage).ok,false);
});
