import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {updoHair} from "../avatar-updo.mjs";

test("Both Rin hairstyles fit the shared head joint at both distances",()=>{
 const file=new URL("../../original-assets/avatar-v10/lyra.glb.gz",import.meta.url);
 const rig=parseFrontierRig(gunzipSync(readFileSync(file)));
 const parts=[...portraitMeshes(rig).values()];
 const hair=parts.find(p=>p.name==="Layered hair");
 const before=hair.arrays.positions.slice();
 assert.equal(updoHair(parts.find(p=>p.jaw),true),parts.find(p=>p.jaw));
 for(const detail of [false,true])for(const wispy of [false,true]){
  const {arrays,indices}=updoHair(hair,detail,wispy);
  if(wispy)assert.ok(arrays.positions.length>updoHair(hair,detail).arrays.positions.length);
  const p=arrays.positions,n=p.length/3;
  assert.ok(n<(detail?32000:8000));
  assert.ok(indices.every(i=>i<n));
  // Only wispy strands carry the skin transition in their UVs. Require
  // intermediate tints, not just a hard switch between shaft and tip.
  let tips=0,transition=0;
  for(let i=0;i<n;i++){
   const u=arrays.uv[i*2];
   if(u>3.53){
    assert.ok(u<=4&&arrays.uv[i*2+1]===0);
    if(u>3.57&&u<3.65)transition++;
    if(u>=3.65)tips++;
   }
  }
  assert.equal(tips>0,wispy);
  assert.equal(transition>0,wispy);
  for(const [key,data] of Object.entries(arrays)){
   assert.equal(data.length/n,hair.arrays[key].length*3/before.length,key);
   assert.ok(data.every(Number.isFinite),key);
  }
  let back=0,left=0,right=0,fringe=0;
  for(let i=0;i<n;i++){
   assert.equal(arrays.joints[4*i],hair.arrays.joints[0]);
   assert.equal(arrays.weights[4*i],1);
   const x=p[3*i],y=p[3*i+1],z=p[3*i+2];
   if(y>1.755&&z<-.04)back++;
   if(y<1.53&&z>.032)x<0?left++:right++;
   if(Math.abs(x)<.053&&z>.106&&y<1.632)fringe++;
  }
  assert.ok(back&&left&&right&&fringe,"raised knot, loose tendrils and front fringe");
 }
 assert.deepEqual(hair.arrays.positions,before,"the original long hair stays available");
});
