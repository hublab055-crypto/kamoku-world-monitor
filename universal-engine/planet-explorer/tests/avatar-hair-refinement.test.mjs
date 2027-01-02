import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {hairFlow,hairlineWisps} from "../avatar-portrait.mjs";

function hair(model){
 const path=new URL("../../original-assets/avatar-v10/"+model+".glb.gz",import.meta.url);
 const rig=parseFrontierRig(gunzipSync(readFileSync(path)));
 const part=rig.primitives.find(p=>p.name==="Layered hair");
 return {...part,arrays:{...part.arrays,uv:hairFlow(part)}};
}

test("swept hair keeps its flow scale across the crown and both raised locks",()=>{
 for(const model of ["elio","ren"]){
  const original=hair(model),before=original.arrays.normals.slice();
  const {normals,uv}=hairlineWisps(original).arrays;
  assert.deepEqual(original.arrays.normals,before);
  for(let j=0;j<original.arrays.positions.length/3;j++){
   assert.ok(Math.abs(Math.hypot(uv[2*j],uv[2*j+1])-.88)<1e-6);
   if(j>=3521)assert.ok(Math.abs(Math.hypot(...normals.subarray(3*j,3*j+3))-1)<1e-5);
  }
 }
});

test("crown flyaways keep their pigment, rig weights and the previous ribbon budget",()=>{
 const source=hair("mina");
 const {arrays,indices}=hairlineWisps(source);
 const base=source.arrays.positions.length/3;
 assert.equal(arrays.positions.length/3,base+960*20+192*48);
 assert.ok(indices.every(i=>i<arrays.positions.length/3));
 let high=0;
 for(let i=base;i<base+960*20;i+=20){
  if(arrays.uv[2*i+1]>=0)continue;
  high++;
  for(let j=i;j<i+20;j++){
   assert.ok(arrays.uv[2*j+1]<0);
   assert.ok(arrays.uv[2*j]>=3&&arrays.uv[2*j]<=4);
   assert.ok(Math.abs(arrays.weights.subarray(4*j,4*j+4).reduce((a,b)=>a+b,0)-1)<1e-5);
  }
 }
 assert.equal(high,240);
});
