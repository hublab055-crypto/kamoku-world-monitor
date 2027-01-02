import {cockpitWeapons} from "./m01-weapons.mjs";
import {installMobilePlayUI} from "./mobile-play-ui.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {stepMech,mechVisual,MECH_SPEC,boardingPose} from "./crew-mech.mjs";
import {mechNavigationInput,mechNavigationCandidates} from "./mech-navigation.mjs";
import {mechFlightPoint} from "./mech-motion.mjs";
import {launchMechShot,advanceMechShots} from "./mech-projectiles.mjs";
import {atmosphereMesh} from "./m01-atmosphere.mjs";
import {accessCamera,alignCockpitTracer,projectScreen,perspective,multiply4,lookAt} from "./render.mjs";
import {buggyChaseCamera} from "./buggy-camera.mjs";
const base={x:0,y:120,z:0,yaw:0,vy:0,vx:0,vz:0,lift:120,mechStance:1,engine:true,flightEngaged:true,fuel:100,spec:MECH_SPEC};
const world={surface:true,ground:()=>0};
const tick=(p,input={},w=world)=>stepMech(p,input,.025,w);
test("cruise turns, holds altitude and stops over a distant goal",()=>{
 const [target]=mechNavigationCandidates(base,[{id:"remote",waypoint:true,x:3000,z:4000,y:0}]);
 let p=base;
 for(let i=0;i<1800;i++){
  const g=mechNavigationInput(p,target,{ground:world.ground,cruiseY:120});
  assert.equal(p.y,120);
  if(g.arrived){
   assert.ok(Math.hypot(p.x-3000,p.z-4000)<4&&Math.abs(p.speed)<1.5&&p.flightEngaged);
   return;
  }
  p=tick(p,g.input);
 }
 assert.fail("did not arrive");
});
test("cruise anticipates high terrain and brakes",()=>{
 const {input}=mechNavigationInput(base,{goal:{x:0,y:0,z:-600},radius:2},{ground:(x,z)=>z< -90?170:0,cruiseY:120});
 assert.ok(input.vertical>0&&input.travelSpeed<=40);
});
test("boarding uses a fixed cushion and stays grounded on approach",()=>{
 for(let i=0;i<=100;i++){
  const b=boardingPose(i/100);
  assert.equal(b.seatZ,.03);
  if(i<38)assert.equal(b.y,0);
  if(b.climb>0&&b.climb<.9){assert.equal(b.grip,1);assert.equal(b.turn,0);}
  if(b.sit>0)assert.equal(b.turn,Math.PI);
  if(b.enter>0)assert.ok(b.sit===1&&Math.abs(b.z-b.seatZ)<.04);
 }
});
test("both barrels match world-space shot origins including lean and off-axis aim",()=>{
 for(const slot of ["hand","left"])for(const flightLean of [0,1.42]){
  const p={...base,x:17,flightLean,flightVisualYaw:1.31,gunYaw:.77,gunPitch:-.62};
  const gun=mechVisual({id:"test",gear:{[slot]:"autocannon"}},p).find(a=>a.id.endsWith(slot+"Gear"));
  const q=gun.details.at(-1),d=q.d/2;
  const tip=mechFlightPoint(p,[q.x-d*Math.sin(q.ry)*Math.cos(q.rx),q.y+d*Math.sin(q.rx),q.z-d*Math.cos(q.ry)*Math.cos(q.rx)]);
  const shot=launchMechShot(p,{slot,id:"autocannon",range:100},p.gunYaw,p.gunPitch);
  shot.position.forEach((x,i)=>assert.ok(Math.abs(x-tip[i])<1e-6));
 }
});
test("cockpit tracer meets the sighted muzzle without moving its far endpoint",()=>{
 const m=[1,0,0,0,0,1,0,0,.1,.2,1,5,1,-1,0,6],tip={u:.58,v:.76};
 const end=projectScreen(m,[0,.5,.5]);
 alignCockpitTracer(m,perspective(1.2,.5,.1,80),tip,{origin:[],travel:0,aimDistance:12},12);
 const start=projectScreen(m,[0,.5,-.5]);
 assert.ok(Math.abs(start.u-tip.u)+Math.abs(start.v-tip.v)<1e-6);
 const far=projectScreen(m,[0,.5,.5]);
 assert.ok(Math.abs(far.u-end.u)+Math.abs(far.v-end.v)<1e-10);
});
test("reentry glows in air and spread braking loses more speed only in air",()=>{
 const drop={...base,flightEngaged:false,y:41000,lift:41000,vy:-1250};
 const fall=(p,w)=>{for(let i=0;i<60;i++)p=tick(p,{},w);return p;};
 const closed=fall(drop),open=fall({...drop,brakeRequested:true});
 assert.ok(open.plasma>.6&&open.spread>.95&&open.vy>closed.vy);
 const vacuum={...world,environment:{pressure:0}};
 const q=fall({...drop,brakeRequested:true},vacuum);
 assert.equal(q.vy,fall(drop,vacuum).vy);
 assert.equal(q.plasma,0);
});
test("Mach crossing makes one pulse, opens chase framing and leaves a pair of trails",()=>{
 let p={...base,y:9000,lift:9000,vz:-270,boostTime:1};
 let seen=false;
 for(let i=0;i<50;i++){
  p=tick(p,{dash:true,forward:1});
  if(p.sonicTime>.4){
   const parts=mechVisual({id:"a"},p);
   for(const kind of ["shield","wave"])assert.ok(parts.some(q=>q.id.endsWith("shotFx-"+kind)));
   seen=true;
  }
 }
 assert.ok(seen&&p.sonicSerial===1&&p.cameraPull>.65);
 assert.ok(buggyChaseCamera(p).eye[2]-p.z>17);
 assert.ok(mechVisual({id:"a"},p).some(a=>a.id.includes("vapor")&&a.details.length===2));
 for(const kind of ["cone","wave","plasma"]){
  const m=atmosphereMesh(kind);
  assert.ok(m.positions.every(Number.isFinite)&&Math.max(...m.indices)<m.positions.length/3);
 }
});
test("fall assist preserves jumps, then spread rolls the chest toward the ground and slows descent",()=>{
 const drop={...base,y:2000,lift:2000,flightEngaged:false};
 let p=drop;
 for(let i=0;i<120;i++)p=tick(p);
 assert.ok(p.vy< -75);
 const speed=-p.vy;
 p.brakeRequested=true;
 for(let i=0;i<100;i++)p=tick(p);
 const chest=mechFlightPoint(p,[0,3,-1]),back=mechFlightPoint(p,[0,3,1]);
 assert.ok(chest[1]<back[1]-1.97);
 assert.ok(-p.vy<speed*.6&&p.vy<0);
 const jump=tick({...drop,y:3,lift:3,vy:-1});
 assert.ok(jump.vy> -1.3);
 p.brakeRequested=false;
 for(let i=0;i<90;i++)p=tick(p);
 assert.ok(p.flightLean<.01&&p.vy< -60);
});
test("the dismount camera follows the parked chassis in local terrain coordinates",()=>{
 const job={exit:true,at:{x:1300,z:-720,y:48,yaw:Math.PI/2},spot:{x:1302.3,z:-720},item:{boardTime:1},stance:1,elapsed:0};
 const camera={};
 const seated=accessCamera(job,camera,1300,-720);
 assert.equal(seated.pos[1],48.88);assert.equal(seated.concealed,true);
 const high=camera.eye[1];
 job.elapsed=2;job.item.boardTime=.4;
 const ladder=accessCamera(job,camera,1300,-720);
 assert.ok(camera.eye[1]<high&&ladder.pos[0]>1.4&&ladder.pos[1]>48);
 job.item.boardTime=0;
 const ground=accessCamera(job,camera,1300,-720);
 assert.ok(Math.abs(ground.pos[0]-2.3)<1e-6);
 assert.equal(ground.pos[1],48);assert.equal(ground.pos[2],0);
});
test("spread fall automatically turns feet down for impact",()=>{
 let p={...base,flightEngaged:false,brakeRequested:true,vy:-32};
 while(p.lift>2)p=tick(p);
 assert.ok(p.flightLean<.55);
});

test("hand tracers retain the original trajectory until impact",()=>{
 for(const slot of ["hand","left"])for(const id of ["autocannon","shotgun"]){
  const p={...base},vehicle={id:"test",gear:{[slot]:id}};
  const s=launchMechShot(p,{slot,id,range:60},0,0);
  const part=()=>mechVisual(vehicle,p).find(q=>q.id==="test-mech-shotFx-p"+s.id);
  const target={faction:"hostile",hp:2,id:"enemy",x:s.origin[0]+30*s.dir[0],y:s.origin[1]+30*s.dir[1],z:s.origin[2]+30*s.dir[2]};
  let hits=0;
  for(let frame=0;frame<60&&p.shots.length;frame++){
   advanceMechShots(p,1/60,[target],()=>{hits++});
   const q=part();
   if(!p.shots.length){assert.equal(q,undefined);break;}
   const distance=s.speed*frame/60;
   assert.ok(q);
   assert.equal(q.tracer.slot,slot);
   assert.equal(q.tracer.origin,s.origin);
   assert.equal(q.tracer.aimDistance,s.aimDistance);
   assert.ok(Math.abs(q.tracer.travel-distance)<1e-7);
  }
  assert.equal(hits,1);
 }
});
test("mixed bursts keep rendering with a missing origin and independent missile history",()=>{
 const p={...base},vehicle={id:"burst",gear:{hand:"autocannon",left:"shotgun"}};
 for(const [slot,id] of [["hand","autocannon"],["left","shotgun"],["shoulder","missile"]])
  launchMechShot(p,{slot,id,range:200},0,0);
 delete p.shots[0].origin;
 for(let i=0;i<24;i++){
  advanceMechShots(p,.025,[],()=>{});
  const parts=mechVisual(vehicle,p);
  assert.ok(parts.some(q=>q.id.endsWith("shotFx-p1")&&!q.tracer));
  assert.ok(parts.some(q=>q.id.includes("shotFx-mt3-")));
 }
 assert.equal(p.shots[2].trail.length,8);
});
test("walking actions and camera stick hide during piloting and return on foot",()=>{
 class Element{
  children=[];style={};dataset={};
  addEventListener(){}
  append(...nodes){this.children.push(...nodes);}
  querySelector(){return new Element();}
  setAttribute(){}
 }
 const doc=new Element(),host=new Element();
 doc.documentElement=new Element();doc.createElement=()=>new Element();doc.querySelector=()=>host;
 let mech=false;
 const ui=installMobilePlayUI({doc,ownerWindow:new Element(),getState:()=>({mech,actions:mech?[]:[{label:"歩行"}]})});
 for(const mounted of [false,true,false]){
  mech=mounted;ui.update();
  assert.equal(host.children[0].hidden,mech);
  assert.equal(host.children[1].hidden,mech);
 }
});

test("projected hand rounds stay on one line through recoil and past 12 m",()=>{
 for(const aspect of [.46,1.78])for(const slot of ["hand","left"])for(const ads of [0,1]){
  const p={...base,[slot]:"autocannon",sightBlend:ads,actionSlot:slot,actionTime:.24};
  const eye=[0,p.y+p.spec.eyeHeight,0],goal=[1.4,eye[1]+.9,-48];
  const vp=multiply4(perspective(108*Math.PI/180,aspect,.12,500),lookAt(eye,[0,eye[1],-1]));
  const endpoint=projectScreen(vp,goal);
  const shot=launchMechShot(p,{slot,id:p[slot],range:80},0,0,{x:goal[0],y:goal[1],z:goal[2]});
  let start,previous;
  for(let frame=0;frame<80;frame++){
   const dt=[1/30,1/60,1/120][frame%3];
   advanceMechShots(p,dt,[],()=>{});
   const part=mechVisual({id:"test",gear:{[slot]:p[slot]}},p).find(q=>q.tracer);
   const {x,y,z,yaw,pitch,tracer}=part,d=part.details[0].d;
   const dz=Math.cos(pitch)*d;
   const clip=multiply4(vp,[1,0,0,0,0,0.075,0,0,Math.sin(yaw)*dz,-Math.sin(pitch)*d,Math.cos(yaw)*dz,0,x,y-.0375,z,1]);
   const tips={};
   cockpitWeapons(p,aspect,tips);
   const tip=projectScreen(perspective(74*Math.PI/180,aspect,.04,6),tips[slot]);
   start??=tip;
   alignCockpitTracer(clip,vp,tip,tracer,d);
   const a=projectScreen(clip,[0,.5,-.5]),b=projectScreen(clip,[0,.5,.5]);
   previous??=start;
   assert.ok(Math.hypot(a.u-previous.u,a.v-previous.v)<1e-8);
   const cross=(b.u-start.u)*(endpoint.v-start.v)-(b.v-start.v)*(endpoint.u-start.u);
   assert.ok(Math.abs(cross)<1e-8);
   previous=b;
   if(tracer.travel+d>shot.aimDistance)break;
   p.actionTime=Math.max(0,p.actionTime-dt);
  }
  assert.ok(previous.depth>=48);
 }
});

test("M01 hand shots finish on the rendered reticle in both views and zoom states",()=>{
 for(const third of [false,true])for(const sight of [false,true]){
  const yaw=.37,pitch=.31,p={...base,sight,sightBlend:+sight,yaw,gunYaw:yaw,gunPitch:pitch};
  const pilot=[p.x,p.y+p.spec.eyeHeight,p.z];
  const {eye,target,fovDeg}=third?buggyChaseCamera(p,{lookPitch:pitch,ground:()=>p.y+1}):
   {eye:pilot,target:[Math.sin(yaw)*Math.cos(pitch),pilot[1]+Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],fovDeg:108};
  if(third)assert.equal(fovDeg,sight?50:78);
  const sightCamera={eye,direction:target.map((v,i)=>v-eye[i])};
  const vp=multiply4(perspective(fovDeg*Math.PI/180,.46,.12,500),lookAt(eye,target));
  for(const slot of ["hand","left"])for(const [id,range] of [["autocannon",36],["shotgun",12]]){
   const shot=launchMechShot(p,{slot,id,range,sightCamera},yaw,pitch);
   let last;
   for(let i=0;i<40&&p.shots.length;i++){
    advanceMechShots(p,.04,[],()=>{});
    if(p.shots.length)last=p.shots[0];
   }
   assert.equal(p.shots.length,0);
   assert.equal(last.remaining,0);
   assert.ok(Math.abs(Math.hypot(...last.position.map((v,i)=>v-shot.origin[i]))-range)<1e-7);
   const end=projectScreen(vp,last.position);
   assert.ok(Math.hypot(end.u-.5,end.v-.5)<1e-7);
  }
 }
});
