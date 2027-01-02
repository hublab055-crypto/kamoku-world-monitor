import {test} from "node:test";
import assert from "node:assert/strict";
import {cloudDescription,cloudBand,cloudDeck,cloudWind,groundCloudGeometry} from "../ground-clouds.mjs";
import {flightCloudLayers,cloudCrossingHaze} from "../ship-entry-landscape.mjs";

const storm={cloudCover:.95,precipitation:"rain",precipitationIntensity:.7};
test("cloud family follows precipitation type and intensity within a single coverage band",()=>{
 const drizzle={...storm,precipitationIntensity:.05},snow={...storm,precipitation:"snow"};
 assert.equal(cloudDescription({cloudCover:.02}),"快晴");
 assert.match(cloudDescription({cloudCover:.19}),/ちぢれ雲/);
 assert.match(cloudDescription({cloudCover:.55}),/積雲/);
 assert.match(cloudDescription(storm),/積乱雲/);
 assert.doesNotMatch(cloudDescription(drizzle),/積乱雲/);
 assert.match(cloudDescription(snow),/雪雲/);
 assert.equal(new Set([cloudBand(storm),cloudBand(snow),cloudBand(drizzle)]).size,3);
 assert.equal(groundCloudGeometry({...storm,pressure:.01}).indices.length,0);
});

test("billows, downwind ice filaments and storm towers have distinct silhouettes and altitudes",()=>{
 const ordinary=flightCloudLayers({weather:{cloudCover:.59}});
 const [low,mid,ice]=ordinary.map(l=>l.geometry.cells);
 assert.ok(low.length&&low.every(c=>c.y0>200&&c.y1<750&&c.y1-c.y0>100));
 assert.ok(mid.length&&mid.every(c=>c.y0>1800&&c.y1<3100));
 assert.ok(ice.length&&ice.every(c=>c.y0>4600&&c.y1<5550&&Math.max(c.x1-c.x0,c.z1-c.z0)>5*(c.y1-c.y0)));
 const {geometry:g}=cloudDeck(storm,1);
 assert.ok(g.cells.length>0);
 for(const cell of g.cells){
  assert.ok(cell.y0>0&&cell.y0<700&&cell.y1-cell.y0>2650);
  let base=0,cap=0;
  for(let k=cell.offset;k<cell.offset+cell.count;k++){
   const index=g.indices[k]*3,y=g.positions[index+1];
   if(y<550)base=Math.max(base,g.colors[index]);
   if(y>cell.y1-250)cap=Math.max(cap,g.colors[index]);
  }
  assert.ok(cap>base);
 }
});

test("high filaments rotate with the local wind while their cell centres stay anchored",()=>{
 function sample(latitude){
  const opts={latitude,cloudCover:.19,timeDays:23};
  const {geometry,cores}=cloudDeck(opts,2);
  const p=geometry.positions,wind=cloudWind(opts,latitude,23);
  const a=Math.atan2(wind.northMps,wind.eastMps);
  const x=p[0]-cores[0].x,z=p[2]-cores[0].z;
  return [x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a),a,cores[0]];
 }
 const a=sample(42),b=sample(-40);
 assert.ok(Math.abs(a[2]-b[2])>1);
 assert.deepEqual(a[3],b[3]);
 assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6);
});

test("large airborne patches remain within Uint16, cull by complete cells and lower detail on request",()=>{
 const opts={...storm,seed:198,airborne:true,radius:55000,driftEast:-26012,driftNorth:2797,baseElevation:615};
 const g=groundCloudGeometry(opts),fast=groundCloudGeometry({...opts,quality:2});
 assert.ok(g.positions.length/3<65536&&g.indices.length>0);
 assert.equal(g.cells.length,fast.cells.length);
 assert.ok(fast.indices.length<g.indices.length);
 assert.equal(g.positions.length,g.colors.length);
 assert.equal(g.positions.length,g.normals.length);
 assert.ok(g.colors.every(c=>Number.isFinite(c)&&c>=0&&c<=1));
 let index=0;
 assert.equal(new Set(g.cells.map(c=>c.level)).size,3);
 for(const c of g.cells){
  assert.equal(index,c.offset);
  assert.equal(c.count%3,0);
  for(;index<c.offset+c.count;index++){
   const i=g.indices[index]*3,p=g.positions;
   assert.ok(p[i]>=c.x0&&p[i]<=c.x1&&p[i+1]>=c.y0&&p[i+1]<=c.y1&&p[i+2]>=c.z0&&p[i+2]<=c.z1);
  }
 }
 assert.equal(index,g.indices.length);
});

test("the same storm footprint follows drift in flight and only obscures the view inside a cell",()=>{
 const layers=flightCloudLayers({weather:storm,centerEast:-80,centerNorth:50});
 const tower=layers[1];
 const ground=cloudDeck({...storm,driftEast:80,driftNorth:-50,radius:17000},1);
 assert.deepEqual(tower.cores,ground.cores);
 const {x,z}=tower.cores[0];
 assert.ok(cloudCrossingHaze(layers,tower.height,x,z)>0);
 assert.equal(cloudCrossingHaze(layers,tower.height,90000,90000),0);
 assert.equal(cloudCrossingHaze(layers,0,x,z),0);
 assert.equal(cloudCrossingHaze(layers,6600,x,z),0);
});
