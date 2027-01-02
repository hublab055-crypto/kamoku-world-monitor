import {test} from "node:test";
import assert from "node:assert/strict";
import {mechHangarLocation} from "./hangar-carousel-ui.mjs";
import {HangarBuggy} from "./hangar-buggy.mjs";
import {exchangeFrame,frameSpec,stepMech,mechVisual} from "./crew-mech.mjs";
import {M02_LOADOUT} from "./m02.mjs";

function ready(m=new HangarBuggy(),id=m.fleet.purchase("mech")){
 const f=m.fleet,item=f.get(id);
 assert.ok(f.mountAt(item,f.bayPose(item.bay),false));
 const p=Object.assign(f.drive,{engine:true,bootRemaining:0,standRequested:true,fuel:47,hull:101});
 return {m,f,item,p,swap:(save=()=>{})=>exchangeFrame(f,item,p,save)};
}
test("M02 only changes the selected frame, with persistent independent fittings",()=>{
 const m=new HangarBuggy(),id=m.fleet.purchase("mech"),other=m.fleet.purchase("mech"),a=ready(m,id),original={...a.item.gear};
 assert.ok(a.swap());
 assert.deepEqual(a.item.gear,M02_LOADOUT);
 assert.equal(a.p.fuel,47);assert.equal(a.p.hull,101);
 a.item.gear.hand="shotgun";
 const b=ready(new HangarBuggy(a.m.snapshot()),id);
 assert.equal(b.p.spec.frame,"M02");assert.notEqual(b.f.get(other).spec.frame,"M02");
 assert.match(mechHangarLocation(b.m,b.p,null,id).text,/M-02/);
 assert.match(mechHangarLocation(b.m,b.p,null,other).text,/M-01/);
 assert.ok(b.swap());assert.deepEqual(b.item.gear,original);
 const c=ready(new HangarBuggy(b.m.snapshot()),id);
 assert.notEqual(c.p.spec.frame,"M02");
 assert.ok(c.swap());assert.equal(c.item.gear.hand,"shotgun");
});
test("frame exchange respects berth and motion constraints and rolls back on failed save",()=>{
 const {f,item,p,swap}=ready();
 for(const [obj,key,value] of [[f,"surfaceActive",true],[item,"mechCargo",{}],[p,"speed",2],[p,"x",p.x+3],[p,"standRequested",false],[p,"space",true]]){
  const prev=obj[key];obj[key]=value;assert.equal(swap(),false);obj[key]=prev;
 }
 const before=JSON.stringify([item,p]);
 assert.throws(()=>swap(()=>{throw Error("save")}),/save/);
 assert.equal(JSON.stringify([item,p]),before);
});
for(const space of [false,true])test("M02 boosts faster and spends more fuel, space="+space,()=>{
 function run(frame){
  let p={spec:frameSpec(frame),engine:true,mechStance:1,x:0,y:1000,z:0,lift:1000,yaw:0,flightEngaged:true,fuel:100};
  for(let n=0;n<30;n++){
   p=stepMech(p,{forward:1,dash:true},.05,{space,surface:!space,ground:()=>0});
   if(n===0&&frame==="M02")assert.ok(p.wingSpread>0&&p.wingSpread<1);
  }
  return p;
 }
 const a=run("M01"),b=run("M02");
 assert.ok(-b.vz > -a.vz && b.fuel<a.fuel);
 assert.equal(b.wingSpread,1);
 const jets=p=>mechVisual({id:"i",spec:p.spec,gear:M02_LOADOUT},p).filter(q=>q.id.includes("thruster")).flatMap(q=>q.details).filter(d=>d.jet?.[2]);
 const parts=p=>mechVisual({id:"i",spec:p.spec,gear:M02_LOADOUT},p).flatMap(x=>x.details);
 assert.equal(jets(a).length,2);assert.equal(jets(b).length,4);
 assert.ok(parts(b).some(d=>d.rz&&d.x>3));
 const folded=stepMech({...b,space:false,y:0,lift:0,mechStance:0},{},.05);
 assert.equal(folded.wingSpread,0);
 assert.ok(parts(folded).every(d=>d.y+d.h/2<2.90));
});

import {shieldHit,shieldMesh} from "./mech-shield.mjs";
import {launchIncomingMechMissile,stepMechDefense,restoreMechDefense} from "./mech-defense.mjs";

const flightPose=()=>({spec:frameSpec("M02"),engine:true,hull:200,x:0,y:20,z:0,yaw:0,lift:20,mechStance:1,vx:0,vy:0,vz:0});
const fx=p=>mechVisual({id:"a",spec:p.spec,gear:M02_LOADOUT},p).filter(part=>part.id.includes("shotFx-"));
test("M02 shield has a recessed nose, closed pointed wake and finite unit normals",()=>{
 const {positions,indices,normals}=shieldMesh();
 assert.ok(Math.min(...positions.filter((_,i)=>i%3===2))<positions[2]-.5);
 assert.deepEqual(positions.slice(-3).map(v=>v||0),[0,0,11]);
 assert.ok(Math.max(...indices)<positions.length/3);
 for(let i=0;i<normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...normals.slice(i,i+3))-1)<1e-6);
});
test("M02 combines reentry and Mach layers, keeps the sonic wave and excludes vacuum",()=>{
 const p={...flightPose(),airDensity:.2,mach:3,vy:-1100,sonicTime:.5};
 const parts=fx(p);
 assert.deepEqual(parts.map(a=>a.details[0].shape),["shield","wave"]);
 assert.equal(parts[0].pitch,-Math.PI/2);
 assert.deepEqual(parts[0].details.map(d=>d.jet[2]),[5,6,7]);
 assert.equal(fx({...p,mach:.7,sonicTime:0,plasma:.3}).length,1);
 assert.equal(fx({...p,plasma:1,cone:1}).length,2);
 assert.equal(fx({...p,space:true}).length,0);
 for(const state of [{plasma:1},{mach:1.1,cone:.95},{mach:3.1,cone:0}]){
  assert.deepEqual(fx({...p,...state,spec:frameSpec("M01")}),fx({...p,...state}));
 }
});
test("missile impacts activate protection toward the attacker even stationary in space",()=>{
 let p={...flightPose(),space:true};
 const systems={defense:restoreMechDefense()};
 assert.ok(launchIncomingMechMissile(p,[4,22.7,0],10));
 for(let i=0;i<6;i++)stepMechDefense(p,systems,.05,(amount,source)=>{
  const damage=shieldHit(p,amount,source);
  p.hull-=damage;return {damage};
 });
 assert.equal(p.hull,193);assert.match(p.defenseFeedback,/軽減 3/);
 assert.equal(fx(p)[0].yaw,-Math.PI/2);
 for(let i=0;i<16;i++)p=stepMech(p,{},.05,{space:true});
 assert.ok(!fx(p).some(part=>part.details[0].shape==="shield"));
 const worker={...p,spec:frameSpec("M01")};
 assert.equal(shieldHit(worker,10,[worker.x,worker.y+2.7,worker.z-8]),7);
 assert.equal(fx(worker)[0].details.length,3);
 assert.equal(fx(worker)[0].yaw,0);
 assert.equal(shieldHit({...p,spec:{}},10),10);
 assert.equal(shieldHit({...p,engine:false},10),10);
});
