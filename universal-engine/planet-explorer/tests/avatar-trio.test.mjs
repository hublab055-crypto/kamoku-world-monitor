import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {AVATAR_V10_MODELS,normalizeAvatarRoster,normalizeAvatarV10} from "../avatar-v10.mjs";
import {avatarModelProfile,avatarModelAllowed} from "../avatar-model-profiles.mjs";
import {exportReviewStorage,fromReviewStorage} from "../avatar-review-parameters.mjs";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {SkinnedFrontierAsset} from "../frontier-skinned-renderer.mjs";

const trio=["type38","type39","type40"];

test("three selectable adult portraits coexist in a saved crew and separate editor records",()=>{
 const roster=normalizeAvatarRoster({
  player:{model:"type26",appearance:{faceWidth:104,hairStyle:"long"}},
  navigator:{model:"type38"},engineer:{model:"type39"},communications:{model:"type40"}
 });
 const roles=["navigator","engineer","communications"];
 for(const [index,model] of trio.entries()){
  const profile=avatarModelProfile(model),role=roles[index],fit=roster[role];
  assert.equal(AVATAR_V10_MODELS[model],profile.label);
  assert.equal(profile.age,"adult");
  assert.ok(avatarModelAllowed(role,model)&&avatarModelAllowed("player",model));
  assert.equal(fit.model,model);
  assert.equal(fit.preserveOriginal,false);
  for(const [key,value] of Object.entries(profile.appearance))assert.equal(fit.appearance[key],value,key);
  fit.appearance.noseHeight=42+index;
 }
 assert.equal(roster.player.model,"type26");
 assert.equal(roster.player.appearance.faceWidth,104);
 assert.deepEqual(normalizeAvatarRoster(JSON.parse(JSON.stringify(roster))),roster);
 const exported=JSON.stringify(exportReviewStorage(roster));
 for(const role of roles)assert.deepEqual(fromReviewStorage(exported,roster[role].model),roster[role].appearance);
});

// Exercise the renderer's actual shape and blink/smile buffer updates without
// a graphics context. Lyra is shared by two new characters and the original.
function fixture(base){
 const url=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
 const rig=parseFrontierRig(gunzipSync(readFileSync(url)));
 const parts=[...portraitMeshes(rig).values()];
 const buffers=["positions","normals","colors","uv","joints","weights","morph0","morph1"];
 function stream(source){
  const mesh={source,buffers},gpu={};
  let active;
  const gl={
   bindBuffer(target,buffer){active=buffer;},
   bufferSubData(target,offset,values){gpu[active]=values.slice();}
  };
  return fit=>{
   SkinnedFrontierAsset.prototype.applyFace.call({gl,rig},mesh,fit);
   return {...gpu};
  };
 }
 return {mm:rig.faceLandmarks[0]/1000,skull:stream(parts.find(m=>m.nares)),eyes:stream(parts.find(m=>m.cavities))};
}

test("hair and colours aside, all three portraits have distinct contours and working facial morphs",()=>{
 const rigs=new Map(),signatures=[];
 for(const model of trio){
  const {base}=avatarModelProfile(model);
  if(!rigs.has(base))rigs.set(base,fixture(base));
  const {mm,skull,eyes}=rigs.get(base),fit=normalizeAvatarV10("player",{model});
  const p=skull(fit).positions,face=eyes(fit);
  assert.ok(p.every(Number.isFinite)&&face.positions.every(Number.isFinite));
  // The V10 grid has 80 columns per row. Compare the jaw angle, cheek
  // projection and tip-to-root depth in each rig's unscaled head frame.
  const z=(r,c=0)=>p[3*(80*r+c)+2]/mm;
  const signature=[p[3*(80*12+20)]/mm,z(27,8),z(25)-z(34)];
  for(const previous of signatures)assert.ok(signature.some((v,k)=>Math.abs(v-previous[k])>1));
  signatures.push(signature);
  // Sample the lid and lip rings outside the shader's eyeball clipping data.
  assert.ok(Math.abs(face.morph0[3*611+1])>mm);
  assert.ok(face.morph1.subarray(3*2100,3*3045).some(v=>Math.abs(v)>mm));
 }
});

test("switching between two shared-rig presets and the original officer restores the correct geometry",()=>{
 const {skull}=fixture("lyra");
 const original=normalizeAvatarV10("navigator");
 const first=normalizeAvatarV10("navigator",{model:"type38"});
 const second=normalizeAvatarV10("navigator",{model:"type40"});
 const a=skull(first),b=skull(second);
 assert.notDeepEqual(a.positions,b.positions);
 const restored=skull(original);
 assert.notDeepEqual(restored.positions,b.positions);
 const again=skull(first);
 assert.deepEqual(again.positions,a.positions);
 assert.deepEqual(again.colors,a.colors);
});
