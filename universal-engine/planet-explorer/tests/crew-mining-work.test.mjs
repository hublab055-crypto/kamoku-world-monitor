import test from "node:test";
import assert from "node:assert/strict";
import {CrewMining} from "../crew-duty.mjs";
import {ExcavationLedger,bucketOverBed,reachableNode,cargoMass} from "../excavator-work.mjs";
import {ResourceHarvest} from "../resource-harvest.mjs";
import {scoopArm,loadArm,approachArm,miningWorkDecision} from "../crew-mining-work.mjs";
import {stepSurfaceDrive} from "../buggy-surface-drive.mjs";
import {EXCAVATOR_SPEC,DEFAULT_ARM} from "../purchased-vehicle.mjs";
test("computed NPC arm targets satisfy real shovel and trailer geometry",()=>{
 const p={x:0,y:0,z:0,yaw:0,trailerAngle:0},node={id:"rock",kind:"stone",type:"boulder",x:0,z:-2.3,scale:1},h=new ResourceHarvest();
 assert.equal(reachableNode(p,scoopArm(p,node,()=>0),[node],h,()=>0)?.id,node.id);
 assert.ok(bucketOverBed(p,loadArm(p)));
 const next=approachArm(DEFAULT_ARM,{slew:180,boom:36,stick:-95,bucket:45,dump:0},.1);
 assert.equal(next.ready,false);assert.equal(next.arm.slew,7.5);
 assert.equal(miningWorkDecision({bucket:{ironOre:30},bed:{ironOre:490}},true),"haul");
});
test("NPC performs real excavation, loads trailer, drives to staging and unloads once",()=>{
 const m=new CrewMining(),ledger=new ExcavationLedger(),h=new ResourceHarvest(),ground=()=>0,bag={},applied={},vehicle={id:"exc",kind:"excavator",surfacePose:{bodyId:"terra"},arm:{...DEFAULT_ARM}};
 const node={id:"rock",kind:"stone",type:"boulder",x:0,z:-2.3,scale:1};
 const fleet={vehicles:[vehicle],surfacePosition:()=>({x:0,z:0,y:0,yaw:0,wheelAngle:0,trailerAngle:0,spec:EXCAVATOR_SPEC})};
 const ctx={bodyId:"terra",controller:{x:15,z:0,origin:{lat:0,lon:0}},canDrive:true};
 const calls=[];
 const args={fleet,ctx,nodes:[node],visual:n=>h.visual(n),stepDrive:stepSurfaceDrive,ground,blocked:()=>false,snapshot:p=>({bodyId:"terra",x:p.x,z:p.z}),persist:()=>{},
  work:{cargo:id=>ledger.cargo(id),haulTarget:()=>({x:0,z:-12,final:true}),perform:(kind,v,p)=>{
   calls.push({kind,z:p.z});
   if(kind==="scoop")return ledger.scoop({id:v.id,pose:p,arm:v.arm,nodes:[node],harvest:h,ground,persist:()=>{}});
   if(kind==="load")return ledger.load(v.id,p,v.arm,()=>{});
   const r=ledger.unload(v.id,v.arm,()=>{});if(r.ok)ledger.claim(bag,applied,()=>{});return r;
  }}};
 m.enabled=true;for(let i=0;i<1000;i++)m.tick(.1,args);
 assert.equal(m.enabled,true,m.status);assert.equal(h.visual(node),null);
 assert.ok(calls.some(c=>c.kind==="load"));assert.equal(calls.filter(c=>c.kind==="unload").length,1);
 assert.ok(calls.find(c=>c.kind==="unload").z<-10.6);
 assert.ok(cargoMass(bag)>0);assert.equal(cargoMass(ledger.cargo("exc").bed),0);
 const total=cargoMass(bag);ledger.claim(bag,applied,()=>{});assert.equal(cargoMass(bag),total);
});
