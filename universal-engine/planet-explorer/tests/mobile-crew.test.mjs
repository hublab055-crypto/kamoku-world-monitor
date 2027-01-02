import {test} from "node:test";
import assert from "node:assert/strict";
import {frameGate,displayModes} from "../mobile-play.mjs";
import {ShipInterior,SHIP_CREW} from "../ship-interior.mjs";
import {deckDestination,stairsRoute} from "../cabin-assist.mjs";
import {crewStyle,pocketMeshes} from "../pocket-crew.mjs";

test("mobile caps stay stable across display rates and unlimited resumes immediately",()=>{
 for(const hz of [60,90,120])for(const {fps} of Object.values(displayModes)){
  const ready=frameGate();
  let frames=0;
  for(let i=0;i<hz*10;i++)frames+=Number(ready(1000*i/hz,fps));
  assert.equal(frames,(fps||hz)*10);
  assert.ok(ready(15000,fps));assert.ok(ready(15001,0));
 }
});
test("bridge approach, actual ramp and return at 20/30 fps",()=>{
 for(const x of [-1.32,0,1.32]){
  const p=new ShipInterior({x,z:-9.85,yaw:-Math.PI/4});
  for(const deck of ["lower","upper"]){
   assert.equal(deckDestination({interior:p}),deck);
   const route=stairsRoute(p,deck);assert.ok(route);
   let result,via=false;
   for(let i=0;i<520;i++){
    const {x,z}=p;
    result=route.advance(1/(i%2?20:30));
    assert.ok(Math.hypot(p.x-x,p.z-z)<.131);
    via||=p.deck==="ramp";
    if(result!=="walking")break;
   }
   assert.equal(result,"arrived");assert.ok(via);assert.equal(p.deck,deck);
  }
 }
});
test("blocked route stops and seats or vehicles cannot start walking",()=>{
 const p=new ShipInterior();
 assert.equal(deckDestination({interior:p,airlockWalk:true}),null);
 for(const state of ["seated","buggyMounted","mechMounted"]){
  assert.equal(deckDestination({interior:{...p,[state]:true}}),null);
 }
 const route=stairsRoute(p,"lower");
 p.canOccupy=()=>false;
 for(let i=0;i<15;i++)route.advance(.05);
 assert.equal(route.advance(.05),"blocked");assert.equal(p.deck,"upper");
});
test("all shipmates use valid indexed meshes including blinks and speech",()=>{
 const styles=new Set(SHIP_CREW.map(m=>crewStyle(m.id)));
 assert.equal(styles.size,6);
 for(const style of styles){
  const parts=pocketMeshes(style);
  assert.ok(parts.blink&&parts.talk&&parts.smile);
  for(const {positions,normals,colors,indices} of Object.values(parts)){
   assert.equal(positions.length,colors.length);assert.equal(positions.length,normals.length);
   assert.ok(normals.every(Number.isFinite));assert.ok(positions.every(Number.isFinite));
   assert.ok(indices.every(i=>i>=0&&i<65536&&i<positions.length/3));
  }
 }
});
