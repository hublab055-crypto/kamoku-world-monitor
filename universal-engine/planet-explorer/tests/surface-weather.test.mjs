import test from "node:test";
import assert from "node:assert/strict";
import {Weather} from "../../planet/weather-engine.mjs";
import {cloudFraction} from "../../planet/weather-fronts.mjs";
import {normalAt} from "../../planet/planet-core.mjs";
import {habitatAt} from "../surface-ecology.mjs";
import {createCelestialPlanet,applyCelestialClimate,bodyById} from "../solar-system.mjs";
import {observations,skyName,forecast} from "../surface-survey.mjs";
import {particleCount} from "../precipitation.mjs";
import {groundCloudGeometry} from "../ground-clouds.mjs";

test("moving cloud fronts are continuous across the dateline and repeat on restore",()=>{
 const p=createCelestialPlanet("terra",.24),w=new Weather(p);
 for(const day of [0,.24,1.5,407.6])for(const lat of [-89,-37,0,51,90]){
  const at=w.sample(lat,180,0,day);
  assert.ok(Math.abs(at.cloudCover-w.sample(lat,-180,0,day).cloudCover)<1e-10);
  assert.equal(at.cloudCover,cloudFraction(normalAt(lat,180),p.seed,day));
  assert.ok(0<=at.precipitationIntensity&&at.precipitationIntensity<=1);
  assert.ok(Math.abs(at.cloudCover-w.sample(lat,180,0,day+1e-8).cloudCover)<.0001);
 }
 const previous=w.sample(29,46,120);p.advance(.3);
 assert.notEqual(w.sample(29,46,120).cloudCover,previous.cloudCover);
 assert.deepEqual(w.sample(29,46,120,.24),previous);
});

test("forecast uses planet time without mutation and minute weather never changes habitat",()=>{
 const p=createCelestialPlanet("terra",.24);
 const site={latitude:29.26,longitude:46.8,elevationM:122,category:"valley"};
 const w=new Weather(p),before=habitatAt(site);
 const ahead=forecast(p,w,site,1);
 assert.deepEqual(ahead.map(f=>f.hours),[0,1,3,6]);
 assert.equal(p.timeDays,.24);
 for(const f of ahead){
  const live=w.sample(site.latitude,site.longitude,site.elevationM,.24+f.hours/24);
  assert.equal(f.sky,skyName(live));assert.equal(f.cover,live.cloudCover);
 }
 p.advance(80);assert.deepEqual(habitatAt(site),before);
});

test("rain, snow, sparse air and altitude use consistent precipitation limits",()=>{
 for(const id of ["terra","selene","cinder","nix","lyra-haven","aster-vale"]){
  const p=createCelestialPlanet(id),w=applyCelestialClimate(new Weather(p),id);
  for(const [lat,lon,day,h] of [[12,-50,2.283,3],[40,-65,.281,1075]]){
   const c=w.sample(lat,lon,h,day),air=bodyById(id).pressure;
   if(id==="terra"){
    assert.equal(c.precipitation,lat===12?"rain":"snow");
    assert.ok(particleCount(c,2)>particleCount(c,2,2));
   }
   if(air<.05){
    assert.equal(c.cloudCover,0);
    assert.equal(groundCloudGeometry(c).indices.length,0);
    assert.equal(particleCount(c,0),0);
   }
   if(c.precipitation!=="none")assert.equal(c.precipitation,c.temperatureC>1?"rain":"snow");
   assert.equal(particleCount(c,321),0);
  }
 }
});

test("survey returns nearest species, ignores depleted/missing nodes and excludes tame animals",()=>{
 const actor={x:12,z:-1};
 const apple={x:18,z:-1,kind:"wood",type:"apple",name:"リンゴの木"};
 const nodes=[{...apple,x:38},apple,{...apple,x:197,type:"pear"}];
 const animals=[{kind:"stag",x:12,z:11},{kind:"horse",tame:true,x:13,z:0}];
 const hits=observations(actor,nodes,animals);
 assert.deepEqual(hits.map(h=>[h.name,h.distance,h.bearing]),[["リンゴの木",6,"東"],["シラホシジカ",12,"北"]]);
 assert.deepEqual(observations(actor,[],[]),[]);
});

test("the cloud banks crossed in flight stay inside the visible haze envelope in storms",async()=>{
 const {flightCloudLayers}=await import("../ship-entry-landscape.mjs");
 for(const precipitation of ["rain","none"]){
  const layers=flightCloudLayers({weather:{cloudCover:1,precipitation}});
  assert.equal(layers.length,3);
  for(const {geometry,height,halfThickness} of layers){
   assert.ok(geometry.positions.length/3<65535);
   for(let k=1;k<geometry.positions.length;k+=3){
    assert.ok(Math.abs(geometry.positions[k]-height)<1.3*halfThickness);
   }
  }
 }
});
