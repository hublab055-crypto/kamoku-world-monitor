import {test} from "node:test";
import assert from "node:assert/strict";
import {mechVisual,stepMech,MECH_SPEC} from "./crew-mech.mjs";
const start={x:0,y:100,z:0,lift:100,yaw:0,mechStance:1,engine:true,flightEngaged:true,fuel:100,spec:MECH_SPEC};
const jets=p=>mechVisual({id:"m"},p).flatMap(part=>part.details).filter(q=>q.jet);
test("nozzle lip stays fixed through boost, throttle changes and shutdown",()=>{
 let p=start;
 assert.equal(jets(p).length,0);
 const tick=dash=>p=stepMech(p,{forward:1,dash},.05,{surface:true,ground:()=>0});
 const idle=jets(tick(false));
 assert.equal(idle.length,2);
 for(let i=0;i<16;i++)tick(true);
 const max=jets(p);
 assert.equal(max.length,2);
 max.forEach((q,i)=>{
  assert.equal(q.jet[2],1);
  assert.equal(idle[i].jet[2],0);
  assert.ok(q.h>idle[i].h*1.5);
  assert.ok(Math.abs(q.y+q.h/2-(idle[i].y+idle[i].h/2))<1e-6);
 });
 assert.notEqual(max[0].jet[0],max[1].jet[0]);
 assert.equal(jets(tick(false))[0].jet[2],0);
 assert.deepEqual(jets({...p,thrust:false}),[]);
});
test("lateral correction fires opposite the input without shock cells",()=>{
 for(const k of [-1,1]){
  const side=jets({...start,thrust:true,thrustSide:k,boost:true}).filter(q=>q.ry);
  assert.equal(side.length,1);assert.equal(Math.sign(side[0].x),-k);
  assert.equal(side[0].jet[2],0);
 }
});
test("EVA acceleration activates both afterburners only while thrusting",()=>{
 const tick=(forward,dash)=>jets(stepMech({...start,space:true},{forward,dash},.04,{space:true}));
 assert.deepEqual(tick(0,true),[]);
 assert.deepEqual(tick(1,true).map(q=>q.jet[2]),[1,1]);
 assert.deepEqual(tick(1,false).map(q=>q.jet[2]),[0,0]);
});
