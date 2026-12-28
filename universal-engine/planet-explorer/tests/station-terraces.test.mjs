import test from "node:test";
import assert from "node:assert/strict";
import {TERRACE_ENTRY,TERRACE_END,TERRACE_HALF,TERRACE_BANDS,TERRACE_MAX,cityElevation,terraceSurface,terraceGrid} from "../station-terraces.mjs";
import {stationTerraceGeometry,elevateCityScenery} from "../station-terrace-geometry.mjs";
import {CITY_ENTRY_Z,CITY_MIN_Z,CITY_HALF_WIDTH,CITY_BUILDINGS,cityCanWalk,cityResidents} from "../station-city.mjs";
import {stationCityGeometry} from "../station-city-geometry.mjs";
import {curveHabitatGeometry,habitatFloorRay,habitatGravity,mapHabitatPoint,HABITAT_FLOOR} from "../rotating-habitat.mjs";
import {portFloorPoint} from "../port-walk-controls.mjs";
import {walkCarrier} from "../carrier-port.mjs";
const close=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+" vs "+b);
test("entry, stair treads, main ramp, and high rear streets agree with city bounds",()=>{
 assert.deepEqual([TERRACE_ENTRY,TERRACE_END,TERRACE_HALF],[CITY_ENTRY_Z,CITY_MIN_Z,CITY_HALF_WIDTH]);
 close(cityElevation(0,-173),0);close(TERRACE_MAX,16.2);
 close(cityElevation(10,-226.1),cityElevation(10,-226.3));
 close(cityElevation(10,-226.7)-cityElevation(10,-226.1),.18);
 assert.ok(cityElevation(0,-226.3)>cityElevation(0,-226.1));
 assert.equal(terraceSurface(0,-230),"坂道");assert.equal(terraceSurface(10,-230),"石段");
 close(cityElevation(58,-250)-cityElevation(0,-250),1.8);
 close(cityElevation(53,-294)-cityElevation(0,-294),.9);
 assert.equal(terraceSurface(53,-294),"裏路地への坂道");
 assert.ok(cityCanWalk(58,-250));
 for(const b of TERRACE_BANDS){
  assert.ok(Math.abs(b.rise/b.steps)<.2);
  close(cityElevation(10,b.start),cityElevation(0,b.start));
  close(cityElevation(10,b.end),cityElevation(0,b.end));
 }
});
test("existing storefronts and indoor floors stay level on every terrace",()=>{
 for(const b of CITY_BUILDINGS){
  const h=cityElevation(b.x,b.z);
  for(const x of [b.x-16,b.x,b.x+16])for(const z of [b.z-15,b.z,b.z+15])close(cityElevation(x,z),h);
 }
});
test("terrain chunks are Uint16-safe and contain real vertical stair risers",()=>{
 const {xs,zs}=terraceGrid();assert.ok(xs.length>40&&zs.length>200);
 const chunks=stationTerraceGeometry();assert.ok(chunks.length>4);
 let risers=0,topHeight=0;
 for(const g of [...chunks,elevateCityScenery(stationCityGeometry({openSky:true,terraced:true}))]){
  assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
  assert.ok(g.indices.every(i=>i>=0&&i<65536&&i<g.positions.length/3));
  const curved=curveHabitatGeometry(g);
  assert.ok(curved.positions.every(Number.isFinite)&&curved.normals.every(Number.isFinite));
  if(chunks.includes(g))for(let i=0;i<g.positions.length;i+=3){
   topHeight=Math.max(topHeight,g.positions[i+1]-HABITAT_FLOOR);
   if(Math.abs(g.normals[i+1])<1e-8)risers++;
  }
 }
 close(topHeight,TERRACE_MAX);assert.ok(risers>1000);
});
test("normal controls traverse the boulevard upward and downward, and rear lanes are accessible",()=>{
 const p={x:0,z:-174,yaw:0,pitch:0,elapsed:0,pass:{expires:1000}},d={portId:"orbital-station",berthId:"D-01",occupied:[],visitor:p};
 for(let k=0;k<400;k++)walkCarrier(d,.1,{forward:1});
 assert.ok(p.z<-395);close(cityElevation(p.x,p.z),6);
 for(let k=0;k<367;k++)walkCarrier(d,.1,{backward:1,forward:-1});
 assert.ok(p.z>-195);
 Object.assign(p,{x:0,z:-231,yaw:0});
 for(let k=0;k<98;k++)walkCarrier(d,.1,{strafe:1});
 assert.ok(p.x>57&&p.x<60);assert.ok(cityCanWalk(p.x,p.z));
 close(cityElevation(p.x,p.z)-cityElevation(0,p.z),1.8, .2);
});
test("curved tap-to-walk targets the elevated floor; artificial gravity falls with elevation",()=>{
 const p={x:0,z:-240,yaw:0,pitch:0};
 const q=habitatFloorRay(p,[0,-1,0],1.62,cityElevation);close(q.x,p.x);close(q.z,p.z);
 const hit=portFloorPoint(p,.5,1,1,"orbital-station");assert.ok(hit&&hit.z<p.z);
 assert.equal(portFloorPoint(p,.5,0,1,"orbital-station"),null);
 assert.ok(habitatGravity(0,cityElevation(0,-560))<habitatGravity(0));
 for(const t of [0,120,500,800])for(const r of cityResidents(t)){assert.ok(cityCanWalk(r.x,r.z,.15));assert.ok(mapHabitatPoint(r.x,HABITAT_FLOOR+cityElevation(r.x,r.z),r.z).every(Number.isFinite));}
});
