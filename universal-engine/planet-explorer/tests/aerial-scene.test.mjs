import test from "node:test";
import assert from "node:assert/strict";
import {AerialScene,descentOpacity,inView,nearbyTowns,plantSectors,splitSectors,visibleRanges} from "../aerial-scene.mjs";
import {airborneTerrainGeometry} from "../ship-entry-landscape.mjs";
import {prepareShipArrivalTerrain} from "../ship-arrival-terrain.mjs";

const view=(k=1,dx=0)=>[k,0,0,0, 0,k,0,0, 0,0,k,0, dx,0,0,1];
test("clip bounds keep a near-plane crossing and reject all six offscreen directions",()=>{
 const b={x0:-2,y0:-2,z0:-2,x1:2,y1:2,z1:2};
 assert.ok(inView(view(),{...b,z1:-.98}));
 for(const axis of "xyz"){
  assert.equal(inView(view(),{...b,[axis+"1"]:-1.1}),false);
  assert.equal(inView(view(),{...b,[axis+"0"]:1.1}),false);
 }
});

test("rotating the camera reuses index data and submits only intersecting sectors",()=>{
 const g={positions:[0,0,0,.1,0,0,.1,.2,0, 800,0,0,801,0,0,800,1,0, 0,.2,0],
  indices:[0,1,2, 3,4,5, 2,6,0]};
 const sectors=splitSectors(g),scratch=[];
 assert.deepEqual(g.indices,[0,1,2,2,6,0,3,4,5]);
 assert.deepEqual(visibleRanges(sectors,view(),scratch),[0,6]);
 assert.deepEqual(visibleRanges(sectors,view(1,-800),scratch),[6,3]);
 assert.deepEqual(visibleRanges(sectors,view(.0001),scratch),[0,9]);
 assert.deepEqual(visibleRanges(sectors,view(1,50),scratch),[]);
});

test("plant culling keeps transforms together and counts instances, not float offsets",()=>{
 const a=[500,0,0,1,4,5],b=[0,0,0,1,7,8],c=[502,0,0,1,10,11];
 const {ordered,sectors}=plantSectors([...a,...b,...c],{positions:[-.3,0,0,.3,5,0]});
 assert.deepEqual(Array.from(ordered),[...b,...a,...c]);
 assert.deepEqual(visibleRanges(sectors,view()),[0,1]);
 assert.deepEqual(visibleRanges(sectors,view(1,-500)),[1,2]);
});

test("a date-line town survives orbital descent, is culled behind us and is disposed on tile change",()=>{
 const center={lat:0,lon:179.999},locations=[{id:"tower",lat:0,lon:-179.999},{id:"port",lat:5,lon:0}];
 const terrain={planet:{id:"terra",radiusM:6371000}};
 const sites=nearbyTowns(locations,center,56000,terrain.planet.radiusM);
 assert.equal(sites.length,1);
 assert.ok(sites[0].x>220&&sites[0].x<224);
 const args={terrain,center,locations,radius:56000,height:25000,quality:1,heightAt:()=>300,orbital:true};
 let built=0,freed=0,drawn=0;
 const scene=new AerialScene(()=>{built++;return {destroy(){freed++;}};});
 const source={},renderer={drawMesh(){drawn++;}};
 scene.update(source,args);
 scene.update(source,{...args,height:24900});
 assert.equal(built,1);
 assert.deepEqual(scene.layers.map(l=>l.kind),["tower"]);
 scene.draw(renderer,view(.0005,10),[0,1,0]);
 assert.equal(drawn,0);
 assert.equal(scene.submitted,0);
 scene.draw(renderer,view(.0005),[0,1,0]);
 assert.equal(drawn,1);
 assert.equal(scene.submitted,scene.triangles);
 scene.update({}, {...args,locations:[]});
 assert.equal(freed,1);
 assert.equal(scene.layers.length,0);
 assert.deepEqual(scene.district,[0,0,0]);
});

test("the height sampler matches nested approach grids, including the curved outer tier",()=>{
 const sample=(r,n)=>{
  const positions=[],colors=[],normals=[];
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   positions.push(-r+i*2*r/n,320,r-j*2*r/n);
   colors.push(.5,.6,.2);normals.push(0,1,0);
  }
  return {positions,colors,normals};
 };
 const mesh=airborneTerrainGeometry(sample,6371000,{wide:true});
 assert.equal(mesh.heightAt(0,0),320);
 assert.ok(mesh.heightAt(88000,0)<-250);
 for(const [x,z] of [[250,0],[1000,500],[6000,4000],[32000,0],[96000,-96000]]){
  const y=mesh.heightAt(x,z);
  assert.ok(Math.abs(y-(320+Math.sqrt(6371000**2-x*x-z*z)-6371000))<.01);
 }
});

test("entry haze cannot white out clear air or overlay the ship and vacuum passes",()=>{
 const state={fog:1,clouds:1,atmosphere:1,glow:1};
 const zero={fog:0,clouds:0,atmosphere:0,glow:0};
 assert.deepEqual(descentOpacity(state,1,0,false,false),zero);
 assert.deepEqual(descentOpacity(state,1,1,false,true),zero);
 assert.equal(descentOpacity(state,0,1,false,false,"off").fog,0);
 const clear=descentOpacity(state,0,1,false,false),storm=descentOpacity(state,1,1,false,false);
 assert.ok(clear.fog<.05&&storm.fog>clear.fog&&storm.fog<.2);
 assert.ok(!clear.clouds&&storm.clouds>0);
});

test("ship preview prepares destination settlements, weather and the visited clock before landing",()=>{
 const terra=prepareShipArrivalTerrain({destinationId:"terra",days:12.25});
 assert.ok(terra.locations.some(t=>t.id==="tower"));
 const saved=prepareShipArrivalTerrain({destinationId:"terra",visitedSave:{planet:terra.terrain.planet.snapshot()},preferredSite:terra.site});
 assert.equal(saved.terrain.planet.timeDays,12.25);
 assert.equal(saved.site.lat,terra.site.lat);
 const cold=prepareShipArrivalTerrain({destinationId:"nix",days:18.4});
 assert.equal(cold.terrain.planet.id,"nix");
 assert.equal(cold.terrain.planet.timeDays,18.4);
 assert.equal(cold.weather.sample(cold.site.lat,cold.site.lon,400).cloudCover,0);
});
