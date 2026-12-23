import test from "node:test";
import assert from "node:assert/strict";
import {CrewSortie,fullyInChamber,restoreHangarPose,restoreSortieStage} from "../crew-sortie.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {HangarCarousel} from "../hangar-carousel.mjs";
import {EXCAVATOR_SPEC,DEFAULT_ARM} from "../purchased-vehicle.mjs";
import {stepSurfaceDrive,surfaceHullBlocked} from "../buggy-surface-drive.mjs";
import {footprint} from "../buggy-drive.mjs";
import {EXIT_RAMP,SHIP_STERN} from "../ship-hangar-layout.mjs";
import {INNER_HATCH_Z} from "../ship-deck-operations.mjs";
function setup(){
 const item={id:"exc",kind:"excavator",bay:1,spec:EXCAVATOR_SPEC,arm:{...DEFAULT_ARM}},
 fleet={get:id=>id===item.id?item:null,carousel:new HangarCarousel(),npcId:null},
 ship=new ShipJourney({originId:"terra",status:"docked",hatchOpen:false}),mission=new CrewSortie(),
 frame={x:7,z:12,yaw:.8},ground=()=>0,stages=[],gates=[];
 let complete=false,blocked=false,saves=0;
 ship.interior.crew.find(c=>c.id==="security").duty="panel";
 const pose=()=>item.hangarPose&&{...item.hangarPose,spec:item.spec};
 const overlap=z=>{const p=pose();if(!p)return false;const zs=footprint(p).map(q=>q[1]);return Math.min(...zs)<z+.2&&Math.max(...zs)>z-.2;};
 ship.interior.airlockGateOccupied=()=>overlap(INNER_HATCH_Z);
 const env={fleet,ship,frame,ground,shipGround:()=>-2,manualBusy:()=>false,canIndex:()=>true,deckBlocked:()=>blocked,
 surfaceBlocked:(a,b)=>surfaceHullBlocked(b,frame),surfacePosition:q=>q.surfacePose&&{...q.surfacePose,spec:q.spec},
 snapshotSurface:p=>({bodyId:"terra",x:p.x,z:p.z,y:p.y,yaw:p.yaw,wheelAngle:p.wheelAngle}),stepDrive:stepSurfaceDrive,
 persist:()=>{saves++;if(stages.at(-1)!==item.crewStage)stages.push(item.crewStage);},
 gate:(which,open,done)=>{if(!open)assert.equal(overlap(which==="outer"?SHIP_STERN:INNER_HATCH_Z),false);const r=ship.crewCargoGate(which,open);gates.push([which,open,r.ok]);done(r);return {ok:true};},
 mine:()=>({done:true}),complete:()=>{complete=true;}};
 return {item,fleet,ship,mission,env,stages,gates,block:b=>{blocked=b;},get completed(){return complete;},get saves(){return saves;}};
}
test("NPC excavator drives full sortie across ship-local and planet frames with mutual hatch exclusion",()=>{
 const s=setup();assert.ok(s.mission.begin(s.item,s.fleet));
 for(let n=0;n<8000&&s.mission.active;n++){
  s.mission.tick(.05,s.env);assert.ok(!(s.ship.hatchOpen&&s.ship.airlock.inner));
  if(["close-inner-out","close-outer-in"].includes(s.item.crewStage))assert.ok(fullyInChamber({...s.item.hangarPose,spec:s.item.spec}));
 }
 assert.ok(s.completed,JSON.stringify({status:s.mission.status,stage:s.item.crewStage,pose:s.item.hangarPose,surface:s.item.surfacePose,stages:s.stages}));
 assert.equal(s.item.surfacePose,null);assert.equal(s.item.hangarPose,null);assert.equal(s.item.crewStage,null);assert.equal(s.fleet.npcId,null);
 assert.ok(s.stages.includes("mine"));assert.ok(s.stages.includes("park"));assert.ok(s.gates.every(g=>g[2]));assert.equal(s.ship.hatchOpen,false);assert.equal(s.ship.airlock.inner,false);
});
test("blocked path does not move the NPC or open an unsafe door; pause preserves validated mission pose",()=>{
 const s=setup();s.mission.begin(s.item,s.fleet);
 for(let n=0;n<500&&s.item.crewStage!=="chamber-out";n++)s.mission.tick(.05,s.env);
 assert.equal(s.item.crewStage,"chamber-out");s.block(true);const before=JSON.stringify(s.item.hangarPose);
 for(let n=0;n<50;n++)s.mission.tick(.05,s.env);
 assert.equal(JSON.stringify(s.item.hangarPose),before);assert.equal(s.ship.hatchOpen,false);
 s.mission.pause();assert.equal(s.fleet.npcId,s.item.id);assert.equal(restoreSortieStage(s.item.crewStage),"chamber-out");assert.ok(restoreHangarPose(s.item.hangarPose));assert.equal(restoreHangarPose({x:999,z:0,y:0,yaw:0}),null);
 s.block(false);assert.ok(s.mission.begin(s.item,s.fleet));
 for(let n=0;n<8000&&s.mission.active;n++)s.mission.tick(.05,s.env);
 assert.ok(s.completed,s.mission.status);
});
test("actual hatch controls reject an unassigned guard",()=>{
 const s=setup();s.ship.interior.crew.find(c=>c.id==="security").duty="idle";
 assert.equal(s.ship.crewCargoGate("outer",true).ok,false);
});
import {VehicleFleet,collides} from "../vehicle-fleet.mjs";
import {shipLocalToWorld} from "../shipboard.mjs";
test("real fleet save reserves the correct excavator and preserves the midway pose",()=>{
 const f=new VehicleFleet([{id:"miner",bay:2,kind:"excavator",crewStage:"chamber-out",hangarPose:{x:0,z:15,y:0,yaw:Math.PI,wheelAngle:4}}]);
 assert.equal(f.npcId,"miner");assert.equal(f.mount("miner",{x:0,z:15}),false);
 const copy=new VehicleFleet(f.snapshot());assert.deepEqual(copy.snapshot(),f.snapshot());assert.equal(copy.npcId,"miner");
});
test("return from off-axis unloading point uses actual hull-aware vehicle movement",()=>{
 const s=setup();s.env.mine=()=>{
  const p=shipLocalToWorld(s.env.frame.x,s.env.frame.z,s.env.frame.yaw,13,EXIT_RAMP.end+8);
  s.item.surfacePose={...s.item.surfacePose,...p,yaw:Math.PI/2-s.env.frame.yaw};
  return {done:true};
 };
 s.mission.begin(s.item,s.fleet);
 for(let n=0;n<16000&&s.mission.active;n++)s.mission.tick(.05,s.env);
 assert.ok(s.completed,JSON.stringify({status:s.mission.status,stage:s.item.crewStage,surface:s.item.surfacePose,stages:s.stages}));
});
