import test from "node:test";
import assert from "node:assert/strict";
import {HABITAT_RADIUS,HABITAT_CENTER,HABITAT_ENTRY,HABITAT_FLOOR,HABITAT_RPM,habitatGravity,habitatSpin,mapHabitatPoint,habitatFrame,spinHabitatMatrix,inverseHabitatFrame,curveHabitatGeometry,rotatingHabitat,habitatFloorRay} from "../rotating-habitat.mjs";
import {rotatingShellGeometry,fixedHabitatShaftGeometry,rotatingHabitatLandscape,habitatDistrictScenery,rotatingTransferGeometry} from "../rotating-habitat-geometry.mjs";
import {stationCityGeometry} from "../station-city-geometry.mjs";
import {CITY_ENTRY_Z,CITY_MIN_Z,CITY_NPCS,cityResidents,cityCanWalk} from "../station-city.mjs";
import {portFloorPoint,PortWalkControls} from "../port-walk-controls.mjs";
import {protectedPosition,createLargeSession,stepLargeShip,largeAction} from "../large-ship.mjs";
const close=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+" vs "+b);
const apply=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
test("2 km sphere gives 1 G at equator, and gravity falls toward the axle",()=>{
 assert.equal(HABITAT_ENTRY,CITY_ENTRY_Z);close(HABITAT_RPM,.94565,.0001);close(habitatGravity(0),1);close(habitatGravity(HABITAT_RADIUS),0);assert.ok(habitatGravity(62)<1);
 assert.ok(rotatingHabitat("orbital-station")&&!rotatingHabitat("fleet-carrier")&&!rotatingHabitat("orbital-station-pyramid"));
});
test("curved ground has correct spherical radius, inward height and tangent camera transform",()=>{
 for(const x of [-61,0,61])for(const z of [CITY_ENTRY_Z,-400,CITY_MIN_Z]){
  const floor=mapHabitatPoint(x,HABITAT_FLOOR,z),head=mapHabitatPoint(x,HABITAT_FLOOR+1.62,z),m=habitatFrame(x,z),p=[x,HABITAT_FLOOR+1.62,z];
  close(Math.hypot(...floor.map((v,i)=>v-HABITAT_CENTER[i])),HABITAT_RADIUS);
  close(Math.hypot(...head.map((v,i)=>v-floor[i])),1.62);
  apply(m,p).forEach((v,i)=>close(v,head[i]));
  apply(inverseHabitatFrame(m),head).forEach((v,i)=>close(v,p[i]));
 }
});
test("fixed axle remains stationary under rotation, shell and its occupants rotate together",()=>{
 const a=spinHabitatMatrix(10),b=spinHabitatMatrix(20),p=mapHabitatPoint(0,HABITAT_FLOOR,-250);
 assert.ok(Math.hypot(...apply(a,p).map((v,i)=>v-apply(b,p)[i]))>100);
 apply(a,HABITAT_CENTER).forEach((v,i)=>close(v,HABITAT_CENTER[i]));
 apply(b,HABITAT_CENTER).forEach((v,i)=>close(v,HABITAT_CENTER[i]));
 assert.ok(habitatSpin(10)>0);
});
test("all GPU meshes have finite vectors, normals and valid Uint16 indices",()=>{
 for(const g of [rotatingShellGeometry(),fixedHabitatShaftGeometry(),rotatingHabitatLandscape(),habitatDistrictScenery(),rotatingTransferGeometry(),curveHabitatGeometry(stationCityGeometry({openSky:true}))]){
  assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
  assert.ok(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite));
  assert.ok(g.indices.every(i=>i>=0&&i<65536&&i<g.positions.length/3));
 }
});
test("the curved pedestrian deck is tessellated in both directions",()=>{
 const g=stationCityGeometry({openSky:true});let floorFaces=0;
 for(let i=0;i<g.positions.length;i+=9){
  const a=g.positions.slice(i,i+3),b=g.positions.slice(i+3,i+6),c=g.positions.slice(i+6,i+9);
  if([a,b,c].every(v=>v[1]===HABITAT_FLOOR&&Math.abs(v[0])<62.001)&&Math.min(a[2],b[2],c[2])>CITY_MIN_Z&&Math.max(a[2],b[2],c[2])<CITY_ENTRY_Z&&g.colors[i]===.59){
   assert.ok(Math.max(a[0],b[0],c[0])-Math.min(a[0],b[0],c[0])<=6.001);assert.ok(Math.max(a[2],b[2],c[2])-Math.min(a[2],b[2],c[2])<=4.001);floorFaces++;
  }
 }
 assert.ok(floorFaces>1000);
});
test("outer shell stays well beyond the fixed port landing lane and has polar apertures",()=>{
 const g=rotatingShellGeometry();
 for(let i=0;i<g.positions.length;i+=3){
  const [x,y,z]=g.positions.slice(i,i+3);assert.ok(z<-650);assert.ok(Math.hypot(x-HABITAT_CENTER[0],y-HABITAT_CENTER[1])>115);
 }
});
test("curved tap-down uses the actual surface; screens and sticks retain consistent local axes",()=>{
 const p={x:0,z:-230,yaw:0,pitch:0,elapsed:0,pass:{expires:500}},d={portId:"orbital-station",berthId:"D-01",occupied:[],visitor:p};
 const a=portFloorPoint(p,.5,1,1,d.portId);assert.ok(a&&a.z<p.z&&Math.abs(a.x)<1e-7);
 assert.equal(portFloorPoint(p,.5,.5,1,d.portId),null);
 const lateral=habitatFloorRay(p,[1,-.8,0]);assert.ok(lateral.x>0);
 const w=new PortWalkControls();w.update(d,.1,{forward:1});close(p.z,-230.6);w.update(d,.1,{strafe:1});close(p.x,.6);
});
test("existing 37 residents retain collision-valid routes on the curved district",()=>{
 assert.equal(CITY_NPCS.length,37);
 for(let t=0;t<700;t+=13)for(const p of cityResidents(t)){assert.ok(cityCanWalk(p.x,p.z,.15));assert.ok(mapHabitatPoint(p.x,HABITAT_FLOOR,p.z).every(Number.isFinite));}
});
test("large ship detects sphere collision; fixed yard approach is still clear; return routes clear the sphere",()=>{
 const spec={id:"test",length:330,width:80,propulsion:130};assert.ok(protectedPosition(HABITAT_CENTER,spec));assert.equal(protectedPosition([410,0,-430],spec),false);
 const s=createLargeSession(spec);Object.assign(s,{stage:"manual",seated:true,position:[1400,0,-2600]});assert.ok(!protectedPosition(s.position,spec));assert.ok(largeAction(s,spec,"return").ok);
 let arrived=false;for(let k=0;k<16000;k++){stepLargeShip(s,spec,.1);if(s.stage==="docked"){arrived=true;break;}if(["return-vertical","return-overhead","return-gate"].includes(s.stage))assert.ok(!protectedPosition(s.position,spec));}
 assert.ok(arrived);
});
