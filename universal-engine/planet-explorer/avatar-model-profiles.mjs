// Reference-inspired, clothed avatar presets built on the six existing V10 rigs.
// IDs are stable save keys. They are not separate photorealistic GLB assets.
const profile=(label,base,age,scale,skin,hair,appearance)=>Object.freeze({
 label,base,age,scale,skin:Object.freeze(skin),hair:hair&&Object.freeze(hair),
 appearance:Object.freeze(appearance)
});
// Starting points for the existing independent appearance sliders.
// A user can combine groups or fine tune a single parameter after choosing.
const noseDefaults=Object.freeze({
 noseSize:100,noseShape:50,noseHeight:50,
 noseRoot:50,rootWidth:50,bridgeWidth:50,bridgeCurve:50,tipDepth:50,tipTilt:50,alaWidth:50,alaThickness:50,alaFlare:50,nostrilWidth:50,nostrilHeight:50,nostrilSpacing:50,nostrilTilt:50,columnLength:50,columnDepth:50,philtrumLength:50,philtrumAngle:50
});
const nose=values=>Object.freeze({...noseDefaults,...values});
export const facialTypes={
 eye:{
  "アーモンド":{eyeSize:102,eyeSpacing:57,eyeShape:52},
  "丸目":{eyeSize:117,eyeSpacing:54,eyeShape:46},
  "切れ長":{eyeSize:94,eyeSpacing:53,eyeShape:67},
  "たれ目":{eyeSize:105,eyeSpacing:56,eyeShape:29}
 },
 nose:{
  "自然な丸み":nose({noseSize:98,noseShape:54,noseHeight:56}),
  "細めの直線":nose({noseSize:93,noseShape:41,noseHeight:64,bridgeWidth:34,alaWidth:38}),
  "丸い鼻先":nose({noseSize:106,noseShape:69,noseHeight:50,alaThickness:67,tipDepth:58}),
  "直線的な鼻筋":nose({noseHeight:59,noseRoot:59,tipDepth:62,bridgeCurve:46}),
  "ハンプ":nose({noseRoot:48,bridgeCurve:87,noseHeight:63,tipDepth:60,tipTilt:41}),
  "弓状の鼻筋":nose({noseRoot:60,bridgeCurve:72,noseHeight:67,tipDepth:72,tipTilt:27,columnLength:62}),
  "上向きの鼻先":nose({tipTilt:83,tipDepth:58,bridgeCurve:28,nostrilHeight:62,columnLength:42}),
  "下向きの鼻先":nose({tipTilt:21,tipDepth:68,noseShape:56,columnLength:66,nostrilHeight:43}),
  "小ぶりな丸鼻":nose({noseSize:88,noseHeight:44,noseShape:62,tipTilt:66,alaWidth:40,nostrilWidth:39}),
  "横幅のある小鼻":nose({noseSize:104,alaWidth:82,alaFlare:76,alaThickness:63,nostrilSpacing:69,nostrilWidth:72,bridgeWidth:65}),
  "細い小鼻":nose({noseSize:92,noseShape:44,alaWidth:31,alaFlare:34,nostrilSpacing:36,nostrilWidth:42,bridgeWidth:40}),
  "低めの鼻根":nose({noseRoot:20,rootWidth:65,noseHeight:36,bridgeCurve:41,alaWidth:61,noseShape:59})
 },
 face:{
  "卵型":{faceWidth:98,faceLength:101,faceShape:39},
  "丸型":{faceWidth:106,faceLength:92,faceShape:51},
  "面長":{faceWidth:95,faceLength:113,faceShape:48},
  "角型":{faceWidth:106,faceLength:102,faceShape:75},
  "逆三角形":{faceWidth:101,faceLength:101,faceShape:19}
 }
};
function portrait(label,base,scale,skin,hair,contour,eye,style,custom){
 return profile(label,base,"adult",scale,skin,hair,{
  hairStyle:"original",...facialTypes.face[contour],...facialTypes.eye[eye],...facialTypes.nose[style],...custom
 });
}
// Identity stays on the model. Edits and old saves still use the same slider schema.
function character(preset,iris,lip,sculpt){
 return Object.freeze({...preset,sculpt:Object.freeze({...sculpt,iris:Object.freeze(iris),lip:Object.freeze(lip)})});
}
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
  {hairStyle:"original",hairLength:115,faceWidth:103,faceLength:94,faceShape:43,browShape:46,eyeSize:113,eyeSpacing:54,eyeShape:52,noseSize:94,noseShape:58,noseHeight:44,mouthSize:94,mouthShape:62}),
 type24:portrait("Type 24 — 広い小鼻・高い頬骨","sera",.98,[.49,.32,.25],[.018,.012,.010],"卵型","アーモンド","横幅のある小鼻",
  {cheekDepth:74,eyeOpening:58,noseRoot:40,lipDepth:71,mouthShape:74,mouthSize:111,nostrilTilt:65,hairStyle:"waves"}),
 type25:portrait("Type 25 — 直線鼻・面長","noah",1.03,[1.07,1.01,.96],[.31,.20,.11],"面長","切れ長","直線的な鼻筋",
  {eyeDepth:66,browRidge:68,eyeOpening:56,globeSize:50,noseRoot:72,philtrumLength:60,mouthShape:42,hairStyle:"swept"}),
 type26:portrait("Type 26 — 弓状の鼻筋・卵型","lyra",.98,[.85,.68,.54],[.045,.024,.016],"卵型","アーモンド","弓状の鼻筋",
  {eyeDepth:60,browRidge:63,browSize:112,eyeOpening:57,mouthShape:59,philtrumAngle:62,hairStyle:"long"}),
 type27:portrait("Type 27 — ハンプ・角型","elio",1.04,[.78,.60,.46],[.042,.021,.015],"角型","たれ目","ハンプ",
  {faceShape:57,faceWidth:101,browRidge:74,eyeDepth:69,cheekDepth:61,rootWidth:62,lipDepth:59,mouthSize:108,hairStyle:"quiff"}),
 type28:portrait("Type 28 — 上向きの鼻先・丸型","mina",.96,[.97,.85,.76],[.29,.12,.055],"丸型","丸目","上向きの鼻先",
  {eyeOpening:44,globeSize:55,browShape:63,philtrumLength:41,mouthShape:61,hairStyle:"bob"}),
 type29:portrait("Type 29 — 丸い鼻先・幅広の顎","ren",1.01,[.57,.41,.32],[.023,.014,.009],"角型","アーモンド","丸い鼻先",
  {faceWidth:104,faceShape:61,browRidge:67,alaWidth:71,nostrilWidth:66,columnDepth:62,lipDepth:73,mouthShape:64,mouthSize:113}),
 type30:portrait("Type 30 — 細い小鼻・面長","sera",1,[.60,.39,.30],[.024,.016,.012],"面長","切れ長","細い小鼻",
  {cheekDepth:81,eyeSpacing:60,eyeDepth:57,noseHeight:61,mouthShape:73,lipDepth:66,hairStyle:"waves"}),
 type31:portrait("Type 31 — 低めの鼻根・広い頬","ren",1.02,[.89,.74,.59],[.029,.018,.012],"丸型","切れ長","低めの鼻根",
  {faceLength:101,cheekDepth:72,browRidge:56,eyeOpening:43,nostrilTilt:35,alaFlare:64,philtrumAngle:40}),
 type32:portrait("Type 32 — 小ぶりな丸鼻・逆三角形","lyra",.95,[1.05,.91,.85],[.18,.075,.033],"逆三角形","たれ目","小ぶりな丸鼻",
  {eyeOpening:60,globeSize:54,browShape:59,lipDepth:53,mouthSize:96,hairStyle:"long"}),
 type33:portrait("Type 33 — 下向きの鼻先・面長","noah",1.05,[.81,.65,.51],[.09,.057,.032],"面長","アーモンド","下向きの鼻先",
  {browRidge:72,browSize:112,eyeDepth:63,eyeOpening:44,noseHeight:64,philtrumLength:61,mouthShape:47,hairStyle:"swept"}),
 type34:character(portrait("Type 34 — 澪・黒髪ロング","lyra",.97,[1.01,.91,.885],[.018,.012,.013],"卵型","アーモンド","細めの直線",
  {hairStyle:"long",hairLength:118,hairVolume:96,headWidth:96,faceWidth:99,faceLength:103,faceShape:43,cheekDepth:57,
   eyeSize:106,eyeShape:56,eyeSpacing:51,eyeOpening:55,browSize:96,browShape:55,eyeDepth:56,globeSize:52,
   noseSize:97,noseHeight:57,tipTilt:53,rootWidth:45,alaWidth:47,nostrilWidth:49,mouthSize:100,mouthShape:65,lipDepth:55}),
  [.080,.034,.021],[1.02,.69,.78],{cranium:"oval",cheek:2.4,tip:.05,arc:5.6,inset:2.7,jaw:2,chin:.65,tilt:.7}),
 type35:character(portrait("Type 35 — アイラ・赤銅色ボブ","mina",.96,[1.08,.967,.89],[.183,.053,.025],"卵型","たれ目","上向きの鼻先",
  {hairStyle:"bob",hairLength:105,hairVolume:94,headWidth:95,faceWidth:98,faceLength:104,faceShape:49,cheekDepth:62,
   eyeSize:109,eyeShape:40,eyeSpacing:49,eyeOpening:49,browSize:100,browShape:71,eyeDepth:62,
   noseSize:96,noseRoot:56,noseHeight:59,tipTilt:69,nostrilHeight:54,philtrumLength:48,mouthSize:105,mouthShape:67,lipDepth:60}),
  [.085,.148,.126],[.99,.79,.8],{cranium:"heart",wideTemples:true,cheek:3.2,tip:.45,arc:4.6,inset:3.15,jaw:3,chin:1.7,tilt:-.9}),
 type36:character(portrait("Type 36 — ナディア・ダークウェーブ","sera",1,[.54,.35,.255],[.018,.012,.009],"卵型","アーモンド","横幅のある小鼻",
  {hairStyle:"waves",hairLength:106,hairVolume:94,headWidth:96,faceShape:53,cheekDepth:72,faceLength:106,
   eyeSize:110,eyeShape:60,eyeSpacing:50,eyeOpening:51,browShape:62,eyeDepth:59,browRidge:57,
   noseRoot:38,noseHeight:47,tipTilt:48,alaWidth:71,lipDepth:71,mouthShape:75,mouthSize:112,philtrumLength:41}),
  [.129,.060,.021],[.79,.63,.72],{cranium:"diamond",cheek:3.7,tip:-6.4,arc:8.1,inset:2.7,jaw:4.3,chin:1,tilt:.8}),
 type37:character(portrait("Type 37 — レオン・ショート","elio",1.035,[.91,.775,.66],[.069,.038,.023],"面長","アーモンド","直線的な鼻筋",
  {hairStyle:"quiff",hairLength:91,hairVolume:100,torsoWidth:105,headWidth:92,faceWidth:96,faceLength:111,faceShape:56,
   eyeSize:103,eyeShape:46,eyeDepth:71,eyeSpacing:49,eyeOpening:51,browRidge:72,browSize:111,browShape:52,
   cheekDepth:65,noseRoot:62,tipDepth:59,bridgeCurve:56,noseHeight:55,lipDepth:53,mouthSize:106,mouthShape:57}),
  [.070,.117,.149],[.97,.90,.9],{cranium:"square",cheek:1.3,tip:-17,arc:1.1,inset:6.6,jaw:4.7,chin:3.2,tilt:-.55}),
 type38:character(portrait("Type 38 — エレナ・アッシュブロンド","lyra",.99,[1.04,.98,1.015],[.43,.327,.235],"逆三角形","アーモンド","細めの直線",
  {headWidth:96,faceWidth:98,faceLength:104,faceShape:40,cheekDepth:62,
   eyeSize:115,eyeSpacing:52,eyeOpening:47,eyeShape:64,eyeDepth:66,browSize:101,browRidge:58,browShape:50,
   noseSize:98,noseHeight:64,noseRoot:56,tipDepth:55,tipTilt:55,alaWidth:41,nostrilWidth:45,
   lipDepth:68,philtrumLength:53,mouthSize:112,mouthShape:69}),
  [.088,.133,.157],[1.089,.717,.79],{cranium:"diamond",cut:"curtain",cant:1.17,lipPad:.245,corner:-1.8,buccal:.9,freckles:.18,lash:.84,rose:.61,cheek:3.6,tip:.28,arc:5.55,inset:3.65,jaw:1.15,chin:1.45,tilt:.65}),
 type39:character(portrait("Type 39 — フィオナ・赤髪のサイドパート","mina",.982,[1.125,.978,.906],[.254,.059,.023],"卵型","アーモンド","直線的な鼻筋",
  {headWidth:98,faceWidth:101,faceLength:108,faceShape:56,cheekDepth:65,
   eyeSize:113,eyeOpening:49,eyeSpacing:50,eyeShape:55,eyeDepth:67,browRidge:60,browSize:96,browShape:73,
   noseSize:100,noseRoot:61,bridgeWidth:50,tipTilt:49,tipDepth:62,noseHeight:63,alaWidth:61,nostrilSpacing:58,nostrilWidth:57,nostrilTilt:44,
   mouthSize:107,mouthShape:63,lipDepth:59,philtrumLength:47}),
  [.114,.17,.125],[1.07,.68,.67],{cranium:"oval",wideTemples:true,cut:"side",cant:.58,lipPad:.17,corner:.49,buccal:-.94,freckles:1,lash:.56,rose:.46,cheek:3.25,tip:.42,arc:6.15,inset:3.4,jaw:4.55,chin:1.7,tilt:-.66}),
 type40:character(portrait("Type 40 — 凛・黒髪のまとめ髪","lyra",.957,[1.19,1.26,1.344],[.009,.009,.013],"卵型","たれ目","小ぶりな丸鼻",
  {headWidth:96,faceWidth:102,faceLength:99,faceShape:46,cheekDepth:53,
   eyeSize:115,eyeSpacing:55,eyeOpening:56,eyeShape:51,eyeDepth:49,browRidge:42,browShape:43,browSize:93,
   noseSize:96,noseRoot:42,tipDepth:47,noseHeight:52,tipTilt:58,alaWidth:52,nostrilWidth:46,nostrilSpacing:47,
   mouthSize:105,mouthShape:70,lipDepth:65,philtrumLength:45}),
  [.111,.138,.113],[1.055,.735,.81],{cranium:"heart",cut:"updo",cant:-.83,
   eyeSpan:.071,irisScale:1.10,browShift:2.8,browFade:.33,alarScale:.967,alarRoll:1,
   lipPad:.232,corner:-1.23,buccal:3.64,freckles:.27,lash:.66,rose:.56,
   cheek:1.1,tip:-1.35,arc:6.3,inset:2.25,jaw:2.4,chin:1.22,tilt:.29}),
 type41:character(portrait("Type 41 — 凛・柔らかな輪郭","lyra",.957,[1.137,1.22,1.314],[.008,.012,.014],"卵型","アーモンド","自然な丸み",
  {headWidth:95,faceWidth:99,faceLength:101,faceShape:44,cheekDepth:51,
   eyeSize:112,eyeSpacing:57,eyeOpening:41,eyeShape:48,eyeDepth:61,browRidge:35,browShape:37,browSize:89,
   noseSize:94,noseRoot:39,bridgeWidth:41,tipDepth:48,noseHeight:50,tipTilt:42,alaWidth:49,
   nostrilWidth:40,nostrilHeight:43,nostrilTilt:34,nostrilSpacing:47,alaThickness:54,
   mouthSize:100,mouthShape:59,lipDepth:60,philtrumLength:48}),
  [.099,.126,.107],[1.08,.695,.792],{cranium:"tapered",cut:"updo",wispy:true,softPortrait:true,cant:-1.08,
   eyeSpan:.04,irisScale:1.077,browShift:2.25,browFade:.68,alarScale:.949,alarRoll:1.25,
   lipPad:.211,corner:-1.1,buccal:2.53,freckles:.45,lash:.78,rose:.55,
   cheek:2.55,tip:-.84,arc:5.8,inset:2.43,jaw:1.85,chin:.19,tilt:.25})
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
