import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig,poseFrontierRig,matMultiply} from "../frontier-animated.mjs";
import {refineAvatarHands} from "../avatar-hand-detail.mjs";
import {isAvatarHandDetail} from "../avatar-v10-skin-detail.mjs";

test("V10 hands keep finger seams closed through a bilateral grip",()=>{
 const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/lyra.glb.gz",import.meta.url))));
 const before=rig.triangles;
 refineAvatarHands(rig);
 const total=rig.triangles;
 assert.notEqual(total,before);
 refineAvatarHands(rig);
 assert.equal(rig.triangles,total);
 const pose=poseFrontierRig(rig,"idle",1,"faceIdle",1,{gesture:{motion:"doubleThumbs",time:1}});
 const skin=rig.skins[0];
 const matrices=skin.joints.map((n,i)=>matMultiply(pose.world[n],skin.inverseBind[i]));
 function posed(a,i){
  return [0,1,2].map(k=>{
   let v=0;
   for(let j=4*i;j<4*i+4;j++){
    const m=matrices[a.joints[j]];
    v+=a.weights[j]*(a.positions[i*3]*m[k]+a.positions[i*3+1]*m[4+k]+a.positions[i*3+2]*m[8+k]+m[12+k]);
   }
   assert.ok(Number.isFinite(v));
   return v;
  });
 }
 for(const side of ["L","R"]){
  const get=n=>rig.primitives.find(p=>p.name===n+"_"+side);
  const parts=rig.primitives.filter(p=>p.handRefined&&p.name.endsWith("_"+side));
  assert.equal(parts.length,15);
  for(const p of parts){
   assert.ok(isAvatarHandDetail(p));
   assert.ok(p.indices.every(i=>i<p.arrays.positions.length/3));
   assert.ok(p.arrays.normals.every(Number.isFinite));
   for(let i=0;i<p.arrays.weights.length;i+=4){
    assert.ok(Math.abs(p.arrays.weights[i]+p.arrays.weights[i+1]-1)<1e-6);
   }
  }
  const heights=["Middle","Ring","Index","Pinky"].map(n=>{
   const a=get("Finger_"+n+"_Proximal").arrays,b=get("Finger_"+n+"_Tip").arrays;
   for(let i=0;i<16;i++)assert.deepEqual(posed(a,a.positions.length/3-16+i),posed(b,i));
   assert.equal(get("Nail_"+n).arrays.joints[1],skin.joints.indexOf(rig.jointsByName.get(n+"3_"+side)));
   return Math.min(...b.positions.filter((_,i)=>i%3===1));
  });
  assert.ok(heights.every((v,i)=>!i||v>heights[i-1]));
 }
});

test("leave unsupported rigs intact",()=>{
 refineAvatarHands({isV10:false});
 refineAvatarHands({isV10:true,primitives:[]});
});
