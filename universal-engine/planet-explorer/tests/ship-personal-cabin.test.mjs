import test from "node:test";
import assert from "node:assert/strict";
import {CABIN_BOUNDS,CABIN_DOOR,CABIN_CATALOG,defaultCabin,normalizeCabin,cabinFootprint,cabinBlocked,cabinEditAllowed,editCabin} from "../ship-personal-cabin.mjs";
import {personalCabinGeometry} from "../ship-personal-cabin-geometry.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {SurfaceStarship} from "../surface-starship.mjs";
import {sharedShipInteriorGeometry} from "../ship-shared-scene.mjs";

test("default room is normalized, access open, wall and furniture have continuous collision",()=>{
 const cabin=defaultCabin();
 assert.deepEqual(normalizeCabin(cabin),cabin);
 const i=new ShipInterior({deck:"upper",x:-4.1,z:-2.77});
 assert.ok(cabinEditAllowed(i));
 assert.ok(i.canOccupy(CABIN_DOOR.x,-2.77,{ignoreCrew:true}));
 assert.ok(!i.canOccupy(CABIN_DOOR.x,0,{ignoreCrew:true}));
 assert.ok(!i.canOccupy(cabin.items[0].x,cabin.items[0].z,{ignoreCrew:true}));
 assert.ok(i.canOccupy(0,0,{ignoreCrew:true}));
 assert.ok(!cabinEditAllowed(new ShipInterior({deck:"lower"})));
});
test("theme, move, rotate, add and remove are reflected in independent snapshots",()=>{
 const cabin=defaultCabin(),p={deck:"upper",x:-4.1,z:-2.77};
 let r=editCabin(cabin,{type:"theme",theme:"natural"},[p]);assert.ok(r.ok);
 assert.equal(r.cabin.theme,"natural");assert.equal(cabin.theme,"classic");
 r=editCabin(r.cabin,{type:"move",id:"f1",x:-7.30,z:-2.35},[p]);assert.ok(r.ok,r.message);
 assert.equal(r.cabin.items[0].x,-7.3);
 r=editCabin(r.cabin,{type:"rotate",id:"f1"},[p]);assert.ok(r.ok,r.message);assert.equal(r.cabin.items[0].turn,1);
 r=editCabin(r.cabin,{type:"add",kind:"lamp"},[p]);assert.ok(r.ok,r.message);assert.equal(r.cabin.items.at(-1).kind,"lamp");
 const added=r.selected;r=editCabin(r.cabin,{type:"remove",id:added},[p]);assert.ok(r.ok);
 const room=r.cabin,i=new ShipInterior({schemaVersion:1,deck:"upper",x:-4.1,z:-2.77,personalCabin:room});
 assert.deepEqual(ShipInterior.fromSnapshot(i.snapshot()).personalCabin,normalizeCabin(room));
 const ship=new SurfaceStarship({personalCabin:room});
 assert.deepEqual(SurfaceStarship.fromSnapshot(ship.snapshot()).personalCabin,normalizeCabin(room));
});
test("bounds, overlap, doorway, occupied furniture and malformed saves rejected",()=>{
 const cabin=defaultCabin();
 for(const move of [{x:-12,z:0},{x:-5.65,z:1.85},{x:-4.2,z:-2.77}]){
  assert.equal(editCabin(cabin,{type:"move",id:"f1",...move}).ok,false);
 }
 const r=editCabin(cabin,{type:"move",id:"f1",x:-7.3,z:-2.35},[{deck:"upper",x:-7.3,z:-2.35}]);
 assert.equal(r.ok,false);
 const normalized=normalizeCabin({version:1,theme:"__proto__",items:[{id:"f1",kind:"__proto__",x:-5,z:0},{id:"f2",kind:"bed",x:100,z:0}]});
 assert.equal(normalized.theme,"classic");assert.deepEqual(normalized.items,[]);
});
test("original 3D room fit within 16-bit mesh and themes modify colors, floor and wall geometry",()=>{
 const c=defaultCabin(),g=personalCabinGeometry(c);
 assert.ok(g.positions.length>1000);assert.equal(g.positions.length,g.colors.length);assert.equal(g.positions.length,g.normals.length);
 assert.ok(g.indices.every(n=>n>=0&&n<g.positions.length/3&&n<65536));
 assert.ok(g.positions.every(Number.isFinite));assert.ok(g.colors.every(Number.isFinite));
 assert.notDeepEqual(g.colors,personalCabinGeometry({...c,theme:"mono"}).colors);
 const base=sharedShipInteriorGeometry(false);assert.ok(base.indices.length>0);
 for(const f of c.items){const b=cabinFootprint(f);assert.ok(b.x1>CABIN_BOUNDS.x1&&b.x2<CABIN_BOUNDS.x2);assert.ok(cabinBlocked(c,f.x,f.z));}
 assert.ok(Object.keys(CABIN_CATALOG).length>=12);
});
