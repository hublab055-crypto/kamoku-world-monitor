import test from "node:test";
import assert from "node:assert/strict";
import {shadowBudget,shadowOpacity,sceneryShadowCaster,selectShadowCasters,terrainTriangleHeight,shadowDimensions,projectedShadowMesh,waterFresnel,shipLocalSun,frontWindowShaftGeometry,eyeFromViewMatrix} from "./surface-optics.mjs";
test("shadows stretch away from sun and vanish below horizon",()=>{
 const c={x:0,z:0,height:5,width:2};
 const high=shadowDimensions(c,[.1,.99,0]),low=shadowDimensions(c,[.8,.2,0]);
 assert.ok(low.length>high.length);assert.ok(low.dir[0]<0);
 assert.equal(shadowDimensions(c,[1,0,0]),null);assert.equal(shadowOpacity([1,-.1,0],0),0);
 assert.ok(shadowOpacity([.2,.9,0],0)>shadowOpacity([.2,.9,0],1));
});
test("terrain sampling follows actual triangle split, not bilinear interpolation",()=>{
 const patch={radiusM:1,resolution:1,vertices:[-1,0,1,1,2,1,-1,4,-1,1,20,-1]};
 assert.equal(terrainTriangleHeight(patch,-.5,.5),1.5);
 assert.equal(terrainTriangleHeight(patch,.5,-.5),11.5);
 assert.equal(terrainTriangleHeight(patch,2,0),null);
});
test("projected mesh is finite, bounded and follows solid terrain",()=>{
 const c={x:1,z:0,height:8,width:2,building:true};
 const g=projectedShadowMesh([c],[.8,.6,0],(x,z)=>3+x*.02);
 assert.ok(g.indices.length>0&&g.positions.every(Number.isFinite));
 assert.ok(g.colors.some(x=>x>0)&&g.colors.some(x=>x===0));
 assert.ok(g.indices.every(i=>i<g.positions.length/3));
 assert.ok(Math.min(...g.positions.filter((_,i)=>i%3===0))<c.x-8);
 for(let i=0;i<g.positions.length;i+=3)assert.ok(Math.abs(g.positions[i+1]-(3+g.positions[i]*.02+.045))<1e-8);
 assert.equal(projectedShadowMesh([c],[.8,.6,0],()=>0).indices.length,0);
});
test("caster choice excludes stone and fallen trees, respects nearest and adaptive limits",()=>{
 const trees=Array.from({length:110},(_,i)=>({id:String(i),kind:"wood",type:"pine",scale:1,localX:i,localZ:2}));
 const buildings=Array.from({length:30},(_,i)=>({id:"b"+i,type:"cabin",localX:i,localZ:2}));
 assert.equal(sceneryShadowCaster({...trees[0],kind:"stone"}),null);
 assert.equal(sceneryShadowCaster({...trees[0],type:"fallen-log"}),null);
 assert.equal(selectShadowCasters(trees,buildings,0,0,0).length,shadowBudget(0).trees+shadowBudget(0).buildings);
 assert.equal(selectShadowCasters(trees,buildings,0,0,2).filter(c=>!c.building).length,0);
 assert.ok(selectShadowCasters(trees,buildings,0,0,0).some(c=>c.id==="0"));
});
test("Fresnel reflection increases at grazing angle",()=>{
 assert.equal(waterFresnel(1),.02);assert.equal(waterFresnel(0),1);
 assert.ok(waterFresnel(.2)>waterFresnel(.8));assert.equal(waterFresnel(2),.02);
});
test("front window shafts use local solar direction and stay in cockpit",()=>{
 assert.ok(Math.abs(shipLocalSun([1,0,0],Math.PI/2)[2]-1)<1e-8);
 assert.equal(frontWindowShaftGeometry([0,.2,.9],4).indices.length,0);
 assert.equal(frontWindowShaftGeometry([0,-.2,-.9],4).indices.length,0);
 const g=frontWindowShaftGeometry([0,.5,-.86],4);
 assert.ok(g.indices.length>0&&g.positions.every(Number.isFinite));
 for(let i=0;i<g.positions.length;i+=3){
  assert.ok(g.positions[i+1]>=4-.1&&g.positions[i+1]<7);
  assert.ok(g.positions[i+2]>=-13.08&&g.positions[i+2]<=-7.7);
 }
 assert.ok(g.colors.some(x=>x===0)&&g.colors.some(x=>x>.8));
});
test("XR water view eye is recovered from scaled and rotated affine view",()=>{
 const m=[0,0,-2,0,0,2,0,0,2,0,0,0,-6,-4,2,1];
 assert.deepEqual(eyeFromViewMatrix(m),[1,2,3]);
 assert.equal(eyeFromViewMatrix(new Array(16).fill(0)),null);
});
