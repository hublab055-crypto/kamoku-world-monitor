import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {eyeShells,fitSpheres,apertureStreams} from "../avatar-cavities.mjs";
import {refineAvatarFace} from "../avatar-detail.mjs";
import {SkinnedFrontierAsset} from "../frontier-skinned-renderer.mjs";

const model="type41",{appearance}=normalizeAvatarV10("player",{model});
const {base,sculpt}=avatarModelProfile(model);
const file=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
const rig=parseFrontierRig(gunzipSync(readFileSync(file)));
const mm=rig.faceLandmarks[0]/1000;
const pieces=[...portraitMeshes(rig).values()];
const face=pieces.find(p=>p.cavities),head=pieces.find(p=>p.nares);
function fit(source,points){
 const data=deformAvatarReviewFace(source,appearance,rig.faceLandmarks,true,false,sculpt,points);
 return fitSpheres(source,data);
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.002,a+" vs "+b);
const delta=(a,b,i,k)=>(b.positions[3*i+k]-a.positions[3*i+k])/mm;

test("point edits keep the seated globe, lashes and blink seal on both sides",()=>{
 const a=fit(face),b=fit(face,{
  eyeInner:[-1,-.6,0],eyeUpperIn:[1,1,0],eyeUpper:[0,1.8,0],eyeUpperOut:[0,.9,0],
  eyeOuter:[2,1.2,0],eyeLowerOut:[0,-1,0],eyeLower:[0,-1.7,0],eyeLowerIn:[0,-1,0]
 });
 assert.deepEqual(eyeShells(face,a),eyeShells(face,b));
 const gpu=apertureStreams(face,b);
 for(const start of [0,1050]){
  near(delta(a,b,start+647,1),1.8);
  near(delta(a,b,start+612,1),-1.7);
  near(delta(a,b,start+630+(start?34:0),0),start?2:-2);
  near(delta(a,b,3360+(start?150:0)+15*5,1),1.8);
  for(let col=0;col<35;col++){
   const top=3*(start+630+col)+1,low=3*(start+595+col)+1;
   const gap=d=>(d.positions[top]-d.positions[low]+d.morph0[top]-d.morph0[low])/mm;
   near(gap(a),gap(b));
   assert.equal(gpu.morph1[3*(start+col)],b.positions[top]);
   assert.equal(gpu.morph0[3*(start+col)],b.positions[low]);
  }
 }
 assert.deepEqual(fit(face,{}).positions,a.positions);
});

test("lip borders and lining share the offsets and retain the jaw morph",()=>{
 const edits={lipBow:[1,1,1],lipCenterTop:[0,1.5,1],lipCorner:[3,2,2],
  lipBottom:[0,-2,1],lipUpperSide:[1,.8,.3],lipLowerSide:[1.3,-.9,.7],lipSeam:[0,.4,.2]};
 const a=fit(face),b=fit(face,edits),old=fit(head),next=fit(head,edits);
 near(delta(a,b,2397,1),.4);
 near(delta(a,b,2747,1),.4);
 near(delta(a,b,face.cavities.mouthStart+17,1),.4);
 near(delta(a,b,2117,1),-2);
 near(delta(a,b,3027,1),1.5);
 near(delta(a,b,3031,0),1);
 near(delta(a,b,2414,0),3);
 near(delta(a,b,2380,0),-3);
 for(let c=-5;c<=5;c++)for(const k of [0,1,2]){
  const col=Math.round(17+3.4*c),i=(80+c)%80;
  near(delta(old,next,1200+i,k),delta(a,b,2100+col,k));
  near(delta(old,next,1280+i,k),delta(a,b,3010+col,k));
 }
 assert.deepEqual(a.morph1,b.morph1);
 assert.deepEqual(a.morph0,b.morph0);
});

test("nasal handles move both fitted openings and subdivided skin independently",()=>{
 const source=refineAvatarFace(head);
 assert.ok(source.detailRefined);
 const a=fit(source);
 const b=fit(source,{noseRoot:[0,1,-2],noseBridge:[0,1,1],noseTip:[0,1,3],
  noseWing:[2,.5,-1],nostrilOuter:[1,.3,1],nostrilInner:[-1,0,-1],noseBase:[0,-1,0]});
 assert.ok(b.positions.every(Number.isFinite)&&b.normals.every(Number.isFinite));
 for(const [index,end] of source.nares.entries()){
  const sign=index?1:-1;
  assert.ok(sign*delta(a,b,end-56+5,0)>.7);
  assert.ok(sign*delta(a,b,end-56+12,0)<-.45);
  assert.ok(sign*delta(a,b,22*80+(index?3:77),0)>1.5);
 }
 assert.ok(delta(a,b,34*80,2)<-1.5);
 assert.ok(delta(a,b,29*80,2)>.7);
 assert.ok(delta(a,b,24*80,2)>2.5);
 assert.ok(delta(a,b,20*80,1)<-.75);
 const idx=source.indices;
 for(let i=0;i<idx.length;i+=12){
  near(delta(a,b,idx[i+1],2),.5*(delta(a,b,idx[i],2)+delta(a,b,idx[i+4],2)));
 }
});

test("a point-only adjustment and comparison invalidate the GPU cache without replacing appearance",()=>{
 const mesh={source:face,buffers:["positions","normals","colors","uv","joints","weights","morph0","morph1"]};
 let current,positions,writes=0;
 const gl={
  bindBuffer(_,name){current=name;},
  bufferSubData(_,offset,values){
   if(current==="positions"){positions=values.slice();writes++;}
  }
 };
 const draw=points=>SkinnedFrontierAsset.prototype.applyFace.call({gl,rig},mesh,{model,appearance,points});
 draw();
 const before=positions,points={eyeUpper:[0,-1,0]};
 draw(points);
 assert.equal(writes,2);
 near((before[3*647+1]-positions[3*647+1])/mm,1);
 draw(points);
 assert.equal(writes,2);
 draw();
 assert.equal(writes,3);
 assert.deepEqual(positions,before);
});
