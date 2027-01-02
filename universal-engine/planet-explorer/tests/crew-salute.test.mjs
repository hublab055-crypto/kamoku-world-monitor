import test from "node:test";
import assert from "node:assert/strict";
import {ShipInterior} from "../ship-interior.mjs";
import {crewFireReady} from "../crew-duty.mjs";

function aboard(x=-.8,z=-12.22,deck="upper"){
 const interior=new ShipInterior({x,z,deck});
 const voyage={interior,status:"orbit",active:true,powerOn:true};
 const context={voyage,status:voyage.status};
 const advance=(ticks,ready)=>{for(let i=0;i<ticks;i++)interior.greetings.advance(interior,.05,ready,context);};
 const salutes=()=>interior.greetings.actors(interior).filter(a=>a.motion==="salute");
 return {interior,voyage,context,advance,salutes};
}

test("watch officers salute in sequence without leaving consoles or suspending duties",()=>{
 const {interior,voyage,context,advance,salutes}=aboard();
 let ticks=0;context.firstOfficer={tick(){ticks++;}};
 advance(5,()=>false);
 assert.equal(salutes().length,0);
 advance(1);
 assert.deepEqual(salutes().map(a=>a.id),["helmsman"]);
 advance(25);
 const actors=salutes();
 assert.ok(actors.length>=3);
 assert.equal(new Set(actors.map(a=>a.time)).size,actors.length);
 for(const actor of actors){
  const crew=interior.crew.find(m=>m.id===actor.id);
  assert.equal(actor.seated,true);
  assert.deepEqual([actor.x,actor.z,actor.yaw],[crew.x,crew.z,crew.yaw]);
  assert.ok(crew.duty);
 }
 assert.equal(ticks,31);
 assert.equal(crewFireReady(voyage),true);
 assert.equal(interior.greetings.formal,null);
 advance(160);
 assert.equal(salutes().length,0);
 interior.z=-7;advance(1);
 interior.z=-12.22;advance(20);
 assert.ok(salutes().length>0);
 context.combat={player:{hp:100},parts:{engine:100},visible:new Set(["hostile"])};
 advance(1);
 assert.equal(salutes().length,0);
 assert.equal(crewFireReady(voyage),true);
});

test("bridge salutes wait for an approach from the side or front and yield to manual gestures",()=>{
 const {interior,advance,salutes}=aboard(-.8,-10);
 advance(20);assert.equal(salutes().length,0);
 interior.z=-12.22;
 advance(20);assert.ok(salutes().length>0);
 assert.ok(interior.greetings.start(interior,"navigator","thumbsUp").ok);
 advance(2);
 assert.equal(salutes().length,0);
 assert.equal(interior.greetings.actors(interior).find(a=>a.id==="navigator").motion,"thumbsUp");
});

test("aft sentries and the engine-room guard can greet, active maintenance cannot",()=>{
 const aft=aboard(-2.9,14.3);
 aft.advance(25);
 assert.ok(aft.salutes().some(a=>a.id==="security"));
 const guard=aboard(1.9,-10.4,"lower");
 guard.advance(25);
 assert.deepEqual(guard.salutes().map(a=>a.id),["security-engine"]);
 guard.interior.z=-8;
 guard.advance(1);
 assert.equal(guard.salutes().length,0,"the closed engine room blocks further interaction");
 const maintenance=aboard(-2,-5.9,"lower");
 maintenance.advance(25);
 assert.equal(maintenance.salutes().length,0);
});

test("departure and reentry take precedence over watch salutes",()=>{
 const {context,voyage,advance,salutes}=aboard();
 voyage.departurePending=true;advance(20);assert.equal(salutes().length,0);
 voyage.departurePending=false;context.status="entry";advance(20);assert.equal(salutes().length,0);
 context.status="orbit";advance(20);assert.ok(salutes().length>0);
});
