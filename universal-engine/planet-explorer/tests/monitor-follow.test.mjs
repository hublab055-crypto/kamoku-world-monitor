import test from "node:test";
import assert from "node:assert/strict";
import {guideDistance,stepCabinGuide,guideArrow} from "../monitor-guide.mjs";
import {cabinPath} from "../monitor-tutorial.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {deckTransition,EXIT_RAMP,SHIP_STERN} from "../ship-hangar-layout.mjs";
import {monitorBuggySpec,driveSpec,DEFAULT_BUGGY_SPEC,MONITOR_BUGGY_LAYOUT} from "../buggy-spec.mjs";
import {drivePose,footprint} from "../buggy-drive.mjs";
import {stepSurfaceDrive,approachingRamp,surfaceHullBlocked,surfaceToShipPose} from "../buggy-surface-drive.mjs";
import {guidedPedals} from "../monitor-story.mjs";

test("the officer walks independently and waits instead of moving the captain",()=>{
 const player={x:0,z:0,yaw:.5,deck:"lower"},before={...player},guide={x:0,z:-.7,deck:"lower"};
 const route=Array.from({length:30},(_,i)=>({x:0,z:-1.05-i*.35,deck:"lower"}));
 let result;
 for(let i=0;i<500;i++){result=stepCabinGuide(guide,route,player,.08,d=>d,()=>true);if(result==="waiting")break;}
 assert.deepEqual(player,before);assert.equal(result,"waiting");assert.ok(guideDistance(guide,player)>=3.8);
 const savedGuide={x:guide.x,z:guide.z};for(let i=0;i<30;i++)stepCabinGuide(guide,route,player,.08,d=>d,()=>true);
 assert.equal(guide.x,savedGuide.x);assert.equal(guide.z,savedGuide.z);assert.equal(guide.moving,false);
 player.z=-3.2;assert.equal(stepCabinGuide(guide,route,player,.08,d=>d,()=>true),"moving");assert.ok(guide.moving);
 assert.equal(guideArrow({x:0,z:0,yaw:0},{x:0,z:-2},true).relative,0);
});

test("actual ship corridor guide leads captain across floors; only manual walking changes captain position",()=>{
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:false,airlock:{inner:true,pressure:1},interior:{schemaVersion:1,deck:"lower",x:1.55,z:SHIP_STERN-1.2,mode:"interior"}}),i=v.interior;
 const guide=i.crew.find(c=>c.id==="navigator");Object.assign(guide,{x:i.x,z:i.z,deck:i.deck,monitorGuide:true,seated:false});
 const goals=[p=>p.deck==="lower"&&Math.hypot(p.x-4.45,p.z+5.05)<.72,p=>p.deck==="lower"&&Math.hypot(p.x-1.6,p.z+2.95)<.7,p=>p.deck==="upper"&&Math.hypot(p.x-2,p.z-9.8)<.75,p=>p.deck==="upper"&&Math.hypot(p.x,p.z+9.7)<1.55];
 const can=(x,z,deck)=>i.canOccupy(x,z,{deck});
 for(const goal of goals){
  const guideRoute=cabinPath({x:guide.x,z:guide.z,deck:guide.deck,canOccupy:(x,z,{deck})=>can(x,z,deck)},goal,deckTransition),playerRoute=cabinPath(i,goal,deckTransition);
  assert.ok(guideRoute&&playerRoute);
  let waiting=false;
  for(let frame=0;frame<18000&&(!goal(i)||!goal(guide));frame++){
   const playerBefore={x:i.x,z:i.z,deck:i.deck,yaw:i.yaw};
   const state=stepCabinGuide(guide,guideRoute,i,.08,deckTransition,can);
   assert.notEqual(state,"blocked");
   assert.deepEqual({x:i.x,z:i.z,deck:i.deck,yaw:i.yaw},playerBefore);
   if(state==="waiting")waiting=true;
   if(frame<40)continue; // captain does not touch MOVE at first
   if(!goal(i)&&playerRoute.length){
    const p=playerRoute[0],dx=p.x-i.x,dz=p.z-i.z,dist=Math.hypot(dx,dz);
    if(dist<.035){playerRoute.shift();continue;}
    i.yaw=Math.atan2(dx,-dz);i.walk(1,0,Math.min(.08,dist/2.6));
   }
  }
  assert.ok(goal(i));assert.ok(goal(guide));
 }
 assert.equal(i.deck,"upper");assert.ok(v.isNearSeat());
});

test("monitor two-seat footprint widens independently of standard developer buggy",()=>{
 const normal=driveSpec(DEFAULT_BUGGY_SPEC),wide=driveSpec(monitorBuggySpec(DEFAULT_BUGGY_SPEC));
 assert.equal(normal.track,1.4);assert.equal(wide.track,1.9);
 assert.ok(wide.halfWidth>normal.halfWidth);assert.ok(2*wide.halfWidth>=2.19);
 const layout=MONITOR_BUGGY_LAYOUT;assert.ok(2*layout.seatOffset>layout.seatWidth);assert.ok(layout.seatOffset+layout.seatWidth/2<layout.bodyWidth/2);
 const p=drivePose("parking",monitorBuggySpec(DEFAULT_BUGGY_SPEC));assert.ok(footprint(p).length===4);
 assert.ok(Math.hypot(wide.halfWidth,wide.halfLength)<2.85-.05);
 assert.ok(wide.halfWidth<EXIT_RAMP.halfWidth-.08);
 assert.equal(driveSpec(wide).track,wide.track);
});

test("wider two-seat buggy drives to ore site and still fits real ramp handoff",()=>{
 const frame={x:0,z:0,yaw:0},mine={x:0,z:EXIT_RAMP.end+43};
 let p={...drivePose("parking",monitorBuggySpec()),x:0,z:EXIT_RAMP.end+9,y:0,yaw:Math.PI,engine:true};
 const world={ground:()=>0,blocked:(a,b)=>surfaceHullBlocked(b,frame)};
 let arrived=false;for(let k=0;k<6000;k++){p=stepSurfaceDrive(p,guidedPedals(p,mine),.025,world);if(Math.hypot(p.x-mine.x,p.z-mine.z)<.8&&Math.abs(p.speed)<.15){arrived=true;break;}}
 assert.ok(arrived);p={...p,yaw:0,engine:true,speed:0};let handoff=null;
 for(let k=0;k<6000;k++){const old=p;p=stepSurfaceDrive(p,guidedPedals(p,{x:0,z:EXIT_RAMP.end-3},{returning:true}),.025,world);if(approachingRamp(p,old,frame,true)){handoff=surfaceToShipPose(p,frame,()=>0);break;}}
 assert.ok(handoff);assert.equal(handoff.spec.track,1.9);
});

import {guideGaze,monitorDismountSpot} from "../monitor-guide.mjs";
test("guide gaze twists neck/waist without reversing direction",()=>{const g={x:0,z:0,yaw:0},look=guideGaze(g,{x:0,z:-2},0);assert.equal(g.yaw,0);assert.ok(Math.abs(look.yaw)<=.58);assert.ok(Math.abs(look.waistYaw)<=.14);});
test("monitor dismount searches lateral parking positions, not the airlock",()=>{const p={x:5,z:2,yaw:Math.PI};const q=monitorDismountSpot(p,(x,z)=>x>5&&Math.abs(z-2)<.1);assert.ok(q);assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<2);});

import {monitorDriveInput,monitorReturnAligned} from "../monitor-story.mjs";
test("return driving preserves player pedals, caps overspeed, and offers entry only near an aligned ramp",()=>{
 const input={steer:.4,throttle:.7,brake:0,reverse:false},p={x:0,z:25,yaw:0,speed:2},r={manual:true,returning:true,target:{x:0,z:15}};
 assert.deepEqual(monitorDriveInput(p,r,input),input);
 assert.equal(monitorDriveInput({...p,speed:5},r,input).throttle,0);
 assert.ok(monitorReturnAligned(p,r.target));assert.equal(monitorReturnAligned({...p,yaw:Math.PI},r.target),false);
 assert.equal(monitorReturnAligned({...p,z:40},r.target),false);
});

import {crewGestureVisible} from "../ship-crew-greetings.mjs";
test("normal crew interactions omit restricted gestures even when nearby",()=>{for(const kind of ["handshake","salute","thumbsUp"])assert.ok(crewGestureVisible(kind));for(const kind of ["hug","kiss","handhold"]){assert.equal(crewGestureVisible(kind),false);assert.ok(crewGestureVisible(kind,true));}});
