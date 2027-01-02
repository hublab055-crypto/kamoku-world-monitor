import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {layeredCut} from "../avatar-layered-cuts.mjs";

for(const model of ["type38","type39"]){
 test(model+" keeps a consistent hair part and head attachment at both distances",()=>{
  const {base}=avatarModelProfile(model);
  const file=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
  const rig=parseFrontierRig(gunzipSync(readFileSync(file)));
  const source=rig.primitives.find(p=>p.name==="Layered hair");
  const rest=source.arrays.positions.slice();
  const coarse=layeredCut(source,model,false),fine=layeredCut(source,model,true);
  assert.deepEqual(source.arrays.positions,rest);
  assert.equal(layeredCut(source,"type34",true),source);
  assert.ok(fine.indices.length>coarse.indices.length);
  assert.deepEqual(fine.arrays.positions.slice(0,3),coarse.arrays.positions.slice(0,3));
  assert.ok(Math.abs(fine.arrays.positions[0]-(model==="type38"?.001:.031))<.002);
  for(const {arrays,indices} of [coarse,fine]){
   const count=arrays.positions.length/3;
   assert.ok(count<40000&&indices.length%3===0);
   assert.ok(indices.every(i=>i<count));
   for(const [key,buffer] of Object.entries(arrays)){
    assert.equal(buffer.length/count,3*source.arrays[key].length/rest.length);
    assert.ok(buffer.every(Number.isFinite));
   }
   for(let i=0;i<count;i++){
    assert.equal(arrays.joints[4*i],source.arrays.joints[0]);
    assert.equal(arrays.weights[4*i],1);
   }
  }
 });
}
