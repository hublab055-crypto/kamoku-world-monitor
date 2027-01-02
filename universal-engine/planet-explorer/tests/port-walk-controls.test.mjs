import test from "node:test";
import assert from "node:assert/strict";
import {PortWalkControls,lookPort,portFloorPoint} from "../port-walk-controls.mjs";
import {PORT_AVATAR_PROFILES,portAvatarProfile,portAvatarPose} from "../port-avatar-profiles.mjs";
import {CITY_NPCS,CITY_ENTRY_Z,cityResidents,beginCityChat} from "../station-city.mjs";
import {PORT_BERTHS,PORT_ACCESS_Z} from "../carrier-port.mjs";
import {STATION_ID} from "../space-station.mjs";
import {AVATAR_V10_MODELS} from "../avatar-v10.mjs";
import {avatarBaseModel,juvenileAvatar} from "../avatar-model-profiles.mjs";
const dock=(station=false)=>({portId:station?STATION_ID:"fleet-carrier",berthId:"D-01",occupied:[],visitor:{x:0,z:0,yaw:0,pitch:0,elapsed:0}});
const walk=(w,d,axes={},count=10)=>{for(let i=0;i<count;i++)w.update(d,.1,axes);};
test("shared keyboard/touch/XR analog axes produce the same local movement at both docking types",()=>{
 for(const station of [false,true]){
  const w=new PortWalkControls(),d=dock(station);
  walk(w,d,{forward:1});assert.ok(Math.abs(d.visitor.z+6)<1e-9);
  walk(w,d,{strafe:.5});assert.ok(Math.abs(d.visitor.x-3)<1e-9);
  walk(w,d,{turn:1},5);assert.ok(Math.abs(d.visitor.yaw-.95)<1e-9);
  const before={...d.visitor};walk(w,d,{forward:1,strafe:1});
  assert.ok(Math.abs(Math.hypot(before.x-d.visitor.x,before.z-d.visitor.z)-6)<1e-9);
 }
});
test("one-finger drag and camera stick update yaw and bounded pitch; invalid input ignored",()=>{
 const p=dock().visitor;assert.equal(lookPort(p,50,-50),true);assert.equal(p.yaw,.3);assert.equal(p.pitch,.3);
 lookPort(p,0,-1000);assert.equal(p.pitch,1.4);lookPort(p,0,1000);assert.equal(p.pitch,-1.4);
 assert.equal(lookPort(p,NaN,0),false);
});
test("floor ray matches local perspective and does not target the ceiling or horizon",()=>{
 const p=dock().visitor;assert.equal(portFloorPoint(p,.5,.5,1),null);
 const t=portFloorPoint(p,.5,1,1);assert.ok(Math.abs(t.x)<1e-9&&t.z<0);
 p.yaw=Math.PI/2;const q=portFloorPoint(p,.5,1,1);assert.ok(q.x>0&&Math.abs(q.z)<1e-9);
 assert.equal(portFloorPoint(p,1.1,1,1),null);
});
test("target movement reaches floor, manual controls cancel, pause and visitor replacement clear target",()=>{
 const d=dock(true),w=new PortWalkControls();w.bind(d.visitor);assert.ok(w.aim({x:4,z:-9}));walk(w,d,{},60);
 assert.ok(Math.hypot(d.visitor.x-4,d.visitor.z+9)<.12);assert.equal(w.target,null);
 w.aim({x:20,z:-10});w.update(d,.1,{forward:.5});assert.equal(w.target,null);
 w.aim({x:20,z:-10});const x=d.visitor.x;w.update(d,.1,{strafe:1},true);assert.equal(w.target,null);assert.equal(d.visitor.x,x);
 w.aim({x:2,z:2});d.visitor={...d.visitor};w.update(d,.1);assert.equal(w.target,null);
});
test("automatic walking respects pass gates, carrier boundary, city walls and stops when blocked",()=>{
 for(const station of [true,false]){
  const d=dock(station),w=new PortWalkControls();d.visitor.z=PORT_ACCESS_Z+1;
  w.bind(d.visitor);w.aim({x:0,z:PORT_ACCESS_Z-10});walk(w,d,{},60);
  assert.ok(d.visitor.z>=PORT_ACCESS_Z);assert.equal(w.target,null);
 }
 const d=dock(true),w=new PortWalkControls();Object.assign(d.visitor,{z:CITY_ENTRY_Z-25,x:-10,pass:{expires:1800}});
 w.bind(d.visitor);w.aim({x:-33,z:d.visitor.z});walk(w,d,{},100);
 assert.ok(d.visitor.x>-17);assert.equal(w.target,null);
});
test("all thirty-seven residents and six berth officers have deterministic valid V10 profiles",()=>{
 const models=new Set(Object.keys(AVATAR_V10_MODELS));
 const assets=new Set(["lyra","mina","sera","ren","noah","elio"]);
 assert.equal(models.size,40);
 assert.equal(Object.keys(PORT_AVATAR_PROFILES).length,CITY_NPCS.length);
 for(const id of [...CITY_NPCS.map(n=>n.id),...PORT_BERTHS.map(b=>"officer-"+b.id)]){
  const p=portAvatarProfile(id);assert.ok(models.has(p.model));assert.ok(assets.has(avatarBaseModel(p.model)));
  if(id.startsWith("officer-"))assert.equal(juvenileAvatar(p.model),false);
  assert.ok(["work","casual"].includes(p.outfit));
  assert.ok(Number.isFinite(p.body.height));assert.deepEqual(portAvatarProfile(id),p);
 }
 assert.equal(new Set(CITY_NPCS.map(n=>JSON.stringify(portAvatarProfile(n.id)))).size,37);
});
test("residents walk, turn smoothly and stop to face the nearby player during conversation",()=>{
 const n=cityResidents(70).find(n=>n.moving);
 const p={x:n.x+1,z:n.z,elapsed:70};assert.ok(portAvatarPose(p,n,undefined,.1).moving);
 assert.ok(beginCityChat(p,n.id));const actor=cityResidents(71,p.cityChat,p.cityPauses).find(x=>x.id===n.id);
 const pose=portAvatarPose(p,actor,undefined,.1);
 assert.ok(pose.talking&&!pose.moving);assert.ok(Math.abs(pose.yaw-Math.PI/2)<1e-8);
 const smooth=portAvatarPose(p,actor,0,.016);assert.ok(smooth.yaw>0&&smooth.yaw<pose.yaw);
 assert.ok(pose.lookAt);
});
