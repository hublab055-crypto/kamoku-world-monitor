import test from "node:test";
import assert from "node:assert/strict";
import {shipPlumes} from "./ship-thrust.mjs";
import {shipJetTransforms} from "./render.mjs";
import {flightControls,flightReadout} from "./m01-flight.mjs";
import {stepMech,MECH_SPEC} from "./crew-mech.mjs";
const vessel={throttle:1,fuel:100,status:"ascent",elapsedSeconds:18};
test("full throttle lights the stern, nacelles and wingtips, independently of lift",()=>{
 const jets=shipPlumes(vessel);
 assert.equal(jets.length,7);
 assert.equal(jets.filter(j=>j.origin[2]===22.05).length,3);
 assert.ok(jets.every(j=>j.jet[2]===1&&j.sign===1));
 const low=shipPlumes({...vessel,throttle:.99,volThrottle:1});
 assert.ok(low.every(j=>j.jet[2]===Number(j.axis===1)));
 for(const opts of [{throttle:0},{engineRunning:false},{fuel:0},{status:"landed"},{powerPlant:{available:false}},{status:"atmosphere",monitorBelly:true}])
  assert.deepEqual(shipPlumes({...vessel,...opts}),[]);
});
test("plume lips stay on each port for every axis and sign",()=>{
 for(const sign of [-1,1]){
  const v={...vessel,throttle:sign,volThrottle:sign},input={strafe:sign};
  const jets=shipPlumes(v,input);
  shipJetTransforms(v,input,null).forEach(({m},i)=>{
   const {origin,axis,sign,length}=jets[i];
   for(let k=0;k<3;k++){
    assert.ok(Math.abs(m[12+k]+m[4+k]-origin[k])<1e-6);
    assert.ok(Math.abs(m[12+k]-origin[k]-(k===axis?sign*length:0))<1e-6);
   }
  });
 }
});
test("maintain cruise through ascent, descent and changes of aim over uneven terrain",()=>{
 for(const space of [false,true]){
  let p={x:0,y:120,z:0,yaw:0,vy:0,lift:120,mechStance:1,engine:true,flightEngaged:true,space,fuel:100,spec:MECH_SPEC};
  const advance=(vertical,n,throttle=.5)=>{
   for(let i=0;i<n;i++){
    const input=flightControls({forward:vertical,look:.4},{forward:vertical},new Set(),throttle);
    p=stepMech(p,input,.025,{surface:!space,space,ground:(x,z)=>Math.sin(z)*2});
   }
  };
  advance(1,40);assert.ok(p.y>120&&p.vz<0);assert.match(flightReadout(p,.5),/上昇/);
  advance(0,40);const {y,z}=p;advance(0,80);
  assert.equal(p.y,y);assert.ok(p.z<z-23);assert.equal(flightReadout(p,.5),"水平飛行");
  advance(-1,40);assert.ok(p.y<y&&p.vz<0);
  advance(0,40);assert.equal(p.vy,0);
  advance(0,40,0);assert.equal(p.speed,0);assert.equal(p.vy,0);
 }
});
test("neutral stick levels a steep boosted climb without cancelling horizontal thrust",()=>{
 let p={x:0,y:9000,z:0,yaw:0,vy:800,vz:-700,lift:9000,mechStance:1,engine:true,flightEngaged:true,boostTime:3,fuel:100,spec:MECH_SPEC};
 const input=flightControls({forward:0,dash:true},{forward:0},new Set(),1);
 for(let n=0;n<40;n++)p=stepMech(p,input,.025,{surface:true,ground:()=>0});
 assert.ok(p.boost&&p.vz< -800&&p.y<9110);
 assert.equal(p.vy,0);
 assert.equal(p.flightEngaged,true);
});
