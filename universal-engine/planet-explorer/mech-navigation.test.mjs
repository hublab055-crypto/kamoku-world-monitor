import test from "node:test";
import assert from "node:assert/strict";
import {MECH_SPEC,stepMech} from "./crew-mech.mjs";
import {canMechEVALaunch,beginMechEVALaunch,stepMechEVA,MECH_EVA_RADIUS} from "./mech-mission.mjs";
import {mechNavigationCandidates,mechNavigationInput,mechNavManual} from "./mech-navigation.mjs";
import {mechGaitLegs,advanceMechGait} from "./mech-motion.mjs";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs";
const pose=(raw={})=>({x:0,y:0,z:EXIT_RAMP.end-1.9,yaw:0,aimPitch:0,speed:0,engine:true,standRequested:true,spec:{...MECH_SPEC,eyeHeight:4.42},mechStance:1,hull:200,fuel:200,...raw});
const airlock=(raw={})=>({active:true,orbitalAirlockAllowed:()=>true,hatchOpen:true,interior:{orbitalExterior:true,suitOn:true},airlock:{inner:false,pressure:0,cycle:null},...raw});
test("only open depressurised orbital ramp allows launch, not bay, inner door or pressure",()=>{
 const p=pose();assert.ok(canMechEVALaunch(p,airlock(),EXIT_RAMP.end));
 for(const v of [airlock({hatchOpen:false}),airlock({orbitalAirlockAllowed:()=>false}),airlock({airlock:{inner:true,pressure:0,cycle:null}}),airlock({airlock:{inner:false,pressure:.7,cycle:null}})])assert.equal(canMechEVALaunch(p,v,EXIT_RAMP.end),false);
 assert.equal(canMechEVALaunch({...p,z:EXIT_RAMP.end-8},airlock(),EXIT_RAMP.end),false);
 const launch=beginMechEVALaunch(p,EXIT_RAMP.end);assert.equal(launch.z,p.z);assert.equal(launch.flightEngaged,false);
 const step=stepMechEVA(launch,{up:true},.05);assert.ok(step.z>p.z&&step.y>0&&step.z<EXIT_RAMP.end);assert.equal(step.fuel,p.fuel);
});
test("EVA tap coasts outward, long hold engages flight mode and explicit end clears it",()=>{
 let p=beginMechEVALaunch(pose(),EXIT_RAMP.end);p=stepMechEVA(p,{up:true},.05);
 for(let n=0;n<13;n++)p=stepMechEVA(p,{},.05);
 assert.equal(p.flightEngaged,false);assert.ok(p.z>EXIT_RAMP.end+2);
 for(let n=0;n<8;n++)p=stepMechEVA(p,{up:true},.05);
 assert.equal(p.flightEngaged,true);const before=p.fuel;p=stepMechEVA(p,{forward:1},.05);
 assert.ok(p.fuel<before&&p.flightEngaged&&p.thrust);p=stepMechEVA(p,{endFlight:true},.05);assert.equal(p.flightEngaged,false);
});
test("destinations are not hostile locks and are bounded to actual activity range",()=>{
 const p=pose({space:true,z:40}),raw=[{id:"home",x:0,y:1,z:35,home:true},{id:"ore",x:100,y:30,z:100,faction:"resource"},{id:"enemy",x:3,y:0,z:40,faction:"hostile"},{id:"remote",x:MECH_EVA_RADIUS+10,y:0,z:0}];
 assert.deepEqual(mechNavigationCandidates(p,raw).map(t=>t.id),["home","ore"]);
 assert.equal(mechNavManual({side:.5}),true);assert.equal(mechNavManual({forward:.05}),false);
});
test("EVA navigation moves through existing controller and routes clear of mother ship, then stops",()=>{
 let p=pose({space:true,z:EXIT_RAMP.end+6,y:0,flightEngaged:false}),target=mechNavigationCandidates(p,[{id:"friendly",x:0,y:0,z:-70,radius:5}])[0];
 const blocked=(a,b)=>Math.abs(b.x)<12&&b.z>-17&&b.z<EXIT_RAMP.end-1&&b.y<13&&b.y>-4;
 let maxY=0,done=false;for(let i=0;i<700;i++){
  const r=mechNavigationInput(p,target);p=stepMechEVA(p,r.input,.05,{blocked});maxY=Math.max(maxY,p.y);
  if(r.arrived){done=true;break;}
 }
 assert.ok(done,"must reach rather than stop at ship hull");assert.ok(maxY>=16);assert.ok(Math.hypot(p.x-target.goal.x,p.y-target.goal.y,p.z-target.goal.z)<5.3);assert.equal(p.speed,0);assert.ok(p.fuel<200);
});
test("surface navigation arrives using movement physics, flying approach hovers above terrain",()=>{
 const surface={surface:true,ground:()=>0};
 for(const flying of [false,true]){
  let p=pose({z:0,y:flying?20:0,lift:flying?20:0,flightEngaged:flying}),target=mechNavigationCandidates(p,[{id:"ore",x:20,y:0,z:-25,radius:3}])[0];let done=false;
  for(let i=0;i<1300;i++){
   const r=mechNavigationInput(p,target,{ground:()=>0});p=stepMech(p,r.input,.05,surface);if(r.arrived){done=true;break;}
  }
  assert.ok(done,"approach should settle");assert.ok(Math.hypot(p.x-20,p.z+25)<=3.4);assert.ok(flying?p.y>3.5&&p.y<6.5&&p.flightEngaged:p.y===0);
 }
});
test("sprinting increases step length and slows gait per metre while links stay connected",()=>{
 const base={mechStance:1,gaitBlend:1,gaitForward:1,gaitSide:0};
 let walk=0,run=0;for(let i=0;i<100;i++)for(const [r,kind] of [[0,"walk"],[1,"run"]]){
  const p={...base,runBlend:r,gaitPhase:i*Math.PI/50};for(const leg of mechGaitLegs(p).legs){
   const stride=Math.hypot(leg.foot[0]-leg.hip[0],leg.foot[2]-leg.hip[2]);if(kind==="walk")walk=Math.max(walk,stride);else run=Math.max(run,stride);
   assert.ok(Math.abs(Math.hypot(...leg.hip.map((x,j)=>x-leg.knee[j]))-1.4)<.06);
   assert.ok(Math.abs(Math.hypot(...leg.knee.map((x,j)=>x-leg.foot[j]))-1.4)<.06);
  }
 }
 assert.ok(run>walk*1.75&&run>1.55);assert.ok(advanceMechGait({runBlend:1},{forward:1,speed:2,running:true,dt:.05}).gaitPhase<advanceMechGait({runBlend:0},{forward:1,speed:2,running:false,dt:.05}).gaitPhase);
});
