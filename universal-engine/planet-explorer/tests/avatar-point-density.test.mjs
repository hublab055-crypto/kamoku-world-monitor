import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes} from "../avatar-portrait.mjs";
import {normalizeAvatarV10} from "../avatar-v10.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {deformAvatarReviewFace} from "../avatar-review-face.mjs";
import {deformPortraitPoints} from "../avatar-point-deform.mjs";

const model="type41",{appearance}=normalizeAvatarV10("player",{model});
const {base,sculpt}=avatarModelProfile(model);
const asset=new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url);
const rig=parseFrontierRig(gunzipSync(readFileSync(asset)));
const mm=rig.faceLandmarks[0]/1000;
const pieces=[...portraitMeshes(rig).values()];
const face=pieces.find(p=>p.cavities),head=pieces.find(p=>p.nares);

// Cache the sculpted neutral meshes; each probe mutates its own copy only.
function probe(source){
 const original=deformAvatarReviewFace(source,appearance,rig.faceLandmarks,true,false,sculpt);
 return points=>{
  const d=structuredClone(original);
  deformPortraitPoints(source,d,points,mm,rig.faceLandmarks);
  return d;
 };
}
const features=probe(face),skull=probe(head);
const delta=(a,b,i,k)=>(b.positions[3*i+k]-a.positions[3*i+k])/mm;
const near=(a,b)=>assert.ok(Math.abs(a-b)<.002,a+" vs "+b);

test("eight intermediate lid handles adjust the selected interval and keep both blink targets together",()=>{
 const old={eyeInner:[.4,.2,0],eyeUpper:[0,.8,0],eyeLower:[0,-.3,0]};
 const a=features(old);
 for(const upper of [true,false])for(const [n,suffix] of [..."ABCD"].entries()){
  const name=(upper?"eyeUpper":"eyeLower")+suffix;
  const b=features({...old,[name]:[.6,upper?1:-1,0]});
  for(const [start,sign] of [[0,-1],[1050,1]]){
   const col=Math.round((n+.5)*8.5),c=sign===1?col:34-col;
   const row=start+(upper?630:595);
   assert.ok(sign*delta(a,b,row+c,0)>.58,name);
   assert.ok((upper?1:-1)*delta(a,b,row+c,1)>.97,name);
   near(delta(a,b,row+17,1),0); // the original central handle stays put
   near(delta(a,b,start+(upper?595:630)+c,1),0);
   if(upper)near(delta(a,b,3360+(start?150:0)+(c-2)*5,1),delta(a,b,row+c,1));
   for(const k of [0,1]){
    const closed=(d,i)=>d.positions[3*i+k]+d.morph0[3*i+k];
    const gap=d=>closed(d,start+630+c)-closed(d,start+595+c);
    near((gap(b)-gap(a))/mm,0);
   }
  }
 }
});

test("six extra lip handles follow the original curves, preserve borders and carry the inner seam",()=>{
 const old={lipCenterTop:[0,.5,.4],lipBow:[.4,1,1],lipCorner:[1,0,.2],lipSeam:[0,-.5,0]};
 const a=features(old),skin=skull(old);
 for(const [key,c,row] of [["lipTopIn",2,26],["lipTopOut",7,26],["lipEdge",14,26],
  ["lipLowerIn",6,0],["lipLowerOut",14,0],["lipSeamSide",9,8]]){
  const edit={...old,[key]:[.5,.5,1]};
  const b=features(edit),changed=skull(edit);
  for(const sign of [-1,1]){
   const base=2117+35*row;
   assert.ok(sign*delta(a,b,base+sign*c,0)>.46,key);
   assert.ok(delta(a,b,base+sign*c,2)>.93,key);
   near(delta(a,b,base,2),0);near(delta(a,b,base+sign*17,2),0);
   if(row===8){
    near(delta(a,b,base+sign*c,2),delta(a,b,base+350+sign*c,2));
    near(delta(a,b,base+sign*c,2),delta(a,b,face.cavities.mouthStart+17+sign*c,2));
   }
   for(let x=0;x<=5;x++){
    const f=sign*Math.round(3.4*x),s=(80+sign*x)%80;
    near(delta(skin,changed,1280+s,2),delta(a,b,3027+f,2));
    near(delta(skin,changed,1200+s,2),delta(a,b,2117+f,2));
   }
  }
 }
});

test("fine nose controls move only their neighbourhood without diluting existing coarse edits",()=>{
 const old={noseRoot:[0,0,2],noseBridge:[0,-.5,2],noseTip:[0,1.2,1],
  noseWing:[1,0,1],nostrilOuter:[.6,-.3,.5],nostrilInner:[.2,.1,.3]};
 const a=skull(old);
 for(const [name,i] of [["noseUpper",32*80],["noseLower",27*80],["noseSide",29*80+2],
  ["noseAlar",24*80+2],["nostrilTop",head.nares[1]-56+9]]){
  const b=skull({...old,[name]:[0,0,.1]});
  near(delta(a,b,i,2),.1);
  near(delta(a,b,14*80,2),0);
  for(let j=0;j<a.positions.length;j+=3){
   assert.equal(a.positions[j],b.positions[j]);
   assert.equal(a.positions[j+1],b.positions[j+1]);
   assert.ok(Math.abs(a.positions[j+2]-b.positions[j+2])<.101*mm);
  }
  if(i%80===0)continue;
  const c=skull({[name]:[1,0,0]}),neutral=skull({});
  const left=name==="nostrilTop"?head.nares[0]-56+9:i-2+78;
  near(delta(neutral,c,i,0),1);
  near(delta(neutral,c,left,0),-1);
 }
});

test("stacked fine adjustments preserve lip thickness and outer eyelid column order",()=>{
 for(const sign of [-1,1]){
  const {positions:p}=features({
   lipUpperSide:[0,-2,0],lipEdge:[0,-2,0],lipLowerSide:[0,2,0],
   lipLowerOut:[0,2,0],lipSeamSide:[0,2*sign,0],
   eyeUpperOut:[2,0,0],eyeUpperD:[1.5*sign,0,0],eyeOuter:[-2,0,0]
  });
  for(let c=1;c<34;c++){
   const y=row=>p[3*(2100+35*row+c)+1];
   assert.ok(y(0)<y(8)&&y(18)<y(26),"lip column "+c);
  }
  for(const start of [0,1050])for(let c=1;c<=34;c++){
   const i=3*(start+630+c);
   assert.ok(p[i]>p[i-3],"lid column "+c);
  }
 }
});
