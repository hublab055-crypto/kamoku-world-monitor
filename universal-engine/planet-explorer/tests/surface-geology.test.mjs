import test from "node:test";
import assert from "node:assert/strict";
import {Terrain} from "../../planet/terrain-engine.mjs";
import {createCelestialPlanet} from "../solar-system.mjs";
import {adjustDryWorld} from "../solar-terrain.mjs";
import {findLand,geoNormal,geoOffset,terrainSurface,samplePatch} from "../geo.mjs";
import {habitatAt} from "../surface-ecology.mjs";
import {geologicalRelief,surfaceAlbedo,groundAlbedo} from "../surface-geology.mjs";
import {buildOrbitalTerrainTile} from "../orbit-terrain-lod.mjs";
import {detailedSphere} from "../planet-detail.mjs";

function setup(id="terra"){
 const t=new Terrain(createCelestialPlanet(id));
 adjustDryWorld(t,id);
 t.landscapeAnchor=findLand(t);
 return t;
}
function offset(t,east,north){
 const anchor=t.landscapeAnchor;
 const p=geoOffset(anchor.lat,anchor.lon,east,north,t.planet.radiusM);
 return terrainSurface(t,p.lat,p.lon);
}

test("the starter valley retains its landing height and wet banks stay outside the channel",()=>{
 const t=setup(),home=offset(t,0,0),bank=offset(t,168,0),bed=offset(t,145,0);
 assert.ok(Math.abs(home.elevationM-123.38746)<.0001);
 assert.equal(home.riverbank,false);
 assert.equal(bed.river,true);
 assert.equal(bed.riverbank,false);
 assert.equal(bank.river,false);
 assert.equal(bank.riverbank,true);
 assert.equal(habitatAt(bank).id,"wetland");
 assert.ok(bank.elevationM>bed.waterLevelM);
});

test("folded ridges, dunes, ice fractures and crater relief are reproducible across the date line",()=>{
 for(const id of ["terra","cinder","nix","selene"]){
  const t=setup(id),p=t.planet;
  const relief=(lat,lon)=>geologicalRelief(p,geoNormal(lat,lon),3000);
  assert.ok(Math.abs(relief(7,-180)-relief(7,180))<1e-6);
  const elevations=[];
  for(let i=0;i<600;i++){
   const q=geoOffset(28,42,i*41,i*23,p.radiusM);
   const value=relief(q.lat,q.lon);
   assert.equal(value,relief(q.lat,q.lon));
   elevations.push(value);
  }
  assert.ok(Math.max(...elevations)>1&&Math.min(...elevations)<-1,id);
  const left=terrainSurface(t,7,-180),right=terrainSurface(t,7,180);
  const a=groundAlbedo(left,p,8),b=groundAlbedo(right,p,8);
  assert.ok(a.every((v,k)=>Math.abs(v-b[k])<1e-6));
 }
});

test("landing tile and collision share the same elevation and authored earthworks remain additive",()=>{
 for(const id of ["terra","cinder","nix","selene","aster-vale","lyra-haven"]){
  const t=setup(id),s=offset(t,0,8100);
  const {latitude:lat,longitude:lon}=s;
  const patch=samplePatch(t,lat,lon,450,32);
  assert.equal(patch.vertices[(16*33+16)*3+1],Math.fround(s.elevationM));
  assert.ok(patch.colors.every(c=>c>=0&&c<=1));
  assert.ok(patch.normals.every(Number.isFinite));
  t.earthworks={deltaAt:()=>-1.25};
  assert.equal(terrainSurface(t,lat,lon).elevationM,s.elevationM-1.25);
 }
});

test("orbital shader palette matches the approach tile, without losing the land/sea mask",()=>{
 const t=setup(),p=t.planet;
 const globe=detailedSphere(t,p,geoNormal,terrainSurface).ground;
 for(const [lat,lon] of [[36,53],[2,-12],[-44,147],[70,-160]]){
  const s=terrainSurface(t,lat,lon),color=surfaceAlbedo(s,p);
  const tile=buildOrbitalTerrainTile(t,{lat,lon,resolution:4});
  assert.deepEqual(tile.colors.slice(36,39),color);
  const i=((lat+90)*360+lon+180)*3;
  assert.equal(globe.colors[i]>=.5,s.water);
  const rgb=Math.fround(globe.colors[i+2]);
  const decoded=[65536,256,1].map(scale=>Math.floor(rgb/scale)%256/255);
  assert.ok(color.every((v,k)=>Math.abs(v-decoded[k])<=.5/255));
 }
});
