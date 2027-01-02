import test from "node:test";
import assert from "node:assert/strict";
import {cloudRanges,cloudScratch} from "../cloud-visibility.mjs";
import {groundCloudGeometry} from "../ground-clouds.mjs";
import {samplePatch,findLand,geoOffset,terrainSurface} from "../geo.mjs";
import {Terrain} from "../../planet/terrain-engine.mjs";
import {createCelestialPlanet} from "../solar-system.mjs";
import {regionalLake} from "../regional-landforms.mjs";

// Look north, with a 90° field of view and the near plane at z=1.
const camera=[1,0,0,0,0,1,0,0,0,0,1,1,0,0,-2,0];
test("cloud groups retain their complete triangles, reject offscreen cells and blend distant banks first",()=>{
 const block=(z0,offset,x0=0)=>({x0,x1:x0+20,y0:0,y1:80,z0,z1:z0+20,offset,count:12});
 const boxes=[block(200,0),block(301,12),block(9000,24),block(-200,36),block(3000,48,6000),
  block(2300,60),block(5400,72),block(-10,84)];
 const scratch=cloudScratch();
 assert.deepEqual(cloudRanges(boxes,camera,scratch),[24,12,72,12,60,12,0,24,84,12]);
 // A shadow only needs coverage, so neighbouring visible ranges are batched.
 assert.deepEqual(cloudRanges(boxes,camera,scratch,true),[0,36,60,36]);
 assert.deepEqual(cloudRanges([],camera,scratch),[]);
});

test("a horizon-facing view culls storm cells and a top-down view retains the complete sky",()=>{
 const mesh=groundCloudGeometry({seed:77,cloudCover:.92,precipitation:"rain",precipitationIntensity:.8,radius:1800});
 const scratch=cloudScratch();
 const amount=ranges=>ranges.reduce((sum,x,i)=>i%2?sum+x:sum,0);
 const visible=amount(cloudRanges(mesh.cells,camera,scratch));
 assert.ok(visible>0&&visible<mesh.indices.length);
 const above=[1,0,0,0,0,0,-1,-1,0,1,0,0,0,0,29998,30000];
 const ranges=cloudRanges(mesh.cells,above,scratch);
 assert.equal(amount(ranges),mesh.indices.length);
 assert.equal(ranges[0],mesh.cells.find(c=>c.level===0).offset);
 assert.equal(ranges.at(-2),mesh.cells.find(c=>c.level===2).offset);
});

test("the mask for sea displacement is sampled from the same terrain and excludes the inland lake",()=>{
 const t=new Terrain(createCelestialPlanet("terra"));
 const anchor=t.landscapeAnchor=findLand(t);
 const {x,z}=regionalLake,R=t.planet.radiusM;
 const lake=geoOffset(anchor.lat,anchor.lon,x,z,R);
 const patch=samplePatch(t,lake.lat,lake.lon,150,10);
 assert.equal(patch.oceanMask.length,121);
 assert.equal(patch.oceanMask.includes(1),false);
 assert.ok(terrainSurface(t,lake.lat,lake.lon).lake);
 for(let lon=-180;lon<180;lon+=10){
  if(!terrainSurface(t,0,lon).water)continue;
  assert.equal(samplePatch(t,0,lon,250,10).oceanMask[60],1);
  return;
 }
 assert.fail("Expected a sea sample");
});
