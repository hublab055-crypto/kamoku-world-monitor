import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes,hasPortraitGrid} from "../avatar-portrait.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {apertureStreams,eyeShells,fitSpheres} from "../avatar-cavities.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";

function load(model){
 const {base,sculpt}=avatarModelProfile(model);
 const path=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
 const rig=parseFrontierRig(gunzipSync(readFileSync(path)));
 const source=portraitMeshes(rig).get(rig.primitives.find(hasPortraitGrid));
 const {appearance}=normalizeAvatarV10("player",{model});
 return {source,rig,appearance,sculpt,base};
}
for(const model of ["type26","type34","type35","type36","type37","type38","type39","type40","type41"]){
 test(model+" keeps iris clipping tied to the customized lids through a smile or blink",()=>{
  const {source,rig,appearance,sculpt,base}=load(model);
  const original=source.arrays.morph0.slice();
  for(const globeSize of [20,80]){
   const raw=deformAvatarReviewFace(source,{...appearance,globeSize},rig.faceLandmarks,base!=="elio",false,sculpt);
   const fit=fitSpheres(source,raw);
   const shells=eyeShells(source,fit);
   const gpu=apertureStreams(source,fit);
   for(const [eye,{start}] of source.cavities.globes.entries()){
    const [x,y,z,r]=shells[eye];
    assert.ok(r>0);
    for(let row=0;row<13;row+=3)for(let col=0;col<35;col++){
     const i=3*(start+row*35+col),p=fit.positions;
     assert.ok(Math.abs(Math.hypot(p[i]-x,p[i+1]-y,p[i+2]-z)-r)<1e-6);
     assert.equal(fit.morph0[i+1],0);
     assert.equal(fit.morph1[i+1],0);
     for(const [stream,rim] of [[gpu.morph0,595],[gpu.morph1,630]]){
      const j=3*(start+rim+col)+1;
      for(const [blink,smile] of [[0,0],[.33,.83],[1,.62]]){
       const edge=stream[i]+blink*stream[i+1]+smile*stream[i+2];
       assert.equal(edge,p[j]+blink*fit.morph0[j]+smile*fit.morph1[j]);
      }
     }
    }
   }
   assert.deepEqual(gpu.morph0.subarray(2100*3),fit.morph0.subarray(2100*3));
  }
  assert.deepEqual(source.arrays.morph0,original);
 });
}

test("upper central incisors are wider and extend below the lateral incisors on both sides",()=>{
 const {source}=load("type34");
 const upper=source.cavities.teeth.filter(t=>!t.lower);
 const p=source.arrays.positions;
 const span=i=>Math.hypot(...[0,2].map(k=>p[(i+27)*3+k]-p[(i+33)*3+k]));
 for(const side of [0,6]){
  const a=upper[side].first,b=upper[side+1].first;
  assert.ok(span(a)>span(b)*1.15);
  assert.ok(p[a*3+1]<p[b*3+1]);
 }
});

