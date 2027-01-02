import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {portraitMeshes,hasPortraitGrid} from "../avatar-portrait.mjs";
import {baseJawMesh,jawTransform} from "../avatar-jaw.mjs";
import {speechTrack} from "../social-voice/lip-sync.mjs";

// Match the vertex shader's column-major jaw delta at neutral expression before skinning.
function pose(landmarks,[opening,tongue]){
 const [c,s,dy,dz]=Float32Array.from(jawTransform(landmarks,opening));
 return ({arrays:a,cavities},k)=>{
  const y=a.positions[3*k+1],z=a.positions[3*k+2];
  const u=a.uv[2*k],w=Math.min(0,u),lift=cavities?a.uv[2*k+1]*tongue:0;
  return [y+w*(c*y-s*z+dy)+Math.max(0,u)*opening+lift,z+w*(s*y+c*z+dz)];
 };
}
const distance=([y,z],[b,c])=>Math.hypot(y-b,z-c);
const vowels=Array.from("あいうえお",kana=>speechTrack(kana).sample(0)).sort(([a],[b])=>a-b);
const shut=speechTrack("ん").sample(0);

for(const name of ["lyra","mina","sera","noah","elio","ren"]){
 test(name+" articulates the jaw on portrait and original V10 grids",()=>{
  const rig=parseFrontierRig(gunzipSync(readFileSync(
   new URL("../../original-assets/avatar-v10/"+name+".glb.gz",import.meta.url))));
  const landmarks=rig.faceLandmarks,mm=landmarks[0]/1000;
  const skull=rig.primitives.find(p=>p.name==="Face and skull"),features=rig.primitives.find(hasPortraitGrid);
  const layers=portraitMeshes(rig),head=layers.get(skull),mouth=layers.get(features);
  const original=baseJawMesh(skull,head,landmarks),overlay=baseJawMesh(features,mouth,landmarks);
  const rest=pose(landmarks,shut),wide=pose(landmarks,vowels.at(-1));
  for(const [source,base] of [[skull,original],[features,overlay]]){
   assert.equal(base.arrays.positions,source.arrays.positions);
   assert.ok(source.arrays.uv.every(v=>v===0),"original buffers remain untouched");
  }
  for(const face of [head,original]){
   const chin=10*80; // Anterior midline below the labiomental fold.
   const start=rest(face,chin);
   assert.deepEqual(start,Array.from(face.arrays.positions.subarray(chin*3+1,chin*3+3)));
   let prev=start;
   for(const vowel of vowels){
    const current=pose(landmarks,vowel)(face,chin);
    assert.ok(current[0]<prev[0]&&current[1]<prev[1],"opens down and back");
    prev=current;
   }
   assert.ok(start[0]-prev[0]>8*mm&&start[0]-prev[0]<30*mm);
   assert.ok(start[1]-prev[1]>2*mm&&start[1]-prev[1]<start[0]-prev[0]);
  }
  for(const face of [mouth,overlay]){
   assert.ok(wide(face,2397)[0]<rest(face,2397)[0]-8*mm);
   for(let k=0;k<2100;k++)assert.deepEqual(wide(face,k),rest(face,k),"eyes and brows are fixed");
  }
  for(const top of [false,true])for(let i=-5;i<=5;i++){
   const cut=(top?1280:1200)+(80+i)%80,lip=(top?3010:2100)+Math.round(17+i*3.4);
   assert.ok(distance(wide(head,cut),wide(mouth,lip))<2.5*mm,"rim follows the lip");
  }
  const {teeth,tongue}=mouth.cavities;
  const first=teeth.find(t=>t.lower).first;
  for(const {lower,first:k} of teeth){
   if(!lower){assert.deepEqual(wide(mouth,k),rest(mouth,k));continue;}
   assert.ok(wide(mouth,k)[0]<rest(mouth,k)[0]-8*mm);
   const span=at=>distance(at(mouth,first),at(mouth,k+36));
   assert.ok(Math.abs(span(wide)-span(rest))<.001*mm,"rigid lower arch");
  }
  for(let k=tongue;k<mouth.arrays.positions.length/3;k++){
   const tip=wide(mouth,k);
   assert.ok(tip.every(Number.isFinite)&&tip[0]<rest(mouth,k)[0]);
  }
 });
}
