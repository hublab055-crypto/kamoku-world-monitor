import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";
import {shapeCranium} from "../avatar-cranium.mjs";

for(const model of ["type34","type35","type36","type37","type38","type39","type40","type41"]){
 test(model+" tapers from the cheek arch into a rounded chin ahead of the throat",()=>{
  const {base,sculpt}=avatarModelProfile(model);
  const {appearance}=normalizeAvatarV10("player",{model});
  const path=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
  const rig=parseFrontierRig(gunzipSync(readFileSync(path)));
  const skull=[...portraitMeshes(rig).values()].find(m=>m.nares);
  const mm=rig.faceLandmarks[0]/1000;
  const pose=profile=>deformAvatarReviewFace(skull,appearance,rig.faceLandmarks,base!=="elio",false,profile).positions;
  const p=pose(sculpt),old=pose({...sculpt,cranium:undefined});
  const at=(r,c,k)=>3*(80*r+c)+k;
  const delta=(r,c,k)=>(p[at(r,c,k)]-old[at(r,c,k)])/mm;
  for(const [col,sign] of [[20,1],[60,-1]]){
   const taper=sign*delta(12,col,0);
   assert.ok(taper < -2 && taper > -9,"inward turn at both mandibular angles");
   assert.ok(delta(27,sign===1?8:72,2)>1,"upper cheek projects below the outer socket");
  }
  const rise=(p[at(1,0,1)]-p[at(5,0,1)])/mm;
  assert.ok(rise>3&&rise<9,"chin slopes back up toward the throat");
  assert.ok(delta(5,0,1)<-7&&delta(5,0,1)>-13);
  assert.ok(delta(10,0,2)<-.5&&delta(10,0,2)>-5,"mental pad remains behind the lips");
 });
}

test("the lower face field keeps the nasal core, orbit and legacy profile fixed",()=>{
 const original=[.014,.032,.12];
 for(const profile of ["oval","heart","diamond","square"]){
  for(const [x,h] of [[.025,-33],[.016,-18],[.041,31],[.061,45]]){
   const p=original.slice();
   shapeCranium(p,x,h,.12,45,32,-52,{cranium:profile});
   assert.deepEqual(p,original);
  }
 }
 const p=original.slice();
 shapeCranium(p,.042,-74,.062,45,32,-52,avatarModelProfile("type26").sculpt);
 assert.deepEqual(p,original);
});
