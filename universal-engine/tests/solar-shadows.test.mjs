import test from "node:test";
import assert from "node:assert/strict";
import {solarProjection} from "../planet-explorer/solar-shadows.mjs";
import {groundCloudGeometry} from "../planet-explorer/ground-clouds.mjs";

test("Sun casts a 10 m mast away from the star, shortened at noon",()=>{
 const point=(sun,x,y,z)=>{
  const m=solarProjection(sun,0,0,0,256,1024);
  return [128*(x*m[0]+y*m[4]),128*(z*m[9]+y*m[5])];
 };
 assert.deepEqual(point([.6,.8,0],0,10,0),[-7.5,0]);
 assert.deepEqual(point([-.6,.8,0],0,10,0),[7.5,0]);
 assert.deepEqual(point([0,1,0],0,10,0),[0,0]);
 assert.deepEqual(point([0,.8,.6],0,10,0),[0,-7.5]);
 assert.equal(solarProjection([1,0,0],0,0,0,256,1024),null);
 assert.equal(solarProjection([0,-1,0],0,0,0,256,1024),null);
});
test("Cloud banks follow drift and repopulate beyond their original tile",()=>{
 const bank=driftEast=>groundCloudGeometry({driftEast,radius:900,cloudCover:1});
 const a=bank(0),b=bank(1);
 const shifted=new Set(b.positions.flatMap((v,i)=>i%3===0?[v]:[]));
 assert.ok(a.positions.some((v,i)=>i%3===0&&shifted.has(v+1)));
 for(const distance of [-20000,20000]){
  const mesh=bank(distance);
  assert.ok(mesh.indices.length>0&&mesh.positions.length/3<65536);
 }
});
