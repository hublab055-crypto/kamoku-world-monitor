import test from 'node:test';
import assert from 'node:assert/strict';
import {shipTurretGeometry,TURRET_TRUNNION_Y} from '../planet-explorer/ship-turret-geometry.mjs';
import {CIWS_MOUNT,TURRET_MOUNT_Y,TURRET_BASE_RADIUS_Y,normalizeTurrets} from '../planet-explorer/ship-turrets.mjs';
import {SHIP_ROOF_Y} from '../planet-explorer/ship-hangar-layout.mjs';
const range=(g,axis)=>{const values=g.positions.filter((_,i)=>i%3===axis);return [Math.min(...values),Math.max(...values)];};
test('each roof turret has separate fixed base, yaw housing, pitch emitter and status mesh',()=>{
 for(const k of ['pulse','missile','ciws']){
  const parts=shipTurretGeometry(k);
  assert.deepEqual(Object.keys(parts),['base','housing','cradle','emitter','indicator']);
  for(const [key,g] of Object.entries(parts)){
   if(key==='cradle'&&k==='missile'){assert.equal(g.indices.length,0);continue;}
   assert.ok(g.positions.length>0&&g.positions.every(Number.isFinite));
   assert.equal(g.positions.length,g.normals.length);assert.equal(g.positions.length,g.colors.length);
   assert.ok(g.normals.every(Number.isFinite)&&g.colors.every(Number.isFinite));
   assert.ok(g.indices.length%3===0&&g.indices.every(i=>Number.isInteger(i)&&i>=0&&i<g.positions.length/3&&i<65536));
  }
  assert.equal(range(parts.base,1)[0],-TURRET_BASE_RADIUS_Y);
  assert.equal(range(parts.base,1)[0]+TURRET_MOUNT_Y,SHIP_ROOF_Y);
  assert.ok(range(parts.housing,1)[1]>range(parts.base,1)[1]);
  assert.ok(range(parts.emitter,2)[0]<-1);
  assert.ok(range(parts.emitter,1)[0]+TURRET_TRUNNION_Y>0);
 }
 assert.notDeepEqual(shipTurretGeometry('pulse').emitter.positions,shipTurretGeometry('missile').emitter.positions);
 assert.equal(CIWS_MOUNT.y,normalizeTurrets()[0].y);
});

test('gun emitters and pitch collars use circular angular samples; missile pod has no sliding collar',()=>{
 for(const kind of ['pulse','ciws']){
  const {emitter,cradle}=shipTurretGeometry(kind);
  const points=(g,z)=>g.positions.reduce((a,v,i)=>{if(i%3===0&&Math.abs(g.positions[i+2]-z)<1e-8)a.add(g.positions[i].toFixed(5)+','+g.positions[i+1].toFixed(5));return a;},new Set());
  assert.ok(points(emitter,-2.67).size>=24);
  assert.ok(points(cradle,-.83).size>=24);
 }
 assert.equal(shipTurretGeometry('missile').cradle.positions.length,0);
});
