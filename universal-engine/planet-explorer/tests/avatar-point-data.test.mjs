import test from "node:test";
import assert from "node:assert/strict";
import {normalizeFacePoints,pointLimits} from "../avatar-point-data.mjs";
import {exportFaceText,importFaceText} from "../avatar-point-text.mjs";
import {normalizeAvatarRoster,normalizeAvatarV10} from "../avatar-v10.mjs";
import {facialParts,partControls} from "../avatar-review-parameters.mjs";

const model="type41";
const edits={eyeUpper:[.1,-.3,0],lipCorner:[-1.2,.4,1],noseRoot:[0,-.6,2.5]};

test("all 68 handles enforce their axes and millimetre limits",()=>{
 const groups=[
  [["eyeInner","eyeUpperIn","eyeUpper","eyeUpperOut","eyeOuter","eyeLowerOut","eyeLower","eyeLowerIn"],[2,1.8,0]],
  [["lipBow","lipUpperSide","lipCorner","lipLowerSide"],[3,2,2]],
  [["lipCenterTop","lipBottom","lipSeam"],[0,2,2]],
  [["noseWing","nostrilInner","nostrilOuter"],[2,2,3]],
  [["noseRoot","noseBridge","noseTip","noseBase"],[0,2,3]],
  [["eyeUpperA","eyeUpperB","eyeUpperC","eyeUpperD","eyeLowerA","eyeLowerB","eyeLowerC","eyeLowerD"],[1.5,1.5,0]],
  [["lipTopIn","lipTopOut","lipEdge","lipLowerIn","lipLowerOut","lipSeamSide"],[2,2,2]],
  [["noseUpper","noseLower"],[0,2,2]],
  [["noseSide","noseAlar","nostrilTop"],[2,2,2]],
  [["contourForehead","contourTemple","contourZygoma","contourMid","contourJaw","contourAngle","contourLower","contourChinSide","contourChinCurve"],[5,5,5]],
  [["contourChin"],[0,5,5]],
  [["cheekHigh","cheekOuter","cheekInner","cheekApple","cheekSide","cheekHollow","cheekLower","cheekMouth"],[4,4,4]],
  [["browInner","browUpperIn","browUpper","browArch","browTail","browLowerOut","browLower","browLowerIn","browLowerStart"],[2,2.5,0]]
 ];
 const points=Object.fromEntries(groups.flatMap(([keys,max])=>keys.map(k=>[k,max])));
 assert.equal(Object.keys(points).length,68);
 const fit=normalizeAvatarV10("player",{model,points});
 const restored=importFaceText(exportFaceText(fit),normalizeAvatarV10("player",{model}));
 assert.deepEqual(restored.points,points);
 assert.deepEqual(normalizeAvatarV10("player",restored).points,points);
 for(const [keys,max] of groups)for(const key of keys){
  assert.deepEqual(pointLimits(key),max,key);
  for(const sign of [-1,1]){
   const limit={[key]:max.map(n=>n*sign||0)};
   const excess={[key]:max.map(n=>(n+.1)*sign)};
   assert.deepEqual(normalizeFacePoints(excess),limit,key);
   assert.deepEqual(normalizeFacePoints(limit,true),limit,key);
   assert.throws(()=>normalizeFacePoints(excess,true),Error,key);
  }
 }
});

test("saves retain only known, finite, nonzero triples at 0.1 mm precision",()=>{
 const bad=[null,undefined,[],42,"{}",{unknown:[1,2,3]},JSON.parse('{"__proto__":[0,1,0]}'),
  ...[0,null,{},[1,2],[0,1,0,1],["1",1,0],[NaN,0,0],[0,Infinity,0]].map(eyeOuter=>({eyeOuter}))];
 for(const value of bad){
  assert.deepEqual(normalizeFacePoints(value),{});
  assert.throws(()=>normalizeFacePoints(value,true));
 }
 const input={eyeInner:[-.04,.04,0],eyeOuter:[0,0,0],lipBow:[-.46,1.24,.01],noseBridge:[1,1],...edits};
 const clean=normalizeFacePoints(input);
 assert.deepEqual(clean,{lipBow:[-.5,1.2,0],...edits});
 assert.notEqual(clean.eyeUpper,input.eyeUpper);
 assert.deepEqual(normalizeFacePoints(clean,true),clean);
});

test("UE-FACE/1 round-trips all portrait sliders, hairstyle and edits without copying other settings",()=>{
 const from=normalizeAvatarV10("player",{model,outfit:"space",points:edits,body:{height:12}});
 const to=normalizeAvatarV10("player",{model,outfit:"casual",points:{noseBase:[0,1,0]},body:{height:-25}});
 const sliders={};
 for(const part of [...facialParts,"head","hair"]){
  for(const {key,min,max} of partControls[part].controls){
   sliders[key]=to.appearance[key]===max?min:max;
  }
 }
 Object.assign(from.appearance,sliders,{hairStyle:"bob",torsoWidth:117});
 const before=structuredClone(to);
 const text=exportFaceText(from);
 assert.deepEqual(JSON.parse(text),{format:"UE-FACE/1",model,hairStyle:"bob",sliders,points:edits});
 const result=importFaceText(" \n"+text+"\n",to);
 assert.deepEqual(to,before);
 assert.deepEqual(result,{...before,appearance:{...before.appearance,...sliders,hairStyle:"bob"},points:edits});
 assert.equal(exportFaceText(normalizeAvatarV10("player",result)),text);
 const reset=importFaceText(exportFaceText(normalizeAvatarV10("player",{model})),result);
 assert.ok(!Object.hasOwn(normalizeAvatarV10("player",reset),"points"));
});

test("invalid or incompatible presets fail without partial application",()=>{
 const fit=normalizeAvatarV10("player",{model,points:edits});
 const original=structuredClone(fit);
 const data=JSON.parse(exportFaceText(fit));
 const variations=[
  {model:"type40"},{model:null},{format:"UE-FACE/2"},{hairStyle:"toString"},
  {sliders:{}},...[0,127,100.1,"100",null].map(eyeSize=>({sliders:{...data.sliders,eyeSize}})),
  {points:null},{points:{invalid:[0,1,0]}},{points:{eyeUpper:[0,0,.1]}},
  {points:{lipSeam:[1,0,0]}},{points:{noseWing:[0,0,3.1]}},{points:{noseRoot:[0,"1",2]}}
 ];
 for(const text of [" ","{","null",JSON.stringify(data)+" ".repeat(16000),
  ...variations.map(patch=>JSON.stringify({...data,...patch}))]){
  assert.throws(()=>importFaceText(text,fit));
  assert.deepEqual(fit,original);
 }
});

test("V10 roster persistence isolates each person's edits and leaves legacy records unchanged",()=>{
 const legacy={player:{model,face:{eyeSize:6}},navigator:{model:"lyra"},engineer:{model,body:{waist:4}}};
 const before=normalizeAvatarRoster(legacy);
 for(const fit of Object.values(before))assert.ok(!Object.hasOwn(fit,"points"));
 const edited=normalizeAvatarRoster({...legacy,player:{...legacy.player,points:edits}});
 assert.deepEqual(edited,{...before,player:{...before.player,points:edits}});
 assert.deepEqual(normalizeAvatarRoster(JSON.parse(JSON.stringify(edited))),edited);
 assert.deepEqual(normalizeAvatarV10("player",{model:"classic",points:edits}),normalizeAvatarV10("player",{model:"classic"}));
 assert.equal(normalizeAvatarV10("player",{model:"not-found",points:edits}).points,undefined);
});
