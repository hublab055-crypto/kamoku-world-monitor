import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {deformPortraitSurface} from "../avatar-point-surface.mjs";
import {refineAvatarFace} from "../avatar-detail.mjs";

const model="type41",{appearance}=normalizeAvatarV10("player",{model});
const {base,sculpt}=avatarModelProfile(model);
const file=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
const rig=parseFrontierRig(gunzipSync(readFileSync(file))),mm=rig.faceLandmarks[0]/1000;
const meshes=[...portraitMeshes(rig).values()];
const head=meshes.find(m=>m.nares),face=meshes.find(m=>m.cavities);
const fit=(source,points)=>deformAvatarReviewFace(source,appearance,rig.faceLandmarks,true,false,sculpt,points);
const close=(a,b)=>assert.ok(Math.abs(a-b)<.002,a+" vs "+b);
const delta=(a,b,i,k)=>(b.positions[3*i+k]-a.positions[3*i+k])/mm;

test("ten outline and eight cheek controls move mirrored skin anchors without disturbing openings",()=>{
 const before=fit(head),after={positions:before.positions.slice()};
 const sites={
  contourForehead:[46,18],contourTemple:[38,18],contourZygoma:[30,18],contourMid:[24,18],
  contourJaw:[19,18],contourAngle:[13,16],contourLower:[8,16],contourChinSide:[6,13],
  contourChinCurve:[4,10],contourChin:[4,0],
  cheekHigh:[28,8],cheekOuter:[28,12],cheekInner:[26,4],cheekApple:[24,8],
  cheekSide:[22,13],cheekHollow:[20,10],cheekLower:[15,10],cheekMouth:[18,7]
 };
 for(const [key,[row,col]] of Object.entries(sites)){
  after.positions.set(before.positions);
  deformPortraitSurface(head,after,{[key]:[col?2:0,-1,3]},mm);
  for(const side of [-1,1]){
   const i=row*80+(80+side*col)%80;
   close(delta(before,after,i,0),col?side*2:0);
   close(delta(before,after,i,1),-1);
   close(delta(before,after,i,2),3);
   for(const adjacent of [i-80,i+80])assert.ok(delta(before,after,adjacent,2)>0);
  }
  for(const fixed of [15*80+5,16*80+75,22*80+3,31*80+6,34*80+70,25*80+40,...head.nares])
   for(let k=0;k<3;k++)assert.equal(delta(before,after,fixed,k),0,key);
 }
});

test("brow handles move both textured arches while leaving lids, lash roots and original expression channels alone",()=>{
 const before=fit(face),after=fit(face,{
  browInner:[1,1.2,0],browUpperIn:[1.2,1.1,0],browUpper:[1.3,1,0],
  browArch:[1.4,.9,0],browTail:[1.5,.8,0],
  browLowerOut:[1.6,.7,0],browLower:[1.7,.6,0],browLowerIn:[1.8,.5,0],browLowerStart:[1.9,.4,0]
 });
 for(const side of [-1,1]){
  const index=(r,c)=>r*35+(side<0?34-c:1050+c);
  for(const [row,c,dx,dy] of [[29,2,1,1.2],[29,10,1.2,1.1],[29,18,1.3,1],[29,26,1.4,.9],[26,34,1.5,.8],
    [23,26,1.6,.7],[23,18,1.7,.6],[23,10,1.8,.5],[23,2,1.9,.4]]){
   close(delta(before,after,index(row,c),0),side*dx);
   close(delta(before,after,index(row,c),1),dy);
  }
 }
 for(let i=0;i<before.positions.length/3;i++){
  if(i<2100&&i%1050>=805)continue;
  for(let k=0;k<3;k++)assert.equal(delta(before,after,i,k),0);
 }
 assert.deepEqual(after.morph0,before.morph0);
 assert.deepEqual(after.morph1,before.morph1);
 assert.ok(after.normals.every(Number.isFinite));
});

test("mixed sculpting is propagated to refined skin and keeps authored jaw weights intact",()=>{
 const mesh=refineAvatarFace(head),src=mesh.arrays.positions.slice(),uv=mesh.arrays.uv.slice();
 const before=fit(mesh),after=fit(mesh,{cheekApple:[1,2,3],contourChin:[0,-4,1],contourAngle:[-2,0,2]});
 close(delta(before,after,80*24+8,2),3);
 close(delta(before,after,80*4,1),-4);
 for(let j=0;j<mesh.indices.length;j+=12){
  const [a,b,c]=[mesh.indices[j],mesh.indices[j+1],mesh.indices[j+4]];
  close(delta(before,after,b,2),(delta(before,after,a,2)+delta(before,after,c,2))/2);
 }
 assert.deepEqual(mesh.arrays.positions,src);
 assert.deepEqual(mesh.arrays.uv,uv);
 assert.ok(after.normals.every(Number.isFinite));
});

test("opposite brow edge adjustments cannot invert the textured taper",()=>{
 const {positions:p}=fit(face,{
  browInner:[2,-2.5,0],browUpperIn:[-2,2.5,0],browUpper:[-2,2.5,0],browArch:[2,2.5,0],
  browTail:[-2,2.5,0],browLowerStart:[-2,2.5,0],browLowerIn:[2,2.5,0],
  browLower:[-2,-2.5,0],browLowerOut:[2,2.5,0]
 });
 const idx=face.indices;
 for(let j=0;j<idx.length;j+=3){
  if(idx[j]>=2100||idx[j]%1050<805)continue;
  const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
  assert.ok((p[b]-p[a])*(p[c+1]-p[a+1])>(p[b+1]-p[a+1])*(p[c]-p[a]));
 }
});
