import test from "node:test";
import assert from "node:assert/strict";
import {mechVisual,boardingPose,stepMech,MECH_SPEC} from "./crew-mech.mjs";
import {cockpitWeapons,meleeParts} from "./m01-weapons.mjs";
import {flightControls,reelWire,updateTrail} from "./m01-flight.mjs";
import {mechTelemetry} from "./mech-return.mjs";
import {restoreService} from "./fleet-service.mjs";
import {launchMechShot} from "./mech-projectiles.mjs";
const base={x:0,y:0,z:0,yaw:0,engine:true,mechStance:0,spec:MECH_SPEC,fuel:100};
const model=(p,v={})=>mechVisual({id:"m",...v},p);
test("boarding envelope leaves room for seated helmet and boots",()=>{
 const pose=boardingPose(1);
 for(const mechStance of [0,1]){
  const parts=model({...base,mechStance});
  const seat=pose.y+.53+mechStance*1.94;
  for(const q of parts.filter(a=>/frame|hatch/.test(a.id)).flatMap(a=>a.details)){
   for(const [x,y,z,w,h,d] of [[0,seat+.86,pose.z,.38,.36,.38],[0,seat-.37,-.57,.52,.22,.44]]){
    assert.ok(Math.abs(q.x-x)>=(w+q.w)/2||Math.abs(q.y-y)>=(h+q.h)/2||Math.abs(q.z-z)>=(d+q.d)/2,JSON.stringify(q));
   }
  }
 }
 for(let i=0;i<=100;i++){
  const b=boardingPose(i/100);
  if(b.enter>0&&b.enter<1)assert.equal(b.hatch,1);
  for(const q of model(base,{boardingProgress:b.hatch}).find(a=>a.id.endsWith("hatch")).details){
   assert.ok(q.y+(Math.abs(Math.sin(q.rx))*q.d+Math.abs(Math.cos(q.rx))*q.h)/2<2.90);
  }
 }
});
test("maintenance removes only selected module across save restore",()=>{
 for(const removed of ["hatch","thruster-1","thruster1"]){
  const parts=model(base,{service:restoreService("mech",{removed})});
  assert.equal(parts.length,model(base).length-1);
  assert.ok(!parts.some(q=>q.id==="m-mech-"+removed));
 }
});
test("stick separates altitude, strafe and level forward travel from aim",()=>{
 for(const space of [true,false])for(const forward of [-.5,0,.5]){
  const p={...base,space,lift:100,y:100,mechStance:1,flightEngaged:true,aimPitch:.93};
  const input=flightControls({side:.4,forward},{forward},new Set(["up"]));
  const q=stepMech(p,input,.04,{space,surface:!space,ground:()=>0});
  assert.ok(q.x>0&&q.z<0);assert.equal(Math.sign(q.vy),Math.sign(forward));
 }
 assert.equal(mechTelemetry({...base,speed:12,vy:12,vx:0,vz:0},[]).climb,90);
});
test("wire reels toward live target and releases on proximity, fuel loss or lost contact",()=>{
 const p={...base,space:true,wire:{id:"enemy"}},enemy={id:"enemy",hp:1,faction:"hostile",x:0,y:3.2,z:-100};
 const input=reelWire(p,[enemy],{});
 assert.ok(stepMech(p,input,.05,{space:true}).z<0);
 for(const [fuel,contacts] of [[0,[enemy]],[10,[]],[10,[{...enemy,z:-4}]],[10,[{...enemy,z:-301}]]]){
  p.wire={id:"enemy"};p.fuel=fuel;reelWire(p,contacts,{});assert.equal(p.wire,null);
 }
});
test("vapor follows flight path with bounded lifetime in atmosphere",()=>{
 const p={...base,y:8000,airDensity:.4,thrust:true,vx:0,vy:0,vz:-200};
 for(let i=0;i<300;i++){p.z-=5;p.trail=updateTrail(p,.025);}
 assert.ok(p.trail.length>10&&p.trail.length<=76);
 assert.ok(updateTrail({...p,thrust:false},5).length>0);
 assert.deepEqual(updateTrail({...p,thrust:false},12.1),[]);
 for(const q of [{y:900},{freeSpace:true},{airDensity:0},{vz:12}])assert.deepEqual(updateTrail({...p,trail:[],...q},.025),[]);
});
test("both grips center sights and converge on the reticle",()=>{
 for(const slot of ["hand","left"]){
  const p={...base,[slot]:"autocannon",sight:true,sightBlend:1};
  const rails=cockpitWeapons(p,.46).filter(q=>q.color[1]===1);
  assert.equal(rails.length,2);assert.equal(rails[0].x+rails[1].x,0);
  const {position,dir}=launchMechShot(p,{slot,id:"autocannon",range:36},0,0);
  const t=(-36-position[2])/dir[2];
  assert.ok(Math.abs(position[0]+t*dir[0])<1e-7);
  assert.ok(Math.abs(position[1]+t*dir[1]-p.spec.eyeHeight)<1e-7);
 }
});
test("blade, axe and hammer swing rigidly in both views",()=>{
 for(const hand of ["sword","axe","hammer"]){
  const rest=meleeParts(hand,0,0,0,0),hit=meleeParts(hand,0,0,0,1);
  for(const [i,q] of hit.entries())assert.ok(Math.abs(Math.hypot(q.y,q.z)-Math.hypot(rest[i].y,rest[i].z))<1e-8);
  assert.ok(hit.some(q=>q.z<-.8));
  assert.notDeepEqual(cockpitWeapons({hand},1),cockpitWeapons({hand,actionSlot:"hand",actionTime:.225},1));
 }
});
