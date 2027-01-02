import {test} from "node:test";
import assert from "node:assert/strict";
import {FaunaWorld,FAUNA_CATALOG} from "../fauna.mjs";
import {faunaGeometry} from "../fauna-geometry.mjs";
import {geoOffset} from "../geo.mjs";
import {Planet} from "../../planet/planet-core.mjs";

function site({id="terra",category="forest",water=false,storm=0,sun=1}={}){
 const planet=new Planet({id,seed:77});
 planet.illumination=()=>sun;
 const terrain={planet,sample:(latitude,longitude)=>({latitude,longitude,category,elevationM:300,water})};
 const weather={sample:()=>({precipitationIntensity:storm})};
 const actor={x:1000,z:400,origin:{lat:0,lon:0},altitudeM:2.5,
  locationAt(x,z){return geoOffset(this.origin.lat,this.origin.lon,x,z);}};
 const w=new FaunaWorld();
 const advance=(n=1,vehicle=null,passable=()=>true)=>{
  for(let i=0;i<n;i++)w.advance(.1,actor,passable,vehicle,{planet,terrain,weather});
 };
 return {w,actor,advance,weather};
}
test("herds follow relief, climate and living planets, never sea or airless rock",()=>{
 for(const [category,id,kind] of [
  ["forest","terra","stag"],["mountain","terra","ibex"],["desert","terra","oryx"],
  ["forest","aster-vale","lumen"],["forest","lyra-haven","lumen"]
 ]){
  const {w,advance}=site({category,id});advance();
  assert.ok(w.herds.members.length>=2&&w.herds.members.length<=9);
  assert.ok(w.herds.members.every(a=>a.kind===kind&&a.habitat&&FAUNA_CATALOG[a.kind]));
  if(id!=="terra")assert.ok(w.animals.every(a=>a.ambient));
 }
 for(const id of ["cinder","selene","nix"]){
  const {w,advance}=site({id});advance();assert.deepEqual(w.animals,[]);
  assert.equal(w.snapshot().animals.length,13);
 }
 const sea=site({water:true});sea.advance();assert.equal(sea.w.herds.groups.length,0);
 const wall=site();wall.advance(1,null,()=>false);assert.equal(wall.w.herds.groups.length,0);
});
test("deterministic cells stay stable across short moves and leave the persistent save untouched",()=>{
 const {w,advance,actor}=site(),other=site();advance();other.advance();
 assert.deepEqual(w.herds.members,other.w.herds.members);
 const a=w.herds.members[0],oldID=a.id;
 assert.ok(w.select(oldID));
 actor.x+=26;advance();assert.equal(w.selected,a);
 assert.equal(w.tame(a.id,a).ok,false);
 actor.z+=2000;advance();assert.equal(w.selected,null);assert.equal(w.get(oldID),null);
 assert.equal(w.snapshot().animals.length,13);
 assert.equal(new Set(w.animals.map(a=>a.id)).size,w.animals.length);
 actor.altitudeM=500;advance();assert.equal(w.herds.members.length,0);
 actor.z-=2000;actor.x-=26;actor.altitudeM=3;advance();assert.ok(w.get(oldID));
});
test("animals graze out of phase, regroup during heavy precipitation and rest after dark",()=>{
 const {w,advance,weather}=site();advance(24);
 assert.ok(w.herds.members.some(a=>a.grazing)&&w.herds.members.some(a=>a.moving));
 weather.sample=()=>({precipitationIntensity:.8});advance(180);
 for(const g of w.herds.groups){
  assert.ok(g.members.every(a=>!a.grazing&&Math.hypot(a.x-g.x,a.z-g.z)<4.2));
  assert.ok(g.members.some(a=>a.activity.includes("身を寄せ")));
 }
 const night=site({sun:0});night.advance(70);
 assert.ok(night.w.herds.members.every(a=>!a.grazing&&a.activity.includes("休息")));
});
test("an approaching buggy startles the whole herd without bypassing collision",()=>{
 const {w,advance}=site();advance();
 const group=w.herds.groups[0],target=group.members[0],vehicle={x:target.x-2,z:target.z,speed:17};
 const dist=a=>Math.hypot(a.x-vehicle.x,a.z-vehicle.z);
 const before=group.members.map(dist);
 advance(4,vehicle,()=>false);
 assert.ok(group.members.every(a=>a.fleeing&&!a.grazing&&!a.moving));
 assert.deepEqual(group.members.map(dist),before);
 advance(3,vehicle);
 assert.ok(group.members.every((a,i)=>a.fleeing&&a.moving&&dist(a)>before[i]));
 advance(40);
 assert.ok(group.members.every(a=>!a.fleeing));
});
test("herd meshes have valid compact indices and animated grazing and flight poses",()=>{
 for(const kind of ["stag","ibex","oryx","lumen"]){
  const standing=faunaGeometry(kind);
  for(const pose of [{grazing:true},{gait:"gallop",moving:true,phase:1.2}]){
   const m=faunaGeometry(kind,{},pose);
   assert.ok(m.positions.length<3*4096&&m.positions.length>300);
   assert.equal(m.normals.length,m.positions.length);assert.equal(m.colors.length,m.positions.length);
   assert.ok([...m.positions,...m.normals,...m.colors].every(Number.isFinite));
   assert.ok(m.indices.every(i=>i>=0&&i<m.positions.length/3));
   assert.notDeepEqual(m.positions,standing.positions);
  }
 }
});
