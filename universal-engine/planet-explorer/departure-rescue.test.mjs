import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney,ESCAPE_ALTITUDE_M} from "./ship-journey.mjs";
import {SHIP_CREW} from "./ship-interior.mjs";
import {shipSensorContacts} from "./ship-space-visuals.mjs";
import {landscapePhase} from "./ship-entry-landscape.mjs";
import {RESCUE_WAVES,prepareRescueWave,rescueState,waveTargets,advanceRescueWave} from "./monitor-episode.mjs";
const ship=()=>new ShipJourney({originId:"terra",hatchOpen:false,seated:true,status:"docked"});
const ticks=(v,seconds)=>{for(let i=0;i<Math.round(seconds*10);i++){v.interior.advanceCrew(.1,{status:v.status,voyage:v});v.tick(.1);}};
test("departure interlock requires every crew member, captain and pressure before launch",()=>{
 const v=ship(),guard=v.interior.crew.find(m=>m.id==="security");
 assert.equal(v.launch().started,true);
 assert.equal(v.status,"docked");assert.equal(v.launch().ok,false);
 guard.deck="roof";guard.securityManaged=true;
 ticks(v,3);assert.equal(v.departureCount,SHIP_CREW.length-1);
 assert.equal(v.launch().ok,false);
 Object.assign(guard,{...SHIP_CREW.find(m=>m.id===guard.id),deck:"upper",securityManaged:false});
 ticks(v,1);assert.equal(v.departureCount,SHIP_CREW.length);
 v.roofAirlock.pressure=0;assert.equal(v.launch().ok,false);
 v.roofAirlock.pressure=1;
 assert.equal(v.departureReady,true);assert.equal(v.launch().ok,true);
 assert.equal(v.status,"ascent");assert.equal(v.stand().ok,false);
});
test("vertical lift, smooth afterburner climb and uninterrupted orbital handoff",()=>{
 const v=ship();v.launch();ticks(v,3);assert.ok(v.launch().ok);
 ticks(v,4);assert.equal(v.pitchDeg,0);assert.ok(v.throttle<1e-8);assert.ok(v.airAltitude>50);
 assert.ok(v.volThrottle>.9);let prev=v.airAltitude,priorPitch=v.pitchDeg;
 for(let i=0;i<500&&v.status==="ascent";i++){
  v.tick(.1);assert.ok(v.airAltitude>=prev);assert.ok(Math.abs(v.pitchDeg-priorPitch)<1.5);
  prev=v.airAltitude;priorPitch=v.pitchDeg;
 }
 assert.equal(v.status,"origin-orbit");assert.equal(v.airAltitude,ESCAPE_ALTITUDE_M);assert.equal(v.pitchDeg,70);
 assert.ok(v.verticalVelocity>0);assert.ok(v.fuel>95);
 const planet=shipSensorContacts(v).find(t=>t.id==="planet");
 assert.equal(planet.type,"origin");assert.ok(planet.position[2]>0,"departure body aft, not in front");
 assert.equal(landscapePhase(v).sky,0);
});
test("ascent and pending departure survive a save",()=>{
 let v=ship();v.launch();ticks(v,3);
 v=ShipJourney.fromSnapshot(v.snapshot());assert.ok(v.departureReady);assert.ok(v.launch().ok);
 ticks(v,12);const restore=ShipJourney.fromSnapshot(v.snapshot());assert.equal(restore.status,"ascent");
 assert.equal(restore.ascentElapsed,v.ascentElapsed);assert.equal(restore.airAltitude,v.airAltitude);
 for(let i=0;i<100;i++){v.tick(.1);restore.tick(.1);}
 assert.equal(restore.airAltitude,v.airAltitude);assert.equal(restore.pitchDeg,v.pitchDeg);
});
test("rescue clears exactly three waves, unique contacts, pause and saved damage",()=>{
 let story={},r=prepareRescueWave(rescueState(story));
 const templates=[0,1,2].map(i=>({id:"pirate"+i,name:"pirate",maxHp:100}));
 const ids=new Set();
 for(let w=1;w<=3;w++){
  assert.equal(r.wave,w);let ts=waveTargets(templates,r,p=>p);assert.equal(ts.length,w===1?2:3);
  for(const t of ts){assert.ok(!ids.has(t.id));ids.add(t.id);}
  ts[0].hp=17;advanceRescueWave(story,.1,ts);
  story=JSON.parse(JSON.stringify(story));r=rescueState(story);
  assert.equal(waveTargets(templates,r,p=>p)[0].hp,17);
  if(w===2){for(let i=0;i<Math.ceil(RESCUE_WAVES[1]*10)+1&&r.waveCleared<2;i++)advanceRescueWave(story,.1,ts);}
  else {ts.forEach(t=>t.hp=0);advanceRescueWave(story,.1,ts);}
  assert.equal(r.waveCleared,w);assert.equal(r.federalArrived,w===3);
  if(w<3){assert.ok(r.wavePause>0);for(let i=0;i<60&&r.wave===w;i++)advanceRescueWave(story,.1,[]);}
 }
 assert.equal(ids.size,8);assert.ok(r.survivingPirates);assert.ok(r.civilianHull>0);
});
