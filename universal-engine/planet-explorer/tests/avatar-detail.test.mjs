import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {refineAvatarFace,useAvatarFaceDetail} from "../avatar-detail.mjs";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {deformAvatarV10Face} from "../avatar-v10-face.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
const floats=x=>new Float32Array(x);
const quad=()=>({name:"Face and skull",names:["blink","smile"],skin:0,
 arrays:{positions:floats([0,0,0,1,0,0,1,1,0,0,1,0]),normals:floats([0,0,1,0,0,1,0,0,1,0,0,1]),
 colors:floats(Array(12).fill(.5)),uv:floats([0,0,1,0,1,1,0,1]),
 joints:floats([1,0,0,0,2,0,0,0,3,0,0,0,4,0,0,0]),
 weights:floats([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0]),
 morph0:floats([0,0,0,0,0,0,0,0,.1,0,0,0]),morph1:floats(Array(12).fill(0))},
 indices:new Uint32Array([0,1,2,0,2,3])});
test("face subdivision shares the interior edge and retains base geometry, UVs and normalized skin weights",()=>{
 const raw=quad(),p=refineAvatarFace(raw);
 assert.equal(p.indices.length,24);assert.equal(p.arrays.positions.length/3,9);
 assert.deepEqual(p.arrays.positions.slice(0,12),raw.arrays.positions);
 assert.deepEqual(p.arrays.uv.slice(0,8),raw.arrays.uv);
 assert.deepEqual([...p.arrays.positions.slice(12,15)],[.5,0,0]);
 assert.deepEqual([...p.arrays.uv.slice(8,10)],[.5,0]);
 assert.equal(p.skin,raw.skin);assert.equal(p.names,raw.names);
 const shared=6;
 assert.ok(p.indices.filter(i=>i===shared).length>2);
 assert.equal(p.arrays.morph0[shared*3+2],Math.fround(.05));
 for(let i=0;i<9;i++)assert.ok(Math.abs(p.arrays.weights.slice(i*4,i*4+4).reduce((a,b)=>a+b,0)-1)<1e-6);
 assert.equal(raw.indices.length,6);
 assert.equal(refineAvatarFace({...raw,name:"Neck and ears"}).indices,raw.indices);
});
test("authored Lyra face becomes four times denser and remains compatible with both expression morph paths",()=>{
 const bytes=gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/lyra.glb.gz",import.meta.url)));
 const rig=parseFrontierRig(bytes);
 const original=rig.primitives.find(p=>p.name==="Face and skull");
 const dense=refineAvatarFace(original);
 assert.equal(dense.indices.length,original.indices.length*4);
 for(const data of [
  deformAvatarV10Face(dense,{earSize:0,earShape:0,earHeight:0,eyeSize:10,eyeSpacing:0,eyeShape:0,eyeHeight:0,browSize:0,browShape:0,browHeight:0,noseSize:20,noseShape:0,noseHeight:0,noseDepth:0,mouthSize:0,mouthShape:0,mouthHeight:0,faceSize:0,jawShape:0},rig.faceLandmarks),
  deformAvatarReviewFace(dense,{noseSize:110,eyeSize:105},rig.faceLandmarks,true,true)
 ]){
  assert.equal(data.positions.length,dense.arrays.positions.length);
  assert.ok(data.positions.every(Number.isFinite));assert.ok(data.normals.every(Number.isFinite));
  for(const key of ["morph0","morph1"].slice(0,dense.names.length)){
   assert.equal(data[key].length,dense.arrays[key].length);assert.ok(data[key].every(Number.isFinite));
  }
 }
 assert.ok(dense.indices.every(i=>i<dense.arrays.positions.length/3));
});
test("near face detail uses the avatar-relative view origin and hysteresis",()=>{
 assert.equal(useAvatarFaceDetail([0,0,5,1]),true);
 assert.equal(useAvatarFaceDetail([0,0,7,1]),false);
 assert.equal(useAvatarFaceDetail([0,0,7,1],true),true);
 assert.equal(useAvatarFaceDetail([0,0,9,1],true),false);
 assert.equal(useAvatarFaceDetail([0,0,1,0]),true);
});
