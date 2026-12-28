// Reference-inspired, clothed avatar presets built on the six existing V10 rigs.
// IDs are stable save keys. They are not separate photorealistic GLB assets.
const profile=(label,base,age,scale,skin,hair,appearance,style=null)=>Object.freeze({
 label,base,age,scale,skin:Object.freeze(skin),hair:hair&&Object.freeze(hair),
 appearance:Object.freeze(appearance),style
});
// Appearance themes use existing garment geometry; the new fabric colours
// are applied to the main cloth mesh, not to skin, eyes or metal hardware.
export const AVATAR_STYLE_THEMES=Object.freeze({
 lightSpace:Object.freeze({label:"軽量宇宙服",outfit:"space",fabric:Object.freeze([.64,.70,.76])}),
 crew:Object.freeze({label:"艦内制服",outfit:"work",fabric:Object.freeze([.09,.19,.36])}),
 pilot:Object.freeze({label:"操縦士装備",outfit:"work",fabric:Object.freeze([.15,.18,.21])}),
 command:Object.freeze({label:"指揮・正装",outfit:"work",fabric:Object.freeze([.12,.12,.20])}),
 explorer:Object.freeze({label:"惑星探査服",outfit:"work",fabric:Object.freeze([.40,.28,.17])}),
 civilian:Object.freeze({label:"市民服",outfit:"casual",fabric:Object.freeze([.34,.38,.49])}),
 warm:Object.freeze({label:"暖色の市民服",outfit:"casual",fabric:Object.freeze([.52,.20,.24])}),
 ivory:Object.freeze({label:"淡色の正装",outfit:"casual",fabric:Object.freeze([.70,.59,.41])}),
 urban:Object.freeze({label:"都市ファッション",outfit:"casual",fabric:Object.freeze([.36,.22,.55])}),
 garden:Object.freeze({label:"園芸・生活服",outfit:"casual",fabric:Object.freeze([.25,.42,.22])})
});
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
 type19:profile("Type 19 — 高齢男性・白髪／落ち着いた正装","noah","senior",.95,[1.02,.96,.90],[.65,.65,.61],{hairStyle:"swept",hairLength:76,hairVolume:87,faceLength:109,faceWidth:105,eyeSize:85,noseSize:112,torsoWidth:115},"command"),
 type20:profile("Type 20 — 高齢女性・銀灰髪／暖色衣装","sera","senior",.84,[.84,.69,.55],[.36,.35,.32],{hairStyle:"bob",hairVolume:92,faceWidth:111,faceShape:70,eyeSize:85,noseShape:65,legLength:92,torsoWidth:113},"warm"),
 type21:profile("Type 21 — 高齢男性・白髪／大柄","elio","senior",1.00,[.76,.65,.49],[.68,.65,.60],{hairStyle:"swept",hairLength:78,faceWidth:113,noseSize:119,browSize:118,eyeSize:85,torsoWidth:120,armWidth:108},"ivory"),
 type22:profile("Type 22 — 高齢女性・銀髪ウェーブ","lyra","senior",.88,[.97,.90,.83],[.60,.57,.58],{hairStyle:"waves",hairLength:84,hairVolume:118,faceLength:105,eyeSize:91,faceWidth:103,torsoWidth:111},"garden"),
 type23:profile("Type 23 — 成人女性・黒髪ロング","lyra","adult",.96,[1.06,.96,.90],[.027,.019,.018],{hairStyle:"long",hairLength:127,hairVolume:105,faceWidth:91,faceLength:104,eyeSize:108,browShape:65},"civilian"),
 type24:profile("Type 24 — 成人女性・赤褐色ウェーブ","sera","adult",1.00,[1.12,1.02,.96],[.52,.17,.075],{hairStyle:"waves",hairLength:120,hairVolume:127,faceShape:54,eyeSize:112,noseSize:94},"crew"),
 type25:profile("Type 25 — 成人男性・ブロンド短髪","ren","adult",1.03,[1.10,.98,.90],[.58,.36,.16],{hairStyle:"quiff",hairVolume:125,faceWidth:99,faceShape:66,armWidth:108,torsoWidth:104},"lightSpace"),
 type26:profile("Type 26 — 成人男性・濃いカール風","noah","adult",1.03,[.57,.46,.39],[.028,.018,.013],{hairStyle:"waves",hairVolume:134,hairLength:80,faceWidth:109,noseShape:74,browSize:110,torsoWidth:111},"pilot"),
 type27:profile("Type 27 — 成人男性・がっしり体格","elio","adult",1.07,[.69,.55,.43],[.08,.04,.024],{hairStyle:"quiff",hairLength:77,faceWidth:113,faceShape:78,torsoWidth:120,armWidth:120,legWidth:115},"explorer"),
 type28:profile("Type 28 — 成人女性・黒髪ショートボブ","mina","adult",.92,[1.04,.96,.89],[.035,.022,.017],{hairStyle:"bob",hairLength:78,faceWidth:102,eyeSize:113,browSize:92,torsoWidth:94},"crew"),
 type29:profile("Type 29 — 成人女性・ダークブラウン","sera","adult",.95,[.73,.57,.45],[.17,.079,.042],{hairStyle:"waves",hairLength:113,hairVolume:123,faceWidth:108,eyeSize:104,noseShape:62,torsoWidth:108},"explorer"),
 type30:profile("Type 30 — 成人男性・ダークヘア／細身","ren","adult",.99,[.91,.76,.61],[.075,.043,.030],{hairStyle:"swept",hairLength:102,faceLength:109,faceWidth:92,noseSize:107,armWidth:88,torsoWidth:91},"command"),
 type31:profile("Type 31 — 成人女性・紫のサイバー風","mina","adult",.95,[1.05,.99,.98],[.30,.11,.51],{hairStyle:"bob",hairLength:92,hairVolume:118,faceShape:50,eyeSize:110},"urban"),
 type32:profile("Type 32 — 成人男性・ブルーグレー","noah","adult",1.02,[.92,.81,.72],[.22,.38,.57],{hairStyle:"quiff",hairVolume:132,faceWidth:98,eyeSize:104,torsoWidth:103},"urban"),
 type33:profile("Type 33 — 成人女性・ミントブルー","lyra","adult",.94,[1.07,.98,.94],[.20,.64,.61],{hairStyle:"long",hairLength:121,hairVolume:109,faceWidth:94,eyeSize:112},"civilian"),
 type34:profile("Type 34 — 青年女性・ローズヘア","mina","teen",.87,[1.04,.96,.92],[.60,.23,.37],{hairStyle:"bob",hairLength:110,hairVolume:116,eyeSize:115,faceWidth:99,headWidth:110,torsoWidth:90},"urban"),
 type35:profile("Type 35 — 青年男性・ライトグレー","ren","teen",.91,[1.03,.94,.86],[.54,.57,.62],{hairStyle:"swept",hairLength:106,eyeSize:106,faceWidth:96,headWidth:108,armWidth:90,torsoWidth:92},"civilian"),
 type36:profile("Type 36 — 子供・明るい金髪ショート","noah","child",.70,[1.12,1.01,.95],[.64,.44,.19],{hairStyle:"waves",hairLength:80,hairVolume:128,headWidth:120,headLength:115,legLength:80,torsoLength:84,eyeSize:118,faceWidth:105},"garden"),
 type37:profile("Type 37 — 子供・茶色のボブヘア","mina","child",.69,[.87,.73,.63],[.27,.12,.055],{hairStyle:"bob",hairLength:92,hairVolume:119,headWidth:120,headLength:114,legLength:80,torsoLength:82,eyeSize:117,faceShape:68},"warm")
});
export function avatarModelProfile(model){
 return Object.hasOwn(AVATAR_MODEL_PROFILES,model)?AVATAR_MODEL_PROFILES[model]:null;
}
export const avatarBaseModel=model=>avatarModelProfile(model)?.base||model;
export const avatarModelScale=model=>avatarModelProfile(model)?.scale||1;
export const avatarStyleTheme=model=>AVATAR_STYLE_THEMES[avatarModelProfile(model)?.style]||null;
export const avatarDefaultOutfit=model=>avatarStyleTheme(model)?.outfit||null;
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
 const fabric=/^(?:Survey jacket and trousers|Casual outfit|Pressure suit)$/i.test(n)?avatarStyleTheme(model)?.fabric:null;
 return {tint:isSkin?p.skin:[1,1,1],hair:null,fabric:fabric||null};
}
