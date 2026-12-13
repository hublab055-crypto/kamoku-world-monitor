import test from "node:test";
import assert from "node:assert/strict";
import {walkMap,roomAt,spawnWalk,walkStep,liftStep,passage,roomGeometry,visibleRooms} from "../carrier-walk.mjs";
const cell=(x,z,deck,room)=>({x,z,deck,room});
const map=walkMap({cells:[cell(0,0,0,"dock"),cell(0,-1,0,"corridor"),cell(1,-1,0,"market"),cell(2,-1,0,"housing"),cell(0,-2,0,"lift"),cell(0,-2,1,"lift"),cell(0,-3,1,"company"),cell(1,0,0,null)]});
function steps(p,f,s,n=40){for(let i=0;i<n;i++)p=walkStep(map,p,f,s,.25);return p;}
test("carrier walk starts on a fitted deck and crosses a centered doorway at real scale",()=>{
 const start=spawnWalk(map);assert.equal(start.x,0);assert.equal(start.z,0);
 const p=steps(start,1,0,15);assert.equal(roomAt(map,p).room,"corridor");assert.ok(Math.abs(p.z+8.25)<1e-8);
 const market=steps(p,0,1,15);assert.equal(roomAt(map,market).room,"market");
 const wall=steps(market,0,1,40);assert.equal(roomAt(map,wall).room,"market");assert.ok(wall.x<12);
});
test("carrier walk blocks walls, unfinished blocks and off-centre doorway crossings",()=>{
 const start=spawnWalk(map);
 assert.ok(steps(start,0,1).x<4);
 assert.ok(steps({...start,x:2},1,0).z>-4);
 assert.equal(passage(cell(0,0,0,"market"),cell(1,0,0,"housing")),false);
 assert.equal(spawnWalk(walkMap({cells:[cell(0,0,0,null)]})),null);
});
test("carrier lifts require the centre and fitted adjacent deck",()=>{
 const p=spawnWalk(map,{x:0,z:-2,deck:0});
 assert.equal(liftStep(map,p,1).deck,1);
 assert.equal(liftStep(map,{...p,x:2},1).deck,0);
 assert.equal(liftStep(map,p,-1),p);
 const upper=liftStep(map,p,1);
 assert.equal(roomAt(map,steps(upper,1,0,15)).room,"company");
});
test("carrier geometry has metre scale, door header and bounded same-deck visibility",()=>{
 const p=spawnWalk(map),c=roomAt(map,p),g=roomGeometry(map,c);
 assert.ok(g.some(b=>b.w===8&&b.d===8&&b.y<0));
 assert.ok(g.some(b=>b.w===2.4&&b.h<2&&b.z<0));
 assert.equal(visibleRooms(map,p,1).length,3);
 assert.ok(visibleRooms(map,p).every(c=>c.deck===0&&c.room));
});
