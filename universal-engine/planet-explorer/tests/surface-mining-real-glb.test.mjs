import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig,poseFrontierRig} from "../frontier-animated.mjs";
for(const model of ["ren","lyra","mina","sera","noah","elio"]){
 test("V10 "+model+" actual mining rig has animated authored hand joints",()=>{
  const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/"+model+".glb.gz",import.meta.url))));
  assert.equal(rig.isV10,true);
  for(const [side,hand] of [["R","right"],["L","left"]]){
   const index=rig.jointsByName.get("Hand_"+side);
   assert(Number.isInteger(index));
   assert(Number.isInteger(rig.jointsByName.get("UpperArm_"+side)));
   assert(Number.isInteger(rig.jointsByName.get("LowerArm_"+side)));
   const lifted=poseFrontierRig(rig,"mine",.46,"faceIdle",.46,{motionProgress:.28,hand});
   const strike=poseFrontierRig(rig,"mine",1.12,"faceIdle",1.12,{motionProgress:.68,hand});
   assert(lifted.world.every(m=>m.every(Number.isFinite)));
   assert(strike.world.every(m=>m.every(Number.isFinite)));
   assert.notDeepEqual(lifted.world[index],strike.world[index]);
  }
 });
}
