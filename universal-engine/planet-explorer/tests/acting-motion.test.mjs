import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {actingSpec} from "../avatar-acting.mjs";
import {parseFrontierRig,poseFrontierRig} from "../frontier-animated.mjs";

for(const name of ["lyra","mina","sera","noah","elio","ren"]){
 test(name+" gestures move the upper body without shifting the feet or seat",()=>{
  const rig=parseFrontierRig(gunzipSync(readFileSync(
   new URL("../../original-assets/avatar-v10/"+name+".glb.gz",import.meta.url))));
  for(const seated of [false,true]){
   // Freeze the base clip to isolate the gesture from the breathing cycle.
   const at=(motion,time)=>{
    const p=poseFrontierRig(rig,seated?"Seated":"idle",1.1,"faceIdle",1.1,
     {gesture:{motion,time},humanMotion:true,shipSeatPose:seated});
    return n=>p.world[rig.jointsByName.get(n)];
   };
   const rest=at("formalBow",0),bow=at("formalBow",1.2),nod=at("nod",.6);
   const deep=bow("Head")[14]-rest("Head")[14],shallow=nod("Head")[14]-rest("Head")[14];
   assert.ok(deep>.16&&shallow>.025&&shallow<.09,"different depth of bow");
   assert.ok(bow("Head")[9]<-.43&&nod("Head")[9]<-.17,"head follows the bow");

   const laugh=at("bellyLaugh",1.54),inhale=at("bellyLaugh",1.77);
   assert.ok(laugh("Hand_L")[12]-laugh("Hand_R")[12]>.15,"arms wrap in from both sides");
   assert.ok(laugh("Hand_R")[13]-laugh("Hand_L")[13]>.06,"hands stagger vertically");
   for(const side of ["L","R"]){
    const dz=laugh("Hand_"+side)[14]-laugh("SpineMid")[14];
    assert.ok(dz>.10&&dz<.23,"hands rest against the belly");
   }
   assert.ok(laugh("Head")[14]-inhale("Head")[14]>.02,"torso moves with chuckles");

   const wave=at("wave",.60),returning=at("wave",.90);
   assert.ok(wave("Hand_R")[13]>wave("Head")[13]-.105&&wave("Hand_R")[2]>.8,"raised open palm");
   assert.ok(wave("Index3_R")[12]-returning("Index3_R")[12]>.10,"side-to-side wave");
   const shake=at("handshake",.88),lower=at("handshake",1.19);
   assert.ok(shake("Hand_R")[9]>.8&&shake("Review_grip_R")[14]-shake("Hips")[14]>.33,"thumb up, hand extended");
   assert.ok(shake("Review_grip_R")[13]-lower("Review_grip_R")[13]>.035,"shake without a partner");

   const joy=at("joy",.55),anger=at("anger",1.3),sad=at("sadness",1.7);
   const surprise=at("surprise",.4),delight=at("delight",1.2),grin=at("grin",1);
   assert.ok(joy("Hand_L")[13]>joy("Chest")[13]&&joy("Hand_R")[13]>joy("Chest")[13],"fists rise");
   assert.ok(anger("Hand_R")[13]<joy("Hand_R")[13]-.2,"tense arms stay low");
   assert.ok(sad("Head")[9]<-.25&&sad("Head")[9]<anger("Head")[9],"head drops");
   assert.ok(surprise("Head")[14]<rest("Head")[14]-.035&&surprise("Hand_R")[2]>.75,"recoil with open palms");
   assert.ok(Math.abs(delight("Hand_R")[12]-delight("Chest")[12])<.09,"hand over heart");
   assert.ok(Math.abs(grin("Head")[1]-rest("Head")[1])>.05,"brief head tilt");

   for(const motion of ["formalBow","nod","bellyLaugh","wave","handshake","drink","eat",
                        "joy","anger","sadness","surprise","delight","grin"]){
    const seconds=actingSpec(motion).seconds;
    const mid=at(motion,seconds/2),end=at(motion,seconds);
    for(const joint of ["Hips","Foot_L","Foot_R"])assert.deepEqual(mid(joint),rest(joint),motion+" "+joint);
    for(const joint of ["Head","Hand_L","Hand_R"]){
     assert.ok(end(joint).every((x,i)=>Math.abs(x-rest(joint)[i])<1e-5),motion+" returns "+joint+" to rest");
    }
   }
  }
 });
}
