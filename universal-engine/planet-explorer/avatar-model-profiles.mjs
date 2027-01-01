// Reference-inspired, clothed avatar presets built on the six existing V10 rigs.
// IDs are stable save keys. They are not separate photorealistic GLB assets.
const profile=(label,base,age,scale,skin,hair,appearance)=>Object.freeze({
 label,base,age,scale,skin:Object.freeze(skin),hair:hair&&Object.freeze(hair),
 appearance:Object.freeze(appearance)
});
// Starting points for the existing independent appearance sliders.
// A user can combine groups or fine tune a single parameter after choosing.
export const facialTypes={
 eye:{
  "アーモンド":{eyeSize:102,eyeSpacing:57,eyeShape:52},
  "丸目":{eyeSize:117,eyeSpacing:54,eyeShape:46},
  "切れ長":{eyeSize:94,eyeSpacing:53,eyeShape:67},
  "たれ目":{eyeSize:105,eyeSpacing:56,eyeShape:29}
 },
 nose:{
  "自然な丸み":{noseSize:98,noseShape:54,noseHeight:56},
  "細めの直線":{noseSize:93,noseShape:41,noseHeight:64},
  "丸い鼻先":{noseSize:106,noseShape:69,noseHeight:50}
 },
 face:{
  "卵型":{faceWidth:98,faceLength:101,faceShape:39},
  "丸型":{faceWidth:106,faceLength:92,faceShape:51},
  "面長":{faceWidth:95,faceLength:113,faceShape:48},
  "角型":{faceWidth:106,faceLength:102,faceShape:75},
  "逆三角形":{faceWidth:101,faceLength:101,faceShape:19}
 }
};
export const AVATAR_MODEL_PROFILES=Object.freeze({
 type08:profile("Type 08 — 成人・ロングヘア","lyra","adult",.96,[1.03,.97,.93],[.10,.055,.035],{hairStyle:"long",hairLength:130,faceWidth:94,eyeSize:105,torsoWidth:96}),
 type09:profile("Type 09 — 中年・ウェーブヘア","sera","middle",.97,[.61,.49,.41],[.050,.027,.016],{hairStyle:"waves",hairVolume:134,faceWidth:108,noseShape:70,torsoWidth:105}),
 type10:profile("Type 10 — 成人・長髪","elio","adult",1.04,[.82,.69,.56],[.045,.025,.015],{hairStyle:"long",hairLength:130,hairVolume:115,faceShape:68,torsoWidth:106,armWidth:108}),
 type11:profile("Type 11 — 子供・ボブヘア","mina","child",.71,[1.02,.95,.89],[.045,.028,.018],{hairStyle:"bob",headWidth:120,headLength:114,legLength:80,torsoLength:83,eyeSize:116,faceShape:68}),
 type12:profile("Type 12 — 子供・短髪","ren","child",.73,[.55,.44,.38],[.035,.020,.012],{hairStyle:"waves",hairLength:75,hairVolume:120,headWidth:120,headLength:112,legLength:80,torsoLength:84,eyeSize:113,faceWidth:105}),
 type13:profile("Type 13 — 青年・ウェーブヘア","sera","teen",.88,[.86,.73,.62],[.075,.040,.023],{hairStyle:"waves",hairLength:115,faceWidth:96,eyeSize:108,headWidth:109,legLength:93,torsoWidth:90}),
 type14:profile("Type 14 — 青年・ショートヘア","noah","teen",.90,[1.00,.91,.83],[.10,.054,.029],{hairStyle:"swept",hairLength:85,faceWidth:96,eyeSize:107,headWidth:108,torsoWidth:90,armWidth:86}),
 type15:profile("Type 15 — 高齢者・銀髪ボブ","mina","senior",.90,[.99,.93,.88],[.43,.43,.42],{hairStyle:"bob",hairVolume:112,faceLength:106,eyeSize:88,browSize:88,torsoWidth:107,legWidth:91}),
 type16:profile("Type 16 — 高齢者・銀髪ショート","noah","senior",.95,[.57,.47,.41],[.43,.43,.42],{hairStyle:"swept",hairLength:75,eyeSize:85,faceShape:64,faceLength:110,torsoWidth:98,legWidth:88,armWidth:91}),
 type17:profile("Type 17 — 中年・ブロンド","lyra","middle",.96,[1.08,1.01,.95],[.61,.39,.18],{hairStyle:"waves",hairLength:106,hairVolume:120,faceWidth:104,eyeSize:94,torsoWidth:108}),
 type18:profile("Type 18 — 中年・ショートヘア","elio","middle",1.02,[.89,.77,.66],[.15,.085,.046],{hairStyle:"quiff",faceShape:72,faceLength:109,browSize:113,torsoWidth:110,armWidth:111}),
 type19:profile("Type 19 — 黒髪・卵型","lyra","adult",.96,[1.03,.97,.95],[.017,.010,.009],
  {hairStyle:"long",hairLength:120,hairVolume:97,...facialTypes.face["卵型"],browSize:97,browShape:43,...facialTypes.eye["アーモンド"],...facialTypes.nose["自然な丸み"],mouthSize:103,mouthShape:68}),
 type20:profile("Type 20 — 栗髪・面長","sera","adult",.98,[1.04,1,.96],[.23,.12,.064],
  {hairStyle:"swept",faceWidth:96,faceLength:109,faceShape:45,browShape:61,eyeShape:49,eyeSpacing:53,noseHeight:61,noseShape:43,mouthSize:105,mouthShape:59}),
 type21:profile("Type 21 — 淡い金髪・頬骨の高い顔","lyra","middle",.97,[1.06,1.01,.97],[.54,.36,.20],
  {hairStyle:"waves",hairVolume:115,faceWidth:103,faceLength:106,faceShape:58,browShape:60,eyeSize:95,eyeShape:44,noseHeight:57,noseSize:103,mouthSize:109,mouthShape:45}),
 type22:profile("Type 22 — 白髪交じり・角型","noah","middle",1,[.98,.95,.91],[.26,.244,.225],
  {hairStyle:"swept",hairLength:79,faceWidth:105,faceShape:72,browSize:113,browShape:43,eyeSize:93,eyeSpacing:47,eyeShape:43,noseSize:110,noseShape:60,noseHeight:58,mouthShape:40}),
 type23:profile("Type 23 — 黒髪・丸顔","mina","adult",.95,[1.03,.98,.97],[.036,.021,.023],
  {hairStyle:"original",hairLength:115,faceWidth:103,faceLength:94,faceShape:43,browShape:46,eyeSize:113,eyeSpacing:54,eyeShape:52,noseSize:94,noseShape:58,noseHeight:44,mouthSize:94,mouthShape:62})
});
export function avatarModelProfile(model){
 return Object.hasOwn(AVATAR_MODEL_PROFILES,model)?AVATAR_MODEL_PROFILES[model]:null;
}
export const avatarBaseModel=model=>avatarModelProfile(model)?.base||model;
export const avatarModelScale=model=>avatarModelProfile(model)?.scale||1;
export const juvenileAvatar=model=>["child","teen"].includes(avatarModelProfile(model)?.age);
export const avatarModelAllowed=(id,model)=>!juvenileAvatar(model)||id==="player"||id==="companion"||String(id).startsWith("port:");
export const avatarOutfitAllowed=(model,outfit)=>!juvenileAvatar(model)||["work","casual","space"].includes(outfit);
export const avatarSafeOutfit=(model,outfit)=>avatarOutfitAllowed(model,outfit)?outfit:"casual";
// Juvenile presets are clothed, stylised proportions only, with adult study
// and localized torso volume settings excluded even when importing JSON.
export const JUVENILE_LOCKED_KEYS=Object.freeze(["chest","abdomen","glutes"].flatMap(k=>[k+"Size",k+"Shape",k+"Firmness"]));
export function avatarSafeAppearance(model,appearance){
 if(!juvenileAvatar(model))return appearance;
 const fixed={chestSize:60,chestShape:50,chestFirmness:100,
  abdomenSize:85,abdomenShape:50,abdomenFirmness:100,glutesSize:60,glutesShape:50,glutesFirmness:100,
  outfit:avatarSafeOutfit(model,appearance?.outfit||"casual")};
 if(appearance&&Object.entries(fixed).every(([key,value])=>appearance[key]===value))return appearance;
 return {...appearance,...fixed};
}
// Skin and hair meshes only: never tint clothes or eyeballs.
export function avatarMeshPalette(model,name){
 const p=avatarModelProfile(model);if(!p)return {tint:[1,1,1],hair:null};
 const n=String(name||"");
 if(/hair/i.test(n)&&!/(lash|brow)/i.test(n))return {tint:[1,1,1],hair:p.hair};
 const isSkin=/^(Face and skull|Neck and ears)$/i.test(n)||/^(?:Palm|Thumb|Finger|Knuckle)_/i.test(n)||/(?:hand skin|hands|hand detail|generated (?:full body|foot) skin)/i.test(n);
 return {tint:isSkin?p.skin:[1,1,1],hair:null};
}
