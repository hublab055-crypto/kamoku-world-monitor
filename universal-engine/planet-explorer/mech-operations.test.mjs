import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "./hangar-buggy.mjs";
import {exchangeFrame,frameSpec,stepMech,mechVisual} from "./crew-mech.mjs";
import {restoreMechSystems,mechEquipmentCommand,resupplyMech,mechSalvoTargets,mechRadarTargets} from "./mech-mission.mjs";
import {launchMechShot,advanceMechShots} from "./mech-projectiles.mjs";
import {shieldParts} from "./mech-shield.mjs";
import {remoteWakes,wakeKind,wakeMesh} from "./mech-wake.mjs";
import {ResourceHarvest} from "./resource-harvest.mjs";
import {gatherJob,gatherStep} from "./mech-gather.mjs";
import {safeNav} from "./universe-net.mjs";
const world={surface:true,ground:()=>0};
const ready=(frame="M01")=>({spec:frameSpec(frame),engine:true,standRequested:true,mechStance:1,hull:200,x:0,y:0,z:0,lift:0,yaw:0,vx:0,vy:0,vz:0});
test("M02 tank retains propellant through flight, saves and frame swaps",()=>{
 const model=new HangarBuggy(),f=model.fleet,item=f.get(f.purchase("mech"));
 f.mountAt(item,f.bayPose(item.bay),false);
 const p=Object.assign(f.drive,{engine:true,standRequested:true,bootRemaining:0});
 const swap=()=>assert.ok(exchangeFrame(f,item,p,()=>{}));
 swap();assert.equal(item.mechSystems.equipment.missile.loaded,12);
 resupplyMech(item.mechSystems);assert.equal(item.mechSystems.fuel,400);
 p.fuel=374;item.mechSystems.fuel=374;
 const saved=new HangarBuggy(model.snapshot()).fleet.get(item.id);
 assert.equal(saved.mechSystems.fuel,374);
 swap();assert.equal(p.fuel,200);assert.equal(item.mechSystems.equipment.missile.loaded,8);
 swap();assert.equal(p.fuel,374);
 let q={...ready("M02"),fuel:p.fuel,flightEngaged:true,lift:10,y:10};
 for(let i=0;i<1600&&!q.freeSpace;i++)q=stepMech(q,{up:true,dash:true},.05,world);
 assert.ok(q.y>=100000&&q.fuel>200&&q.freeSpace);
});
test("M02 follows 50 distinct hostiles and launches and hits 12 separate targets",()=>{
 const p=ready("M02"),systems=restoreMechSystems({},"M02");
 const enemies=Array.from({length:63},(_,i)=>({id:"e"+i,faction:"hostile",hp:100,x:(i%12-5.5)*4,y:5,z:-42-12*Math.floor(i/12)}));
 const inputs=[{...enemies[0],faction:"friendly"},...enemies,enemies[0]];
 assert.equal(mechRadarTargets(p,inputs,140).length,50);
 const fire=mechEquipmentCommand(systems,"missile","fire",14);
 assert.equal(fire.fired,12);
 const targets=mechSalvoTargets(p,inputs,140,fire.fired,"e7");
 assert.equal(targets[0].id,"e7");assert.equal(new Set(targets).size,12);
 targets.forEach((t,i)=>launchMechShot(p,{slot:"shoulder",id:"missile",range:140,damage:38},0,0,t,i,12));
 assert.equal(new Set(p.shots.map(s=>s.origin.join())).size,12);
 const hits=new Set();
 for(let i=0;i<110;i++)advanceMechShots(p,.025,inputs,e=>{hits.add(e.id);return true});
 assert.equal(hits.size,12);assert.equal(systems.equipment.missile.loaded,0);
 assert.equal(mechSalvoTargets(ready(),inputs,140,12).length,8);
});
for(const mode of ["ore","organic","both"])test("M01 scans and walks to work without stripping fruit trees: "+mode,()=>{
 let p=ready();p.autoGather=gatherJob(p,mode);
 const item={gear:{hand:"drill",left:"grapple"},mechSystems:restoreMechSystems()};
 const harvest=new ResourceHarvest(),nodes=["iron-deposit","apple","pine","boulder"].map((type,i)=>({type,id:type,x:i*5,z:i===3?-70:-7}));
 const got=new Set();
 for(let i=0;i<1700&&p.autoGather;i++){
  const input=gatherStep(p,item,{...world,nodes,day:2,harvest},.05,(n,slot,tool)=>{
   assert.ok(Math.hypot(n.x-p.x,n.z-p.z)<3);
   const r=tool==="fruit"?harvest.pickFruit(n,2):harvest.hit(n,tool);
   if(r.drops&&Object.keys(r.drops).length)got.add(n.id);
   return r;
  });
  p=stepMech(p,input,.05,world);
 }
 assert.equal(p.autoGather,null);assert.equal(got.has("iron-deposit"),mode!=="organic");
 assert.equal(got.has("apple"),mode!=="ore");assert.equal(got.has("pine"),mode!=="ore");
 assert.ok(harvest.visual(nodes[1],2)&&harvest.visual(nodes[3],2));
});
test("Both frames use 60 percent shells with the same three radii",()=>{
 for(const frame of ["M01","M02"]){
  const p={...ready(frame),airDensity:.1,mach:1.3,vz:340};
  shieldParts(p,(_id,_center,layers)=>assert.deepEqual(layers.map(l=>l.w),[.6,.6*1.095,.6*1.19]));
  assert.ok(mechVisual({id:"u"},p).find(part=>part.id.endsWith("shotFx-shield")));
 }
});
test("unpowered reentry and high-altitude vapor are rendered at 28 km and expire",()=>{
 const p={...ready(),y:40000,lift:40000,vy:-1700};
 const mesh=wakeMesh();assert.ok(Math.max(...mesh.indices)<mesh.positions.length/3);
 let a=p;
 for(let i=0;i<30;i++)a=stepMech(a,{},.05,world);
 assert.equal(wakeKind(a),2);assert.ok(a.trail.length>2);
 assert.equal(wakeKind({...a,freeSpace:true}),0);
 const history=new Map(),project=q=>[q.lon*10000,q.y,0],eye=[0,0,0];
 for(const kind of [1,2]){
  for(let i=0;i<4;i++){
   const nav=safeNav({key:"0123456789abcdef",body:"terra",phase:"ground",ground:{lat:0,lon:i*.01},mech:{frame:"M01",y:28000,wake:kind}});
   const parts=remoteWakes(history,[{nav,id:kind}],"terra",i*.3,project,eye);
   if(i===3)assert.ok(parts.some(d=>d.jet[2]===7+kind&&d.w>30));
  }
  assert.equal(remoteWakes(history,[],"terra",14,project,eye).length,0);
 }
});
