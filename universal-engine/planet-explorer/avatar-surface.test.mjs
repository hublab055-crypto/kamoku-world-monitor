import test from "node:test";
import assert from "node:assert/strict";
import {avatarSurfaceMaterial,avatarSurfaceParams,avatarViewOrigin,AVATAR_SURFACES,AVATAR_SURFACE_GLSL} from "./avatar-surface.mjs";
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test("face, skin, eyes and hair get separate materials",()=>{
 for(const name of ["Face and skull","Neck and ears","Palm_L","Bare_hand_R"])assert.equal(avatarSurfaceMaterial({name}),AVATAR_SURFACES.skin);
 for(const name of ["Layered hair","Eyebrow","Eyelash"])assert.equal(avatarSurfaceMaterial({name}),AVATAR_SURFACES.hair);
 for(const name of ["Eyes","Eye_L","Iris","Pupil"])assert.equal(avatarSurfaceMaterial({name}),AVATAR_SURFACES.eye);
 assert.equal(avatarSurfaceMaterial({name:"Lips"}),AVATAR_SURFACES.lip);
});
test("hard and soft outfit materials and protective gloves are separate",()=>{
 for(const [name,style] of [["Work jacket","cloth"],["Belt","leather"],["Buckle","metal"],["Helmet","polymer"],["Face helmet","polymer"],["Leather glove","leather"]])
  assert.equal(avatarSurfaceMaterial({name}),AVATAR_SURFACES[style]);
 assert.equal(avatarSurfaceParams({name:"Bare hand"},{isV10:true,outfit:"space",glove:true})[0],4);
});
test("legacy rigs, swim/study modes and inspection surfaces are not modified",()=>{
 for(const options of [{isV10:false},{isV10:true,outfit:"base"},{isV10:true,outfit:"swim"}])
  assert.deepEqual(avatarSurfaceParams({name:"Face and skull"},options),[0,1,0,0]);
 assert.deepEqual(avatarSurfaceParams({name:"Face and skull",inspectLayer:"test"},{isV10:true}),[0,1,0,0]);
});
test("age influences only the exposed skin shading; juveniles have no aging effect",()=>{
 const p={name:"Face and skull"};
 assert.equal(avatarSurfaceParams(p,{isV10:true,age:"senior"})[3],1);
 assert.equal(avatarSurfaceParams(p,{isV10:true,age:"middle"})[3],.42);
 assert.equal(avatarSurfaceParams(p,{isV10:true,age:"child"})[3],0);
 assert.equal(avatarSurfaceParams({name:"Uniform"},{isV10:true,age:"senior"})[3],0);
});
test("perspective view reconstructs eye in avatar-relative world coordinates",()=>{
 // Camera at (4,5,6), looking along -Z. Projection is 90-degree square.
 const vp=[1,0,0,0,0,1,0,0,0,0,-1,-1,-4,-5,5.8,6];
 const avatar=[...I];avatar[12]=1;avatar[13]=2;avatar[14]=3;
 assert.deepEqual(avatarViewOrigin(vp,avatar),[3,3,3,1]);
});
test("orthographic projection uses a finite unit vector",()=>{
 assert.deepEqual(avatarViewOrigin(I,I),[0,0,1,0]);
 const p=avatarViewOrigin(Array(16).fill(0),I);
 assert.deepEqual(p,[0,0,1,0]);
});
test("surface shader filters microstructure and keeps the highlight bounded",()=>{
 assert.match(AVATAR_SURFACE_GLSL,/fwidth\(v\)/);
 assert.match(AVATAR_SURFACE_GLSL,/avatarPerturbNormal/);
 assert.match(AVATAR_SURFACE_GLSL,/return clamp\(diffuse\+spec\+bounce/);
});
 test("actual authored V10 mesh names beat shared material labels",()=>{
 for(const name of ["Palm_L","Thumb_mesh_L","Finger_Index_Tip_L","Knuckle_R"])
  assert.equal(avatarSurfaceMaterial({name,material:"Matte cloth and skin"}),AVATAR_SURFACES.skin);
 assert.equal(avatarSurfaceMaterial({name:"Face and skull",material:"Skin and facial features"}),AVATAR_SURFACES.skin);
 assert.equal(avatarSurfaceMaterial({name:"Eyes, brows and lips",material:"Skin and facial features"}),AVATAR_SURFACES.features);
 assert.equal(avatarSurfaceMaterial({name:"Boot_LaceEye_L_0",material:"Matte cloth and skin"}),AVATAR_SURFACES.metal);
 assert.equal(avatarSurfaceParams({name:"Palm_L",material:"Matte cloth and skin"},{isV10:true,outfit:"space",glove:true})[0],4);
});

import {avatarHeadFrame} from "./avatar-surface.mjs";
test("skin zones follow the eye line across rig scales and lifts",()=>{
 for(const [factor,lift,eyeY,scale] of [[.939,.061,1.635,.992],[1,.053,1.636,.938]]){
  const center=[.001,.00092,-.018],faceLandmarks=[factor,lift,.045,eyeY];
  const frame=avatarHeadFrame({center,scale,faceLandmarks});
  const local=[.045,-.032,.091];
  const source=local.map((v,i)=>(v+(i===1?eyeY+lift:0))*factor);
  const projected=source.map((v,i)=>(v-center[i])*scale*frame[0]+frame[i+1]);
  projected.forEach((v,i)=>assert.ok(Math.abs(v-local[i])<1e-6));
 }
 assert.deepEqual(avatarHeadFrame({}),new Float32Array(4));
});
