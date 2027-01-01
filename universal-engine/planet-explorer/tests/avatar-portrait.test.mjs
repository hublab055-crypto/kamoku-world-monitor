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
 assert.equal(layers.size,3);
 assert.deepEqual(eyes.arrays.positions,before);
 assert.deepEqual(buildEyePalette(layers.get(eyes)).starts,palette.starts);
 for(const [part,detail] of layers){
  assert.equal(detail.indices,part.indices);
  assert.equal(detail.arrays.weights,part.arrays.weights);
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
