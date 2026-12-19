import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy,BUGGY_PARTS} from "../hangar-buggy.mjs";
import {pickMaintenanceTarget,rackPose} from "../buggy-maintenance-gestures.mjs";
import {installShipViewGestures} from "../ship-view-gestures.mjs";
import {drivePose,stepDrive,drivingSurface} from "../buggy-drive.mjs";
import {EXIT_RAMP,SHIP_STERN,deckHeight} from "../ship-hangar-layout.mjs";
import {rampEndHeight,rampContactHeight} from "../ship-ramp-ground.mjs";
import {ShipInterior} from "../ship-interior.mjs";

test("individual bolts are visible, removable once, and restore the same identities",()=>{
 const m=new HangarBuggy();m.moveTo("service");
 const before=m.visualParts().filter(p=>p.partId==="wheel00");
 assert.equal(before.length,4);assert.ok(before.every(b=>b.installed));
 assert.ok(m.bolt("wheel00",-1,2));assert.equal(m.bolt("wheel00",-1,2),false);
 let r=new HangarBuggy(m.snapshot());assert.deepEqual(r.parts.wheel00.fasteners,[true,true,false,true]);
 assert.equal(r.visualParts().filter(p=>p.id==="wheel00:bolt:2"&&!p.installed).length,1);
 assert.equal(r.startRemoval("wheel00"),false);
 for(const i of [0,1,3])assert.ok(r.bolt("wheel00",-1,i));
 assert.equal(r.startRemoval("wheel00"),false);
 for(let i=0;i<12;i++)r.tickRemoval(.1);
 assert.ok(r.startRemoval("wheel00"));
 assert.equal(r.fit("wheel00"),false);assert.equal(r.mount(),false);
 for(let i=0;i<15;i++)r.tickRemoval(.1);
 assert.equal(r.visualParts().filter(p=>p.id==="wheel00").length,1);assert.ok(r.fit("wheel00"));
 for(let i=0;i<4;i++)assert.ok(r.bolt("wheel00",1,i));
 assert.ok(r.complete);
});
test("engine requires cleared seat and chain and follows the crane without duplication",()=>{
 const m=new HangarBuggy();m.moveTo("service");
 for(let i=0;i<4;i++)m.bolt("engine",-1);
 assert.equal(m.startRemoval("engine"),false);
 for(const id of ["seat","chain"]){while(m.parts[id].bolts)m.bolt(id,-1);assert.ok(m.detach(id));}
 const initial=m.visualParts().find(p=>p.id==="engine");
 for(let i=0;i<12;i++)m.tickRemoval(.1);
 assert.equal(m.startRemoval("engine"),false); // crane must first be positioned above engine
 assert.ok(m.handling.moveHead(initial.x,initial.z));
 assert.ok(m.startRemoval("engine"));assert.equal(m.removalMotion.crane,true);
 assert.equal(m.startRemoval("engine"),false);assert.equal(m.fit("engine"),false);
 for(let i=0;i<12;i++)m.tickRemoval(.1);
 let p=m.visualParts().find(p=>p.id==="engine"),hook=m.visualParts().find(p=>p.id==="crane-hook");
 assert.ok(p.y>initial.y+.5);assert.equal(p.x,initial.x);assert.equal(hook.x,p.x);assert.equal(hook.z,p.z);
 for(let i=0;i<50;i++)m.tickRemoval(.1);
 assert.equal(m.removalMotion,null);p=m.visualParts().find(p=>p.id==="engine");assert.equal(p.y,rackPose(p).y);
 assert.equal(m.visualParts().filter(p=>p.id==="engine").length,1);
 assert.ok(new HangarBuggy(m.snapshot()).parts.engine.detached);
});
test("gesture owner chooses bolts, preserves camera on empty space and never commits cancelled swipes",()=>{
 const rect={left:0,top:0,width:400,height:300};
 const a={kind:"part",id:"engine",u:.5,v:.5,onScreen:true,radius:40,depth:1},b={kind:"bolt",id:"engine",slot:1,u:.51,v:.5,onScreen:true,depth:1};
 assert.equal(pickMaintenanceTarget([a,b],rect,204,150).slot,1);
 assert.equal(pickMaintenanceTarget([a,b],rect,20,20),null);
 const events={},target={getBoundingClientRect:()=>rect,addEventListener:(ev,fn)=>events[ev]=fn,setPointerCapture(){}};
 let commits=0,turns=0,taps=0;
 installShipViewGestures(target,{isActive:()=>true,isRoaming:()=>false,getInterior:()=>({turn(){turns++;}}),onMaintenanceStart:(x,y)=>pickMaintenanceTarget([a,b],rect,x,y)?{finish(dx){if(dx>=24)commits++;}}:null,onTap(){taps++;},ownerWindow:null});
 function fire(type,x,y){events[type]({type,clientX:x,clientY:y,button:0,pointerId:1,timeStamp:100,isPrimary:true,preventDefault(){},stopImmediatePropagation(){}});}
 fire("pointerdown",204,150);fire("pointermove",240,150);fire("pointercancel",240,150);assert.equal(commits,0);assert.equal(turns,0);
 fire("pointerdown",204,150);fire("pointermove",240,150);fire("pointerup",240,150);assert.equal(commits,1);assert.equal(taps,0);
 fire("pointerdown",20,20);fire("pointermove",50,20);fire("pointerup",50,20);assert.equal(turns,1);
});
test("a lower or higher landing surface joins the ramp without a discontinuity",()=>{
 for(const y of [-3.4,-.7]){
  const ground=()=>y;assert.equal(rampEndHeight(ground),y);
  assert.equal(deckHeight("lower",EXIT_RAMP.end,true,y),y);
  assert.ok(Math.abs(rampContactHeight(0,EXIT_RAMP.end+.001,ground)-y)<.001);
  let p={...drivePose("parking"),x:0,z:SHIP_STERN-3,yaw:Math.PI,engine:true};
  for(let i=0;i<500&&p.z<EXIT_RAMP.end+4;i++)p=stepDrive(p,{throttle:1},.025,{hatch:true,ground});
  assert.ok(p.z>=EXIT_RAMP.end+4);assert.equal(p.y,y);
  for(let i=0;i<600&&p.z>SHIP_STERN-2;i++)p=stepDrive(p,{throttle:1,reverse:true},.025,{hatch:true,ground});
  assert.ok(p.z<SHIP_STERN-1);assert.equal(p.y,0);
 }
 assert.equal(drivingSurface({...drivePose("parking"),x:0,z:EXIT_RAMP.end+5},{hatch:true,ground:()=>null}),null);
});
test("walking reaches the physical toe even when the last step crosses the endpoint",()=>{
 const i=new ShipInterior({deck:"lower",x:0,z:EXIT_RAMP.end-.2,yaw:Math.PI,hatchPassable:true});i.rampEndY=-3.4;i.walk(1,0,.16);
 assert.equal(i.z,EXIT_RAMP.end);assert.equal(i.floorY,-3.4);
});
