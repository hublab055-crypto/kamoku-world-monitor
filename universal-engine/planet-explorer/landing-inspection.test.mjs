import test from "node:test";
import assert from "node:assert/strict";
import {ShipJourney} from "./ship-journey.mjs";
import {geoOffset} from "./geo.mjs";
import {recordSkid,scarUniform,inspectionStep,inspectorPose,outsideAt} from "./landing-inspection.mjs";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs";
const planet={id:"terra",radiusM:6371000};
const pad={bodyId:"terra",lat:60,lon:179.999,yaw:0,padElevationM:12};
const reload=x=>JSON.parse(JSON.stringify(x));
test("skid grows behind the hull and remains at the crash site after reload or relocation",()=>{
 let story={opening:{},stage:"reentry",skidTime:0};
 recordSkid(story,pad);
 assert.deepEqual(scarUniform(story,planet,pad),[0,0,112,112]);
 story.skidTime=3.5;
 assert.deepEqual(scarUniform(story,planet,pad),[0,0,14,112]);
 story.stage="done";story=reload(story);
 recordSkid(story,{...pad,lat:25});
 const origin=geoOffset(pad.lat,pad.lon,100,50,planet.radiusM);
 const [x,z,from,end]=scarUniform(story,planet,origin,12,-4);
 assert.ok(Math.abs(x+112)<.1&&Math.abs(z+46)<.1);
 assert.equal(from,0);assert.equal(end,112);
 assert.equal(scarUniform(story,{...planet,id:"other"},origin)[3],0);
 assert.equal(scarUniform({},planet,pad)[3],0);
});
test("both mechanics clear the ramp before it closes, inspect opposite sides and return",()=>{
 let v=new ShipJourney({originId:"terra",status:"landed",seated:true,hatchOpen:false});
 const ship={...pad,hatchOpen:false};
 let story={stage:"crash",scar:pad};
 for(let j=0;j<220;j++){
  inspectionStep(story,v,ship,.05);
  assert.ok(!v.hatchOpen||!v.airlock.inner);
  assert.equal(v.hatchOpen,ship.hatchOpen);
  for(const side of [-1,1]){
   const p=inspectorPose(story.inspection.time,side);
   if(p.z<=EXIT_RAMP.end&&Math.abs(p.x)<=EXIT_RAMP.halfWidth){assert.ok(v.hatchOpen);assert.ok(Math.abs(p.x)<EXIT_RAMP.halfWidth);}
  }
  if(j===45){story=reload(story);v=new ShipJourney(v.snapshot());}
 }
 assert.equal(v.hatchOpen,false);assert.equal(v.airlock.inner,true);
 for(const side of [-1,1]){
  const p=inspectorPose(outsideAt,side);
  assert.ok(p.checking&&p.x*side>EXIT_RAMP.halfWidth);
 }
 story.stage="collect";ship.hatchOpen=true;
 for(let k=0;k<230;k++)inspectionStep(story,null,ship,.05);
 assert.ok(story.inspection.done);
});
test("normal landings do not trigger the inspection or leave a mark",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",seated:true,hatchOpen:false});
 const story={stage:"crash"};recordSkid(story,pad);inspectionStep(story,v,pad,.05);
 assert.ok(!story.inspection&&!story.scar&&!v.hatchOpen);
});
