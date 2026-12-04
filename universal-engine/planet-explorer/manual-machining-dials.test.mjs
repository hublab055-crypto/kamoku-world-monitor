import test from "node:test";
import assert from "node:assert/strict";
import {dialAngle,dialFeed} from "./manual-machining-dials.mjs";
const rect={left:10,top:20,width:100,height:100};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test("clockwise and counterclockwise quarter turns",()=>{near(dialFeed(dialAngle(60,20,rect),dialAngle(110,70,rect),10),2.5);near(dialFeed(dialAngle(110,70,rect),dialAngle(60,20,rect),10),-2.5);});
test("wrap crossing and complete revolution",()=>{near(dialFeed(Math.PI-.1,-Math.PI+.1,10),.2*10/(2*Math.PI));for(const r of [.001,.05,1,10,50,100,200]){const angles=[0,Math.PI/2,Math.PI,-Math.PI/2,0];near(angles.slice(1).reduce((n,a,i)=>n+dialFeed(angles[i],a,r),0),r);}});
test("center dead zone, re-entry and unsupported rate",()=>{assert.equal(dialAngle(60,70,rect),null);assert.equal(dialFeed(null,1,10),0);assert.equal(dialFeed(1,null,10),0);assert.equal(dialFeed(1,2,300),0);});
