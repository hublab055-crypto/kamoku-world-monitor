import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {fitSpheres} from "../avatar-cavities.mjs";
import {refineAvatarFace} from "../avatar-detail.mjs";
import {pointLimits} from "../avatar-point-data.mjs";
import {deformPortraitPoints} from "../avatar-point-deform.mjs";
import {avatarPointAnchors} from "../avatar-point-anchors.mjs";

const model="type41",{appearance}=normalizeAvatarV10("player",{model});
const {base,sculpt}=avatarModelProfile(model);
const file=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
const rig=parseFrontierRig(gunzipSync(readFileSync(file)));
const mm=rig.faceLandmarks[0]/1000;
const parts=[...portraitMeshes(rig).values()];
const face=parts.find(p=>p.cavities),head=parts.find(p=>p.nares);
const refined=refineAvatarFace(head);
const groups={eye:face,brow:face,lip:face,nose:refined,contour:refined,cheek:refined};
function fit(source,points){
 return fitSpheres(source,deformAvatarReviewFace(source,appearance,rig.faceLandmarks,true,false,sculpt,points));
}
function sample(array,{index,index2=index,t=0},axis=1){
 return ((1-t)*array[3*index+axis]+t*array[3*index2+axis])/mm;
}

test("all 68 handles bind exactly once per editable side, only on rendered portrait triangles",()=>{
 assert.ok(refined.detailRefined);
 const seen=new Map();
 for(const [group,source] of Object.entries(groups)){
  const anchors=avatarPointAnchors(source,group);
  assert.ok(anchors.length);
  assert.equal(avatarPointAnchors(source,group),anchors);
  if(source===refined)assert.deepEqual(anchors,avatarPointAnchors(head,group));
  for(const other of [...rig.primitives,...parts]){
   if(other!==source&&!(source===refined&&other===head))assert.deepEqual(avatarPointAnchors(other,group),[]);
  }
  const used=new Set(source.indices);
  for(const anchor of anchors){
   const {key,sign,index,index2,t}=anchor;
   assert.ok(pointLimits(key),key);
   assert.ok(used.has(index),key);
   if(index2!=null)assert.ok(used.has(index2)&&index2===index+1&&0<t&&t<1,key);
   const x=sample(source.arrays.positions,anchor,0);
   assert.equal(Math.abs(x)<.001?0:Math.sign(x),sign,key);
   if(!seen.has(key))seen.set(key,[]);
   seen.get(key).push(sign);
  }
 }
 assert.equal(seen.size,68);
 for(const [key,signs] of seen)assert.deepEqual(signs.sort(),pointLimits(key)[0]?[-1,1]:[0],key);
 assert.deepEqual(avatarPointAnchors(face,"unknown"),[]);
 assert.deepEqual(avatarPointAnchors(null,"eye"),[]);
});

test("every point follows its own edit on the actual Type 41 mesh, including fractional stops",()=>{
 for(const source of [face,refined]){
  const before=fit(source);
  for(const group of Object.keys(groups)){
   const anchors=avatarPointAnchors(source,group);
   for(const key of new Set(anchors.map(a=>a.key))){
    const data={positions:before.positions.slice(),morph0:before.morph0.slice()};
    deformPortraitPoints(source,data,{[key]:[0,.5,0]},mm);
    for(const a of anchors.filter(a=>a.key===key)){
     const dy=sample(data.positions,a)-sample(before.positions,a);
     assert.ok(dy>.44&&dy<.501,key+" at "+a.sign+" moved "+dy+" mm");
    }
   }
  }
 }
});

test("eyelid stops span both complete margins and close together after edits",()=>{
 const data=fit(face,{eyeUpperA:[.2,.7,0],eyeLowerOut:[0,-.5,0],eyeOuter:[.8,1,0]});
 for(const sign of [-1,1]){
  const points=avatarPointAnchors(face,"eye").filter(p=>p.sign===sign);
  assert.equal(points.length,16);
  const anchor=key=>points.find(p=>p.key===key);
  const y=(p,blink)=>sample(data.positions,p)+blink*sample(data.morph0,p);
  for(const edge of ["eyeUpper","eyeLower"]){
   const keys=["eyeInner",...["A","In","B","","C","Out","D"].map(s=>edge+s),"eyeOuter"];
   keys.forEach((key,i)=>{
    const {index,t=0}=anchor(key);
    assert.equal(index%35+t,(sign>0?i:8-i)*34/8);
   });
  }
  for(const top of points.filter(a=>a.key.startsWith("eyeUpper"))){
   const bottom=anchor(top.key.replace("Upper","Lower"));
   assert.ok(y(top,0)-y(bottom,0)>4);
   assert.ok(Math.abs(y(top,1)-y(bottom,1))<1);
  }
 }
});

test("smile tracks the real mouth corners, with seam attached to the upper inner lip",()=>{
 const data=fit(face,{lipCorner:[.6,-.2,1]});
 for(const a of avatarPointAnchors(face,"lip")){
  if(a.key==="lipCorner")assert.ok(sample(data.morph1,a)>5);
  if(a.key==="lipBottom")assert.ok(sample(data.morph1,a)<0);
  if(a.key.startsWith("lipSeam"))assert.equal(Math.floor((a.index-2100)/35),18);
 }
});
