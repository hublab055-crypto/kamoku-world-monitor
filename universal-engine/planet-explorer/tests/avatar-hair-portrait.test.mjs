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

test("long styles meet at a continuous, skinned crown seam in the close camera",()=>{
 for(const model of ["type34","type35","type36"]){
  const input=hair(model),result=hairlineWisps(input,true);
  const {positions,uv,normals,joints,weights}=result.arrays;
  for(let i=3521;i<5445;i++)assert.ok(Math.abs(Math.hypot(uv[2*i],uv[2*i+1])-.88)<1e-6);
  for(let c=0;c<52;c++){
   const a=88*11+c+18,b=3521+34*52+c;
   for(const [field,stride] of [[positions,3],[normals,3],[uv,2],[joints,4],[weights,4]]){
    assert.deepEqual(field.subarray(a*stride,(a+1)*stride),field.subarray(b*stride,(b+1)*stride));
   }
   // Both sides of the junction must progress away from the neck.
   assert.ok(positions[3*(b-52)+1]<positions[3*b+1]);
   assert.ok(positions[3*(a+88)+1]>positions[3*a+1]);
  }
 }
});

test("short hair follows each temple in a taper, with attached fibres below the cut",()=>{
 const source=hair("type37"),result=hairlineWisps(source,true),p=result.arrays.positions;
 for(const sign of [-1,1]){
  const col=n=>(88+sign*n)%88;
  for(let c=15;c<=22;c++){
   const a=col(c-1),b=col(c);
   assert.ok(p[b*3+2]<p[a*3+2]);
   assert.ok(Math.abs(p[b*3+2]-p[a*3+2])<.013);
  }
  const temple=p[3*col(22)+1];
  let tips=0;
  for(let i=source.arrays.positions.length;i<p.length;i+=3){
   if(p[i]*sign>.09&&p[i+1]<temple&&p[i+2]>.015&&p[i+2]<.041)tips++;
  }
  assert.ok(tips>10);
 }
});
