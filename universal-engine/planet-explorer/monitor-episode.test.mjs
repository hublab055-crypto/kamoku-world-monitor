import test from "node:test";
import assert from "node:assert/strict";
import {newStory,storyAdvance,STORY_STAGES} from "./monitor-story.mjs";
import {advanceRelief,rescueState,recordRetreat,acceptStarway,RELIEF_SECONDS,COMMS} from "./monitor-episode.mjs";
import {ringDockPose,portClass,beginSpokeLift,spokeLiftPose,finishSpokeLift,spokeGeometry,spokeDistrictMatrix,LIFT_SECONDS,LIFTS_PER_SPOKE,SPOKE_COUNT} from "./station-spokes.mjs";
import {restoreVisitor} from "./carrier-port.mjs";
import {createLargeSession,restoreLargeSession,largeAction,largeShuttlePose,stepLargeShip,canLeaveLargeShip,LARGE_DOCK,SHUTTLE_SECONDS} from "./large-ship.mjs";
test("trial narrative starts in the cabin, branches for rescue and ends in a logistics contract",()=>{
 const s=newStory("terra");assert.equal(s.stage,"opening");
 for(const stage of STORY_STAGES.slice(1,STORY_STAGES.indexOf("battle")+1))storyAdvance(s,stage);
 assert.throws(()=>storyAdvance(s,"delivery"));
 storyAdvance(s,"relief");for(const stage of STORY_STAGES.slice(STORY_STAGES.indexOf("relief")+1))storyAdvance(s,stage);
 assert.equal(s.stage,"done");assert.match(COMMS.distress[1],/スターウェイ/);
 assert.equal(acceptStarway(s," "),false);assert.ok(acceptStarway(s,"テスト運輸"));assert.ok(rescueState(s).contract);
});
test("rescue timer lasts five minutes, records casualties once and preserves wanted ship ID",()=>{
 let s=newStory("terra");const targets=[{id:"p1",hp:0,shield:0,position:[0,0,0]},{id:"p2",hp:20,shield:0,position:[5,0,0]}];
 for(let i=0;i<1000;i++)advanceRelief(s,.1,targets);
 assert.equal(rescueState(s).casualties.length,1);assert.equal(rescueState(s).federalArrived,false);
 s=JSON.parse(JSON.stringify(s));for(let i=0;i<2100;i++)advanceRelief(s,.1,targets);
 assert.equal(rescueState(s).elapsed,RELIEF_SECONDS);assert.equal(rescueState(s).federalArrived,true);
 assert.equal(recordRetreat(s,"UE-01",true).wantedShipId,"UE-01");assert.equal(rescueState(s).casualties.length,1);
});
test("rotating collar pose has consistent tangential velocity and distinct vessel size routing",()=>{
 const a=ringDockPose(100),b=ringDockPose(100.001);
 for(let i=0;i<3;i++)assert.ok(Math.abs((b.position[i]-a.position[i])/.001-a.velocity[i])<.01);
 assert.equal(portClass(42),"rotating");assert.equal(portClass(80),"rotating");assert.equal(portClass(180),"external");
 const mesh=spokeGeometry();assert.ok(mesh.positions.every(Number.isFinite));assert.equal(mesh.positions.length,mesh.normals.length);
 assert.ok(mesh.indices.every(i=>i<mesh.positions.length/3));assert.equal(SPOKE_COUNT,6);assert.equal(LIFTS_PER_SPOKE,4);
});
test("panoramic elevator changes radial district and resumes saved transit",()=>{
 let p={x:32,z:-581,yaw:0,pitch:0,elapsed:0};
 assert.ok(beginSpokeLift(p,"inner",100));assert.equal(beginSpokeLift(p,"hq",100),false);
 const mid=spokeLiftPose(p,100+LIFT_SECONDS/2);assert.ok(mid.radius<980&&mid.radius>230);
 p=restoreVisitor(JSON.parse(JSON.stringify(p)),"orbital-station");
 assert.equal(finishSpokeLift(p,100+LIFT_SECONDS-1),false);assert.equal(finishSpokeLift(p,100+LIFT_SECONDS),true);
 assert.equal(p.spokeLevel,"inner");assert.equal(p.spokeLift,undefined);
 assert.ok(beginSpokeLift(p,"hq",150));assert.ok(finishSpokeLift(p,150+LIFT_SECONDS));assert.equal(p.spokeLevel,"hq");
 const m=spokeDistrictMatrix("hq"),inv=spokeDistrictMatrix("hq",true);
 assert.ok(Math.abs(m[0]*inv[0]-1)<1e-9);assert.ok(Math.abs(m[13]*inv[5]+inv[13])<1e-9);
});
test("large ship remains moored while the shuttle transports passengers",()=>{
 const spec={id:"cargo",length:140,width:45,propulsion:120};let s=createLargeSession(spec);
 assert.ok(largeAction(s,spec,"shuttle").ok);assert.equal(canLeaveLargeShip(s,spec),false);
 for(let i=0;i<60;i++)stepLargeShip(s,spec,.1);
 s=restoreLargeSession(JSON.parse(JSON.stringify(s)),spec);assert.ok(largeShuttlePose(s).progress>0);
 for(let i=0;i<SHUTTLE_SECONDS*10;i++)stepLargeShip(s,spec,.1);
 assert.ok(canLeaveLargeShip(s,spec));assert.equal(largeShuttlePose(s).progress,1);assert.deepEqual(s.position,LARGE_DOCK);
});

test("two distinct M01 operators and spoiler-free anomaly clues",async()=>{
 const {RESCUE_M01,isRescueM01}=await import("./monitor-episode.mjs");
 assert.equal(new Set(RESCUE_M01.map(m=>m.pilot)).size,2);assert.equal(new Set(RESCUE_M01.map(m=>m.id)).size,2);assert.ok(RESCUE_M01.every(m=>isRescueM01(m.id)));assert.equal(isRescueM01("trade-caravan"),false);
 assert.match(COMMS.federal[1],/1\.5光SOL.*5箇所/);assert.match(COMMS.reentry[1],/重力場細動/);assert.match(COMMS.retreat[1],/私掠船/);
});
