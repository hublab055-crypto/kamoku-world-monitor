import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";

for(const model of ["type34","type35","type36","type37","type38","type39","type40","type41"]){
 test(model+" maintains a recessed nasal root, projecting septum and rounded jaw",()=>{
  const {base,sculpt}=avatarModelProfile(model);
  const {appearance}=normalizeAvatarV10("player",{model});
  const file=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
  const rig=parseFrontierRig(gunzipSync(readFileSync(file)));
  const mm=rig.faceLandmarks[0]/1000;
  const meshes=[...portraitMeshes(rig).values()];
  const apply=mesh=>deformAvatarReviewFace(mesh,appearance,rig.faceLandmarks,base!=="elio",false,sculpt);
  const skull=meshes.find(mesh=>mesh.nares);
  const p=apply(skull).positions;
  const x=(row,col)=>p[3*(row*80+col)]/mm;
  const z=row=>p[3*row*80+2]/mm;
  assert.ok(z(34)<z(38)-.5,"root must be behind the brow");
  assert.ok(z(25)-z(34)>19&&z(25)-z(34)<31,"balanced nose projection");
  for(const end of skull.nares){
   // Compare the medial skin and lateral nasal rim in head-local mm.
   const septum=3*(end-84+12),rim=3*(end-42+6);
   const drop=(p[rim+1]-p[septum+1])/mm;
   assert.ok(drop>1&&drop<4,"septum continues below the alar rim");
   assert.ok(p[septum+2]>p[rim+2]+4*mm,"rim recessed in oblique views");
  }
  for(const col of [20,60]){
   for(let row=11;row<=21;row++){
    const bend=x(row-1,col)-2*x(row,col)+x(row+1,col);
    assert.ok(Math.abs(bend)<1,"no corners between cheek and jaw");
   }
  }
  const ears=apply(meshes.find(mesh=>mesh.name==="Neck and ears"));
  for(const start of [240,700]){
   let top=-Infinity;
   for(let i=start;i<start+460;i++)top=Math.max(top,ears.positions[3*i+1]);
   const rise=(top-p[3*34*80+1])/mm;
   assert.ok(rise>3&&rise<10,"helix rests above eye level");
  }
 });
}
