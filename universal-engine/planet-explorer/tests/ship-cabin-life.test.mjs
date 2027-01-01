import test from "node:test";
import assert from "node:assert/strict";
import {CABIN_CATALOG,cabinContains,cabinFootprint,defaultCabin,editCabin,normalizeCabin} from "../ship-personal-cabin.mjs";
import {CABIN_GADGETS,CREW_CABINS,crewCabinAt,crewCabinsBlocked,normalizeCabinLife,applyCabinLife,cabinRoute} from "../ship-cabin-life.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {SurfaceStarship} from "../surface-starship.mjs";
import {personalCabinGeometry} from "../ship-personal-cabin-geometry.mjs";
import {SecurityArmory} from "../surface-security.mjs";
const position=(i,f,action)=>{
 for(let z=-4;z<4.3;z+=.2)for(let x=-9.6;x<-3.8;x+=.2){
  if(!cabinContains(x,z)||!i.canOccupy(x,z,{ignoreCrew:true,deck:"upper"}))continue;
  i.x=x;i.z=z;
  if(i.cabinOptions().some(o=>o.id===f.id&&o.action===action))return true;
 }
 return false;
};
test("old cabins gain bounded life state; reset furniture does not replenish supplies or duplicate gadgets",()=>{
 const c=defaultCabin();delete c.life;
 const n=normalizeCabin(c);assert.equal(n.life.food,12);
 const r=applyCabinLife(n.life,"eat");assert.equal(r.life.food,11);assert.equal(r.life.hunger,10);
 assert.equal(r.life.gadgets.watch.equipped,true);
 const stored=applyCabinLife(r.life,"gadget","watch");
 assert.equal(normalizeCabin({...n,life:stored.life}).life.gadgets.watch.equipped,false);
 const g=applyCabinLife(stored.life,"gadget","watch");assert.equal(g.life.gadgets.watch.equipped,true);
 assert.equal(applyCabinLife(g.life,"gadget","watch").life.gadgets.watch.equipped,false);
 assert.equal(applyCabinLife({...g.life,food:0},"eat").ok,false);
 const reset=editCabin({...n,life:g.life},{type:"reset"});assert.equal(reset.cabin.life.food,11);assert.equal(reset.cabin.life.gadgets.watch.equipped,true);
 assert.equal(normalizeCabinLife({food:Infinity,drink:-9}).drink,0);
 assert.equal(normalizeCabinLife({gear:{smg:999}}).gear.smg,100);
});
test("physical furniture reach, sit/sleep anchors, food consumption, and safe standing position",()=>{
 const i=new ShipInterior(),bed=i.personalCabin.items.find(f=>f.kind==="bed"),sofa=i.personalCabin.items.find(f=>f.kind==="sofa"),table=i.personalCabin.items.find(f=>f.kind==="table");
 assert.equal(i.cabinAction(bed.id,"sleep").ok,false);
 assert.ok(position(i,bed,"sleep"));const before=[i.x,i.z];assert.equal(i.cabinAction(bed.id,"sleep").ok,true);
 assert.equal(i.cabinActivity.pose.motion,"sleep");assert.deepEqual([i.x,i.z],before);assert.equal(i.personalCabin.life.energy,90);
 assert.equal(i.cabinAction(bed.id,"sleep").ok,false);
 assert.equal(i.cabinAction(bed.id,"stand").ok,true);assert.ok(i.canOccupy(i.x,i.z,{ignoreCrew:true}));
 assert.ok(position(i,sofa,"sit"));assert.equal(i.cabinAction(sofa.id,"sit").ok,true);assert.equal(i.cabinActivity.pose.motion,"Seated");
 i.cabinAction(sofa.id,"stand");assert.ok(position(i,table,"eat"));assert.equal(i.cabinAction(table.id,"eat").ok,true);assert.equal(i.personalCabin.life.food,11);
 const restored=ShipInterior.fromSnapshot(i.snapshot());assert.equal(restored.personalCabin.life.food,11);assert.equal(restored.cabinActivity,null);
 const ship=SurfaceStarship.fromSnapshot(new SurfaceStarship({personalCabin:i.personalCabin}).snapshot());assert.equal(ship.personalCabin.life.food,11);
});
test("wardrobe, gadgets and abstract maintenance are constrained to eligible furniture",()=>{
 const i=new ShipInterior(),wardrobe=i.personalCabin.items.find(f=>f.kind==="wardrobe"),access=i.personalCabin.items.find(f=>f.kind==="accessories");
 assert.ok(position(i,wardrobe,"outfit"));assert.equal(i.cabinAction(wardrobe.id,"outfit","casual").ok,true);
 assert.equal(i.cabinAction(wardrobe.id,"weapon","smg").ok,false);
 assert.ok(position(i,access,"gadget"));assert.equal(i.cabinAction(access.id,"gadget","scanner").ok,true);
 assert.equal(i.personalCabin.life.gadgets.scanner.equipped,true);
 assert.equal(applyCabinLife({...i.personalCabin.life,gear:{smg:55}},"service","smg").life.gear.smg,100);
 const a=new SecurityArmory(),stock=a.stock.smg;assert.equal(a.playerEquip("smg",{atRack:true}).ok,true);
 assert.equal(a.stock.smg+a.player.ammo+a.player.reserve,stock);
 a.playerReturn({atRack:true});assert.equal(a.stock.smg,stock);
});
test("seven distinct rooms have physical beds, walls and reachable doors; main corridor stays open",()=>{
 const i=new ShipInterior();
 assert.equal(CREW_CABINS.length,7);assert.equal(new Set(CREW_CABINS.map(r=>r.id)).size,7);
 for(const r of CREW_CABINS){
  assert.equal(crewCabinAt(r.stand.x,r.stand.z).id,r.id);
  assert.equal(crewCabinsBlocked(r.bed.x,r.bed.z),true);assert.equal(i.canOccupy(r.stand.x,r.stand.z,{ignoreCrew:true}),true,r.id);
  assert.equal(i.canOccupy(r.doorX,r.doorZ,{ignoreCrew:true}),true,r.id);
  assert.equal(i.canOccupy(r.doorX,r.z1+.1,{ignoreCrew:true}),false);
  const path=cabinRoute({x:3.8,z:1.0},r.stand,(x,z)=>i.canOccupy(x,z,{ignoreCrew:true,deck:"upper"}));
  assert.ok(path?.length,r.id);
 }
 assert.equal(CABIN_CATALOG.gearRack.label,"携行装備ディスプレイ");
 const mesh=personalCabinGeometry(defaultCabin());assert.ok(mesh.indices.every(k=>k<65536));
});
test("only friends can be invited; room orders use path and can be interrupted",()=>{
 const i=new ShipInterior({x:-.5,z:0}),m=i.crew.find(c=>c.id==="companion");
 Object.assign(m,{x:1,z:0,seated:false,deck:"upper",duty:null});
 assert.equal(i.cabinCrewOrder(m.id,"invite").ok,false);
 i.social.members[m.id].points=40;
 assert.equal(i.cabinCrewOrder(m.id,"invite").ok,true);
 assert.ok(m.cabinOrder.route.length>1);assert.equal(m.x,1);
 for(let k=0;k<300&&m.cabinOrder?.route.length;k++)i.advanceCabinCrew(m,.10,{status:"docked"});
 assert.ok(cabinContains(m.x,m.z));assert.equal(m.cabinOrder.route.length,0);
 i.advanceCabinCrew(m,.1,{status:"ascent"});assert.ok(!m.cabinOrder||m.cabinOrder.kind==="return");
});
