import test from "node:test";
import assert from "node:assert/strict";
import {patchContactHeight,bearingTo,cabinPath,stoneProgress} from "../monitor-tutorial.mjs";
test("ground feet match both triangles, not bilinear interpolation",()=>{
 const patch={radiusM:1,resolution:1,vertices:[-1,0,1,1,0,1,-1,0,-1,1,8,-1]};
 assert.equal(patchContactHeight(patch,-.5,.5),0);
 assert.equal(patchContactHeight(patch,.5,-.5),4);
 assert.equal(patchContactHeight(patch,9,0,7),7);
});
test("ship bearing uses world north and relative player yaw",()=>{
 assert.deepEqual(bearingTo(0,0,3,0,Math.PI/2),{degrees:90,relative:0,distance:3,cardinal:"東"});
});
test("route follows legal deck transitions and avoids blockers",()=>{
 const i={x:0,z:1,deck:"lower",canOccupy:(x,z,{deck})=>Math.abs(x)<.8&&z>=-.5&&z<=1.5&&!(Math.abs(x)<.1&&z>.5&&z<.9&&deck==="lower")};
 const path=cabinPath(i,p=>p.deck==="upper"&&p.z<.2,(deck,x,z,nx,nz)=>nz<.4?"upper":deck);
 assert.ok(path?.length);assert.equal(path.at(-1).deck,"upper");
 for(const p of path)assert.ok(i.canOccupy(p.x,p.z,{deck:p.deck}));
});
test("tutorial counts newly collected stones only",()=>{assert.equal(stoneProgress({baseStone:5},6),1);assert.equal(stoneProgress({baseStone:5},10),2);});

// Integration: the real ship, real blockers, airlock and launch API.
import {ShipJourney} from "../ship-journey.mjs";
import {deckTransition,EXIT_RAMP} from "../ship-hangar-layout.mjs";
test("monitor route boards the real ship, seals the hatch, walks upstairs, sits and launches",()=>{
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:true,interior:{schemaVersion:1,deck:"lower",x:0,z:EXIT_RAMP.end-.1,mode:"interior"}});
 const i=v.interior;
 function walk(goal){
  const route=cabinPath(i,goal,deckTransition);assert.ok(route?.length);
  for(const p of route){
   let count=0;
   while(Math.hypot(i.x-p.x,i.z-p.z)>.035&&count++<20){
    const dx=p.x-i.x,dz=p.z-i.z,d=Math.hypot(dx,dz);
    i.yaw=Math.atan2(dx,-dz);i.walk(1,0,Math.min(.08,d/2.6));
   }
   assert.ok(count<20,"route blocked");
  }
 }
 walk(p=>p.deck==="lower"&&Math.hypot(p.x,p.z-21.65)<.55);
 assert.ok(v.toggleHatch().ok);assert.ok(v.airlockAction("inner").ok);
 walk(p=>p.deck==="upper"&&Math.hypot(p.x,p.z+9.7)<1.55);
 assert.ok(v.sit().ok);assert.ok(v.setPower(true).ok);assert.ok(v.setEngineRunning(true).ok);
 assert.equal(v.launch().started,true);assert.equal(v.launch().ok,false);assert.equal(v.status,"docked");
 for(let n=0;n<200&&!v.departureReady;n++){i.advanceCrew(.12,{voyage:v,status:v.status});v.tick(.12);}
 assert.ok(v.departureReady);assert.ok(v.launch().ok);assert.equal(v.status,"ascent");v.tick(.12);assert.ok(v.airAltitude>0);
});
