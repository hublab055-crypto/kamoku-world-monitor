import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes,hasPortraitGrid} from "../avatar-portrait.mjs";
import {buildEyePalette} from "../avatar-eye-contact.mjs";
import {refineAvatarFace} from "../avatar-detail.mjs";
const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/lyra.glb.gz",import.meta.url))));
test("near portrait preserves rest meshes, expression order and gaze anchors",()=>{
 const eyes=rig.primitives.find(hasPortraitGrid);
 const palette=buildEyePalette(eyes);
 const before=eyes.arrays.positions.slice();
 const layers=portraitMeshes(rig);
 assert.equal(layers.size,4);
 assert.deepEqual(eyes.arrays.positions,before);
 assert.deepEqual(buildEyePalette(layers.get(eyes)).starts,palette.starts);
 for(const [part,detail] of layers){
  if(part===eyes){
   assert.ok(detail.indices.length>part.indices.length+540);
   assert.deepEqual(detail.indices.subarray(0,10608),part.indices.subarray(0,10608));
   assert.ok(!detail.indices.some(i=>i>=3045&&i<3360));
   assert.deepEqual(detail.arrays.weights.subarray(0,part.arrays.weights.length),part.arrays.weights);
   assert.ok(detail.indices.every(i=>i<detail.arrays.positions.length/3));
   for(let i=3360;i<3660;i+=5){
    const y=3*i+1,tip=y+12;
    assert.ok(detail.arrays.positions[tip]>detail.arrays.positions[y]);
    assert.ok(detail.arrays.positions[tip]+detail.arrays.morph0[tip]<detail.arrays.positions[y]+detail.arrays.morph0[y]);
   }
  }else{
   if(detail.jaw)assert.equal(detail.indices.length,part.indices.length-60);
   else assert.equal(detail.indices,part.indices);
   assert.equal(detail.arrays.weights,part.arrays.weights);
  }
  if(part.name==="Layered hair"){
   assert.equal(detail.arrays.positions,part.arrays.positions);
   assert.ok(detail.arrays.uv.every(Number.isFinite));
   assert.ok(detail.arrays.uv.filter(x=>x!==0).length>part.arrays.uv.length*.9);
   continue;
  }
  assert.equal(detail.names,part.names);
  assert.notDeepEqual(detail.arrays.positions,part.arrays.positions);
  const a=refineAvatarFace(detail).arrays;
  for(const k of ["normals","colors","positions","morph0","morph1"])assert.ok(a[k].every(Number.isFinite));
  if(part===eyes)for(const k of ["morph0","morph1"]){
   assert.ok(a[k].some(v=>Math.abs(v)>.001));
   assert.notDeepEqual(a[k],part.arrays[k]);
  }
 }
});
test("unrecognized topology and missing landmarks fall back safely",()=>{
 assert.equal(portraitMeshes({isV10:true,primitives:[]}).size,0);
 assert.equal(portraitMeshes({...rig,primitives:[]}).size,0);
 assert.equal(hasPortraitGrid({...rig.primitives.find(hasPortraitGrid),gaze:null}),false);
});
test("closed globe rims, speech weights and dental arches",()=>{
 const layers=portraitMeshes(rig),face=layers.get(rig.primitives.find(hasPortraitGrid));
 const {globes,teeth,tongue,mouthStart}=face.cavities,a=face.arrays;
 assert.equal(globes.length,2);
 for(const [eye,{first,pole}] of globes.entries()){
  const front=eye*1050+227;
  assert.ok(a.positions[pole*3+2]<a.positions[front*3+2]-.03);
  assert.ok(a.positions[first*3+2]>a.positions[pole*3+2]);
  assert.ok(face.indices.includes(pole));
 }
 assert.equal(teeth.length,24);
 assert.equal(teeth.filter(t=>t.lower).length,12);
 for(const {first,lower} of teeth){
  for(let k=first;k<first+72;k++){
   if(lower)assert.ok(a.uv[k*2]<-.006);
   else assert.equal(a.uv[k*2],0);
  }
 }
 assert.ok(a.uv.subarray(2*tongue).some((v,i)=>i%2&&v>.002));
 assert.ok(a.positions[3*(teeth[0].first-1)+2]<a.positions[3*mouthStart+2]-.035);
 const gap=open=>a.positions[2747*3+1]-a.positions[2397*3+1]+open*(a.uv[2747*2]-a.uv[2397*2]);
 assert.ok(Math.abs(gap(0))<.0002&&gap(1)>.01);
 const skull=refineAvatarFace(layers.get(rig.primitives.find(p=>p.name==="Face and skull")));
 assert.ok(skull.jaw&&skull.arrays.uv.some(v=>v<-.006));
 for(let i=3660;i<a.positions.length/3;i++){
  assert.ok(Math.abs(a.weights.subarray(4*i,4*i+4).reduce((s,x)=>s+x,0)-1)<1e-5);
 }
});
