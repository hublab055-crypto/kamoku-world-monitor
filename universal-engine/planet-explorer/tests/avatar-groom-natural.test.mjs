import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {hairFlow,hairlineWisps,centerPartHair,fineHair} from "../avatar-portrait.mjs";

function hair(model){
 const {base}=avatarModelProfile(model);
 const path=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
 const rig=parseFrontierRig(gunzipSync(readFileSync(path)));
 const raw=rig.primitives.find(p=>p.name==="Layered hair");
 const mesh={...raw,arrays:{...raw.arrays,uv:hairFlow(raw)}};
 return base==="lyra"?fineHair(centerPartHair(mesh)):mesh;
}

for(const model of ["type34","type35","type36","type37"]){
 test(model+" preserves the shared rig, roots and tapered ends on the close-up groom",()=>{
  const input=hair(model),snapshot=input.arrays.positions.slice();
  const result=hairlineWisps(input,true);
  assert.deepEqual(input.arrays.positions,snapshot);
  const {positions,weights,joints}=result.arrays;
  const count=positions.length/3;
  assert.ok(count<65536&&result.indices.length%3===0);
  assert.ok(result.indices.every(i=>i<count));
  for(const [key,field] of Object.entries(result.arrays)){
   assert.equal(field.length,count*(key==="uv"?2:key==="joints"||key==="weights"?4:3));
   assert.ok(field.every(Number.isFinite));
  }
  for(let i=snapshot.length/3;i<count;i++){
   assert.equal(weights[4*i],1);
   assert.equal(joints[4*i],input.arrays.joints[0]);
  }
  const width=i=>Math.hypot(...[0,1,2].map(k=>positions[i*3+k]-positions[i*3+k+3]));
  const length=model==="type37"?24:8;
  assert.ok(width(count-2)<width(count-length));
 });
}
