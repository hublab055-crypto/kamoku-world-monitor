import {fitSpheres} from "../avatar-cavities.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes,hasPortraitGrid} from "../avatar-portrait.mjs";
import {buildEyePalette} from "../avatar-eye-contact.mjs";
import {refineAvatarFace} from "../avatar-detail.mjs";
const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/lyra.glb.gz",import.meta.url))));
test("near portrait preserves rest meshes, expression order and gaze anchors",()=>{
 const eyes=rig.primitives.find(hasPortraitGrid);
 const palette=buildEyePalette(eyes);
 const before=eyes.arrays.positions.slice();
 const layers=portraitMeshes(rig);
 assert.equal(layers.size,4);
 assert.deepEqual(eyes.arrays.positions,before);
 assert.deepEqual(buildEyePalette(layers.get(eyes)).starts,palette.starts);
 for(const [part,detail] of layers){
  if(part===eyes){
   assert.ok(detail.indices.length>part.indices.length+540);
   assert.deepEqual(detail.indices.subarray(0,10608),part.indices.subarray(0,10608));
   assert.ok(!detail.indices.some(i=>i>=3045&&i<3360));
   assert.deepEqual(detail.arrays.weights.subarray(0,part.arrays.weights.length),part.arrays.weights);
   assert.ok(detail.indices.every(i=>i<detail.arrays.positions.length/3));
   for(let i=3360;i<3660;i+=5){
    const y=3*i+1,tip=y+12;
    assert.ok(detail.arrays.positions[tip]>detail.arrays.positions[y]);
    assert.ok(detail.arrays.positions[tip]+detail.arrays.morph0[tip]<detail.arrays.positions[y]+detail.arrays.morph0[y]);
   }
  }else{
   if(detail.jaw){
    // 20 triangles at the mouth, 48 in the nasal patches, then two
    // 14-segment vestibules with six annuli and one closed base each.
    assert.equal(detail.indices.length,part.indices.length+3*(2*14*13-20-48));
    assert.deepEqual(detail.arrays.weights.subarray(0,part.arrays.weights.length),part.arrays.weights);
   }else{
    assert.equal(detail.indices,part.indices);
    assert.equal(detail.arrays.weights,part.arrays.weights);
   }
  }
  if(part.name==="Layered hair"){
   assert.equal(detail.arrays.positions,part.arrays.positions);
   assert.ok(detail.arrays.uv.every(Number.isFinite));
   assert.ok(detail.arrays.uv.filter(x=>x!==0).length>part.arrays.uv.length*.9);
   continue;
  }
  assert.equal(detail.names,part.names);
  assert.notDeepEqual(detail.arrays.positions,part.arrays.positions);
  const a=refineAvatarFace(detail).arrays;
  for(const k of ["normals","colors","positions","morph0","morph1"])assert.ok(a[k].every(Number.isFinite));
  if(part===eyes)for(const k of ["morph0","morph1"]){
   assert.ok(a[k].some(v=>Math.abs(v)>.001));
   assert.notDeepEqual(a[k],part.arrays[k]);
  }
 }
});
test("unrecognized topology and missing landmarks fall back safely",()=>{
 assert.equal(portraitMeshes({isV10:true,primitives:[]}).size,0);
 assert.equal(portraitMeshes({...rig,primitives:[]}).size,0);
 assert.equal(hasPortraitGrid({...rig.primitives.find(hasPortraitGrid),gaze:null}),false);
});
test("closed globe rims, speech weights and dental arches",()=>{
 const layers=portraitMeshes(rig),face=layers.get(rig.primitives.find(hasPortraitGrid));
 const {globes,teeth,tongue,mouthStart}=face.cavities,a=face.arrays;
 assert.equal(globes.length,2);
 for(const [eye,{first,pole}] of globes.entries()){
  const front=eye*1050+227;
  assert.ok(a.positions[pole*3+2]<a.positions[front*3+2]-.03);
  assert.ok(a.positions[first*3+2]>a.positions[pole*3+2]);
  assert.ok(face.indices.includes(pole));
 }
 assert.equal(teeth.length,24);
 assert.equal(teeth.filter(t=>t.lower).length,12);
 for(const {first,lower} of teeth){
  for(let k=first;k<first+72;k++){
   if(lower)assert.ok(a.uv[k*2]<-.006);
   else assert.equal(a.uv[k*2],0);
  }
 }
 assert.ok(a.uv.subarray(2*tongue).some((v,i)=>i%2&&v>.002));
 assert.ok(a.positions[3*(teeth[0].first-1)+2]<a.positions[3*mouthStart+2]-.035);
 const gap=open=>a.positions[2747*3+1]-a.positions[2397*3+1]+open*(a.uv[2747*2]-a.uv[2397*2]);
 assert.ok(Math.abs(gap(0))<.0002&&gap(1)>.01);
 const skull=refineAvatarFace(layers.get(rig.primitives.find(p=>p.name==="Face and skull")));
 assert.ok(skull.jaw&&skull.arrays.uv.some(v=>v<-.006));
 for(let i=3660;i<a.positions.length/3;i++){
  assert.ok(Math.abs(a.weights.subarray(4*i,4*i+4).reduce((s,x)=>s+x,0)-1)<1e-5);
 }
});

test("both eyeballs remain spherical while blinking and after face customization",()=>{
 const face=portraitMeshes(rig).get(rig.primitives.find(hasPortraitGrid));
 const fitted=structuredClone(face.arrays);
 for(let j=0;j<fitted.positions.length;j+=3)fitted.positions[j]*=1.07;
 fitSpheres(face,fitted);
 for(const {start,first,pole,center,radius} of face.cavities.globes){
  for(const a of [face.arrays,fitted]){
   const c=center.slice();if(a===fitted)c[0]+=.07*face.arrays.positions[3*(start+227)];
   for(const [lo,hi] of [[start,start+455],[first,pole+1]])for(let i=lo;i<hi;i++){
    const r=Math.hypot(...c.map((x,k)=>a.positions[3*i+k]-x));
    assert.ok(Math.abs(r-radius)<1e-6);
    assert.ok([0,1,2].every(k=>a.morph0[3*i+k]===0&&a.morph1[3*i+k]===0));
   }
  }
 }
});
test("recessed nostrils have a continuous rim, septum and closed inner walls",()=>{
 const head=portraitMeshes(rig).get(rig.primitives.find(p=>p.name==="Face and skull"));
 const {positions:p,colors,weights}=head.arrays;
 assert.equal(head.nares.length,2);
 const edges=new Map();
 for(let i=0;i<head.indices.length;i+=3)for(let j=0;j<3;j++){
  const a=head.indices[i+j],b=head.indices[i+(j+1)%3];
  if(Math.max(a,b)<5600)continue;
  const key=Math.min(a,b)+":"+Math.max(a,b);
  edges.set(key,(edges.get(key)||0)+1);
 }
 assert.ok(edges.size>0&&[...edges.values()].every(v=>v===2));
 for(const base of head.nares){
  assert.ok(p[base*3+2]<p[(base-42)*3+2]-.003);
  assert.ok(colors[base*3]<colors[(base-42)*3]*.1);
  for(let i=base-84;i<=base;i++){
   assert.ok(p[3*i]*p[3*base]>0);
   assert.ok(Math.abs(weights.slice(4*i,4*i+4).reduce((s,v)=>s+v,0)-1)<1e-5);
  }
 }
});
test("outer eyelid margins meet through blink and smile",()=>{
 const a=portraitMeshes(rig).get(rig.primitives.find(hasPortraitGrid)).arrays;
 for(const col of [0,1084])for(const blink of [0,.5,1])for(const smile of [0,.55]){
  const at=(i,j)=>a.positions[i*3+j]+blink*a.morph0[i*3+j]+smile*a.morph1[i*3+j];
  const distance=Math.hypot(...[0,1,2].map(j=>at(col+595,j)-at(col+630,j)));
  assert.ok(distance<.0003,"lid separation "+distance);
 }
});

import {normalizeAvatarV10,AVATAR_V10_MODELS} from "../avatar-v10.mjs";
import {avatarBaseModel} from "../avatar-model-profiles.mjs";
test("portrait presets keep facial controls and base rigs after save",()=>{
 for(const [id,base,eyeSize] of [["type19","lyra",102],["type20","sera",100],["type21","lyra",95],["type22","noah",93],["type23","mina",113]]){
  const fit=normalizeAvatarV10("player",{model:id});
  assert.ok(AVATAR_V10_MODELS[id]);
  assert.equal(fit.model,id);
  assert.equal(avatarBaseModel(id),base);
  assert.equal(fit.appearance.eyeSize,eyeSize);
  fit.appearance.nosePosition=46;
  assert.equal(normalizeAvatarV10("player",JSON.parse(JSON.stringify(fit))).appearance.nosePosition,46);
 }
});

import {centerPartHair} from "../avatar-portrait.mjs";
test("Type 19 raises the bridge without resetting saved facial values",()=>{
 const initial=normalizeAvatarV10("player",{model:"type19"});
 assert.equal(initial.appearance.noseHeight,56);
 assert.equal(initial.appearance.nosePosition,50);
 initial.appearance.noseHeight=48;
 initial.appearance.hairStyle="bob";
 const saved=normalizeAvatarV10("player",initial);
 assert.equal(saved.appearance.noseHeight,48);
 assert.equal(saved.appearance.hairStyle,"bob");
});
test("center part keeps the original hair and rig reusable",()=>{
 const base=rig.primitives.find(p=>p.name==="Layered hair");
 const before=base.arrays.positions.slice(),originalUV=base.arrays.uv.slice();
 const hair=centerPartHair(base);
 assert.deepEqual(base.arrays.positions,before);
 assert.notDeepEqual(hair.arrays.positions,before);
 for(const name of ["positions","normals"])assert.ok(hair.arrays[name].every(Number.isFinite));
 assert.deepEqual(base.arrays.uv,originalUV);
 assert.notDeepEqual(hair.arrays.uv,originalUV);
 assert.deepEqual(hair.arrays.uv.subarray(3521*2),originalUV.subarray(3521*2));
 for(const name of ["joints","weights"])assert.equal(hair.arrays[name],base.arrays[name]);
 assert.equal(hair.indices,base.indices);
 assert.equal(centerPartHair(rig.primitives.find(hasPortraitGrid)),null);
});

import {fineHair} from "../avatar-portrait.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
test("Type 19 upper iris stays in front of the face shell on both sides",()=>{
 const parts=portraitMeshes(rig),shape=normalizeAvatarV10("player",{model:"type19"}).appearance;
 function fitted(name){
  const mesh=refineAvatarFace(parts.get(rig.primitives.find(p=>p.name===name)));
  return fitSpheres(mesh,deformAvatarReviewFace(mesh,shape,rig.faceLandmarks,true,false)).positions;
 }
 const p=fitted("Face and skull"),eye=fitted("Eyes, brows and lips");
 for(const start of [0,1050])for(const row of [8,10,11]){
  const j=(start+row*35+17)*3;
  let depth=-Infinity;
  for(let i=0;i<p.length;i+=3){
   if(Math.hypot(p[i]-eye[j],p[i+1]-eye[j+1])<.003)depth=Math.max(depth,p[i+2]);
  }
  assert.ok(Number.isFinite(depth)&&depth<eye[j+2]);
 }
});
test("near hair strands keep valid indices, skin weights and the distant mesh",()=>{
 const base=centerPartHair(rig.primitives.find(p=>p.name==="Layered hair"));
 const original=base.arrays.positions.slice(),hair=fineHair(base);
 assert.deepEqual(base.arrays.positions,original);
 const n=hair.arrays.positions.length/3;
 assert.equal(n-original.length/3,252*24*2);
 assert.ok(hair.indices.every(i=>i<n));
 for(const buf of Object.values(hair.arrays))assert.ok(buf.every(Number.isFinite));
 for(let i=original.length/3;i<n;i++){
  assert.ok(Math.abs(hair.arrays.weights.subarray(i*4,i*4+4).reduce((x,y)=>x+y,0)-1)<1e-4);
 }
});

import {restingExpression} from "../avatar-portrait.mjs";
test("resting gaze stays small with complete, unevenly spaced blinks",()=>{
 let previous=0;
 const starts=[];
 for(let i=0;i<2400;i++){
  const {blink,smile,x,y}=restingExpression(1+i/120);
  assert.ok(blink>=0&&blink<=1&&smile>.16&&smile<.26);
  assert.ok(Math.abs(x)<=.0121&&Math.abs(y)<=.0141);
  if(blink===1&&previous<1)starts.push(i);
  previous=blink;
 }
 assert.ok(starts.length>=4);
 assert.notEqual(starts[1]-starts[0],starts[2]-starts[1]);
});

import {facialTypes} from "../avatar-model-profiles.mjs";
test("independent face choices survive saving without changing the other groups",()=>{
 const initial=normalizeAvatarV10("player",{model:"type19"});
 for(const group of Object.values(facialTypes))for(const values of Object.values(group)){
  const appearance={...initial.appearance,...values};
  const fit=normalizeAvatarV10("player",JSON.parse(JSON.stringify({...initial,appearance})));
  assert.deepEqual(fit.appearance,appearance);
 }
});
test("almond preset has balanced spacing and a narrower opening than round eyes",()=>{
 const part=portraitMeshes(rig).get(rig.primitives.find(hasPortraitGrid));
 const measure=eye=>{
  const shape={...normalizeAvatarV10("player",{model:"type19"}).appearance,...eye};
  const data=fitSpheres(part,deformAvatarReviewFace(part,shape,rig.faceLandmarks,true,false));
  const x=i=>data.positions[3*i],y=i=>data.positions[3*i+1];
  const width=x(244)-x(210);
  return {spacing:(x(1260)-x(244))/width,ratio:(y(647)-y(612))/width};
 };
 const almond=measure(facialTypes.eye["アーモンド"]);
 assert.ok(almond.spacing>.92&&almond.spacing<1.1);
 assert.ok(measure(facialTypes.eye["丸目"]).ratio>almond.ratio);
 assert.ok(measure(facialTypes.eye["切れ長"]).ratio<almond.ratio);
});

import {partControls} from "../avatar-review-parameters.mjs";
test("24–33 persist and keep the nasal openings and fitted eyes on all six rigs",()=>{
 const rigs=new Map();
 for(let id=24;id<=33;id++){
  const model="type"+id,base=avatarBaseModel(model);
  const fit=normalizeAvatarV10("player",{model});
  assert.equal(fit.model,model);
  assert.deepEqual(normalizeAvatarV10("player",JSON.parse(JSON.stringify(fit))).appearance,fit.appearance);
  if(!rigs.has(base))rigs.set(base,parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url)))));
  const r=rigs.get(base),parts=portraitMeshes(r);
  for(const name of ["Face and skull","Eyes, brows and lips"]){
   const part=parts.get(r.primitives.find(p=>p.name===name));
   const data=fitSpheres(part,deformAvatarReviewFace(part,fit.appearance,r.faceLandmarks,["lyra","mina","sera"].includes(base),false));
   const xyz=data.positions;
   assert.ok(xyz.every(Number.isFinite),model);
   if(part.nares){
    // The two lower transition rows must progress from lip to opening
    // without folding back after the downward shift.
    for(const end of part.nares)for(const c of [1,2]){
     const col=xyz[end*3]<0?80-c:c;
     const sequence=[19*80+col,20*80+col,end-84+c,end-70+c];
     for(let k=1;k<sequence.length;k++)
      assert.ok(xyz[sequence[k]*3+1]>xyz[sequence[k-1]*3+1],model+" lower rim");
    }
    const [l,h]=part.nares;
    assert.ok(xyz[l*3]*xyz[h*3]<0,model);
    for(const i of part.nares)assert.ok(xyz[i*3+2]<xyz[(i-42)*3+2],model);
   }
  }
 }
 assert.equal(rigs.size,6);
});
test("new sliders default to neutral and individually deform the portrait",()=>{
 const keys=[...partControls.nose.controls.slice(4).map(c=>c.key),"eyeOpening","globeSize","eyeDepth","browRidge","cheekDepth","lipDepth"];
 const preset=normalizeAvatarV10("player",{model:"lyra"}).appearance;
 const layers=portraitMeshes(rig);
 const parts=[...layers.values()].filter(p=>p.nares||p.cavities);
 const sample=shape=>parts.map(p=>fitSpheres(p,deformAvatarReviewFace(p,shape,rig.faceLandmarks,true,false)).positions);
 const neutral=sample(preset);
 for(const key of keys){
  assert.equal(preset[key],50,key);
  const high=sample({...preset,[key]:100});
  assert.ok(high.every(v=>v.every(Number.isFinite)),key);
  assert.ok(high.some((v,j)=>v.some((x,i)=>x!==neutral[j][i])),key);
 }
});

import {hairlineWisps} from "../avatar-portrait.mjs";
test("near hairline adds tapered, skinned strips without mutating the scalp",()=>{
 const base=portraitMeshes(rig).get(rig.primitives.find(p=>p.name==="Layered hair"));
 const original=base.arrays.positions.slice(),hair=hairlineWisps(base);
 const n=hair.arrays.positions.length/3,first=original.length/3;
 assert.deepEqual(base.arrays.positions,original);
 const looseStart=first+960*20;
 assert.equal(n-looseStart,6*32*48);
 assert.equal(hair.indices.length,base.indices.length+960*9*6+6*32*23*6);
 assert.ok(hair.indices.every(i=>i<n));
 for(const buf of Object.values(hair.arrays))assert.ok(buf.every(Number.isFinite));
 const width=i=>Math.hypot(...[0,1,2].map(k=>hair.arrays.positions[i*3+k]-hair.arrays.positions[i*3+k+3]));
 for(let i=looseStart;i<n;i+=48){
  assert.ok(width(i)<width(i+24)&&width(i+46)<width(i+24));
  for(let j=i;j<i+48;j++){
   assert.ok(hair.arrays.uv[2*j]<3);
   assert.ok(Math.abs(hair.arrays.weights.subarray(j*4,j*4+4).reduce((x,y)=>x+y,0)-1)<1e-4);
  }
 }
 for(let i=first;i<looseStart;i+=20){
  assert.ok(width(i+18)<width(i));
  assert.equal(hair.arrays.uv[i*2],3);
  assert.equal(hair.arrays.uv[(i+18)*2],4);
  for(let j=i;j<i+20;j++)assert.ok(Math.abs(hair.arrays.weights.subarray(j*4,j*4+4).reduce((a,b)=>a+b,0)-1)<1e-4);
 }
});
test("nostril rims recede toward the outside and cavities extend inward and up",()=>{
 const head=portraitMeshes(rig).get(rig.primitives.find(p=>p.name==="Face and skull"));
 const a=head.arrays.positions;
 for(const end of head.nares){
  const row=Array.from({length:14},(_,j)=>3*(end-42+j)).sort((i,j)=>Math.abs(a[i])-Math.abs(a[j]));
  const inner=row[0],outer=row.at(-1);
  assert.ok(a[outer+2]<a[inner+2]);
  assert.ok(a[end*3+1]>a[inner+1]);
  assert.ok(a[end*3+2]<a[outer+2]);
 }
});

import {buildBrowMask} from "../avatar-brows.mjs";
test("brow fibers are stable, distinct per side and softly tapered at both ends",()=>{
 const {width,height,pixels}=buildBrowMask();
 const rows=height/2;
 assert.equal(pixels.length,width*height);
 assert.deepEqual(pixels,buildBrowMask().pixels);
 assert.notDeepEqual(pixels.subarray(0,width*rows),pixels.subarray(width*rows));
 for(let side=0;side<2;side++){
  const mean=(start,end)=>{
   let sum=0;
   for(let y=side*rows;y<(side+1)*rows;y++)for(let x=start;x<end;x++)sum+=pixels[y*width+x];
   return sum/((end-start)*rows);
  };
  const middle=mean(width*.375,width*.625);
  assert.ok(middle>65&&middle<190);
  assert.ok(mean(0,32)<middle*.2&&mean(width-32,width)<middle*.2);
 }
});
test("the centre part retains its 252 fine hairs plus separate flyaways",()=>{
 const center=centerPartHair(rig.primitives.find(p=>p.name==="Layered hair"));
 const dense=hairlineWisps(fineHair(center));
 const count=dense.arrays.positions.length/3;
 assert.equal(count,7719+252*48+960*20+108*48+2*39*45);
 assert.ok(dense.indices.every(i=>i<count));
});
