import test from "node:test";
import assert from "node:assert/strict";
import {gzipSync} from "node:zlib";
import {AVATAR_MODEL_PROFILES,avatarBaseModel,avatarModelScale,avatarOutfitAllowed,avatarMeshPalette,juvenileAvatar,JUVENILE_LOCKED_KEYS} from "../avatar-model-profiles.mjs";
import {AVATAR_V10_MODELS,AVATAR_V10_DEFAULTS,normalizeAvatarV10,normalizeAvatarRoster,fetchAvatarV10} from "../avatar-v10.mjs";
import {fromReviewStorage,exportReviewStorage} from "../avatar-review-parameters.mjs";
import {CITY_NPCS} from "../station-city.mjs";
import {portAvatarProfile} from "../port-avatar-profiles.mjs";

test("34 additional stable model IDs use existing GLBs; original six stay selectable",()=>{
 const ids=Array.from({length:34},(_,i)=>"type"+String(i+8).padStart(2,"0"));
 assert.deepEqual(Object.keys(AVATAR_MODEL_PROFILES).sort(),ids);
 assert.deepEqual(new Set(Object.keys(AVATAR_V10_MODELS)),new Set(["lyra","mina","sera","ren","noah","elio",...ids]));
 for(const id of ["lyra","mina","sera","ren","noah","elio"])assert.equal(avatarBaseModel(id),id);
 for(const [model,p] of Object.entries(AVATAR_MODEL_PROFILES)){
  const fit=normalizeAvatarV10("player",{model});
  assert.equal(fit.model,model);assert.equal(avatarBaseModel(model),p.base);
  assert.equal(fit.appearance.hairStyle,p.appearance.hairStyle);
  assert.ok(avatarModelScale(model)>.65&&avatarModelScale(model)<1.1);
  assert.deepEqual(normalizeAvatarV10("player",JSON.parse(JSON.stringify(fit))),fit);
 }
 assert.equal(normalizeAvatarRoster().navigator.model,AVATAR_V10_DEFAULTS.navigator);
 assert.equal(normalizeAvatarRoster().navigator.preserveOriginal,true);
 assert.equal(normalizeAvatarV10("player",{model:"classic"}).model,"classic");
});
test("juvenile models remain clothed, even with imported study settings; adult crew stay adult",()=>{
 for(const model of ["type11","type12","type13","type14"]){
  assert.ok(juvenileAvatar(model));
  for(const outfit of ["base","swim"]){
   assert.equal(avatarOutfitAllowed(model,outfit),false);
   const fit=normalizeAvatarV10("player",{model,outfit,appearance:{outfit,chestSize:150,glutesSize:150},anatomy:{layer:"xray"}});
   assert.equal(fit.outfit,"casual");assert.equal(fit.appearance.outfit,"casual");
   assert.equal(fit.appearance.chestSize,60);assert.equal(fit.appearance.glutesSize,60);
   assert.equal(fit.anatomy.layer,"skin");
   assert.notEqual(normalizeAvatarV10("navigator",{model}).model,model);
  }
 }
 assert.ok(JUVENILE_LOCKED_KEYS.includes("chestSize"));
 assert.equal(normalizeAvatarV10("player",{model:"type17",outfit:"work"}).outfit,"work");
});
test("presets change only skin/hair palette, not garment colors",()=>{
 assert.notDeepEqual(avatarMeshPalette("type09","Face and skull").tint,[1,1,1]);
 assert.deepEqual(avatarMeshPalette("type15","Layered hair").hair,[.43,.43,.42]);
 assert.deepEqual(avatarMeshPalette("type09","Palm_L").tint,avatarMeshPalette("type09","Face and skull").tint);
 assert.deepEqual(avatarMeshPalette("type09","Finger_Index_Tip_R").tint,avatarMeshPalette("type09","Face and skull").tint);
 assert.deepEqual(avatarMeshPalette("type09","Work uniform").tint,[1,1,1]);
 assert.equal(avatarMeshPalette("lyra","Layered hair").hair,null);
});
test("existing review JSON schema round-trips variant-specific settings",()=>{
 const fit=normalizeAvatarV10("player",{model:"type08",appearance:{hairStyle:"bob",faceWidth:111}});
 const json=exportReviewStorage({player:fit});
 assert.equal(fromReviewStorage(JSON.stringify(json),"type08").faceWidth,111);
});
test("city has varied ages without changing resident identity or schedules",()=>{
 const fits=CITY_NPCS.map(n=>normalizeAvatarV10("port:"+n.id,portAvatarProfile(n.id)));
 assert.equal(fits.length,37);
 assert.equal(new Set(fits.map(f=>f.model)).size,17);
 assert.ok(fits.some(f=>juvenileAvatar(f.model)));
 assert.equal(avatarModelScale(portAvatarProfile("hana").model),.71);
 assert.equal(juvenileAvatar(portAvatarProfile("officer-D-01").model),false);
});
test("aliases share the existing compressed asset request",async()=>{
 const calls=[];const original=globalThis.fetch;
 globalThis.fetch=async url=>{calls.push(String(url));return new Response(gzipSync(Buffer.from("GLB fixture")));};
 try{
  const [a,b]=await Promise.all([fetchAvatarV10("type08"),fetchAvatarV10("lyra")]);
  assert.equal(a,b);assert.equal(calls.length,1);assert.match(calls[0],/lyra\.glb\.gz/);
  assert.equal(Buffer.from(a).toString(),"GLB fixture");
 }finally{globalThis.fetch=original;}
});
