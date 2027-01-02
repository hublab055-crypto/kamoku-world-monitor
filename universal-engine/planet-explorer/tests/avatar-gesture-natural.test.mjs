import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig,poseFrontierRig} from "../frontier-animated.mjs";
import {AVATAR_GESTURES} from "../avatar-acting.mjs";

for(const name of ["lyra","elio"]){
 const rig=parseFrontierRig(gunzipSync(readFileSync(
  new URL("../../original-assets/avatar-v10/"+name+".glb.gz",import.meta.url))));
 for(const seated of [false,true]){
  test(name+(seated?" seated":" standing")+" gestures lead, follow and settle",()=>{
   // Hold the base clip still to measure only the gesture.
   const at=(motion,time)=>{
    const pose=poseFrontierRig(rig,seated?"Seated":"idle",.93,"faceIdle",.93,
     {gesture:{motion,time},humanMotion:true,shipSeatPose:seated});
    return joint=>pose.world[rig.jointsByName.get(joint)];
   };
   const rest=at("wave",0);
   for(const [motion,t] of [["joy",.27],["surprise",.37],["bellyLaugh",.51]]){
    const pose=at(motion,t);
    const rise=joint=>pose(joint)[13]-rest(joint)[13];
    assert.ok(rise("Hand_R")>rise("Hand_L")+.05,motion+" right arm starts first");
   }
   const height=t=>at("joy",t)("Hand_R")[13];
   assert.ok(height(.53)>height(1.16)+.02&&height(1.16)>height(.92)+.04,"second pump is softer");
   const reach=t=>at("wave",t)("Index3_R")[12];
   assert.ok(reach(.61)-reach(.91)>reach(1.87)-reach(1.55)+.04,"wave tails off");
   assert.ok(at("bellyLaugh",.2)("Head")[14]<rest("Head")[14]-.01,"inhale before folding");
   const nod=at("nod",.16);
   assert.ok(nod("Head")[9]-rest("Head")[9]<nod("Chest")[9]-rest("Chest")[9]-.04,"head leads nod");
   for(const [motion,t] of [["nod",1.29],["formalBow",2.47]]){
    const lift=at(motion,t)("Head")[9]-rest("Head")[9];
    assert.ok(lift>.01&&lift<.07,motion+" subtle rebound");
   }
   for(const [motion,{seconds}] of Object.entries(AVATAR_GESTURES)){
    for(const t of [0,seconds]){
     const pose=at(motion,t);
     for(const joint of ["Head","Chest","Clavicle_L","Clavicle_R"]){
      assert.ok(pose(joint).every((v,i)=>Math.abs(v-rest(joint)[i])<1e-5),motion+" "+joint+" at "+t);
     }
    }
   }
  });
 }
}
