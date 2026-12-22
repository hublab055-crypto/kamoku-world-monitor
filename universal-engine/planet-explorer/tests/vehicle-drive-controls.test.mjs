import test from "node:test";
import assert from "node:assert/strict";
import {pedalInput,equipmentExtended,speedLabel} from "../vehicle-drive-controls.mjs";
import {installVehicleFleet} from "../vehicle-fleet-ui.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";

test("held pedals brake before reversal and respect simultaneous presses and focus loss",()=>{
 for(const [speed,keys,locked] of [[2,{back:true}],[-1,{accel:true}],[0,{accel:true,back:true}],[0,{accel:true,brake:true}],[0,{accel:true},true]]){
  const input=pedalInput({speed},keys,-.4,locked);
  assert.equal(input.brake,1);assert.equal(input.throttle,0);assert.equal(input.steer,-.4);
 }
 assert.deepEqual(pedalInput({speed:0},{back:true,accel:false},.2),{throttle:1,brake:0,reverse:true,steer:.2});
});

// Minimal DOM for exercising the actual fleet controller in Node.
class Element {
 style={};children=[];selectors=new Map();value="";open=false;dataset={};
 append(...items){for(const el of items)if(typeof el==="object")el.parentNode=this;this.children.push(...items);}
 replaceChildren(...items){this.children=[];this.append(...items);}
 addEventListener(key,fn){this[key]=fn;}
 querySelectorAll(){return [];}
 querySelector(key){
  if(!this.selectors.has(key))this.selectors.set(key,new Element());
  return this.selectors.get(key);
 }
}
for(const kind of ["motorcycle","excavator"])test(kind+" shared HUD drives without the old sliders in the ship and on the surface",t=>{
 globalThis.document={createElement:()=>new Element(),hidden:false};
 globalThis.Option=class{constructor(name,value){this.value=value;}};
 t.after(()=>{delete globalThis.document;delete globalThis.Option;});
 const model=new HangarBuggy(),fleet=model.fleet,item=fleet.get(fleet.purchase(kind));
 const interior={deck:"lower",...fleet.bayPose(item.bay)};
 const v={interior,active:true,isGrounded:()=>true,hatchOpen:true};
 const panel=new Element(),container=new Element();
 let input;
 const ctx={controller:{locationAt:()=>({lat:1,lon:1})},bodyId:"earth",canDrive:true,steer:-.65,placePlayer(){}};
 const ui=installVehicleFleet(panel,model,{save(){}},()=>v,()=>0,()=>{},null,{
  container,getSurfaceContext:()=>ctx,getSteer:()=>.7,halt(){},
  readPedals:(p,steer,blocked)=>input=pedalInput(p,{accel:true,back:false},steer,blocked)
 });
 ui.update(.01);
 const popup=container.children.find(el=>el.id==="fleet-approach");
 popup.click({stopPropagation(){},target:{closest:()=>popup.querySelector("[data-mount]")}});
 assert.ok(ui.quickActive);assert.ok(fleet.drive.engine);assert.ok(interior.buggyQuickDrive);
 assert.equal(panel.open,false);
 if(kind==="excavator"){
  ui.driveAction("arm");ui.update(.04);assert.equal(input.brake,1);
  const workPanel=container.children.find(el=>typeof el.pointerdown==="function"&&typeof el.pointercancel==="function");
  assert.ok(workPanel);
  const lever={dataset:{armAxis:"boom",armDir:"-1"},setPointerCapture(){}};
  const event={target:{closest:()=>lever},pointerId:7,preventDefault(){},stopPropagation(){}};
  const initial=item.arm.boom;workPanel.pointerdown(event);ui.update(.04);assert.ok(item.arm.boom<initial);
  workPanel.pointercancel(event);const stopped=item.arm.boom;ui.update(.04);assert.equal(item.arm.boom,stopped);
  ui.driveAction("stow");assert.equal(item.arm.boom,initial);
  assert.ok(fleet.setArm(item.id,"dump",20));ui.driveAction("arm");ui.update(.04);
  assert.equal(input.throttle,0);assert.ok(equipmentExtended(item));
  ui.driveAction("stow");assert.ok(!equipmentExtended(item));
 }
 ui.update(.04);assert.equal(input.throttle,1);assert.equal(input.steer,.7);
 assert.ok(fleet.drive.speed>0);assert.match(speedLabel(fleet.drive,false),/km\/h/);
 ui.driveAction("engine");assert.equal(fleet.drive.engine,false);
 ui.driveAction("engine");assert.equal(fleet.drive.engine,true);
 v.active=false;fleet.surfaceActive=true;item.surfacePose={bodyId:"earth"};
 fleet.tick=(event)=>{assert.equal(event.steer,-.65);assert.equal(event.throttle,1);};
 ui.update(.04);assert.equal(input.steer,-.65);
 ui.turnSurface(40,10);ui.driveAction("center");assert.deepEqual(ui.surfaceLook,{yaw:0,pitch:0});
 v.active=true;fleet.surfaceActive=false;item.surfacePose=null;fleet.drive.speed=0;
 ui.driveAction("park");assert.equal(fleet.drive,null);assert.ok(!interior.buggyQuickDrive);
});

test("excavator independent buttons teach, replay once, and stop on manual override or engine off",t=>{
 globalThis.document={createElement:()=>new Element(),hidden:false};
 globalThis.Option=class{constructor(name,value){this.value=value;}};
 t.after(()=>{delete globalThis.document;delete globalThis.Option;});
 const model=new HangarBuggy(),fleet=model.fleet,item=fleet.get(fleet.purchase("excavator"));
 const v={interior:{deck:"lower",...fleet.bayPose(item.bay)},active:true,isGrounded:()=>true,hatchOpen:true};
 const panel=new Element(),container=new Element(),calls=[],messages=[];
 let saveFails=false;
 const ctx={controller:{locationAt:()=>({lat:1,lon:1})},bodyId:"earth",canDrive:true,steer:0,placePlayer(){},
  excavation:{perform:(command,id)=>{calls.push([command,id]);return {ok:true,message:"完了"}},cargo:()=>({})}};
 const ui=installVehicleFleet(panel,model,{save(){if(saveFails)throw Error("quota");}},()=>v,()=>0,msg=>messages.push(msg),null,{
  container,getSurfaceContext:()=>ctx,getSteer:()=>0,halt(){},readPedals:(p,steer,blocked)=>pedalInput(p,{accel:false,brake:true},steer,blocked)
 });
 ui.update(.01);
 const popup=container.children.find(el=>el.id==="fleet-approach");
 popup.click({stopPropagation(){},target:{closest:()=>popup.querySelector("[data-mount]")}});
 ui.driveAction("arm");ui.update(.04);
 const arm=container.children.find(el=>typeof el.pointerdown==="function"&&typeof el.pointercancel==="function");
 const click=(selector,dataset={},textContent="")=>arm.click({stopPropagation(){},target:{closest:s=>s===selector?{dataset,textContent}:null}});
 const lever={dataset:{armAxis:"boom",armDir:"-1"},setPointerCapture(){}};
 const event={target:{closest:s=>s==="[data-arm-axis]"?lever:null},pointerId:7,preventDefault(){},stopPropagation(){}};
 click("[data-teach]");arm.pointerdown(event);ui.update(.1);ui.update(.1);arm.pointerup(event);
 const taught=item.arm.boom;ui.update(.1);assert.equal(item.arm.boom,taught);
 click("[data-work]",{work:"scoop"},"すくう");assert.equal(calls.length,1);
 assert.equal(item.armPrograms.scoop.length,2);assert.equal(item.armPrograms.scoop.at(-1).boom,taught);
 assert.deepEqual(model.snapshot().fleet.find(v=>v.id===item.id).armPrograms,item.armPrograms);
 ui.driveAction("stow");assert.equal(item.arm.boom,22);
 click("[data-auto-work]",{autoWork:"scoop"});assert.equal(calls.length,1);
 for(let i=0;i<20;i++)ui.update(.05);
 assert.equal(item.arm.boom,taught);assert.equal(calls.length,2);assert.deepEqual(calls[1],["scoop",item.id]);
 ui.driveAction("stow");click("[data-auto-work]",{autoWork:"scoop"});ui.update(.05);
 arm.pointerdown(event);ui.update(.05);arm.pointercancel(event);
 const stopped=item.arm.boom;for(let i=0;i<20;i++)ui.update(.05);
 assert.equal(item.arm.boom,stopped);assert.equal(calls.length,2);
 ui.driveAction("stow");click("[data-auto-work]",{autoWork:"scoop"});ui.update(.05);ui.driveAction("engine");
 const off=item.arm.boom;for(let i=0;i<20;i++)ui.update(.05);
 assert.equal(item.arm.boom,off);assert.equal(calls.length,2);
 ui.driveAction("engine");ui.driveAction("stow");click("[data-auto-work]",{autoWork:"scoop"});ui.update(.05);
 document.hidden=true;ui.update(.05);document.hidden=false;for(let i=0;i<20;i++)ui.update(.05);
 assert.equal(calls.length,2);
 ui.driveAction("stow");click("[data-auto-work]",{autoWork:"scoop"});saveFails=true;
 for(let i=0;i<20;i++)ui.update(.05);
 assert.equal(calls.length,2);assert.equal(item.arm.boom,22);assert(messages.some(s=>s.includes("保存に失敗")));
});
