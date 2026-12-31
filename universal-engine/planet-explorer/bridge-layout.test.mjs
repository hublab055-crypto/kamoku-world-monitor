import {bridgePortraitFov} from "./bridge-layout.mjs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {ShipInterior,SHIP_CREW,PILOT_SEAT_Z,PILOT_ACCESS_Z} from "./ship-interior.mjs";
import {deckHeight} from "./ship-hangar-layout.mjs";
import {ShipJourney} from "./ship-journey.mjs";
import {BridgeDecisions} from "./bridge-decisions.mjs";
import {crewSeatYaw} from "./ship-seat-alignment.mjs";
import {shipCameraPose} from "./ship-view-controls.mjs";
test("captain sees reachable symmetric forward crew one step tier below",()=>{
 const s=new ShipInterior({x:0,z:PILOT_ACCESS_Z});assert.ok(s.sit().ok);
 const [l,r]=["navigator","companion"].map(id=>SHIP_CREW.find(c=>c.id===id));
 assert.ok(l.x<0&&r.x>0&&l.z<PILOT_SEAT_Z&&r.z===l.z);
 assert.ok(Math.abs(deckHeight("upper",PILOT_SEAT_Z)-deckHeight("upper",l.z)-.75)<1e-9);
 assert.ok(s.nearCrew().some(c=>c.id===l.id)&&s.nearCrew().some(c=>c.id===r.id));
 assert.ok(crewSeatYaw(l)===Math.PI&&crewSeatYaw(r)===Math.PI);
 const camera=shipCameraPose({interior:s});
 for(const c of [l,r])assert.ok(Math.abs(Math.atan2(c.x,camera.eye[2]-c.z))<Math.PI/3);
 assert.ok(s.stand().ok&&s.canOccupy(s.x,s.z,{ignoreCrew:true}));
});
test("legacy seated crew and captain migrate to new stations",()=>{
 const s=new ShipInterior({layoutVersion:5,seated:true,x:0,z:-11.25,crew:[{id:"navigator",x:-2.3,z:-10.8,seated:true},{id:"companion",x:2.3,z:-10.8,seated:true}]});
 assert.equal(s.z,PILOT_SEAT_Z);
 for(const id of ["navigator","companion"])assert.equal(s.crew.find(c=>c.id===id).z,SHIP_CREW.find(c=>c.id===id).z);
 assert.equal(ShipInterior.fromSnapshot(s.snapshot()).z,s.z);
});
test("normal decision persists after time, changing view and restoring",()=>{
 const v=new ShipJourney({originId:"terra",destinationId:"cinder",seated:true,status:"orbit"});
 v.interior.bridge.request("navigation");
 v.interior.bridge.advance(300,{voyage:v});
 v.interior.mode="interior";
 const restored=ShipJourney.fromSnapshot(v.snapshot());
 assert.ok(restored.interior.bridge.items.some(d=>d.id==="navigation"&&d.remaining===null));
 assert.ok(restored.interior.bridge.answer("navigation","manual",restored).ok);
 assert.equal(restored.autopilot,false);assert.equal(restored.interior.bridge.items.length,0);
});
test("timed alert is not reset by repeated detections, restores time and expires without escalation",()=>{
 const b=new BridgeDecisions(),v={interior:{duties:{fire:false}},autoFire:false};
 const combat={visible:new Set(["enemy"]),autoFire:false};
 b.advance(1,{voyage:v,combat});b.advance(5,{voyage:v,combat});
 const restored=new BridgeDecisions(b.snapshot());assert.equal(restored.items[0].remaining,9);
 restored.advance(9,{voyage:v,combat});assert.equal(restored.items.length,0);
 assert.equal(v.autoFire,false);assert.equal(combat.autoFire,false);
 restored.advance(1,{voyage:v,combat});assert.equal(restored.items.length,0);
 combat.visible.clear();restored.advance(1,{voyage:v,combat});combat.visible.add("enemy");restored.advance(1,{voyage:v,combat});
 assert.ok(restored.answer("tactical","engage",v,combat).ok);
 assert.equal(combat.autoFire,true);assert.equal(v.autoFire,true);
 assert.equal(restored.answer("tactical","hold",v,combat).ok,false);
});
test("portrait cockpit projection retains at least 96 degree horizontal field",()=>{
 const aspect=.5,vertical=bridgePortraitFov(108,aspect);
 assert.ok(2*Math.atan(Math.tan(vertical*Math.PI/360)*aspect)*180/Math.PI>=95.99);
 assert.equal(bridgePortraitFov(108,1.5),108);
});

test("scripted monitor introduction does not insert a competing navigation decision",()=>{
 const b=new BridgeDecisions(),v={seated:true,status:"orbit",monitorIntro:true};
 b.advance(1,{voyage:v});assert.equal(b.items.length,0);
 v.monitorIntro=false;b.advance(1,{voyage:v});assert.equal(b.items[0].id,"navigation");
});

test("five stations are seated, in camera range, and reachable by captain",()=>{
 const s=new ShipInterior({seated:true,layoutVersion:5});
 const crew=s.crew.filter(c=>c.bridgeRole);
 assert.deepEqual(crew.map(c=>c.title).sort(),["副官","操舵士","機関士","火器管制官","通信士"].sort());
 const eye=shipCameraPose({interior:s}).eye;
 for(const c of crew){
  assert.ok(c.seated&&s.canTalkToCrew(c));
  assert.ok(Math.abs(Math.atan2(c.x,eye[2]-c.z))<55*Math.PI/180);
  assert.ok(Math.abs(deckHeight("upper",s.z)-deckHeight("upper",c.z)-.75)<1e-9);
  assert.ok(s.talk(c.id,{fuel:50}).ok);
 }
 assert.equal(s.bridge.speeches().length,5);
 assert.ok(s.crew.some(c=>c.id==="engineer"&&c.deck==="lower"));
 const restored=ShipInterior.fromSnapshot(s.snapshot());
 assert.equal(restored.crew.filter(c=>c.bridgeRole&&c.seated).length,5);
});
test("independent head callouts, timers and unresolved decisions",()=>{
 const b=new BridgeDecisions();
 b.request("navigation");b.request("tactical");
 b.report("helmsman","操舵報告",2);b.report("communications","通信報告",6);
 assert.equal(b.speeches().length,4);
 b.advance(3);
 assert.deepEqual(b.speeches().map(p=>p.speakerId).sort(),["companion","communications","navigator"].sort());
 b.advance(4);
 assert.equal(b.speeches().length,2);assert.equal(b.items.length,2);
});
test("coincident avatar callouts separate while retaining original head anchors",async()=>{
 const {placeCrewBubbles}=await import("./bridge-layout.mjs");
 const points=Array.from({length:5},(_,i)=>({id:String(i),x:190,y:280,w:120,h:60}));
 const placed=placeCrewBubbles(points,380,600);
 for(const p of placed){
  assert.equal(p.x,190);assert.equal(p.y,280);
  assert.ok(p.left>=0&&p.top>=0&&p.left+p.w<=380&&p.top+p.h<=600);
  for(const q of placed.filter(q=>q.id!==p.id))assert.ok(p.left+p.w<=q.left||q.left+q.w<=p.left||p.top+p.h<=q.top||q.top+q.h<=p.top);
 }
});
test("five forward consoles and two extra 15 cm risers",async()=>{
 const {BRIDGE_STEPS,BRIDGE_STAFF,bridgeTouch}=await import("./bridge-layout.mjs");
 assert.equal(BRIDGE_STEPS.length,5);
 for(const [i,s] of BRIDGE_STEPS.entries())assert.ok(Math.abs(s.y+.15*(5-i))<1e-6);
 assert.equal(BRIDGE_STAFF.find(c=>c.id==="helmsman").x,0);
 for(const c of BRIDGE_STAFF)assert.equal(c.yaw,Math.PI);
 for(let t=0;t<10;t+=.05)for(const side of [-1,1]){
  const [x,y,z]=bridgeTouch(t,side);
  assert.ok(Math.abs(x)<.46&&y>1&&y<1.4&&z<.55);
 }
});
