import test from "node:test";
import assert from "node:assert/strict";
import {gunzipSync} from "node:zlib";
import {readFileSync} from "node:fs";
import {createMealProps,MEAL_CONTACT} from "../avatar-meal-props.mjs";
import {matMultiply,parseFrontierRig,poseFrontierRig} from "../frontier-animated.mjs";

const point=(m,[x,y,z])=>[0,1,2].map(i=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i]);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test("meal meshes are rigid, compact and omitted on incompatible rigs",()=>{
 const mock={isV10:true,nodes:[{}],jointsByName:new Map([["Hand_R",0]])};
 assert.deepEqual(createMealProps({...mock,isV10:false}),[]);
 assert.deepEqual(createMealProps({...mock,jointsByName:new Map()}),[]);
 const props=createMealProps(mock);
 assert.deepEqual(props.map(p=>p.mealProp),["drink","eat"]);
 for(const p of props){
  const {positions,normals}=p.arrays,n=positions.length/3;
  assert.equal(p.skin,null);
  assert.ok(n<1000&&p.indices.length>0&&p.indices.length%3===0);
  assert.ok(p.indices.every(i=>i<n));
  for(const [key,a] of Object.entries(p.arrays)){
   const dim=key==="uv"?2:key==="weights"||key==="joints"?4:3;
   assert.ok(a instanceof Float32Array&&a.length===dim*n&&a.every(Number.isFinite));
  }
  let gap=Infinity;
  for(let i=0;i<positions.length;i+=3){
   assert.ok(Math.abs(1-Math.hypot(...normals.subarray(i,i+3)))<1e-5);
   gap=Math.min(gap,distance(MEAL_CONTACT[p.mealProp],positions.subarray(i,i+3)));
  }
  assert.ok(gap<1e-6,"contact point lies on the rim or filling");
 }
});

test("the right hand brings both props to the lips across all six head rigs",()=>{
 for(const name of ["lyra","ren","sera","mina","elio","noah"]){
  const rig=parseFrontierRig(gunzipSync(readFileSync(
   new URL("../../original-assets/avatar-v10/"+name+".glb.gz",import.meta.url))));
  const face=rig.primitives.find(m=>m.name==="Eyes, brows and lips");
  const skin=rig.skins[face.skin],head=rig.jointsByName.get("Head");
  const lip=face.arrays.positions.subarray(2397*3,2397*3+3);
  for(const {node,mealProp:motion} of createMealProps(rig)){
   assert.equal(node,rig.jointsByName.get("Hand_R"));
   const contact=motion==="drink"?[1.12,1.57,2.03]:[.95,1.15,1.35];
   for(const [i,time] of contact.entries())for(const seated of [false,true]){
    const lookAt={yaw:(i-1)*.40,pitch:(i-1)*.19};
    const {world}=poseFrontierRig(rig,seated?"Seated":"idle",time,"faceIdle",time,
     {humanMotion:true,shipSeatPose:seated,lookAt,gesture:{motion,time}});
    const mouth=point(matMultiply(world[head],skin.inverseBind[skin.joints.indexOf(head)]),lip);
    const gap=distance(mouth,point(world[node],MEAL_CONTACT[motion]));
    assert.ok(gap<.012,name+" "+motion+" lip distance "+gap);
   }
  }
 }
});
