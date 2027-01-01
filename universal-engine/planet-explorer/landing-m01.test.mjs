import {mechGaitLegs} from "./mech-motion.mjs";
import {mechVisual,MECH_WORK_LOADOUT} from "./crew-mech.mjs";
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

test("both units walk in the direction of travel on both legs of their route",()=>{
 for(const index of [0,1]){
  const pose=t=>sortiePose({launch:7,watch:t},index);
  let previous=pose(0),out=0,back=0;
  const lifted=new Set();
  for(let frame=1;frame<=7200;frame++){
   const time=frame/60,p=pose(time);
   assert.ok(p.gaitPhase>=previous.gaitPhase);
   const legs=mechGaitLegs(p).legs;
   assert.ok(legs[1].foot[0]-legs[0].foot[0]>=.74);
   for(const leg of legs)if(leg.foot[1]>.4)lifted.add(leg.k);
   if(p.gaitBlend>.99){
    const {yaw,gaitForward:f,gaitSide:s}=p;
    const east=Math.sin(yaw)*f+Math.cos(yaw)*s,north=Math.cos(yaw)*f-Math.sin(yaw)*s;
    const dx=p.x-previous.x,dn=previous.z-p.z;
    assert.ok(dx*east+dn*north>.999*Math.hypot(dx,dn)*Math.hypot(east,north));
    if(index){assert.ok(p.checking&&Math.sin(yaw)<-.9);assert.ok(Math.abs(s)>.25);}
    else assert.ok(f>.99);
    if((index?dn:dx)>0)out++;else back++;
   }
   previous=p;
  }
  assert.ok(out>100&&back>100&&lifted.size===2);
 }
});
test("guard plants both feet on contact while technician walks, then resumes",()=>{
 const team={launch:7,watch:5},enemy={x:-43,z:0,hp:20,faction:"hostile"};
 const ship={surfaceEncounter:{living:[enemy],damage(){}}};
 advanceSortie(team,null,ship,.05);
 const guard=sortiePose(team,0),tech=sortiePose(team,1);
 assert.equal(guard.gaitBlend,0);
 advanceSortie(team,null,ship,.05);
 assert.equal(sortiePose(team,0).x,guard.x);
 assert.ok(sortiePose(team,1).z<tech.z);
 ship.surfaceEncounter.living=[];
 advanceSortie(team,null,ship,.05);
 advanceSortie(team,null,ship,.05);
 assert.ok(sortiePose(team,0).x>guard.x);
});
test("inspection tool reaches forward while the technician steps along the plating",()=>{
 const pose=sortiePose({launch:7,watch:12},1);
 const geometry=actionTime=>mechVisual({id:"tech",gear:MECH_WORK_LOADOUT},
  {...pose,mechStance:pose.stance,actionTime,actionSlot:"hand"});
 const part=(mesh,role)=>mesh.find(p=>p.id==="tech-mech-"+role).details;
 const idle=geometry(0),reach=geometry(.225);
 assert.ok(pose.checking&&pose.gaitBlend>.95);
 assert.deepEqual(part(idle,"leftLeg"),part(reach,"leftLeg"));
 assert.ok(part(reach,"handGear")[0].z<part(idle,"handGear")[0].z-.5);
});
