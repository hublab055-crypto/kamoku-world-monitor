import test from "node:test";
import assert from "node:assert/strict";
import {spacecraftGroundGeometry,wingJets} from "./spacecraft-ground-geometry.mjs";
const v={fuel:1,status:"space"};
test("rounded hull and pods fit the renderer index budget in all configurations",()=>{
 for(const open of [true,false])for(const gear of [true,false]){
  const g=spacecraftGroundGeometry(open,gear);
  assert.ok(g.positions.length/3<65536);
  assert.equal(g.positions.length,g.normals.length);
  assert.equal(g.positions.length,g.colors.length);
  assert.ok(g.positions.every(Number.isFinite));
  assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3));
  for(const side of [-1,1])assert.ok(g.positions.some((x,i)=>i%3===0&&side*x>20));
 }
});
test("paired jets oppose each of six commands and share their nozzle centers",()=>{
 const g=spacecraftGroundGeometry(),vertices=new Set();
 for(let i=0;i<g.positions.length;i+=3)vertices.add(g.positions.slice(i,i+3).map(x=>x.toFixed(4)).join());
 for(const s of [-1,1])for(const [axis,jets] of [
  [0,wingJets(v,{strafe:s})],[1,wingJets(v,{lift:s})],[2,wingJets({...v,throttle:-s})]]){
  assert.equal(jets.length,2);
  assert.ok(jets[0].origin[0]<0&&jets[1].origin[0]>0);
  for(const jet of jets){
   assert.equal(jet.axis,axis);
   assert.equal(jet.sign,-s);
   const center=jet.origin.slice();
   center[axis]-=jet.sign*.64*.28;
   assert.ok(vertices.has(center.map(x=>x.toFixed(4)).join()));
  }
 }
});
test("combined thrust, vertical lever and cutoffs",()=>{
 const input={lift:1,strafe:-1};
 assert.equal(wingJets({...v,throttle:1},input).length,6);
 assert.equal(wingJets({...v,volThrottle:1})[0].sign,-1);
 for(const state of [{fuel:0},{status:"landed"},{powerPlant:{available:false}}])
  assert.deepEqual(wingJets({...v,...state},input),[]);
 assert.deepEqual(wingJets(v),[]);
});
