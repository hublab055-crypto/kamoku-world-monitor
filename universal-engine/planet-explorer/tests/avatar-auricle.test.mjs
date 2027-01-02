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
 test(model+" auricles have paired cartilage relief and an anchored root",()=>{
  const {base,sculpt}=avatarModelProfile(model);
  const {appearance}=normalizeAvatarV10("player",{model});
  const file=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
  const rig=parseFrontierRig(gunzipSync(readFileSync(file)));
  const [scale,lift]=rig.faceLandmarks,mm=scale/1000;
  const meshes=[...portraitMeshes(rig).values()];
  const apply=(mesh,settings=appearance)=>deformAvatarReviewFace(mesh,settings,rig.faceLandmarks,base!=="elio",false,sculpt);
  const skull=apply(meshes.find(mesh=>mesh.nares)).positions;
  const source=meshes.find(mesh=>mesh.name==="Neck and ears");
  const ears=apply(source),wide=apply(source,{...appearance,earSpread:75});
  let temple=0;
  for(let i=0;i<skull.length;i+=3){
   const h=(skull[i+1]/scale-lift-1.6)*1000;
   if(h>0&&h<12&&Math.abs(skull[i+2]/mm+7)<16)temple=Math.max(temple,Math.abs(skull[i])/mm);
  }
  for(const side of [-1,1]){
   const vertex=c=>3*((side>0?700:240)+10*20+(side>0?c:(20-c)%20));
   const x=(c,mesh=ears)=>side*mesh.positions[vertex(c)]/mm;
   assert.ok(x(4)-x(6)>2,"tragus rises above ear canal");
   assert.ok(x(9)-x(6)>7,"antihelix rises above concha");
   assert.ok(ears.colors[vertex(6)]<.7*ears.colors[vertex(4)],"canal shadow matches the cavity");
   assert.ok(x(9)>temple+5&&x(17)<temple,"cartilage clears temple and inner root remains embedded");
   assert.ok(x(9,wide)>x(9)&&x(17,wide)===x(17),"spread adjusts the visible ear only");
  }
 });
}
