import {test} from "node:test";
import assert from "node:assert/strict";
import {aerialTown} from "../aerial-towns.mjs";
import {DESTINATIONS,settlementLayout} from "../settlements.mjs?v=ecology1";
import {VILLAGE_SITES} from "../world-scenery.mjs?v=ecology1";

const points=m=>Array.from({length:m.positions.length/3},(_,i)=>m.positions.slice(3*i,3*i+3));

test("each destination fits the aerial LOD budgets and emits a single valid indexed mesh",()=>{
 for(const {id} of DESTINATIONS){
  let previous=Infinity;
  for(const level of [0,1,2]){
   let calls=0;
   const m=aerialTown(id,{level,x:1400,z:-870,heightAt:(x,z)=>{calls++;return 325-(x*x+z*z)/12742000;}});
   const count=m.positions.length/3;
   assert.ok(count>0&&count<[20000,3000,400][level]&&count<previous,id);
   previous=count;
   assert.ok(calls<=[1100,300,70][level],id);
   assert.equal(m.normals.length,m.positions.length);
   assert.equal(m.colors.length,m.positions.length);
   assert.equal(m.indices.length%3,0);
   assert.ok(m.indices.every(k=>Number.isInteger(k)&&k>=0&&k<count));
   assert.ok(m.positions.every(Number.isFinite));
   assert.ok(m.colors.every(c=>c>=0&&c<=1));
   for(let i=0;i<m.normals.length;i+=3){
    assert.ok(Math.abs(Math.hypot(m.normals[i],m.normals[i+1],m.normals[i+2])-1)<1e-6);
   }
  }
 }
 assert.deepEqual(aerialTown("wilderness").positions,[]);
});

test("near roofs sit over the actual ground buildings at their translated elevation",()=>{
 const x=-983,z=1237,heightAt=(u,v)=>218+u*.11-v*.02;
 for(const {id} of DESTINATIONS){
  const m=aerialTown(id,{x,z,heightAt}),vertices=points(m);
  const buildings=id==="pioneer"?VILLAGE_SITES:settlementLayout(id).buildings;
  for(const site of buildings){
   const u=x+site.x,v=z+site.z;
   const large=["barn","stable","workshop","lodge"].includes(site.type);
   const rise=({watchtower:11.7,well:3.6,market:3.45})[site.type]??(large?6.18:4.5);
   assert.ok(vertices.some(([a,b,c])=>Math.abs(a-u)<1e-6&&Math.abs(b-heightAt(u,v)-rise)<1e-6&&Math.abs(c-v)<6),
    id+" "+site.type+" "+site.x+","+site.z);
  }
 }
});

test("the 108 m observation tower and port beacon remain north and east at all scales",()=>{
 for(const level of [0,1,2]){
  const options={x:777,z:-321,level,heightAt:()=>400};
  const tower=points(aerialTown("tower",options)),port=points(aerialTown("port",options));
  assert.ok(tower.some(([x,y,z])=>Math.abs(x-777)<2&&Math.abs(z+216)<2&&y===508));
  assert.ok(port.some(([x,y,z])=>Math.abs(x-1427)<9&&Math.abs(z+195)<9&&y>430));
 }
});
test("far urban patches share ground samples and follow slope and curvature",()=>{
 const heightAt=(x,z)=>120+x*.17-z*.05-(x*x+z*z)/12742000;
 const m=aerialTown("capital",{level:2,x:40000,z:-10000,heightAt});
 for(const [x,y,z] of points(m))assert.ok(Math.abs(y-heightAt(x,z)-.2)<1e-6);
});
