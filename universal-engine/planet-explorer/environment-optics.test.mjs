import test from "node:test";
import assert from "node:assert/strict";
import {Planet} from "../planet/planet-core.mjs";
import {fogForGround} from "./atmosphere-lod.mjs";
import {localSolarDirection,environmentOptics,opticalFog,colonyHaze,softShadowGeometry} from "./environment-optics.mjs";
const p=new Planet({timeDays:0,axialTiltDeg:0});
test("solar tangent frame matches simulated planetary illumination and is normalized",()=>{
 for(const days of [0,.25,.5,.75,27])for(const lat of [-90,-30,0,40,90]){
  p.timeDays=days;const d=localSolarDirection(p,lat,30);
  assert.ok(Math.abs(Math.hypot(...d)-1)<1e-9);
  assert.ok(Math.abs(Math.max(0,d[1])-p.illumination(lat,30))<1e-9);
 }
});
test("vacuum never adds atmospheric haze; thin dust differs from Earth",()=>{
 const base=fogForGround({mode:"realistic"});
 p.timeDays=.5;
 const earth=environmentOptics({planet:p});
 const moon=environmentOptics({planet:p,pressure:0});
 const dust=environmentOptics({planet:new Planet({id:"cinder",timeDays:.5}),pressure:.008});
 assert.equal(moon.scattering,0);
 assert.equal(opticalFog(base,moon).opacity,0);
 assert.ok(dust.horizon[0]>dust.horizon[2]);
 assert.ok(earth.horizon[2]>earth.horizon[0]);
});
test("night and altitude reduce scattering and surface brightness",()=>{
 p.timeDays=0;const night=environmentOptics({planet:p});
 p.timeDays=.5;const day=environmentOptics({planet:p});
 assert.ok(day.tint[0]>night.tint[0]);
 assert.ok(day.zenith[2]>night.zenith[2]);
 assert.ok(environmentOptics({planet:p,heightM:24000}).scattering<day.scattering);
});
test("weather, quality, off mode and underwater behavior remain distinct",()=>{
 const clear=environmentOptics({planet:p,weather:{cloudCover:0}});
 const cloudy=environmentOptics({planet:p,weather:{cloudCover:1},quality:2});
 assert.ok(clear.halo>cloudy.halo);
 assert.equal(opticalFog(fogForGround({mode:"off"}),clear).opacity,0);
 const wet=fogForGround({underwater:true});
 assert.deepEqual(opticalFog(wet,cloudy,{underwater:true}),wet);
 assert.equal(colonyHaze("off").opacity,0);
 assert.ok(colonyHaze("realistic").opacity>colonyHaze("light").opacity);
});
test("shadow footprint uses indexed geometry with a soft transparent edge",()=>{
 const g=softShadowGeometry();
 assert.equal(g.indices.length,72);
 assert.equal(g.positions.length,g.colors.length);
 assert.equal(g.colors[0],1);
 assert.ok(g.colors.slice(3).every(c=>c===0));
 assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3));
});
