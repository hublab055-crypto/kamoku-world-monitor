import test from "node:test";
import assert from "node:assert/strict";
import {STORY_STAGES,STORY_BAR_ID,newStory,storyAdvance,countOre,loadStoryOre,prepareStoryTurning,storyTurningStep,guidedPedals,STORY_PORT,monitorPortRoute} from "../monitor-story.mjs";
import {ManualMachine,FiveAxisMachine} from "../manual-machining.mjs";
import {WorkshopParts} from "../workshop-parts.mjs";
import {drivePose} from "../buggy-drive.mjs";
import {stepSurfaceDrive,approachingRamp,surfaceHullBlocked,surfaceToShipPose} from "../buggy-surface-drive.mjs";
import {EXIT_RAMP,SHIP_STERN,deckTransition} from "../ship-hangar-layout.mjs";
import {cabinPath} from "../monitor-tutorial.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {requestCarrierDocking} from "../carrier-docking.mjs";
import {STATION_CONTACTS} from "../space-station.mjs";
import {enterCarrierDeck,walkCarrier,officerFor,issueVisitPass} from "../carrier-port.mjs";
test("monitor story advances sequentially and counts only its own one distinct ore node",()=>{
 const s=newStory("terra");assert.equal(s.stage,"opening");assert.throws(()=>storyAdvance(s,"done"));assert.throws(()=>storyAdvance(s,"collect"));
 for(const stage of ["reentry","crash","inspect","board","outbound","scan","travel","collect"])storyAdvance(s,stage);
 assert.equal(countOre(s,"ordinary-stone"),false);assert.equal(countOre(s,"monitor-meteorite-1"),true);assert.equal(countOre(s,"monitor-meteorite-1"),false);assert.equal(countOre(s,"monitor-meteorite-2"),false);assert.equal(s.ore,1);const bag={meteorite:0};assert.equal(loadStoryOre(s,bag),true);assert.equal(loadStoryOre(s,bag),true);assert.equal(bag.meteorite,0);
 for(const stage of STORY_STAGES.slice(STORY_STAGES.indexOf("collect")+1))storyAdvance(s,stage);
 assert.equal(s.stage,"done");assert.equal(JSON.parse(JSON.stringify(s)).ore,1);
});
test("two-seat guided surface buggy reaches the mine and returns through the actual ramp seam",()=>{
 const frame={x:0,z:0,yaw:0},mine={x:0,z:EXIT_RAMP.end+43};
 let p={...drivePose("parking"),x:0,z:EXIT_RAMP.end+9,y:0,yaw:Math.PI,engine:true};
 const world={ground:()=>0,blocked:(a,b)=>surfaceHullBlocked(b,frame)};
 let done=false;for(let k=0;k<6000;k++){p=stepSurfaceDrive(p,guidedPedals(p,mine),.025,world);if(Math.hypot(p.x-mine.x,p.z-mine.z)<.8&&Math.abs(p.speed)<.15){done=true;break;}}
 assert.ok(done);p={...p,yaw:0,engine:true,speed:0};let handoff=null;
 for(let k=0;k<6000;k++){const old=p;p=stepSurfaceDrive(p,guidedPedals(p,{x:0,z:EXIT_RAMP.end-3},{returning:true}),.025,world);if(approachingRamp(p,old,frame,true)){handoff=surfaceToShipPose(p,frame,()=>0);break;}}
 assert.ok(handoff);assert.ok(Math.abs(handoff.x)<.1);
});
test("monitor iron bar is a real inventory part and loses material on the five-axis machine",()=>{
 const blank=new ManualMachine("lathe",.5);blank.individualId=STORY_BAR_ID;const inventory=new WorkshopParts(),item=inventory.add(blank.exportStock(),"鉄丸棒");assert.equal(item.id,STORY_BAR_ID);
 const machine=new FiveAxisMachine(.5);machine.clearStock();assert.ok(machine.mountStock(item.stock).ok);const before=machine.volume();
 assert.ok(prepareStoryTurning(machine));for(let i=0;i<10;i++)assert.ok(storyTurningStep(machine,i));assert.ok(machine.volume()<before);assert.equal(machine.running,false);assert.equal(machine.exportStock().individualId,STORY_BAR_ID);
});
test("ship workshop, engineer and helm are reachable over the real collision model",()=>{
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:false,airlock:{inner:true,pressure:1},interior:{schemaVersion:1,deck:"lower",x:1.55,z:SHIP_STERN-1.2,mode:"interior"}}),i=v.interior;
 const goals=[p=>p.deck==="lower"&&Math.hypot(p.x-4.45,p.z+5.05)<.72,p=>p.deck==="lower"&&Math.hypot(p.x-1.6,p.z+2.95)<.7,p=>p.deck==="lower"&&Math.hypot(p.x-1.45,p.z+6.75)<.72,p=>p.deck==="upper"&&Math.hypot(p.x,p.z+9.7)<1.55];
 for(const goal of goals){const path=cabinPath(i,goal,deckTransition);assert.ok(path?.length);for(const p of path){for(let n=0;n<24&&Math.hypot(i.x-p.x,i.z-p.z)>.035;n++){let dx=p.x-i.x,dz=p.z-i.z,d=Math.hypot(dx,dz);i.yaw=Math.atan2(dx,-dz);i.walk(1,0,Math.min(.08,d/2.6));}assert.ok(Math.hypot(i.x-p.x,i.z-p.z)<.04);}assert.ok(goal(i));}
 assert.ok(v.sit().ok);assert.ok(v.setPower(true).ok);assert.ok(v.setEngineRunning(true).ok);
 assert.equal(v.launch().started,true);assert.equal(v.launch().ok,false);
 for(let n=0;n<200&&!v.departureReady;n++){i.advanceCrew(.12,{voyage:v,status:v.status});v.tick(.12);}
 assert.ok(v.departureReady);assert.ok(v.launch().ok);assert.equal(v.status,"ascent");
 for(let n=0;n<2000&&v.status==="ascent";n++)v.tick(.12);assert.equal(v.status,"origin-orbit");assert.equal(v.pitchDeg,70);v.throttle=v.volThrottle=v.pitchDeg=0;v.radioEnabled=true;
 const c=STATION_CONTACTS.find(x=>x.id===STORY_PORT),yaw=c.bearing*Math.PI/180,pitch=c.pitch*Math.PI/180;
 const contact={...c,position:[Math.sin(yaw)*Math.cos(pitch)*c.distance,Math.sin(pitch)*c.distance,Math.cos(yaw)*Math.cos(pitch)*c.distance]};
 assert.equal(requestCarrierDocking(v,contact).ok,false);v.selectNavigationTarget(contact);v.setAutopilot(true);
 for(let n=0;n<3000&&!(Math.hypot(...contact.position.map((x,k)=>x-[v.crossTrack,v.routeVertical,v.routeAlong][k]*12000))<3000&&Math.hypot(v.routeVelocity.along,v.routeVelocity.cross,v.verticalVelocity)*12000<=150);n++)v.tick(.12);
 assert.ok(requestCarrierDocking(v,contact).ok);
 for(let n=0;n<4000&&!v.isCarrierDocked();n++)v.tick(.12);assert.ok(v.isCarrierDocked());
 v.stand();i.deck="lower";i.x=0;i.z=21.65;assert.ok(v.airlockAction("inner").ok);assert.ok(v.toggleHatch().ok);i.z=EXIT_RAMP.end-.1;assert.ok(enterCarrierDeck(v,EXIT_RAMP.end).ok);
 const d=v.carrierDocking,p=d.visitor;d.monitorOfficer={...officerFor(d),x:p.x-2,z:p.z,berthId:d.berthId};assert.ok(issueVisitPass(d).ok);
 for(const target of [...monitorPortRoute(p.z,d.portId),{x:31.8,z:-581}]){for(let n=0;n<3000&&Math.hypot(target.x-p.x,target.z-p.z)>.6;n++){const dx=target.x-p.x,dz=target.z-p.z,distance=Math.hypot(dx,dz);p.yaw=Math.atan2(dx,-dz);assert.ok(walkCarrier(d,Math.min(.12,distance/6),{forward:1})>0,JSON.stringify({p,target}));}assert.ok(Math.hypot(target.x-p.x,target.z-p.z)<.6);}
});

import {departurePedals,inspectionGoal,boardingGoal,incidentReport} from "../monitor-story.mjs";
import {carouselSlot} from "../hangar-carousel.mjs";
import {stepDrive} from "../buggy-drive.mjs";
import {canExitRamp} from "../buggy-surface-drive.mjs";
import {monitorBuggySpec} from "../buggy-spec.mjs";
test("captain can walk to failed shaft and buggy; officer drives out before ten-second scan",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",hatchOpen:false,seated:true});
 assert.ok(v.stand().ok);
 const i=v.interior;i.engineRoomDoorOpen=true;
 Object.assign(i.crew.find(c=>c.id==="engineer"),{x:-1.85,z:-10.35});
 const path=cabinPath(i,inspectionGoal,deckTransition);assert.ok(path?.length);
 Object.assign(i,{x:path.at(-1).x,z:path.at(-1).z,deck:"lower"});
 let p={...drivePose("parking",monitorBuggySpec()),...carouselSlot(0)};
 assert.ok(cabinPath(i,q=>boardingGoal(q,p),deckTransition)?.length);
 for(let k=0;k<750&&!canExitRamp(p);k++){
  Object.assign(i,{x:p.x,z:p.z,buggyMounted:true});
  p=stepDrive(p,departurePedals(v,p),.025,{ground:()=>-2,hatch:v.hatchOpen,innerHatch:v.airlock.inner});
  assert.ok(!(v.hatchOpen&&v.airlock.inner));
 }
 assert.ok(canExitRamp(p),"stopped at "+p.z);
 assert.doesNotMatch(incidentReport({stage:"scan",workElapsed:9.99})[1],/隕鉄/);
 assert.match(incidentReport({stage:"scan",workElapsed:10})[1],/近くに隕鉄/);
});
