import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig,matTRS,matMultiply,poseFrontierRig} from "../frontier-animated.mjs";
import {shareWristRoll} from "../avatar-human-motion.mjs";
import {refineAvatarHands} from "../avatar-hand-detail.mjs";
const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/lyra.glb.gz",import.meta.url))));
refineAvatarHands(rig);
for(const side of ["L","R"]){
 test(side+" wrist weights transition from sleeve to palm",()=>{
  const palm=rig.primitives.find(p=>p.name==="Palm_"+side);
  const a=palm.arrays,skin=rig.skins[palm.skin];
  const lower=skin.joints.indexOf(rig.jointsByName.get("LowerArm_"+side));
  const hand=skin.joints.indexOf(rig.jointsByName.get("Hand_"+side));
  let last=0;
  for(let i=0;i<13*24;i++){
   const k=i*4;
   assert.equal(a.joints[k],lower);
   assert.equal(a.joints[k+1],hand);
   assert.ok(a.weights[k+1]>=last);
   last=a.weights[k+1];
  }
  assert.equal(last,1);
  for(const kind of ["idle","walk","pickup","lift","wave"]){
   const pose=poseFrontierRig(rig,kind,.82,"faceIdle",.82,{humanMotion:true,motionProgress:.48,hand:side==="R"?"right":"left"});
   const matrices=skin.joints.map((j,i)=>matMultiply(pose.world[j],skin.inverseBind[i]));
   const vertex=i=>[0,1,2].map(k=>[0,1].reduce((sum,j)=>{
    const m=matrices[a.joints[i*4+j]];
    return sum+a.weights[i*4+j]*(m[k]*a.positions[i*3]+m[k+4]*a.positions[i*3+1]+m[k+8]*a.positions[i*3+2]+m[k+12]);
   },0));
   for(let i=0;i<13*24;i++){
    const v=vertex(i),next=vertex(i+24);
    assert.ok(Math.hypot(...v.map((x,j)=>x-next[j]))<.035,kind);
   }
  }
 });
 test(side+" forearm roll preserves the complete hand transform",()=>{
  const node=n=>rig.nodes[rig.jointsByName.get(n+"_"+side)];
  const lower={...node("LowerArm")},hand={...node("Hand")};
  const matrix=n=>matTRS(n.translation,n.rotation,n.scale);
  const world=()=>matMultiply(matrix(lower),matrix(hand));
  for(const angle of [-1.3,-.3,.3,1.3]){
   hand.rotation=[0,Math.sin(angle/2),0,Math.cos(angle/2)];
   const before=world(),q=lower.rotation;
   shareWristRoll(lower,hand);
   assert.notDeepEqual(q,lower.rotation);
   assert.ok(world().every((v,i)=>Math.abs(v-before[i])<1e-6));
  }
 });
}
