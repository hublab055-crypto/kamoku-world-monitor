import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {nearbyVehicle,serviceAction,serviceParts} from "../fleet-service.mjs";
import {autoEntryReady,beginParking,advanceParking} from "../hangar-parking.mjs";
import {EXIT_RAMP} from "../ship-hangar-layout.mjs";
const voyage={active:true,isGrounded:()=>true,hatchOpen:true};
for(const kind of ["motorcycle","excavator"]){
 function setup(){
  const m=new HangarBuggy(),f=m.fleet,v=f.get(f.purchase(kind));
  const i={...f.bayPose(v.bay),deck:"lower"};i.x+=1.65;
  return {m,f,v,i};
 }
 test(kind+" access follows moving pads and boarding locks",()=>{
  const {m,f,v,i}=setup();
  assert.equal(nearbyVehicle(m,i),v);assert.equal(nearbyVehicle(m,{...i,deck:"upper"}),null);
  assert.ok(f.mount(v.id,i));assert.equal(nearbyVehicle(m,i),null);
  assert.ok(f.park());m.carousel.rotate(1);assert.equal(nearbyVehicle(m,i),null);
  for(let n=0;n<30;n++)m.carousel.tick(.1);
  assert.equal(nearbyVehicle(m,{deck:"lower",...f.bayPose(v.bay)}),v);
 });
 for(const key of Object.keys(serviceParts[kind]))test(kind+" service and restore "+key,()=>{
  const {m,f,v,i}=setup(),count=f.visualParts().length;
  v.service.distance[key]=2350;
  assert.equal(serviceAction(m,i,v,key,"remove",()=>{throw Error("disk")}),false);
  assert.equal(v.service.removed,null);
  assert.ok(serviceAction(m,i,v,key,"remove",()=>{}));
  assert.ok(!f.mount(v.id,i));assert.ok(f.visualParts().length<count);
  const restored=new HangarBuggy(m.snapshot()),item=restored.fleet.get(v.id);
  assert.ok(!restored.fleet.mount(v.id,i));
  assert.equal(item.service.distance[key],2350);
  assert.ok(serviceAction(restored,i,item,key,"repair",()=>{}));
  assert.equal(item.service.distance[key],0);
  assert.ok(serviceAction(restored,i,item,key,"fit",()=>{}));
  assert.equal(restored.fleet.visualParts().length,count);
  assert.ok(restored.fleet.mount(v.id,i));
 });
 test(kind+" automatically enters from the surface seam with no stop",()=>{
  const {m,f,v,i}=setup();assert.ok(f.mount(v.id,i));
  Object.assign(f.drive,{x:0,z:EXIT_RAMP.end+Math.max(2,v.spec.halfLength),yaw:Math.PI,speed:2});
  assert.equal(autoEntryReady(m,voyage),false);
  f.drive.yaw=0;
  assert.equal(autoEntryReady(m,{...voyage,hatchOpen:false}),false);
  assert.ok(autoEntryReady(m,voyage));
  const job=beginParking(m,voyage,true);assert.ok(job);
  let result;
  for(let n=0;n<450&&f.drive;n++)result=advanceParking(job,m,voyage,.05,()=>-2,()=>{});
  assert.equal(result,"駐機完了");assert.equal(f.drive,null);
  assert.ok(Math.cos(f.bayPose(v.bay).yaw)<-.999);
 });
}

import {installCarouselUI} from "../hangar-carousel-ui.mjs";
import {CAROUSEL,STEP} from "../hangar-carousel.mjs";
test("hub popup operates both directions and toggles the hatch without opening details",t=>{
 const nodes=new Map();
 function element(name){
  if(!nodes.has(name))nodes.set(name,{
   style:{},dataset:{},open:false,closest(){return this;},
   hasAttribute(attr){return name==="["+attr+"]";},
   setAttribute(attr,value){this[attr]=value;},
   addEventListener(event,fn){this[event]=fn;},
   querySelector:element,querySelectorAll(){return [left,right];}
  });
  return nodes.get(name);
 }
 const left=element("left"),right=element("right"),door=element("[data-door]");
 left.dataset.spin="-1";right.dataset.spin="1";
 globalThis.document={createElement:element};t.after(()=>delete globalThis.document);
 const model=new HangarBuggy(),v={...voyage,canOpenHatch:()=>true,interior:{deck:"lower",x:0,z:CAROUSEL.z+.8}};
 const ui=installCarouselUI({container:{append(){}},model,ledger:{save(){}},getVoyage:()=>v,onHatch:remote=>{
  assert.equal(remote,true);v.hatchOpen=!v.hatchOpen;
 }});
 const root=element("div"),click=target=>root.click({target,stopPropagation(){}});
 ui.update();assert.equal(element(".pad").hidden,false);
 assert.match(root.innerHTML,/←.*\n.*→.*\n.*🚪/);
 click(left);assert.equal(model.carousel.angle,-STEP);assert.ok(right.disabled);
 for(let n=0;n<20;n++)model.carousel.tick(.1);
 ui.update();click(right);assert.equal(model.carousel.angle,0);
 click(door);assert.equal(v.hatchOpen,false);click(door);assert.equal(v.hatchOpen,true);
 v.hatchLocked=true;ui.update();click(door);assert.equal(v.hatchOpen,true);
 v.interior.x=4;ui.update();assert.equal(element(".pad").hidden,true);
});
