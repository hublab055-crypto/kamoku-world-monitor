import test from "node:test";
import assert from "node:assert/strict";
import {Planet} from "../../planet/planet-core.mjs";
import {Terrain} from "../../planet/terrain-engine.mjs";
import {findLand,geoOffset,terrainSurface} from "../geo.mjs?v=ecology1";
import {aerialForest} from "../aerial-forest.mjs";

const options={lat:35,lon:140,heightAt:(x,z)=>220+x*.04-z*.14};
function woodland(data={}){
 let probes=0;
 const terrain=new Terrain(new Planet({seed:77}));
 terrain.sample=()=>{probes++;return {category:"forest",elevationM:210,...data}};
 return {terrain,probes:()=>probes};
}
const length=(mesh,i)=>Math.hypot(mesh.positions[3*i],mesh.positions[3*i+2]);

test("airborne canopy reaches the horizon within the mesh and sampling budgets",()=>{
 let samples=Infinity,size=Infinity;
 for(let quality=0;quality<=2;quality++){
  const {terrain,probes}=woodland();
  const mesh=aerialForest(terrain,{...options,quality,radius:32000});
  const n=mesh.positions.length/3;
  assert.ok(probes()<=1500&&probes()<samples&&n<=28000&&n<size);
  samples=probes();size=n;
  for(const a of [mesh.positions,mesh.normals,mesh.colors]){
   assert.equal(a.length,3*n);
   assert.ok(a.every(Number.isFinite));
  }
  assert.ok(mesh.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
  assert.ok(mesh.colors.every(c=>c>=0&&c<=1));
  assert.ok(mesh.indices.some(i=>length(mesh,i)>28000));
 }
});

test("individual trees at low altitude have real-world dimensions and follow the height sampler",()=>{
 const {terrain}=woodland();
 const mesh=aerialForest(terrain,{...options,radius:1050,inner:300,towns:[{id:"capital",x:400,z:25}]});
 assert.ok(mesh.positions.length>1500);
 let tallest=0;
 for(let i=0;i<mesh.positions.length;i+=3){
  const x=mesh.positions[i],y=mesh.positions[i+1],z=mesh.positions[i+2];
  assert.ok(Math.hypot(x,z)>=300&&Math.hypot(x,z)<=1050);
  assert.ok(Math.hypot(x-400,z-25)>=225);
  const h=y-options.heightAt(x,z);
  assert.ok(h>=-1&&h<20);
  tallest=Math.max(tallest,h);
 }
 assert.ok(tallest>8);
 for(let i=0;i<mesh.indices.length;i+=3){
  for(let k=0;k<3;k++){
   const a=mesh.indices[i+k]*3,b=mesh.indices[i+(k+1)%3]*3;
   assert.ok(Math.hypot(mesh.positions[a]-mesh.positions[b],mesh.positions[a+2]-mesh.positions[b+2])<5);
  }
 }
});

test("panning does not reshuffle trees in the overlapping part of the same detail ring",()=>{
 const {terrain}=woodland();
 function positions(cx,cz){
  const center=geoOffset(options.lat,options.lon,cx,cz);
  const mesh=aerialForest(terrain,{...center,cx,cz,radius:1000,heightAt:()=>220});
  const keys=[];
  for(let i=0;i<mesh.positions.length;i+=3){
   const x=mesh.positions[i]+cx,z=mesh.positions[i+2]+cz,r=Math.hypot(x,z);
   if(r>540&&r<795)keys.push([x,z].map(v=>v.toFixed(3)).join(","));
  }
  return keys.sort();
 }
 const a=positions(0,0);
 assert.ok(a.length>100);
 assert.deepEqual(a,positions(-20,16));
});

test("barren bodies and submerged terrain have no aerial vegetation",()=>{
 for(const data of [{water:true},{river:true},{elevationM:3000},{category:"desert"}]){
  assert.equal(aerialForest(woodland(data).terrain,{...options,radius:1500}).indices.length,0);
 }
 for(const id of ["nix","selene","cinder"]){
  const terrain=new Terrain(new Planet({id}));
  terrain.sample=()=>assert.fail("barren world should skip sampling");
  assert.equal(aerialForest(terrain,options).indices.length,0);
 }
});

test("handcrafted pioneer river and lake do not cut through canopy meshes",()=>{
 const terrain=new Terrain(new Planet({seed:77}));
 const anchor=terrain.landscapeAnchor=findLand(terrain);
 const center=geoOffset(anchor.lat,anchor.lon,0,-2250);
 const m=aerialForest(terrain,{...center,cz:-2250,radius:3800,heightAt:()=>110});
 assert.ok(m.indices.length>0);
 for(let i=0;i<m.positions.length;i+=3){
  const g=geoOffset(center.lat,center.lon,m.positions[i],m.positions[i+2]);
  const s=terrainSurface(terrain,g.lat,g.lon);
  assert.ok(!s.water&&!s.river&&!s.lake);
 }
});
