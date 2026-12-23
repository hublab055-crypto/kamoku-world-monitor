import test from 'node:test';
import assert from 'node:assert/strict';
import {SurfaceEncounter,SecurityArmory,PORTABLE_GEAR} from '../surface-security.mjs';
import {SurfaceStarship} from '../surface-starship.mjs';
import {GroundDefenseRadar} from '../ground-defense-radar.mjs';
import {ShipJourney} from '../ship-journey.mjs';
import {SpaceCombat} from '../space-combat.mjs';
import {SHIP_CREW} from '../ship-interior.mjs';
import {securityMount} from '../ship-security.mjs';

test('one moving six-unit encounter per landing, unknown contacts become hostile, no duplicate live wave',()=>{
 const e=new SurfaceEncounter();for(let k=0;k<610;k++)e.advance(.1);assert.equal(e.units.length,6);assert.ok(!e.start());
 const before=Math.hypot(e.units[0].x,e.units[0].z);let unidentified=0,hostile=0;
 const radar=new GroundDefenseRadar();for(let k=0;k<420;k++){
  e.advance(.1);for(const t of radar.advance(.1,e.living.map(u=>({...u,relative:[u.x,0,u.z]})))){if(t.faction==='unknown')unidentified++;else hostile++;}
 }
 assert.ok(Math.hypot(e.units[0].x,e.units[0].z)<before);assert.equal(unidentified,6);assert.equal(hostile,6);
 for(const u of e.living)assert.equal(e.damage(u,1000),true);
 assert.equal(e.status,'警戒解除');for(let k=0;k<1000;k++)e.advance(.1);assert.equal(e.living.length,0);
});
test('portable gear consumes finite saved charges, rejects unknown contacts and incompatible classes',()=>{
 const a=new SecurityArmory({portable:true}),e=new SurfaceEncounter();e.start();a.checkout('security');
 const actor={id:'security',ready:true};const fire=()=>a.advance(.1,[actor],e.living,{enabled:true,damage:(u,p)=>e.damage(u,p)});
 fire();assert.equal(a.members.security.ammo,12);assert.equal(e.damage(e.units[0],99),false);
 e.units[1].faction='hostile';fire();assert.equal(a.members.security.ammo,12);
 e.units[0].faction='hostile';fire();assert.equal(a.members.security.ammo,11);assert.equal(e.units[0].hp,28);
 const restored=new SecurityArmory(a.snapshot());assert.equal(restored.members.security.ammo,11);
 assert.equal(restored.putBack('security'),true);assert.equal(restored.stock.smg,119);assert.equal(restored.putBack('security'),false);assert.equal(restored.stock.smg,119);
 assert.equal(restored.select('security','drone'),true);assert.equal(restored.checkout('security'),true);assert.equal(restored.select('security','at'),false);
});
test('save retains contact coordinates, HP, armory inventory and clears encounter at new landing only',()=>{
 const s=new SurfaceStarship();s.place('terra',1,2);s.surfaceEncounter.start();s.surfaceEncounter.advance(.1);s.securityArmory.checkout('security-2');
 const r=SurfaceStarship.fromSnapshot(s.snapshot());assert.deepEqual(r.surfaceEncounter.snapshot(),s.surfaceEncounter.snapshot());assert.deepEqual(r.securityArmory.snapshot(),s.securityArmory.snapshot());
 r.place('terra',3,4);assert.equal(r.surfaceEncounter.units.length,0);assert.equal(r.securityArmory.stock.aa,15);
});
test('suited crew must actually reach each station; recall and return preserve finite reserves',()=>{
 const v=new ShipJourney({originId:'terra',status:'landed',seated:true}),c=new SpaceCombat(),s=v.interior.security,a=new SecurityArmory({portable:true}),e=new SurfaceEncounter();e.start();
 for(const u of e.units)u.faction='hostile';
 for(const id of Object.keys(a.members))a.checkout(id);
 const step=()=>{v.tickAirlock(.08);s.advance(.08,v,c,SHIP_CREW,{alert:true});};
 for(let i=0;i<2500&&s.occupied(v,c.turrets).size<4;i++)step();
 assert.equal(s.occupied(v,c.turrets).size,4);
 const actors=v.interior.crew.filter(m=>Object.hasOwn(a.members,m.id)).map(m=>({id:m.id,ready:s.occupied(v,c.turrets).has(securityMount(m.id))}));
 a.advance(.1,actors,e.living,{enabled:true,damage:(u,p)=>e.damage(u,p)});
 for(const m of Object.values(a.members))assert.equal(m.ammo,PORTABLE_GEAR[m.equipped].charges-1);
 s.request('recall');for(let i=0;i<2500&&(s.outside(v.interior)||s.activeId);i++)step();
 assert.equal(s.outside(v.interior),false);for(const id of Object.keys(a.members))a.putBack(id);
 for(const k of ['smg','aa','at','sniper'])assert.equal(a.stock[k],PORTABLE_GEAR[k].stock-1);
});
