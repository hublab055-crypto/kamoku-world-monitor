import test from "node:test";
import assert from "node:assert/strict";
import {advanceSortie,sortiePose} from "./landing-m01.mjs";
import {SECURITY_HANGAR_PADS} from "./ship-deck-operations.mjs";
import {inspectionStep} from "./landing-inspection.mjs";

test("wait for roof, clear the pads, patrol and inspect, then recall without snapping",()=>{
 const team={},v={roofProtection:{travel:.01}},ship={};
 advanceSortie(team,v,ship,1);assert.equal(team.launch,undefined);
 v.roofProtection.travel=0;
 for(let i=0;i<240;i++)advanceSortie(team,v,ship,.05);
 const guard=sortiePose(team,0),tech=sortiePose(team,1,()=>-2);
 assert.ok(guard.x<-30);assert.equal(guard.utility,false);
 assert.equal(tech.y,-2);assert.ok(tech.checking&&tech.utility);
 const copy=structuredClone(team);copy.returning=true;
 advanceSortie(copy,null,ship,.05);
 assert.equal(sortiePose(copy,0).z,guard.z);
 for(let i=0;i<150;i++)advanceSortie(copy,null,ship,.05);
 for(const [i,pad] of SECURITY_HANGAR_PADS.entries()){
  const p=sortiePose(copy,i);assert.equal(p.x,pad.x);assert.equal(p.z,pad.z);assert.ok(!p.thrust);
 }
});
test("cover outboard hostile contacts only, respect cooldown and allies",()=>{
 const hits=[],team={launch:7},ship={surfaceEncounter:{living:[],damage:(u,d)=>hits.push([u.x,d])}};
 for(const [x,faction] of [[-34,"friendly"],[-12,"hostile"],[-150,"hostile"],[-40,"hostile"]]){
  ship.surfaceEncounter.living=[{hp:20,x,z:8,faction}];advanceSortie(team,null,ship,.05);
 }
 advanceSortie(team,null,ship,.05);assert.deepEqual(hits,[[-40,12]]);
});
test("M01 can return while the stern hatch stays shut",()=>{
 const ship={bodyId:"terra",hatchOpen:false},team={time:25,launch:7};
 const l={inspection:team,scar:ship,stage:"collect"};
 for(let i=0;i<160;i++)inspectionStep(l,null,ship,.05);
 assert.equal(team.launch,0);assert.ok(!team.done);
 ship.hatchOpen=true;
 for(let i=0;i<230;i++)inspectionStep(l,null,ship,.05);
 assert.ok(team.done);
});
test("the security arc covers both sides and the bow without crossing the hull or stern ramp",()=>{
 const team={launch:7};
 let left=false,right=false,bow=false;
 for(let i=0;i<4200;i++){
  team.watch=i/60;
  const g=sortiePose(team,0),m=sortiePose(team,1);
  left||=g.x<-30;right||=g.x>30;bow||=g.z<-30;
  assert.ok(Math.hypot(g.x/26,(g.z-5)/35)>1);
  assert.ok(Math.hypot(g.x-m.x,g.z-m.z)>8);
  assert.ok(g.z<6);
 }
 assert.ok(left&&right&&bow);
});
test("a ship between guard and contact blocks the shot even with both ends clear",()=>{
 const team={launch:7},ship={surfaceEncounter:{living:[{x:28,z:5,hp:20,faction:"hostile"}],damage(){assert.fail("cross-hull shot")}}};
 advanceSortie(team,null,ship,.01);
 assert.equal(team.contact,null);
});
