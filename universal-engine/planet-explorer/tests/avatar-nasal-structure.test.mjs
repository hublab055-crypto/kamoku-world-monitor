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

function fixture(model){
 const {base,sculpt}=avatarModelProfile(model);
 const {appearance}=normalizeAvatarV10("player",{model});
 const url=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
 const rig=parseFrontierRig(gunzipSync(readFileSync(url)));
 const skull=[...portraitMeshes(rig).values()].find(m=>m.nares);
 const mm=rig.faceLandmarks[0]/1000;
 function sculpted(mesh,overrides={}){
  const out=deformAvatarReviewFace(mesh,{...appearance,...overrides},rig.faceLandmarks,base!=="elio",false,sculpt);
  const p=out.positions;
  return {x:i=>p[3*i]/mm,y:i=>p[3*i+1]/mm,z:i=>p[3*i+2]/mm,...out};
 }
 return {skull,sculpted};
}

for(const model of ["type34","type35","type36","type37","type38","type39","type40","type41"]){
 test(model+" has convex alae, recessed nostrils and a continuous bridge at both detail levels",()=>{
  const {skull,sculpted}=fixture(model);
  const original=skull.arrays.positions.slice();
  const low=sculpted(skull);
  const high=sculpted(refineAvatarFace(skull));
  assert.deepEqual(skull.arrays.positions,original);
  assert.deepEqual(high.positions.subarray(0,low.positions.length),low.positions);
  assert.ok(high.normals.every(Number.isFinite));
  const {x,y,z}=high;
  for(const end of skull.nares){
   const side=Math.sign(x(end));
   const crease=22*80+(side>0?3:77);
   const wing=end-84+6,roll=end-70+6;
   const inner=end-56+12,outer=end-56+5;
   assert.ok(Math.abs(x(crease))>Math.abs(x(wing))&&Math.abs(x(wing))>Math.abs(x(roll)));
   assert.ok(z(wing)>z(crease)+2&&z(roll)>z(wing)+1,"rounded alar rim");
   assert.ok(z(25*80)>z(roll)+4,"tip projects in front of the alae");
   assert.ok(z(inner)>z(outer)+2&&y(inner)>y(outer),"opening points outward and down");
   assert.ok(z(end)<z(outer)&&y(end)>y(inner),"cavity recedes above sill");
  }
  for(let row=26;row<=32;row++){
   const step=z(80*(row-1))-z(80*row);
   assert.ok(step>0&&step<7,"continuous slope between nose tip and root");
  }
 });
}

test("aperture width, separation and tilt follow independent editor controls",()=>{
 const {skull,sculpted}=fixture("type34");
 const end=skull.nares[1],outer=end-56+5,inner=end-56+12;
 const span=face=>face.x(outer)-face.x(inner);
 const slant=face=>face.y(outer)-face.y(inner);
 assert.ok(span(sculpted(skull,{nostrilWidth:100}))>span(sculpted(skull,{nostrilWidth:0}))+1);
 assert.ok(slant(sculpted(skull,{nostrilTilt:100}))>slant(sculpted(skull,{nostrilTilt:0}))+1);
 assert.ok(sculpted(skull,{nostrilSpacing:100}).x(end)>sculpted(skull,{nostrilSpacing:0}).x(end)+1);
});
