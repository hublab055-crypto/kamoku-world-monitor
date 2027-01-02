import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {refineAvatarFace} from "../avatar-detail.mjs";
import {fitSpheres} from "../avatar-cavities.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";

const models=["type34","type35","type36","type37"];
test("new adult identities are independent of Type 26 and survive saved edits",()=>{
 const profiles=models.map(avatarModelProfile);
 assert.ok(profiles.every(p=>p.age==="adult"));
 for(const sig of [p=>p.base,p=>p.sculpt.iris.join(),p=>p.skin.join(),p=>p.appearance.hairStyle])
  assert.equal(new Set(profiles.map(sig)).size,models.length);
 assert.equal(avatarModelProfile("type26").sculpt,undefined);
 for(const model of ["type26",...models]){
  const fit=normalizeAvatarV10("player",{model});
  fit.appearance.eyeSize=96;
  const saved=normalizeAvatarV10("player",JSON.parse(JSON.stringify(fit)));
  assert.equal(saved.model,model);
  assert.equal(saved.appearance.eyeSize,96);
 }
});

for(const model of models)test(model+" sculpts the face and preserves gaze, expressions and the shared mesh",()=>{
 const {base,sculpt}=avatarModelProfile(model);
 const {appearance}=normalizeAvatarV10("player",{model});
 const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url))));
 const parts=[...portraitMeshes(rig).values()];
 const eyes=refineAvatarFace(parts.find(p=>p.cavities)),head=refineAvatarFace(parts.find(p=>p.jaw));
 const apply=(part,identity)=>deformAvatarReviewFace(part,appearance,rig.faceLandmarks,base!=="elio",false,identity);
 const original=eyes.arrays.colors.slice();
 const shape=apply(head,sculpt),face=apply(eyes,sculpt),defaults=apply(eyes);
 const anchors=face.positions.slice();
 fitSpheres(eyes,face);
 assert.notDeepEqual(shape.positions,apply(head).positions);
 assert.notDeepEqual(face.morph1,fitSpheres(eyes,defaults).morph1);
 for(const a of [shape,face])for(const k of ["positions","normals","colors","morph0","morph1"])assert.ok(a[k].every(Number.isFinite));
 for(const {start,center,pole,radius} of eyes.cavities.globes){
  const at=3*(start+227),r=radius*face.radiusScale;
  assert.deepEqual(face.colors.slice(at,at+3),new Float32Array(sculpt.iris));
  const c=center.map((v,k)=>v+anchors[at+k]-eyes.arrays.positions[at+k]);
  c[2]+=radius-r;
  for(const row of [8,10,11]){
   const j=3*(start+row*35+17),p=shape.positions,g=face.positions;
   let depth=-Infinity;
   for(let i=0;i<p.length;i+=3)
    if(Math.hypot(p[i]-g[j],p[i+1]-g[j+1])<.003)depth=Math.max(depth,p[i+2]);
   assert.ok(Number.isFinite(depth)&&depth<g[j+2],model+" iris hidden by face");
  }
  for(const i of [start,start+227,start+454,pole])
   assert.ok(Math.abs(Math.hypot(...c.map((v,k)=>face.positions[3*i+k]-v))-r)<1e-6);
 }
 assert.deepEqual(face.colors.subarray(3*eyes.cavities.mouthStart),original.subarray(3*eyes.cavities.mouthStart));
 assert.deepEqual(eyes.arrays.colors,original);
 assert.deepEqual(defaults.colors,original);
});
