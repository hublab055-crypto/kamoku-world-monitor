import test from 'node:test';
import assert from 'node:assert/strict';
import {SpaceCombat,shipPointToEncounter} from './space-combat.mjs';
import {ShipJourney} from './ship-journey.mjs';
import {clearSegment} from './hull-clearance.mjs';
import {deckFlight,recoverFlight,securitySeal} from './landing-m01.mjs';
import {SECURITY_HANGAR_PADS,ROOF_DECK_Y} from './ship-deck-operations.mjs';
import {spacecraftGroundGeometry,spacecraftCockpitCrewWindowGeometry,bridgeSurround} from './spacecraft-ground-geometry.mjs';

test('manta silhouette, original cargo span and wraparound canopy',()=>{
 const span=g=>2*Math.max(...g.positions.filter((_,i)=>i%3===0));
 const cargo=spacecraftGroundGeometry(false,false,-2,true),ship=spacecraftGroundGeometry(false,false);
 assert.ok(span(cargo)<52&&span(ship)>122);
 const glass=spacecraftCockpitCrewWindowGeometry(),frame=spacecraftCockpitCrewWindowGeometry({frame:true});
 for(const g of [cargo,ship,glass,frame,bridgeSurround()]){
  assert.ok(g.positions.every(Number.isFinite)&&g.indices.length<65536);
 }
 const y=glass.positions.filter((_,i)=>i%3===1);
 assert.ok(Math.max(...y)>11.8&&Math.min(...y)<7.7);
 assert.ok(frame.positions.some((x,i)=>i%3===0&&Math.abs(x-4.2)<.1));
});
test('both security sorties return exactly to their respective roof pad',()=>{
 for(const [i,p] of SECURITY_HANGAR_PADS.entries()){
  const start=deckFlight(i,0);
  assert.deepEqual(start,[p.x,ROOF_DECK_Y+2.09,p.z]);
  assert.equal(deckFlight(i,1.5)[0],p.x);
  assert.deepEqual(recoverFlight(i,[80,12,60],2.5),deckFlight(i,3.5));
  assert.deepEqual(recoverFlight(i,[80,12,60],6),start);
 }
});
test('wing and hatch intersections block fire but overhead paths remain clear',()=>{
 assert.equal(clearSegment([3,13,0],[88,-1,25]),false);
 assert.equal(clearSegment([3,13,0],[16,13,33]),false);
 assert.equal(clearSegment([3,13,0],[88,40,25]),true);
});
function setup(weapon,points){
 const c=new SpaceCombat(),v={active:true,status:'cruise',seated:true,attitudeYawDeg:17,pitchDeg:31};
 c.voyage=v;c.setWeapon(weapon);
 for(const [i,p] of points.entries()){
  const t=c.targets[i];t.position=shipPointToEncounter(p,v);t.velocity=[0,0,0];t.distance=Math.hypot(...p);
  c.locked.push(t.id);
 }
 for(let i=0;i<20;i++)c.updateTurrets(.1,v);
 return c;
}
test('ventral guns cover a target directly below without additional ammunition pools',()=>{
 for(const weapon of ['rapid','pulse']){
  const c=setup(weapon,[[0,-230,0]]);
  assert.ok(c.fire().ok);assert.ok(c.projectiles[0].muzzle[1]<0);
 }
});
test('missile salvo tests each lock separately and preserves blocked rounds',()=>{
 const c=setup('missile',[[0,50,-230],[0,-250,0]]);
 assert.equal(c.fire().hits.length,1);assert.equal(c.missiles,11);
 const blocked=setup('missile',[[0,-200,0]]);
 assert.equal(blocked.fire().ok,false);assert.equal(blocked.missiles,12);assert.equal(blocked.cooldown,0);
});
test('manual fire into deck leaves loaded chamber intact',()=>{
 const v=new ShipJourney({originId:'terra',status:'origin-orbit',interior:{deck:'roof',x:-4.1,z:-3,suitOn:true}});
 v.seated=false;v.interior.seated=false;
 const c=new SpaceCombat(),t=c.deckOps.turrets.port;
 c.deckOps.manual('port','mode','manual');c.deckOps.manual('port','load');t.pitch=-1;
 assert.match(c.manualDeckShot('port',v).message,/射線/);
 assert.equal(t.chamber,'loaded');assert.equal(c.turretFlights.shots.length,0);
});

test('roof leaves clear the launch path and stay open until touchdown',()=>{
 assert.equal(securitySeal(10,8),1);
 assert.equal(securitySeal(10,10),0);
 assert.equal(securitySeal(10,42,6),0);
 assert.equal(securitySeal(10,42,7.5),1);
});
