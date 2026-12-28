import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {CITY_BUILDINGS,CITY_GREENERY,cityCanWalk,cityResidents,cityWalls} from "../planet-explorer/station-city.mjs";
import {TERRACE_BANDS,cityElevation} from "../planet-explorer/station-terraces.mjs";
import {RING_IDS,RING_STOPS,RING_LENGTH,ringGreenery,ringBuildings,ringCanWalk,ringStop,ringDeltaZ,ringZ,walkRing} from "../planet-explorer/station-rings.mjs";
import {HABITAT_ENTRY,HABITAT_FLOOR,mapHabitatPoint} from "../planet-explorer/rotating-habitat.mjs";
import {cityGreeneryGeometry,ringGreenerySector} from "../planet-explorer/station-greenery-geometry.mjs";
import {plantSpec} from "../planet-explorer/plant-catalog.mjs";
const allBeds=[...CITY_GREENERY,...RING_IDS.flatMap(ringGreenery)];
test("station gardens reuse diverse original plants and have distinct stable footprints",()=>{
 assert.ok(CITY_GREENERY.length>=70);
 assert.ok(RING_IDS.every(id=>ringGreenery(id).length>=160));
 assert.equal(new Set(allBeds.map(b=>b.id)).size,allBeds.length);
 assert.ok(new Set(allBeds.flatMap(b=>b.plants.map(p=>p.type))).size>=20);
 for(const b of allBeds)for(const p of b.plants){
  assert.ok(plantSpec(p.type),p.type);
  assert.ok(Math.abs(p.x-b.x)<b.rx&&Math.abs(p.z-b.z)<b.rz);
  assert.ok(p.scale>0);
 }
});
test("city planters block feet without blocking stairs, shops, doors or NPC routines",()=>{
 assert.equal(cityWalls().length-cityWalls({greenery:false}).length,CITY_GREENERY.length);
 for(const b of CITY_GREENERY){
  assert.equal(cityCanWalk(b.x,b.z),false,b.id);
  assert.equal(ringCanWalk(0,b.x,b.z),false,b.id);
  assert.ok(!TERRACE_BANDS.some(a=>b.z+b.rz>=a.end&&b.z-b.rz<=a.start),b.id);
  assert.equal(cityElevation(b.x-b.rx,b.z-b.rz),cityElevation(b.x+b.rx,b.z+b.rz),b.id);
 }
 for(const b of CITY_BUILDINGS)for(let x=0;x<=35;x+=.5)assert.ok(cityCanWalk(b.side*x,b.z),b.id);
 for(let t=0;t<4000;t+=2)for(const n of cityResidents(t))assert.ok(cityCanWalk(n.x,n.z,.05),n.id);
 for(let z=HABITAT_ENTRY-3;z>-645;z-=1)for(const x of [-5,0,5,-58,58])assert.ok(cityCanWalk(x,z),x+","+z);
});
test("all rotating rings leave entire transport, disembark and transfer lanes open",()=>{
 for(const id of RING_IDS){
  for(const b of ringGreenery(id)){
   assert.equal(ringCanWalk(id,b.x,b.z),false,b.id);
   for(const r of ringBuildings(id))assert.ok(Math.abs(b.x-r.x)>=b.rx+r.rx||Math.abs(ringDeltaZ(b.z,r.z))>=b.rz+r.rz,b.id);
  }
  for(let d=3;d<RING_LENGTH;d+=5)for(const x of [-59,-55,-2,3,6.1,55,59])assert.ok(ringCanWalk(id,x,HABITAT_ENTRY-d),id+","+x+","+d);
  for(let i=0;i<RING_STOPS;i++)assert.ok(ringCanWalk(id,6.1,ringStop(i)));
  const b=ringGreenery(id).find(b=>b.kind==="street"&&b.x>0);
  const p={habitatRing:id,x:b.x-b.rx-.5,z:b.z,yaw:0};
  const start=p.x;walkRing(p,.1,{strafe:1},0);assert.equal(p.x,start);
 }
});
function verify(g){
 assert.ok(g.positions.length>0&&g.indices.length>0);
 assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
 assert.ok(g.positions.length/3<65536);assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3));
 assert.ok(g.positions.every(Number.isFinite));assert.ok(g.normals.every(Number.isFinite));assert.ok(g.colors.every(Number.isFinite));
}
const verts=gs=>gs.reduce((a,g)=>a+g.positions.length/3,0);
test("flat and curved city beds align with floor and support bounded 16-bit meshes",()=>{
 const flat=cityGreeneryGeometry(false,"near"),curved=cityGreeneryGeometry(true,"near"),far=cityGreeneryGeometry(true,"far");
 for(const g of [...flat,...curved,...far])verify(g);
 assert.equal(verts(flat),verts(curved));assert.ok(verts(far)<verts(curved));
 const b=CITY_GREENERY[0],target=mapHabitatPoint(b.x-b.rx,HABITAT_FLOOR+cityElevation(b.x,b.z),b.z-b.rz);
 assert.ok(curved[0].positions.slice(0,3).every((v,i)=>Math.abs(v-target[i])<1e-6));
});
test("ring sectors have cheaper distant geometry and valid curved detail",()=>{
 for(const id of RING_IDS)for(let sector=0;sector<RING_STOPS;sector++){
  const far=ringGreenerySector(id,sector,"far"),near=ringGreenerySector(id,sector,"near");
  for(const g of [...far,...near])verify(g);
  if(id===0&&sector===0){assert.equal(verts(far),0);assert.equal(verts(near),0);}else assert.ok(verts(far)>0&&verts(far)<verts(near));
 }
});
test("station rendering uses flat city, spinning city and each independently rotating ring",()=>{
 const source=readFileSync(new URL("../planet-explorer/render.mjs",import.meta.url),"utf8");
 assert.ok(source.includes("this.drawStationGreenery(vp,false,interior,person)"));
 assert.ok(source.includes("this.drawStationGreenery(rvp,true,interior,person,ring)"));
 assert.ok(source.includes("this.drawStationGreenery(spinning,true"));
 assert.ok(source.includes("sec.near=null"));
});
