import test from "node:test";
import assert from "node:assert/strict";
import {animateHuman,actorPhase,humanBuild} from "./avatar-human-motion.mjs";
import {deformAvatarReviewFace} from "./avatar-review-face.mjs";
import {poseFrontierRig} from "./frontier-animated.mjs";
function sample(kind,t,opts={}){
 const names=["Hips","Chest","Head",...["L","R"].flatMap(s=>["UpperArm","LowerArm","Hand","Index1","Middle2","Ring3","Pinky1","Thumb","ThumbTip","PalmFlex","UpperLeg","LowerLeg"].map(n=>n+"_"+s))];
 const pose=names.map(name=>({name,rotation:[0,0,0,1],translation:[0,0,0],scale:[1,1,1],children:[]}));
 const rig={scale:1,nodes:pose,jointsByName:new Map(names.map((n,i)=>[n,i])),clips:[],primitives:[],isV10:true};
 const world=poseFrontierRig(rig,kind,t,"faceIdle",t,{humanMotion:true,...opts}).world;
 return n=>world[names.indexOf(n)];
}
test("relaxed hands mirror, joints flex independently",()=>{
 const a=sample("idle",1);
 assert.ok(a("Index1_L")[1]<0&&a("Index1_R")[1]>0);
 assert.ok(Math.abs(a("Index1_L")[1]+a("Index1_R")[1])<.05);
 assert.notEqual(a("Pinky1_R")[1],a("Index1_R")[1]);
 assert.notEqual(a("ThumbTip_R")[1],0);
});
test("pickup lowers hips, closes selected hand then rises",()=>{
 for(const hand of ["left","right"]){
  const a=sample("pickup",1,{hand,motionProgress:.47}),b=sample("pickup",1.7,{hand,motionProgress:1});
  assert.ok(a("Hips")[13]<-.2&&b("Hips")[13]>-.01);
  const s=hand==="left"?"L":"R";
  assert.ok(Math.abs(b("Index1_"+s)[1])>.4);
  assert.ok(Math.abs(b("Index1_"+(s==="R"?"L":"R"))[1])<.2);
 }
});
test("two-handed lift grips with both hands",()=>{
 const a=sample("lift",2,{motionProgress:.8});
 for(const s of ["L","R"])assert.ok(Math.abs(a("Index1_"+s)[1])>.4);
});
test("walk has wrist lag and chest rotation",()=>{
 for(const n of ["Hand_R","LowerArm_L","Chest"])assert.notDeepEqual(sample("walk",.1)(n),sample("walk",.4)(n));
});
test("motion capture and precision gestures keep hand pose",()=>{
 for(const o of [{motionActor:{}},{gesture:{motion:"handshake"}}]){
  const pose=[{rotation:[0,0,0,1]}];
  animateHuman({jointsByName:new Map([["Index1_R",0]])},pose,"idle",1,o);
  assert.deepEqual(pose[0].rotation,[0,0,0,1]);
 }
});
test("panel extends the pressing index, other fingers remain bent",()=>{
 const p=Array.from({length:2},()=>({rotation:[0,0,0,1]}));
 animateHuman({jointsByName:new Map([["Index1_R",0],["Middle2_R",1]])},p,"idle",0,{gesture:{motion:"crew_hologram",time:0}});
 assert.ok(p[0].rotation[2]<0&&p[1].rotation[2]>0);
});
test("face contours preserve blink, mouth and source vertices",()=>{
 const positions=new Float32Array([.059,1.616,.11,.055,1.61,.111,.063,1.61,.11]);
 const part={name:"Face and skull",names:["blink","mouth"],indices:[0,1,2],arrays:{positions,normals:new Float32Array(9),morph0:new Float32Array(9).fill(.001),morph1:new Float32Array(9).fill(.002)}};
 const a=deformAvatarReviewFace(part,{},[1,0],false,true);
 assert.ok(a.positions[2]>positions[2]);
 for(const k of ["normals","morph0","morph1"])assert.ok(a[k].every(Number.isFinite)&&a[k].some(x=>x!==0));
});
test("individual timing and six builds are stable",()=>{
 assert.notEqual(actorPhase("navigator"),actorPhase("player"));
 assert.equal(new Set(["ren","noah","elio","lyra","mina","sera"].map(n=>humanBuild(n).join())).size,6);
});