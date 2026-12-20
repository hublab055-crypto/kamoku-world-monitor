import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {beginParking,advanceParking} from "../hangar-parking.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {CAROUSEL,atHub} from "../hangar-carousel.mjs";
import {DECK_RAMP} from "../ship-hangar-layout.mjs";
const voyage={active:true,hatchOpen:true,isGrounded:()=>true};
function fixture(kind){
 const model=new HangarBuggy(),f=model.fleet;
 for(const k of ["excavator","motorcycle","buggy","buggy","buggy"])f.purchase(k);
 const item=f.vehicles.find(v=>v.kind===kind),owner=item?f:model;
 if(item)assert.ok(f.mount(item.id,f.bayPose(item.bay)));else assert.ok(model.mount());
 Object.assign(owner.drive,{x:.3,z:24,yaw:.1,speed:0});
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
test("ramp lands on fixed hub with local hatch controls and lock",()=>{
 const interior={x:DECK_RAMP.x,z:DECK_RAMP.end,deck:"lower"};
 assert.ok(atHub(interior));
 const v={interior,canOpenHatch:()=>true,isNearHatch:()=>false,toggleHatch:ShipJourney.prototype.toggleHatch};
 assert.ok(!v.toggleHatch().ok);assert.ok(v.toggleHatch({consoleControl:true}).ok);
 v.hatchLocked=true;assert.ok(!v.toggleHatch({consoleControl:true}).ok);
 v.hatchLocked=false;interior.x=CAROUSEL.orbit;assert.ok(!v.toggleHatch({consoleControl:true}).ok);
});
import {ShipInterior} from "../ship-interior.mjs";
test("legacy ramp save resumes halfway down the new slope",()=>{
 const i=new ShipInterior({deck:"ramp",x:4.5,z:12.05});
 assert.equal(i.deck,"ramp");assert.equal(i.x,0);assert.ok(Math.abs(i.floorY-1.6)<1e-6);
});
