import test from "node:test";
import assert from "node:assert/strict";
import {ShipCrewGreetings} from "../planet-explorer/ship-crew-greetings.mjs";

function fixture({seated=true,blocked=false}={}){
 const member={id:"navigator",name:"航法士",x:-2.3,z:-10.8,yaw:0,seated};
 const s={x:-1.32,z:-9.85,yaw:0,mode:"interior",seated:false,crew:[member],
  distance(p){return Math.hypot(p.x-this.x,p.z-this.z);},
  nearCrew(){return this.crew;},canReachCrew(){return true;},canOccupy(){return !blocked;}};
 s.greetings=new ShipCrewGreetings(s.crew);
 return {s,member,g:s.greetings};
}
test("seated officer stands clear of chair, salutes after pause and returns when finished",()=>{
 const {s,g,member}=fixture();
 g.advance(s,.1);
 let a=g.actors(s)[1];
 assert.equal(a.seated,false);assert.equal(a.motion,"idle");
 assert.ok(Math.hypot(a.x-member.x,a.z-member.z)>.75);
 g.advance(s,.5);
 a=g.actors(s)[1];assert.equal(a.motion,"salute");assert.equal(a.seated,false);assert.ok(a.time>0);
 g.advance(s,2.4);
 a=g.actors(s)[1];assert.equal(a.motion,"Seated");assert.equal(a.seated,true);
 assert.deepEqual([a.x,a.z],[member.x,member.z]);assert.equal(g.standingPosition(member),null);
});
test("manual salute shares the same standing salute clock",()=>{
 const {s,g,member}=fixture();
 assert.equal(g.start(s,member.id,"salute").ok,true);
 g.advance(s,.5);
 const [player,officer]=g.actors(s);
 assert.equal(player.motion,"salute");assert.equal(officer.motion,"salute");
 assert.equal(player.time,officer.time);assert.equal(officer.seated,false);
 g.advance(s,2.4);assert.equal(g.pair,null);
 assert.equal(g.actors(s)[1].motion,"Seated");
});
test("blocked space defers salute rather than standing through objects",()=>{
 const {s,g,member}=fixture({blocked:true});
 g.advance(s,.1);assert.equal(g.formal,null);
 assert.equal(g.start(s,member.id,"salute").ok,false);
 assert.equal(g.actors(s)[1].motion,"Seated");
});
test("an already standing crew member stays at their position after a salute",()=>{
 const {s,g,member}=fixture({seated:false});
 g.advance(s,.1);assert.equal(g.actors(s)[1].motion,"salute");
 g.advance(s,2.3);
 const a=g.actors(s)[1];assert.equal(a.motion,"idle");assert.equal(a.seated,false);
 assert.deepEqual([a.x,a.z],[member.x,member.z]);
});
test("leaving the vicinity cancels a temporary standing gesture and restores the seat",()=>{
 const {s,g,member}=fixture();
 g.advance(s,.1);assert.ok(g.standingPosition(member));
 s.x=4;s.z=0;g.advance(s,.1);
 assert.equal(g.formal,null);assert.equal(g.standingPosition(member),null);
 assert.equal(g.actors(s)[1].seated,true);
});
