import test from 'node:test';
import assert from 'node:assert/strict';
import {SurfaceEncounter,SecurityArmory,PROVISIONAL_WAVES,WAVE_BREAK_SECONDS} from '../surface-security.mjs';
import {SurfaceStarship} from '../surface-starship.mjs';
import {GroundDefenseRadar} from '../ground-defense-radar.mjs';
import {playerPortableTargets} from '../player-portable.mjs';

const tick=(e,seconds,opts)=>{const events=[];for(let i=0;i<Math.round(seconds*10);i++){const event=e.advance(.1,opts);if(event)events.push(event.kind);}return events;};
const clear=e=>{for(const u of e.living)assert.equal(e.damage(u,u.hp),true);return e.advance(.1);};

test('provisional exercise progresses through three waves only after all enemies are defeated',()=>{
 const e=new SurfaceEncounter(),ids=new Set();
 assert.equal(e.startWaves(),true);
 for(let i=0;i<PROVISIONAL_WAVES.length;i++){
  assert.equal(e.waveInfo.number,i+1);
  assert.equal(e.waveInfo.phase,'active');
  assert.deepEqual(e.living.map(u=>u.kind),PROVISIONAL_WAVES[i]);
  for(const u of e.living){assert.equal(u.faction,'hostile');assert.ok(!ids.has(u.id));ids.add(u.id);}
  assert.equal(e.start(),false);assert.equal(e.startWaves(),false);
  const last=e.living.at(-1);
  for(const u of e.living.slice(0,-1))assert.ok(e.damage(u,u.hp));
  assert.deepEqual(tick(e,10),[]);assert.equal(e.waveInfo.remaining,1);
  assert.ok(e.damage(last,last.hp));assert.equal(e.advance(.1).kind,i===2?'wave-complete':'wave-clear');
  if(i<2){
   assert.equal(e.waveInfo.phase,'intermission');
   assert.equal(e.waveInfo.seconds,WAVE_BREAK_SECONDS);assert.equal(e.living.length,0);
   assert.equal(e.start(),false);assert.equal(e.startWaves(),false);
   assert.deepEqual(tick(e,16,{enabled:false}),[]);assert.equal(e.waveInfo.seconds,WAVE_BREAK_SECONDS);
   assert.deepEqual(tick(e,7.9),[]);assert.equal(e.waveInfo.seconds,1);
   assert.equal(e.advance(.1).kind,'wave-start');
  }
 }
 assert.equal(ids.size,13);assert.equal(e.waveInfo.phase,'complete');assert.equal(e.waveRunning,false);
 assert.equal(e.waveInfo.cleared,3);assert.equal(e.status,'仮WAVE 全クリア');
 assert.deepEqual(tick(e,70),[]);assert.equal(e.living.length,0);assert.equal(e.startWaves(),true);
 assert.equal(e.waveInfo.number,1);assert.ok(e.living.every(u=>!ids.has(u.id)));
});

test('wave save restores contact HP and intermission time; re-landing resets only encounter',()=>{
 const ship=new SurfaceStarship();ship.place('terra',1,2);const e=ship.surfaceEncounter;
 e.startWaves();tick(e,2);e.damage(e.living[0],8);
 ship.securityArmory.playerEquip('smg',{atRack:true});
 let restored=SurfaceStarship.fromSnapshot(ship.snapshot());
 assert.deepEqual(restored.surfaceEncounter.snapshot(),e.snapshot());
 assert.equal(restored.surfaceEncounter.living[0].hp,28);
 clear(restored.surfaceEncounter);tick(restored.surfaceEncounter,3.2);
 const save=restored.snapshot();restored=SurfaceStarship.fromSnapshot(save);
 assert.equal(restored.surfaceEncounter.waveInfo.seconds,5);
 assert.deepEqual(tick(restored.surfaceEncounter,4.7),[]);
 assert.equal(restored.surfaceEncounter.advance(.1).kind,'wave-start');
 assert.equal(restored.surfaceEncounter.waveInfo.number,2);
 restored.place('terra',3,4);
 assert.equal(restored.surfaceEncounter.waveInfo,null);assert.equal(restored.surfaceEncounter.started,false);
 assert.deepEqual(restored.securityArmory.snapshot(),save.securityArmory);
});

test('cancel only stops exercises, cannot skip a normal encounter or spawn more enemies automatically',()=>{
 const e=new SurfaceEncounter();e.start();
 assert.equal(e.startWaves(),false);assert.equal(e.stopWaves(),false);assert.equal(e.living.length,6);
 assert.ok(e.living.every(u=>u.faction==='unknown'));
 e.reset();assert.ok(e.startWaves());const stale=e.living[0];
 assert.ok(e.stopWaves());assert.equal(e.damage(stale,99),false);assert.equal(e.waveInfo.phase,'aborted');
 assert.deepEqual(tick(e,70),[]);assert.equal(e.living.length,0);
 assert.ok(e.startWaves());clear(e);assert.ok(e.stopWaves());
 assert.equal(new SurfaceEncounter(e.snapshot()).waveInfo.phase,'aborted');
 assert.deepEqual(tick(e,70),[]);assert.equal(e.living.length,0);
 assert.ok(e.start());assert.equal(e.waveInfo,null);assert.equal(e.living.length,6);
});

test('wave targets work with existing radar, player and NPC shared stock without reset or rewards',()=>{
 const e=new SurfaceEncounter(),a=new SecurityArmory({portable:true}),r=new GroundDefenseRadar();
 e.startWaves();let contacts=[];
 for(let i=0;i<100;i++)contacts.push(...r.advance(.1,e.living.map(u=>({...u,relative:[u.x,0,u.z]}))));
 assert.equal(new Set(contacts.filter(c=>c.faction==='hostile').map(c=>c.id)).size,3);
 assert.ok(a.checkout('security'));assert.ok(a.playerEquip('smg',{atRack:true}).ok);assert.ok(a.playerReady(true,{combat:true}));
 const t=playerPortableTargets(e.living,{x:0,z:0},'smg')[0];assert.equal(t.compatible,true);
 assert.ok(a.playerFire(t,{combat:true,damage:(u,p)=>e.damage(u,p)}).ok);
 a.advance(.1,[{id:'security',ready:true}],e.living,{enabled:true,damage:(u,p)=>e.damage(u,p)});
 assert.equal(a.player.ammo,11);assert.equal(a.members.security.ammo,11);
 const inventory=a.snapshot();clear(e);tick(e,8);assert.equal(e.waveInfo.number,2);
 assert.deepEqual(a.snapshot(),inventory);e.stopWaves();assert.deepEqual(a.snapshot(),inventory);
});
