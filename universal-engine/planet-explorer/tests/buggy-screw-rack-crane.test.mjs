import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy,BUGGY_PARTS,buggyMaintenanceState} from "../hangar-buggy.mjs";
import {BOLT_CLEARANCE,BOLT_TURNS,FASTENER_TYPES,fastenerMeshes,rackPose,partsRackVisuals,craneDragPoint,snapCraneTarget,pickMaintenanceTarget} from "../buggy-maintenance-gestures.mjs";
import {fastenerGeometry,FASTENER_SHAPES} from "../buggy-fastener-geometry.mjs";
import {BUGGY_PARTS_RACK as R} from "../ship-hangar-layout.mjs";
import {HangarHandling,CRANE_TRAVEL} from "../hangar-handling.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {drivePose,stepDrive,driverSteeringInput,drivingSurface} from "../buggy-drive.mjs";
import {joystickMovement} from "../stick-input.mjs";
import {lookAt,perspective,multiply4,projectScreen} from "../render.mjs";
import {installShipViewGestures} from "../ship-view-gestures.mjs";
const tick=(m,n=12)=>{for(let i=0;i<n;i++)m.tickRemoval(.1);};
const near=(a,b,t=1e-7)=>Math.abs(a-b)<t;
const get=(m,id)=>m.visualParts().find(p=>p.id===id);
const point=p=>[p.x,p.y,p.z];
const delta=(a,b)=>point(a).map((v,i)=>v-point(b)[i]);
const norm=a=>Math.hypot(...a);
test("four drive styles have different actual solid head / recess geometry and persistent screw identities",()=>{
 assert.deepEqual(FASTENER_SHAPES,Object.keys(FASTENER_TYPES));
 const geometries=FASTENER_SHAPES.map(fastenerGeometry);
 assert.equal(new Set(geometries.map(g=>JSON.stringify(g.positions))).size,4);
 for(const [i,g] of geometries.entries()){
  assert.ok(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite));
  assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
  assert.ok(g.indices.every(j=>j<g.positions.length/3));
  // Recesses contain a lower, dark floor and their top has a real hole.
  const type=FASTENER_SHAPES[i],h=type==="hex-socket"?.5:.34;
  const topCenter=g.positions.some((n,j)=>j%3===0&&near(n,0)&&near(g.positions[j+1],h)&&near(g.positions[j+2],0));
  assert.equal(topCenter,type==="hex-head");
 }
 const m=new HangarBuggy();m.moveTo("service");
 const bolts=m.visualParts().filter(p=>p.fastenerType);
 assert.deepEqual(new Set(bolts.map(p=>p.fastenerType)),new Set(FASTENER_SHAPES));
 assert.equal(m.setFastenerType("seat",0,"slotted"),false);
 assert.ok(m.bolt("seat",-1,0));tick(m);
 assert.ok(m.setFastenerType("seat",0,"slotted"));
 const restored=new HangarBuggy(m.snapshot());
 assert.equal(get(restored,"seat:bolt:0").fastenerType,"slotted");
 assert.equal(get(restored,"seat:bolt:0").installed,false);
});
test("unscrewing moves and spins along the head axis before hovering motionless",()=>{
 const m=new HangarBuggy();m.moveTo("service");
 for(const [part,index] of [["wheel00",1],["wheel10",1],["seat",0]]){
  const id=part+":bolt:"+index,before=get(m,id);
  assert.ok(m.bolt(part,-1,index));
  tick(m,3);const mid=get(m,id),d=delta(mid,before);
  assert.ok(mid.spin>0&&mid.spin<BOLT_TURNS*2*Math.PI);
  assert.ok(norm(d)>0&&norm(d)<BOLT_CLEARANCE);
  const along=d.reduce((s,v,i)=>s+v*before.normal[i],0);
  assert.ok(near(along,norm(d)));
  tick(m,12);const after=get(m,id);assert.ok(near(norm(delta(after,before)),BOLT_CLEARANCE));
  assert.ok(near(after.spin,BOLT_TURNS*2*Math.PI));
  tick(m,20);assert.deepEqual(get(m,id),after);
  assert.deepEqual(get(new HangarBuggy(m.snapshot()),id),after);
 }
});
test("last screw must stop before the part can be transferred; all fasteners follow the rack trajectory",()=>{
 const m=new HangarBuggy();m.moveTo("service");
 const id="wheel00";for(let i=0;i<4;i++)assert.ok(m.bolt(id,-1,i));
 assert.equal(m.startRemoval(id),false);assert.equal(buggyMaintenanceState(m,id,true).detach,false);
 tick(m);assert.ok(m.startRemoval(id));
 const expected=m.parts[id].fasteners;
 for(let frame=0;frame<15;frame++){
  m.tickRemoval(.1);
  const parent=get(m,id),screws=m.visualParts().filter(p=>p.partId===id);
  assert.equal(screws.length,4);
  const attachedToParent=fastenerMeshes(parent,expected,0,m.parts[id].fastenerTypes);
  for(let i=0;i<4;i++){assert.deepEqual(point(screws[i]),point(attachedToParent[i]));assert.equal(screws[i].installed,false);}
 }
 const p=get(m,id);assert.deepEqual({x:p.x,y:p.y,z:p.z,yaw:p.yaw},rackPose(p));
 assert.ok(p.y>R.levels[0]);assert.ok(Math.abs(p.z-R.z)<R.depth/2);
 const restored=new HangarBuggy(m.snapshot());
 assert.deepEqual(point(get(restored,id)),point(p));assert.equal(restored.visualParts().filter(q=>q.partId===id).length,4);
 assert.ok(restored.fit(id));assert.ok(restored.bolt(id,1,0));tick(restored);
 assert.equal(get(restored,id+":bolt:0").spin,0);assert.ok(get(restored,id+":bolt:0").installed);
});
test("full size service rack has one storage position per logical removable part and blocks walking/vehicle passage",()=>{
 const parts=BUGGY_PARTS.filter(p=>p.boltCount),slots=parts.map(rackPose);
 assert.equal(new Set(slots.map(q=>[q.x,q.y,q.z].join(","))).size,parts.length);
 assert.ok(slots.every(q=>Math.abs(q.x-R.x)<R.width/2&&Math.abs(q.z-R.z)<R.depth/2));
 assert.ok(partsRackVisuals().length>=8);
 const player=new ShipInterior({deck:"lower",x:-3.8,z:-1.0});
 assert.equal(player.canOccupy(R.x,R.z),false);
 assert.equal(drivingSurface({...drivePose("parking"),x:R.x,z:R.z,yaw:0},{hatch:false}),null);
});
test("crane projection drag aims over chosen load and respects rail limits without moving it before release",()=>{
 const rect={left:10,top:20,width:800,height:600};
 const vp=multiply4(perspective(100*Math.PI/180,rect.width/rect.height,.1,100),lookAt([-3,1.6,2],[-3,2.2,-2]));
 const project=p=>projectScreen(vp,p);
 const h=new HangarHandling(),a={x:-3.8,y:2.53,z:-.8},b={x:-4.5,y:2.53,z:-2.1};
 const p=project(point(a)),q=project(point(b));assert.ok(p&&q&&p.onScreen&&q.onScreen);
 const result=craneDragPoint(project,a,(q.u-p.u)*rect.width,(q.v-p.v)*rect.height,rect);
 assert.ok(near(result.x,b.x,.02)&&near(result.z,b.z,.02));
 const selected=snapCraneTarget(project,[{...b,id:"engine",y:.65,headY:2.53}],rect,rect.left+q.u*rect.width,rect.top+q.v*rect.height);
 assert.equal(selected.id,"engine");
 assert.equal(h.aligned(b.x,b.z),false);
 h.preview=result;assert.equal(h.aligned(b.x,b.z),false);h.preview=null;
 assert.ok(h.moveHead(result.x,result.z));assert.ok(h.aligned(b.x,b.z));
 const restored=new HangarHandling(h.snapshot());assert.ok(restored.aligned(b.x,b.z));
 assert.ok(h.moveHead(-100,100));assert.equal(h.x,CRANE_TRAVEL.minX);assert.equal(h.z,CRANE_TRAVEL.maxZ);
 assert.equal(pickMaintenanceTarget([{...q,onScreen:true,kind:"crane",id:"crane-head",radius:25}],rect,rect.left+q.u*rect.width,rect.top+q.v*rect.height)?.id,"crane-head");
});
test("driver stick right always moves to the driver's screen right, including on the planet",()=>{
 assert.equal(joystickMovement({x:1,y:0}).strafe,-1); // intentionally mirrored walking input stays unchanged
 assert.equal(driverSteeringInput(1),1);assert.equal(driverSteeringInput(-1),-1);
 assert.equal(driverSteeringInput(0,true,false),1);
 assert.equal(driverSteeringInput(0,false,true),-1);
 assert.equal(driverSteeringInput(.08),0);
 const world={surface:true,ground:()=>0};
 for(const yaw of [0,Math.PI,.83]){
  const p={...drivePose("parking"),x:0,z:0,y:0,yaw,speed:4,engine:true},forward=[Math.sin(yaw),0,-Math.cos(yaw)];
  const vp=multiply4(perspective(Math.PI/2,1,.01,100),lookAt([0,1,0],[forward[0],1,forward[2]]));
  for(const input of [-1,1]){
   const q=stepDrive(p,{steer:driverSteeringInput(input),throttle:1},.05,world),screen=projectScreen(vp,[q.x,1,q.z]);
   assert.ok((screen.u-.5)*input>0);
  }
 }
});
test("maintenance gesture previews a crane drag live and cancels without committing",()=>{
 const events={},target={getBoundingClientRect:()=>({width:400,height:300,left:0,top:0}),addEventListener:(e,fn)=>events[e]=fn,setPointerCapture(){}};
 let preview=0,cancelled=0,commit=0,turn=0;
 installShipViewGestures(target,{isActive:()=>true,isRoaming:()=>false,getInterior:()=>({turn(){turn++}}),onMaintenanceStart:()=>({move(dx,dy){preview=dx},cancel(){cancelled++;preview=0},finish(){commit++}}),onTap(){},ownerWindow:null});
 function fire(type,x){events[type]({type,clientX:x,clientY:70,button:0,pointerId:1,timeStamp:100,isPrimary:true,preventDefault(){},stopImmediatePropagation(){}});}
 fire("pointerdown",100);fire("pointermove",140);assert.equal(preview,40);fire("pointercancel",140);
 assert.equal(commit,0);assert.equal(cancelled,1);assert.equal(preview,0);assert.equal(turn,0);
 fire("pointerdown",100);fire("pointermove",130);fire("pointerup",130);assert.equal(commit,1);
});
