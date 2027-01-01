import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {parseFrontierRig} from "../frontier-animated.mjs";
import {refineAvatarHands} from "../avatar-hand-detail.mjs";
import {installWatch,watchGeometry} from "../watch-case.mjs";

test("watch mesh fits 16-bit VR buffers and maps the entire crystal",()=>{
 const {body,dial}=watchGeometry(39);
 for(const b of [body,dial]){
  assert.ok(b.positions.every(Number.isFinite)&&b.normals.every(Number.isFinite));
  assert.ok(b.indices.length && b.indices.every(i=>i<65536 && i<b.positions.length/3));
 }
 assert.ok(dial.uv.every(x=>x>=0&&x<=1));
});
test("Lyra retains accessories and binds each watch to the forearm once",()=>{
 const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/lyra.glb.gz",import.meta.url))));
 refineAvatarHands(rig);
 const belt=rig.primitives.find(p=>p.name.startsWith("Belt, pouches"));
 const original=belt.indices;
 const skin=rig.skins[belt.skin];
 installWatch(rig);
 installWatch(rig);
 assert.ok(belt.indices.length>0&&belt.indices.length<original.length);
 const hand=skin.joints.indexOf(rig.jointsByName.get("Hand_L"));
 const other=i=>belt.arrays.joints[4*i]!==hand;
 assert.deepEqual(belt.indices.filter(other),original.filter(other));
 for(const side of ["L","R"]){
  const parts=rig.primitives.filter(p=>p.watchSide===side);
  assert.deepEqual(parts.map(p=>p.watchType),["body","dial"]);
  const fore=skin.joints.indexOf(rig.jointsByName.get("LowerArm_"+side));
  for(const {arrays:a} of parts){
   assert.ok(a.positions.every(Number.isFinite));
   assert.ok(a.joints.every((j,i)=>i%4||j===fore&&a.weights[i]===1));
  }
 }
});

test("macro watch geometry keeps the dial below the bezel and closes the underside",()=>{
 const {body,dial}=watchGeometry(40);
 const samples=b=>b.positions.filter((_,i)=>i%3===2);
 assert.ok(samples(dial).every(z=>Math.abs(z-46.65)<1e-5));
 assert.ok(Math.max(...samples(body))>48);
 assert.ok(Math.min(...samples(body))<-44);
 assert.ok(body.normals.some((z,i)=>i%3===2&&z<-.99&&body.positions[i]>36&&body.positions[i]<39));
 for(const b of [body,dial]){
  assert.equal(b.colors.length,b.positions.length);
  assert.equal(b.uv.length*3,b.positions.length*2);
  assert.ok(b.normals.every(Number.isFinite));
 }
});
