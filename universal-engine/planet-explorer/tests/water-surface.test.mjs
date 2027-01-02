import {test} from "node:test";
import assert from "node:assert/strict";
import {samplePatch,geoOffset} from "../geo.mjs?v=ecology1";
import {regionalLakeMesh} from "../regional-landforms.mjs";
import {riverLevel,riverCenterX,buildRiverWaterPatch} from "../landscape-relief.mjs";
import {waterMotion,waterProgram,oceanSurfaceMesh} from "../water-surface.mjs";

const anchor={lat:31,lon:40,elevationM:800};
const planet={id:"terra",seed:77,radiusM:6371000};
const terrain={landscapeAnchor:anchor,planet};
const wet={water:true,elevationM:0};
const land={water:false,elevationM:100};

test("ocean topology is reused from the terrain grid without covering dry or inland triangles",()=>{
 let calls=0;
 const coast={planet,sample(lat,lon){
  calls++;
  return lat<0?{...land,river:true}:lon>=0?wet:land;
 }};
 const patch=samplePatch(coast,0,0,450,38),reads=calls;
 const old=patch.vertices.slice();
 const sheet=oceanSurfaceMesh(patch);
 assert.equal(calls,reads);
 assert.equal(sheet.positions,patch.vertices);
 assert.equal(sheet.normals,patch.normals);
 assert.ok(sheet.indices instanceof Uint16Array);
 assert.ok(sheet.indices.length>100&&sheet.indices.length<patch.indices.length);
 assert.ok(sheet.indices.every(i=>patch.oceanMask[i]===1&&patch.vertices[i*3+1]===0));
 assert.ok(sheet.indices.some(i=>sheet.colors[3*i]===1));
 assert.deepEqual(patch.vertices,old);
 assert.equal(oceanSurfaceMesh(samplePatch({planet,sample:()=>land},0,0,450,16)).indices.length,0);
});

test("a distant ocean keeps broad waves but disables sub-grid vertex displacement",()=>{
 const ocean={planet,sample:()=>wet};
 for(const [size,n,weight] of [[450,128,1],[3600,72,0]]){
  const sheet=oceanSurfaceMesh(samplePatch(ocean,0,0,size,n));
  assert.equal(sheet.indices.length,6*n*n);
  assert.ok(sheet.indices.every(i=>i<65536&&sheet.colors[i*3+1]===weight));
  assert.ok(sheet.indices.every(i=>sheet.colors[i*3]===0));
 }
});

test("weather changes modify wave travel continuously, with rain rings only in rain",()=>{
 const calm={eastMps:2.5,northMps:-.5},wind={eastMps:11,northMps:5};
 const rain={precipitation:"rain",precipitationIntensity:.8,cloudCover:.9};
 const initial=waterMotion(null,1500,{},calm);
 const soft=waterMotion(initial,1500.1,{},calm);
 const changed=waterMotion(soft,1500.1,rain,wind);
 for(const axis of ["east","north","downstream"])assert.equal(changed[axis],soft[axis]);
 const storm=waterMotion(changed,1500.2,rain,wind);
 assert.ok(soft.north<0&&storm.north>soft.north);
 assert.ok(storm.chop>soft.chop&&storm.east>2*soft.east);
 assert.ok(storm.downstream>2*soft.downstream&&storm.downstream<.5);
 assert.ok(riverLevel(anchor,storm.downstream)<riverLevel(anchor,soft.downstream));
 assert.equal(storm.rain,.8);
 assert.equal(waterMotion(storm,1500.2,{...rain,precipitation:"snow"},wind).rain,0);
 assert.ok(Object.values(waterMotion(null,NaN,{},{})).every(Number.isFinite));
});

test("the last river reach meets the northern lakeshore without coplanar triangles",()=>{
 const z=-2510,center=geoOffset(anchor.lat,anchor.lon,riverCenterX(z),z,planet.radiusM);
 const river=buildRiverWaterPatch(terrain,center,450);
 const lake=regionalLakeMesh(terrain,center,450);
 assert.ok(river.indices.length&&lake.indices.length);
 const heights=river.positions.filter((v,i)=>i%3===1);
 assert.ok(heights.every(y=>y<lake.positions[1]));
 assert.ok(river.positions.some((v,i)=>i%3===2&&v< -60));
 assert.ok(river.positions.some((v,i)=>i%3===2&&v>350));
});

test("one static draw per water body restores main rendering and culling, also when submerged",()=>{
 const draws=[],uniforms={},calls=[];
 let active,culling=true;
 const gl={CULL_FACE:1,createProgram:()=>({}),deleteShader(){},attachShader(){},linkProgram(){},
  isEnabled:()=>culling,enable:()=>{culling=true;},disable:()=>{culling=false;},
  getProgramParameter:()=>true,getUniformLocation:(_,n)=>n,
  useProgram:p=>{active=p;},deleteProgram:p=>calls.push(p),
  uniform1f:(k,x)=>{uniforms[k]=x;},uniform2f:(k,...p)=>{uniforms[k]=p;},
  uniform3fv:(k,p)=>{uniforms[k]=p;},uniform4f:(k,...p)=>{uniforms[k]=p;},
  uniformMatrix4fv:(k,t,p)=>{uniforms[k]=p;}};
 const pipeline=waterProgram(gl,()=>({}));
 const mesh={draw(){assert.equal(culling,false);draws.push(uniforms.body);}};
 const renderer={cx:33,cz:0,terrain,groundPatchData:{center:anchor},
  lastFog:{startM:2,endM:90,color:[.05,.17,.23],opacity:.88},
  program:{},oceanWave:mesh,lakeWater:mesh,riverWater:mesh,marineClock:45};
 const view=[1,0,0,0,0,1,0,0,0,0,1,0,0,-795,0,1];
 pipeline.draw(renderer,view,[0,1,0],{travelMode:"dive"},{},{});
 assert.equal(active,renderer.program);
 assert.deepEqual(draws,[0,1,2]);
 assert.equal(culling,true);
 assert.equal(uniforms.wakeSize,0);
 assert.deepEqual(uniforms.origin,[0,0]);
 assert.ok(Object.values(uniforms).flat().every(Number.isFinite));
 renderer.oceanWave=null;renderer.riverWater=null;
 pipeline.draw(renderer,view,[0,1,0],{travelMode:"swim",moving:true,x:35,z:1,yaw:0},{},{});
 assert.deepEqual(uniforms.wake,[2,1,0,1]);
 assert.ok(uniforms.wakeSize>0);
 const mech={inWater:true,spec:{mech:true},x:41,z:-50,vx:3,vz:-4,yaw:0,depth:1};
 const move=changes=>pipeline.draw(renderer,view,[0,1,0],{travelMode:"walk"},{},{},1,{...mech,...changes});
 move({});
 assert.ok(uniforms.wakeSize>1);
 assert.deepEqual(uniforms.wake,[8,-50,.6,-.8]);
 move({depth:9});
 assert.equal(uniforms.wakeSize,0);
 move({vx:0,vz:0});
 assert.equal(uniforms.wakeSize,0);
 pipeline.destroy();assert.equal(calls.length,1);
 assert.equal(waterProgram({},()=>{}),null);
});
