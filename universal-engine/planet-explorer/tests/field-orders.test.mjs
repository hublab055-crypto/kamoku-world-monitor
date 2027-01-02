import test from "node:test";
import assert from "node:assert/strict";
import {trackPerson,wouldLoop,nearbyOre} from "../field-orders.mjs";

function setup(){
 const actor={control:{x:0,z:0,setMoveTarget(x,z){this.moveTarget={x,z};return true;},clearMoveTarget(){this.moveTarget=null;}}};
 const leader={control:{x:10,z:0,nearGround:true},hp:100};
 const order={follow:true};
 return {actor,leader,order,tick:(dt=.1)=>trackPerson(order,actor,leader,dt,()=>true)};
}
test("follow updates the moving destination and waits without jitter",()=>{
 const {actor,leader,tick}=setup();
 assert.equal(tick(),"moving");
 const before=actor.control.moveTarget.x;
 leader.control.x=12;
 tick(.3);
 assert.ok(actor.control.moveTarget.x>before);
 actor.control.x=10;
 assert.equal(tick(),"waiting");
 assert.equal(actor.control.moveTarget,null);
 leader.control.x=13;
 assert.equal(tick(),"waiting");
 leader.control.x=15;
 assert.equal(tick(),"moving");
});
test("rendezvous completes, blocked or lost targets stop",()=>{
 const {actor,leader,order,tick}=setup();
 order.follow=false;
 actor.control.x=9;
 assert.equal(tick(),"arrived");
 actor.control.blocked=true;
 assert.equal(tick(),"blocked");
 leader.hp=0;
 assert.equal(tick(),"lost");
});
test("reject self and indirect follow loops",()=>{
 const orders=new Map([["a",{target:"b"}],["b",{target:"c"}]]);
 assert.ok(wouldLoop(orders,"c","a"));
 assert.ok(wouldLoop(orders,"b","b"));
 assert.ok(!wouldLoop(orders,"c","d"));
});
test("mining stays anchored, skips reserved, story and depleted nodes, sorts from worker",()=>{
 const rocks=[0,3,7,18,29,30,31].map(x=>({id:String(x),kind:"stone",x,z:0}));
 rocks.push({...rocks[2],id:"monitor-ore"},{...rocks[2],id:"tree",kind:"wood"});
 assert.deepEqual(nearbyOre(rocks,rocks[0],{x:29,z:0},n=>!["7","29"].includes(n.id)).map(n=>n.id),["30","18","3"]);
});
