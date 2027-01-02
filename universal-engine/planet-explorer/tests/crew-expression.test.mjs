import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {advanceExpression,EXPRESSION_LABELS} from "../avatar-expression.mjs";
import {parseFrontierRig,poseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes,hasPortraitGrid} from "../avatar-portrait.mjs";

const step=(state,options={},dt=.05)=>advanceExpression(state,options,dt,1,{smile:.22});
test("each preview has a distinct pose, separate from the crew and save state",()=>{
 const poses=new Set();
 for(const expression of Object.keys(EXPRESSION_LABELS)){
  const p=step({},{expression});
  const control=[p.smile,p.lids,...p.muscles,p.jaw,p.round];
  assert.ok(control.every(Number.isFinite));
  poses.add(JSON.stringify(control));
 }
 assert.equal(poses.size,Object.keys(EXPRESSION_LABELS).length);
 assert.equal(step({},{gesture:{motion:"salute"}}).mood,"proud");
 assert.equal(step({},{gesture:{motion:"crew_hologram"}}).mood,"focus");
 assert.equal(step({},{motion:"sleep"}).lids,1);
 assert.equal(step({},{motion:"wave"}).mood,"smile");
 assert.equal(step({},{gesture:{motion:"thumbsUp"}}).mood,"laugh");
 assert.equal(step({},{listening:true}).mood,"listen");
});

test("a single startle settles to concern, speech releases the jaw and rounding",()=>{
 const s={};step(s);
 const a=step(s,{alert:true});
 assert.equal(a.mood,"surprise");
 assert.ok(a.jaw>0&&a.jaw<step({},{expression:"surprise"}).jaw);
 for(let i=0;i<20;i++)step(s,{alert:true});
 assert.equal(step(s,{alert:true}).mood,"concern");
 assert.equal(step({},{alert:true}).mood,"concern");
 for(const o of [{viseme:[0,0,0,0]},{talking:true}]){
  const v=step(s,{...o,expression:"laugh"});
  assert.equal(v.jaw,0);assert.equal(v.round,0);
  assert.ok(v.muscles[2]>0);
 }
});
test("pose transitions are frame-rate independent and local to the actor",()=>{
 const perform=fps=>{
  const state={};step(state);let p;
  for(let i=0;i<fps/4;i++)p=step(state,{expression:"laugh"},1/fps);
  return p;
 };
 const a=perform(24),b=perform(60);
 assert.ok(a.smile>.22&&a.smile<.84);
 assert.ok(Math.abs(a.smile-b.smile)<1e-6);
 assert.equal(step({}).smile,.22);
});

const rigFor=name=>parseFrontierRig(gunzipSync(readFileSync(
 new URL("../../original-assets/avatar-v10/"+name+".glb.gz",import.meta.url))));
test("saluting at a console keeps hips and feet planted, right fingertips by the temple on all rigs",()=>{
 for(const name of ["lyra","mina","sera","noah","elio","ren"]){
  const rig=rigFor(name),joint=n=>rig.jointsByName.get(n);
  for(const seated of [false,true])for(const yaw of [-.45,0,.45]){
   const at=gesture=>poseFrontierRig(rig,seated?"Seated":"idle",1.15,"faceIdle",1.15,
    {gesture,shipSeatPose:seated,humanMotion:true,lookAt:{yaw,pitch:.08}}).world;
   const w=at({motion:"salute",time:1.15,consoleTime:seated?2:undefined});
   const h=w[joint("Head")],eye=w[joint("Eye_R")],tip=w[joint("Index3_R")];
   const offsets=[0,4,8].map(k=>[0,1,2].reduce((sum,d)=>sum+h[k+d]*(tip[d+12]-eye[d+12]),0));
   assert.ok(offsets[0]<-.02&&offsets[0]>-.056&&offsets[1]>.018&&offsets[1]<.05,name+" "+offsets);
   if(seated){
    const prior=at({motion:"crew_hologram",time:2});
    const left=w[joint("Hand_L")],hips=w[joint("Hips")];
    assert.ok(Math.abs(left[13]-hips[13])<.15,"left hand rests by lap");
    for(const time of [0,2.2]){
     const consolePose=at({motion:"salute",time,consoleTime:2});
     for(const name of ["Hand_R","Hand_L"])for(let j=12;j<15;j++)
      assert.ok(Math.abs(consolePose[joint(name)][j]-prior[joint(name)][j])<.003);
    }
    for(const bone of ["Hips","LowerLeg_R","LowerLeg_L","Foot_R","Foot_L"]){
     assert.ok(w[joint(bone)],bone);
     assert.deepEqual(w[joint(bone)],prior[joint(bone)],bone);
    }
   }
  }
 }
});
test("both edges of the skin opening follow mouth corners and speech",()=>{
 const rig=rigFor("lyra"),layers=portraitMeshes(rig);
 const face=layers.get(rig.primitives.find(hasPortraitGrid)),head=[...layers.values()].find(m=>m.jaw);
 for(const top of [false,true])for(let i=-5;i<=5;i++){
  const h=(top?1280:1200)+(i+80)%80,c=Math.round(17+i*3.4),lip=(top?3010:2100)+c;
  const u=Math.max(0,(Math.abs(c-17)/17-.12)/.88);
  assert.ok(Math.abs(head.arrays.uv[h*2+1]-u*u*(3-2*u))<1e-6);
  assert.ok(Math.abs(head.arrays.uv[h*2]-face.arrays.uv[lip*2])<1e-6);
 }
});
