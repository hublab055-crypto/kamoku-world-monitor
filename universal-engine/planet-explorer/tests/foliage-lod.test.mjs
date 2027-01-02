import {test} from "node:test";
import assert from "node:assert/strict";
import {PLANTS} from "../plant-catalog.mjs";
import {GroundPlants,buildSceneryInstances,sceneryPrototype} from "../scenery-geometry.mjs";
import {plantSectors} from "../aerial-scene.mjs";

test("all plant forms have non-degenerate folded geometry, bounded crowns and cheaper silhouettes",()=>{
 for(const [type,spec] of Object.entries(PLANTS)){
  let last=Infinity;
  for(const level of ["near","mid","far"]){
   const g=sceneryPrototype(type+"|"+level+"|ripe"),n=g.indices.length/3;
   assert.ok(n<last&&n<3000,type+" "+level+" triangles "+n);
   last=n;
   assert.ok(g.colors.every(c=>c>=0&&c<=1));
   for(let i=0;i<g.positions.length;i+=3){
    const [x,y,z]=g.positions.slice(i,i+3);
    assert.ok(Math.hypot(x,z)<spec.width*1.9&&y>=-.6&&y<spec.height*1.3,type+" bounds");
    assert.ok(Math.abs(Math.hypot(g.normals[i],g.normals[i+1],g.normals[i+2])-1)<1e-6,type+" normal");
   }
  }
  if(["round","willow","conifer"].includes(spec.form)){
   assert.ok(last<=20,type+" far budget");
   const g=sceneryPrototype(type+"|near|rest");
   assert.ok(g.indices.length/3>=1600,type+" twigs");
  }
 }
});

const item=(x,type="apple",stage="ripe")=>({type,localX:x,localZ:0,elevationM:230,scale:1,rotation:.7,fruitStage:stage});
function setup(trees,quality=0){
 const groups=buildSceneryInstances({trees,grass:[]},{quality,trackView:true});
 const state={creates:0,writes:0};
 const view=new GroundPlants(groups,(shape,values,fixed)=>{
  state.creates++;
  return {fixed,triangles:shape.indices.length/3,values:values.slice(),instanceCount:values.length/6,
   updateTransforms(stream){
    assert.equal(stream.length,this.instanceCount*6);
    state.writes++;
    this.values.set(stream);
   }};
 },plantSectors);
 return {view,state};
}
const active=view=>view.meshes.filter(m=>m.instanceCount>0);
test("camera movement and altitude change LOD within one terrain patch without moving fruit or stones",()=>{
 const {view,state}=setup([item(54),item(51,"apple","rest"),item(59,"boulder")]);
 const ids=view.meshes;
 view.update([0,231,0]);
 assert.equal(active(view).length,3);
 const stone=active(view).find(m=>m.fixed);
 const med=active(view).find(m=>m.values[0]===54);
 const previous=state.creates;
 view.update([.25,231,.2]);
 assert.equal(state.creates,previous);
 assert.equal(state.writes,0);
 view.update([53,232,0]);
 const ripe=active(view).find(m=>m.values[0]===54),rest=active(view).find(m=>m.values[0]===51);
 assert.ok(ripe.triangles>rest.triangles&&rest.triangles>med.triangles);
 assert.deepEqual(ripe.values,med.values);
 view.update([53,900,0]);
 assert.ok(active(view).filter(m=>!m.fixed).every(m=>m.triangles<=20));
 const built=state.creates;
 view.update([53,232,0]);
 assert.equal(state.creates,built);
 assert.equal(active(view).find(m=>m.values[0]===54),ripe);
 assert.equal(view.meshes,ids);
 assert.equal(active(view).find(m=>m.fixed),stone);
});

test("moving LOD bands maintain a single instance and valid frustum ranges for every tree",()=>{
 const trees=Array.from({length:600},(_,i)=>item(i-300,"pine"));
 const {view}=setup(trees);
 for(const eye of [[0,230,0],[50,230,0],[50,367,0],[-42,239,8]]){
  view.update(eye);
  const drawn=new Set();
  for(const mesh of active(view)){
   assert.equal(mesh.sectors.reduce((n,s)=>n+s.count,0),mesh.instanceCount);
   for(const s of mesh.sectors)for(let j=s.offset;j<s.offset+s.count;j++){
    const x=mesh.values[6*j];
    assert.ok(s.x0<=x&&x<=s.x1);
    assert.ok(!drawn.has(x));
    drawn.add(x);
   }
  }
  assert.equal(drawn.size,trees.length);
 }
});

test("lower graphics settings shorten detail range while preserving nearby leaves",()=>{
 const {view:a}=setup([item(20)],0),{view:b}=setup([item(20)],2);
 a.update([0,231,0]);b.update([0,231,0]);
 assert.ok(active(a)[0].triangles>active(b)[0].triangles);
 b.update([16,231,0]);
 assert.equal(active(a)[0].triangles,active(b)[0].triangles);
});
