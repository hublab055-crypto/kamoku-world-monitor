import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {guidedEntryPitchDeg,landscapePhase,openingLandscapePhase,airborneTerrainGeometry,flightCloudLayers,cloudCrossingHaze} from "./ship-entry-landscape.mjs";

test("orbit planet fades during initial entry; descent joins the same 700m surface",()=>{
 assert.equal(landscapePhase({status:"orbit"}).showGlobe,true);
 let prev=Infinity;
 for(let i=0;i<=100;i++){
  const phase=landscapePhase({status:"entry",stageProgress:i/100});
  assert.equal(phase.showGlobe,i<20);
  assert.equal(phase.showGround,true);
  assert.ok(phase.lift<=prev);
  prev=phase.lift;
 }
 assert.equal(prev,700);
 assert.equal(landscapePhase({status:"entry",stageProgress:0}).groundBlend,0);
 assert.equal(landscapePhase({status:"entry",stageProgress:.2}).groundBlend,1);
 for(const status of ["atmosphere","vtol"])for(const airAltitude of [2,700,5000,11999]){
  const phase=landscapePhase({status,airAltitude});
  assert.equal(phase.showGlobe,false);assert.equal(phase.showGround,true);assert.equal(phase.lift,airAltitude);
 }
 assert.equal(landscapePhase({status:"ascent",stageProgress:.8}).showGround,false);
 assert.equal(landscapePhase({status:"touchdown"}).lift,0);
});
function sample(radius,n){
 const vertices=[],colors=[],normals=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=radius*(2*i/n-1),z=radius*(1-2*j/n);
  vertices.push(x,100+x*x/1e7+z*z/1e7,z);colors.push(.2,.5,.3);normals.push(0,1,0);
 }
 return {vertices,colors,normals};
}
test("nested terrain has finite 16-bit geometry, real relief and a curved horizon without overlapping grid cells",()=>{
 const geo=airborneTerrainGeometry(sample,6371000);
 assert.equal(geo.positions.length,geo.normals.length);
 assert.equal(geo.positions.length,geo.colors.length);
 assert.ok(geo.positions.every(Number.isFinite));
 assert.ok(Math.max(...geo.indices)<geo.positions.length/3);
 assert.ok(geo.positions.length/3<65535);
 const expected=(32*32-6*6+24*24-4*4+40*40-10*10+32*32)*6;
 assert.equal(geo.indices.length,expected);
 const y=(i)=>geo.positions[i*3+1];
 assert.ok(y(0)<100+2*32000**2/1e7);
 // Coarse vertex and finer shared corner occupy the same exact location.
 const coarseCorner=13*33+13,innerCorner=33*33;
 assert.deepEqual(geo.positions.slice(coarseCorner*3,coarseCorner*3+3),geo.positions.slice(innerCorner*3,innerCorner*3+3));
});
test("cloud decks are fixed in altitude and absent in clear weather or vacuum",()=>{
 assert.deepEqual(flightCloudLayers({pressure:0,weather:{cloudCover:1}}),[]);
 assert.deepEqual(flightCloudLayers({pressure:1,weather:{cloudCover:0}}),[]);
 const layers=flightCloudLayers({seed:19,pressure:1,weather:{cloudCover:.72}});
 assert.equal(layers.length,3);
 assert.deepEqual(layers.map(l=>l.height),[430,2450,5100]);
 for(const {geometry,opacity,height,halfThickness} of layers){
  assert.ok(geometry.indices.length>0);
  assert.ok(geometry.positions.length/3<65535);
  assert.ok(geometry.positions.every(Number.isFinite));
  assert.ok(opacity>0&&opacity<1);
  for(let i=1;i<geometry.positions.length;i+=3)assert.ok(Math.abs(geometry.positions[i]-height)<halfThickness*1.3);
 }
 assert.equal(cloudCrossingHaze(layers,7000),0);
 assert.ok(cloudCrossingHaze(layers,2450)>0);
 assert.equal(cloudCrossingHaze(layers,0),0);
});
test("renderer switches to the continuous terrain and draws clouds in the common cockpit/chase/XR scene",()=>{
 const render=readFileSync(new URL("./render.mjs",import.meta.url),"utf8");
 const shared=readFileSync(new URL("./ship-shared-scene.mjs",import.meta.url),"utf8");
 assert.match(shared,/return landscapePhase\(voyage,ESCAPE_ALTITUDE_M\)/);
 assert.match(render,/if\(phase.showGlobe\)\{/);
 assert.doesNotMatch(render,/v\.status==="entry"\?120\+/);
 assert.match(render,/phase\.airborneLandscape\?\s*airborneTerrainGeometry/);
 assert.match(render,/drawMesh\(layer\.mesh,cloudVP/);
 assert.match(render,/localPressure>=\.05\)this\.drawAtmosphereSky/);
});

test("guided entry holds a near-vertical nose angle before smooth level flight",()=>{
 assert.equal(guidedEntryPitchDeg(0),-78);
 assert.equal(guidedEntryPitchDeg(.24),-78);
 let last=-78;
 for(let i=0;i<=100;i++){
  const pitch=guidedEntryPitchDeg(i/100);
  assert.ok(pitch>=last); assert.ok(pitch<=0);last=pitch;
 }
 assert.equal(last,0);
 assert.ok(guidedEntryPitchDeg(.5)<-45);
 assert.ok(guidedEntryPitchDeg(.9)>-10);
 const render=readFileSync(new URL("./render.mjs",import.meta.url),"utf8");
 assert.match(render,/rotX\(\["entry","atmosphere"\]\.includes\(v\.status\)\?-nose:0\)/);
 assert.doesNotMatch(render,/landingAttitude=v\.status==="entry"/);
});
