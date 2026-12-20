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
 assert.ok(Math.abs(q.x)<1e-6&&q.z>16&&Math.cos(q.yaw)<-.9999);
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
test("fixed carousel hub retains local hatch controls independently of stairs",()=>{
 const interior={x:CAROUSEL.x,z:CAROUSEL.z,deck:"lower"};
 assert.ok(atHub(interior));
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

