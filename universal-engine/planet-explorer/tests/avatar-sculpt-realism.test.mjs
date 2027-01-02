import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {refineAvatarFace} from "../avatar-detail.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";

for(const model of ["type34","type35","type36","type37","type38","type39","type40","type41"]){
 test(model+" preserves the nasal rim, rounded jaw and ear attachment",()=>{
  const {base,sculpt}=avatarModelProfile(model);
  const {appearance}=normalizeAvatarV10("player",{model});
  const file=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
  const rig=parseFrontierRig(gunzipSync(readFileSync(file)));
  const mm=rig.faceLandmarks[0]/1000;
  const parts=[...portraitMeshes(rig).values()];
  const skull=parts.find(p=>p.nares),neck=parts.find(p=>p.name==="Neck and ears");
  const shape=(mesh,id)=>deformAvatarReviewFace(mesh,appearance,rig.faceLandmarks,base!=="elio",false,id);
  for(const mesh of [skull,refineAvatarFace(skull)]){
   const {positions:p,colors,normals}=shape(mesh,sculpt);
   // Compact V10 uses an 80-column skull and six rings of 14 vertices per nostril.
   const x=i=>p[i*3]/mm,y=i=>p[i*3+1]/mm,z=i=>p[i*3+2]/mm;
   for(const end of mesh.nares){
    const rim=Array.from({length:14},(_,i)=>end-42+i);
    const span=axis=>Math.max(...rim.map(axis))-Math.min(...rim.map(axis));
    assert.ok(span(x)>1.5*span(y)&&span(y)>3,"open, elongated aperture");
    assert.ok(z(end)<z(rim[0])&&colors[3*end]<colors[3*rim[0]],"recessed interior");
    for(const c of [1,2]){
     const col=x(end)<0?80-c:c;
     assert.ok(y(19*80+col)<y(20*80+col)&&y(20*80+col)<y(end-84+c)&&y(end-84+c)<y(end-70+c),"rim folds onto lip");
    }
    const medial=end-84+12,midline=22*80;
    assert.ok(Math.abs(colors[3*midline]-colors[3*medial])<.055,"visible pigment seam");
    assert.ok(Math.abs(normals[3*medial])<.28,"inverted medial highlight");
   }
   const tip=Math.max(z(24*80),z(25*80));
   assert.ok(tip-z(16*80)>10&&tip-z(16*80)<26,"projection relative to upper lip");
   for(let row=7;row<25;row++){
    const width=r=>x(r*80+20);
    assert.ok(width(row+1)>width(row),"jaw to cheek should widen smoothly");
    assert.ok(Math.abs(width(row-1)+width(row+1)-2*width(row))<3,"abrupt jaw angle");
   }
  }
  const before=neck.arrays.colors.slice();
  const ears=shape(neck,sculpt),defaultNeck=shape(neck);
  assert.deepEqual(ears.positions.slice(0,3*240),defaultNeck.positions.slice(0,3*240));
  assert.deepEqual(ears.colors.slice(0,3*240),before.slice(0,3*240));
  assert.notDeepEqual(ears.colors,before);
  assert.deepEqual(defaultNeck.colors,before);
  assert.deepEqual(neck.arrays.colors,before);
  // Both inner ear roots remain embedded in the side of the skull.
  const head=shape(skull,sculpt).positions;
  for(const root of [440,900]){
   let inner=Infinity;
   for(let i=root;i<root+20;i++)inner=Math.min(inner,Math.abs(ears.positions[i*3]));
   assert.ok(inner<Math.abs(head[3*(27*80+20)]));
  }
 });
}
