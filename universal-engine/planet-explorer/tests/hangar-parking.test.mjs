import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {beginParking,advanceParking} from "../hangar-parking.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {CAROUSEL,atHub} from "../hangar-carousel.mjs";
import {DECK_RAMP,SHIP_STERN} from "../ship-hangar-layout.mjs";
const voyage={active:true,hatchOpen:true,isGrounded:()=>true};
function fixture(kind){
 const model=new HangarBuggy(),f=model.fleet;
 for(const k of ["excavator","motorcycle","buggy","buggy","buggy"])f.purchase(k);
 const item=f.vehicles.find(v=>v.kind===kind),owner=item?f:model;
 if(item)assert.ok(f.mount(item.id,f.bayPose(item.bay)));else assert.ok(model.mount());
 Object.assign(owner.drive,{x:.3,z:SHIP_STERN+3,yaw:.1,speed:0});
 return {model,owner,item};
}
for(const kind of ["sample","motorcycle","excavator","buggy"])test("full hangar auto return: "+kind,()=>{
 const {model,owner,item}=fixture(kind),job=beginParking(model,voyage);
 assert.ok(job);
 let result,saved;
 for(let n=0;n<500&&owner.drive;n++)result=advanceParking(job,model,voyage,.05,()=>-2,()=>saved=model.snapshot());
 assert.equal(result,"駐機完了");assert.equal(owner.drive,null);
 const copy=new HangarBuggy(saved),q=item?copy.fleet.bayPose(copy.fleet.get(item.id).bay):copy.parkedLocation;
 assert.ok(Math.abs(q.x)<1e-6&&Math.abs(q.z-CAROUSEL.z-CAROUSEL.orbit)<1e-6&&Math.cos(q.yaw)<-.9999);
 assert.equal(copy.fleet.vehicles.length,5);
});
test("interlocks and storage failure leave control with driver",()=>{
 const {model,owner}=fixture("sample");
 assert.equal(beginParking(model,{...voyage,hatchOpen:false}),null);
 owner.drive.speed=1;assert.equal(beginParking(model,voyage),null);owner.drive.speed=0;
 const job=beginParking(model,voyage);
 let status;for(let i=0;i<300;i++){status=advanceParking(job,model,voyage,.05,()=>-2,()=>{throw Error("disk")});if(!status.endsWith("中"))break;}
 assert.match(status,/保存失敗/);assert.ok(owner.drive);
});
test("automatic admission closes outer hatch before opening inner hatch for every vehicle",()=>{
 for(const kind of ["sample","motorcycle","excavator","buggy"]){
  const {model,owner}=fixture(kind);
  const v=new ShipJourney({originId:"terra",status:"landed",hatchOpen:true,
   interior:{deck:"lower",x:owner.drive.x,z:owner.drive.z}});
  const job=beginParking(model,v);
  assert.ok(job);let result,closed=false;
  for(let n=0;n<700&&owner.drive;n++){
   Object.assign(v.interior,{x:owner.drive.x,z:owner.drive.z,deck:"lower"});
   result=advanceParking(job,model,v,.05,()=>-2,()=>{});
   assert.ok(!(v.hatchOpen&&v.airlock.inner));
   closed||=!v.hatchOpen&&v.airlock.inner;
   if(!result.endsWith("中"))break;
  }
  assert.equal(result,"駐機完了",kind);assert.equal(closed,true);
 }
});
test("fixed carousel hub receives stairs and retains local hatch controls",()=>{
 const interior={x:CAROUSEL.x,z:CAROUSEL.z,deck:"lower"};
 assert.ok(atHub(interior));assert.ok(atHub({x:DECK_RAMP.x,z:DECK_RAMP.end}));assert.equal(DECK_RAMP.x,CAROUSEL.x);
 const v=new ShipJourney({originId:"terra",status:"landed",hatchOpen:false,interior});
 assert.ok(!v.toggleHatch().ok);assert.ok(!v.toggleHatch({consoleControl:true}).ok);
 assert.ok(v.airlockAction("inner").ok===false); // console isn't the chamber
 v.airlock.inner=false;v.syncAirlock();
 assert.ok(v.toggleHatch({consoleControl:true}).ok);
 v.hatchLocked=true;assert.ok(!v.toggleHatch({consoleControl:true}).ok);
 v.hatchLocked=false;v.interior.x=CAROUSEL.orbit;assert.ok(!v.toggleHatch({consoleControl:true}).ok);
});
import {ShipInterior} from "../ship-interior.mjs";
test("legacy ramp save resumes halfway down the new slope",()=>{
 const i=new ShipInterior({deck:"ramp",x:4.5,z:12.05});
 assert.equal(i.deck,"ramp");assert.equal(i.x,DECK_RAMP.x);assert.ok(Math.abs(i.floorY-1.6)<1e-6);
});


test("centre staircase, its landing and full rotation sweep remain separate from workshop equipment",async()=>{
 const {MACHINES}=await import("../manual-machining.mjs"),{MODELING_BENCH,ASSEMBLY_BENCH}=await import("../ship-modeling-bench.mjs");
 const {HOTPLATE}=await import("../wax-hotplate.mjs"),{FLOOR,FloorFabrication}=await import("../floor-fabrication.mjs");
 const {LIFT}=await import("../hangar-handling.mjs"),{WORKPIECE_SHELF}=await import("../ship-workshop-layout.mjs");
 const {SERVICE_BAY,MACHINING_BAY,ENGINE_SERVICE_BENCH,BUGGY_PARTS_RACK}=await import("../ship-hangar-layout.mjs");
 assert.ok(CAROUSEL.z-CAROUSEL.radius>-1);
 assert.ok(CAROUSEL.z+CAROUSEL.radius<18.9);
 assert.ok(atHub({x:DECK_RAMP.x,z:DECK_RAMP.start}));
 assert.ok(atHub({x:DECK_RAMP.x,z:DECK_RAMP.end}));
 for(const f of [SERVICE_BAY,MACHINING_BAY,ENGINE_SERVICE_BENCH,BUGGY_PARTS_RACK,FLOOR,LIFT,...Object.values(MACHINES),MODELING_BENCH,ASSEMBLY_BENCH,HOTPLATE,WORKPIECE_SHELF]){
  const distance=Math.hypot(Math.max(0,Math.abs(f.x-CAROUSEL.x)-(f.width??f.w)/2),Math.max(0,Math.abs(f.z-CAROUSEL.z)-(f.depth??f.d)/2));
  assert.ok(distance>=CAROUSEL.radius,JSON.stringify(f));
 }
 const old={id:"original-floor-workpiece",name:"old",shape:"cube",w:.2,h:.3,d:.2,x:-3.8,y:0,z:3.7,yaw:0};
 const migrated=new FloorFabrication({version:1,parts:[old]});assert.equal(migrated.parts[0].id,old.id);
 assert.ok(Math.abs(migrated.parts[0].x-FLOOR.x)<1e-6);assert.ok(Math.abs(migrated.parts[0].z-FLOOR.z)<1e-6);
 assert.deepEqual(new FloorFabrication(migrated.snapshot()).snapshot(),migrated.snapshot());
});
test("previous version living stair save moves to the corresponding new slope height",()=>{
 const i=new ShipInterior({deck:"ramp",layoutVersion:3,x:1.75,z:-1.6});
 assert.equal(i.deck,"ramp");assert.equal(i.x,DECK_RAMP.x);assert.ok(Math.abs(i.floorY-1.6)<1e-6);
});
