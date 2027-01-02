import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {shapeVault} from "../avatar-vault.mjs";

test("the vault leaves the brow, nasal root and unprofiled skulls alone",()=>{
 const original=[.01,.057,.119];
 for(const [h,sculpt] of [[42,{cranium:"oval"}],[56,{cranium:"square"}],[170,null],[189,{}]]){
  const p=original.slice();
  shapeVault(p,p[0],h,p[2],sculpt);
  assert.deepEqual(p,original);
 }
});

test("all four cranial vaults round into the crown without flipping the skull rings",()=>{
 for(const model of ["type34","type35","type36","type37","type38","type39","type40","type41"]){
  const {base,sculpt}=avatarModelProfile(model);
  const path=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
  const rig=parseFrontierRig(gunzipSync(readFileSync(path)));
  const [scale,lift]=rig.faceLandmarks;
  const raw=rig.primitives.find(prim=>prim.name==="Face and skull").arrays.positions;
  const at=(row,col)=>{
   const k=3*(80*row+col);
   const p=[raw[k]/scale,raw[k+1]/scale-lift-1.60,raw[k+2]/scale];
   const before=p.slice();
   shapeVault(p,p[0],p[1]*1000,p[2],sculpt);
   assert.ok(p[1]<=before[1]+1e-7,"vault stays under the original hair cap");
   assert.ok(Math.abs(p[0])<=Math.abs(before[0])+1e-7);
   return p;
  };
  for(let c=0;c<80;c++){
   let last=at(48,c);
   for(let r=49;r<=69;r++){
    const next=at(r,c);
    assert.ok(next[1]>last[1],model+" inverted ring "+r+" at column "+c);
    if(r===69)assert.ok(next[1]-last[1]<.003,"tip flattens into the crown");
    last=next;
   }
  }
 }
});
