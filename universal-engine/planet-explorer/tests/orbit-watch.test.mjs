import test from "node:test";
import assert from "node:assert/strict";
import {WristWatchTime} from "../wrist-watch-time.mjs";
import {normalizeCabinLife,applyCabinLife} from "../ship-cabin-life.mjs";
import {defaultCabin} from "../ship-personal-cabin.mjs";
import {personalCabinGeometry} from "../ship-personal-cabin-geometry.mjs";

test("ORBIT starts left, retaining subsequent player choices",()=>{
 let value=JSON.stringify({hand:"right",style:"mechanical"});
 const storage={getItem:()=>value,setItem:(_,v)=>{value=v;}};
 const clock=new WristWatchTime({storage});
 assert.equal(clock.hand,"left");
 assert.equal(clock.style,"mechanical");
 clock.setHand("right");
 assert.equal(new WristWatchTime({storage}).hand,"right");
});
test("old saves get one equipped ORBIT and keep wear and storage choices",()=>{
 const life=normalizeCabinLife({gadgets:{watch:{equipped:false,condition:71}}});
 assert.deepEqual(life.gadgets.watch,{model:"orbit",equipped:true,condition:71});
 const stored=applyCabinLife(life,"gadget","watch").life;
 assert.equal(normalizeCabinLife(JSON.parse(JSON.stringify(stored))).gadgets.watch.equipped,false);
});
test("the cabin keeps a detailed exhibit while the watch is worn",()=>{
 const cabin=defaultCabin();
 assert.equal(cabin.life.gadgets.watch.equipped,true);
 const mesh=personalCabinGeometry(cabin);
 assert.ok(mesh.positions.length/3>9000);
 assert.ok(mesh.positions.every(Number.isFinite));
 assert.equal(mesh.positions.length,mesh.normals.length);
 assert.equal(mesh.positions.length,mesh.colors.length);
 assert.ok(mesh.indices.every(i=>i>=0&&i<65536&&i<mesh.positions.length/3));
});
