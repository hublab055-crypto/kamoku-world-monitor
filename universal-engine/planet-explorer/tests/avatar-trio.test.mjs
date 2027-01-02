import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {AVATAR_V10_MODELS,normalizeAvatarRoster,normalizeAvatarV10} from "../avatar-v10.mjs";
import {avatarModelProfile,avatarModelAllowed,avatarMeshPalette} from "../avatar-model-profiles.mjs";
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
 const head=parts.find(m=>m.nares);
 return {mm:rig.faceLandmarks[0]/1000,nares:head.nares,skull:stream(head),eyes:stream(parts.find(m=>m.cavities))};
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

test("Rin's flatter brow, lid seal and recessed alae survive a saved fit",()=>{
 const {mm,nares,eyes,skull}=fixture("lyra");
 const saved=normalizeAvatarV10("player",{model:"type40"});
 saved.appearance.noseHeight=54;
 const fit=normalizeAvatarV10("player",JSON.parse(JSON.stringify(saved)));
 assert.deepEqual(fit,saved);
 const {positions:p,morph0:blink}=eyes(fit);
 for(const start of [0,1050]){
  // 35 columns run in opposite directions on the left and right.
  const y=(row,c)=>3*(start+row*35+(start?c:34-c))+1;
  const brow=c=>p[y(26,c)];
  assert.ok(brow(17)>brow(9)&&brow(17)>brow(25),"arch clears the medial third");
  const span=Math.abs(p[y(17,34)-1]-p[y(17,0)-1])/mm;
  for(const c of [4,11,17,24,30]){
   const top=y(18,c),bottom=y(17,c);
   const gap=p[top]-p[bottom];
   const closed=(gap+blink[top]-blink[bottom])/mm;
   assert.ok(gap>0&&closed<=0&&closed>-1,"the two margins meet on a blink");
   if(c===17)assert.ok(span>2.6*gap/mm&&span<2.9*gap/mm,"almond opening");
  }
 }
 const head=skull(fit).positions;
 const wide=skull({...fit,appearance:{...fit.appearance,alaWidth:85}}).positions;
 for(const end of nares){
  const wing=3*(end-84+5),outer=3*(end-56+5),inner=3*(end-56+12);
  assert.ok(Math.abs(wide[wing])>Math.abs(head[wing])+mm,"alar width is still adjustable");
  assert.ok(head[inner+1]>head[outer+1]+1.8*mm,"opening slopes down toward the wing");
  assert.ok(head[outer+2]>head[3*end+2],"recessed cavity");
 }
});

test("Rin's lighter complexion matches the neck and hands without bleaching the hair or eyes",()=>{
 const tint=name=>avatarMeshPalette("type40",name).tint;
 const skin=tint("Face and skull");
 assert.ok(skin.every(v=>v>1.1));
 for(const name of ["Neck and ears","Palm_L","Finger_R"])assert.deepEqual(tint(name),skin);
 for(const name of ["Eyes, brows and lips","Layered hair","Work jacket"])assert.deepEqual(tint(name),[1,1,1]);
 assert.ok(avatarModelProfile("type40").hair.every(v=>v<.02));
});

test("both Rin sculpts survive saves and switching on the same Lyra mesh",()=>{
 const roster=normalizeAvatarRoster({player:{model:"type41"},navigator:{model:"type40"}});
 const {player:next,navigator:old}=normalizeAvatarRoster(JSON.parse(JSON.stringify(roster)));
 assert.equal(next.model,"type41");
 assert.equal(old.model,"type40");
 const saved=JSON.stringify(exportReviewStorage(roster));
 for(const fit of [old,next])assert.deepEqual(fromReviewStorage(saved,fit.model),fit.appearance);
 const {eyes,skull,mm}=fixture("lyra");
 const a=eyes(old).positions,before=skull(old).positions;
 const {positions:b,morph0:blink,morph1:smile}=eyes(next),after=skull(next).positions;
 const mouth=p=>Math.abs(p[3*2414]-p[3*2380]);
 assert.ok(mouth(b)<mouth(a)*.94,"shorter lip seam");
 for(const start of [0,1050]){
  const upper=3*(start+647)+1,lower=3*(start+612)+1;
  const gap=b[upper]-b[lower];
  assert.ok(gap>0&&gap<a[upper]-a[lower]);
  assert.ok(Math.abs(gap+blink[upper]-blink[lower])<mm);
 }
 assert.ok(smile.subarray(3*2100,3*3045).some(v=>Math.abs(v)>mm));
 assert.ok(after.some((v,i)=>Math.abs(v-before[i])>2*mm));
 assert.deepEqual(skull(old).positions,before);
 assert.deepEqual(eyes(old).positions,a);
});
