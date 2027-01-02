import test from "node:test";
import assert from "node:assert/strict";
import {Terrain} from "../../planet/terrain-engine.mjs";
import {createCelestialPlanet} from "../solar-system.mjs";
import {geoNormal,findLand,terrainSurface} from "../geo.mjs";
import {buildOrbitalTerrainTile,orbitalTerrainTier} from "../orbit-terrain-lod.mjs";
import {visibleTowns} from "../planet-detail.mjs";
import {ORBIT_GROUND_CUTOFF_M} from "../descent-visuals.mjs";

const t=new Terrain(createCelestialPlanet("terra"));
const landing=t.landscapeAnchor=findLand(t);
const close=(x,y,eps=1e-5)=>assert.ok(Math.abs(x-y)<eps,x+" vs "+y);

test("the orbital grid concentrates vertices near the camera and respects the handoff height",()=>{
 const tier=orbitalTerrainTier(ORBIT_GROUND_CUTOFF_M+1);
 const tile=buildOrbitalTerrainTile(t,{...landing,...tier});
 const mid=(tile.vertexCount-1)/2;
 const position=i=>tile.positions.slice(i*3,i*3+3);
 const spacing=i=>{
  const p=position(i),q=position(i+1);
  return Math.hypot(...p.map((v,j)=>v-q[j]))/600*t.planet.radiusM;
 };
 assert.ok(spacing(mid)<180&&spacing(0)>spacing(mid)*10);
 close((Math.hypot(...position(mid))/600-1)*t.planet.radiusM,tile.heightAt(0,0));
 assert.ok(tile.heightAt(0,0)>=terrainSurface(t,landing.lat,landing.lon).elevationM);
 let slope=false;
 for(let i=0;i<tile.vertexCount;i++){
  const p=position(i),r=Math.hypot(...p),n=tile.normals.slice(i*3,i*3+3);
  close(Math.hypot(...n),1);
  assert.ok((r/600-1)*t.planet.radiusM<ORBIT_GROUND_CUTOFF_M);
  const upward=n.reduce((s,v,k)=>s+v*p[k]/r,0);
  assert.ok(upward>0);
  if(upward<.90)slope=true;
 }
 assert.ok(slope,"a mountain should have inclined faces");
 assert.ok(tile.colors.every(c=>c>=0&&c<=1));
 assert.ok(tile.vertexCount<10000);
 assert.equal(orbitalTerrainTier(450001),null);
});

test("town and tree contact follows the two indexed triangles even across the date line",()=>{
 const tile=buildOrbitalTerrainTile(t,{lat:31,lon:179.999,radiusM:2400,resolution:8});
 const h=index=>(Math.hypot(...tile.positions.slice(index*3,index*3+3))/600-1)*t.planet.radiusM;
 const [a,c,b,,,d]=tile.indices.slice((4*8+4)*6,(4*8+5)*6);
 close(tile.heightAt(180,240),.30*h(a)+.30*h(b)+.40*h(c));
 close(tile.heightAt(420,480),.50*h(d)+.20*h(b)+.30*h(c));
 close(tile.heightAt(2400,2400),h(80));
 assert.equal(tile.heightAt(2401,0),null);
 assert.equal(tile.heightAt(0,NaN),null);
});

test("a town changes its own footprint, never the terrain height or a remote patch",()=>{
 const town={id:"pioneer",...landing};
 const base={...landing,radiusM:2100,resolution:30};
 const empty=buildOrbitalTerrainTile(t,base);
 const populated=buildOrbitalTerrainTile(t,{...base,towns:[town]});
 const remote=buildOrbitalTerrainTile(t,{...base,towns:[{...town,lat:0,lon:0}]});
 assert.deepEqual(populated.positions,empty.positions);
 assert.deepEqual(remote.colors,empty.colors);
 const k=(empty.vertexCount-1)/2*3;
 assert.notDeepEqual(populated.colors.slice(k,k+3),empty.colors.slice(k,k+3));
 assert.deepEqual(populated.colors.slice(0,12),empty.colors.slice(0,12));
});

test("town lighting is limited to the view with a fixed uniform budget",()=>{
 const output=new Float32Array(8*4);
 const vp=[1,0,0,0, 0,1,0,0, 0,0,1,-1, 0,0,0,0];
 const front={id:"capital",lat:0,lon:-90};
 const towns=[front,{lat:0,lon:90},{lat:0,lon:-5},{lat:NaN,lon:0}];
 assert.equal(visibleTowns(towns,vp,output),1);
 const n=geoNormal(front.lat,front.lon);
 for(let i=0;i<3;i++)close(output[i],n[i]);
 assert.equal(visibleTowns(Array(28).fill(front),vp,output),8);
});
