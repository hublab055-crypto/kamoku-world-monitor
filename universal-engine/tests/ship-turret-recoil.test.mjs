import test from 'node:test';
import assert from 'node:assert/strict';
import {recoilAmount,restartRecoil,recoilOffset,RECOIL_BACK_SECONDS,RECOIL_RETURN_SECONDS} from '../planet-explorer/ship-turret-recoil.mjs';
import {SpaceCombat} from '../planet-explorer/space-combat.mjs';
test('rearward ease stops at full recoil and returns smoothly in half a second',()=>{
 const state=restartRecoil(null,0);
 assert.equal(recoilAmount(state,0),0);
 const a=recoilAmount(state,.03),b=recoilAmount(state,.06);
 assert.ok(a>0&&b>a&&(b-a)<a);
 assert.equal(recoilAmount(state,RECOIL_BACK_SECONDS),1);
 assert.ok(Math.abs(recoilAmount(state,RECOIL_BACK_SECONDS+RECOIL_RETURN_SECONDS*.5)-.5)<1e-9);
 assert.equal(recoilAmount(state,RECOIL_BACK_SECONDS+RECOIL_RETURN_SECONDS),0);
 assert.equal(recoilAmount(state,2),0);
 assert.ok(recoilOffset('pulse',1)>recoilOffset('ciws',1));
 assert.equal(recoilOffset('missile',1),0);
});
test('retrigger keeps the current pose and settles after the final kick',()=>{
 const state=restartRecoil(null,0),current=recoilAmount(state,.25);
 const again=restartRecoil(state,.25);
 assert.equal(recoilAmount(again,.25),current);
 for(let i=0;i<=100;i++){const v=recoilAmount(again,.25+i*.01);assert.ok(v>=0&&v<=1);}
 assert.equal(recoilAmount(again,1),0);
});
test('a launched pulse shot kicks only the firing mount; rejected shots and missiles do not',()=>{
 const c=new SpaceCombat(),t=c.targets[0],m=c.turrets[0];
 c.visible.add(t.id);assert.ok(c.acquire(t.id));m.aligned=true;m.targetId=t.id;
 assert.equal(c.fire().ok,true);
 assert.equal(c.turretRecoil.size,1);
 assert.ok(c.turretRecoil.has(m.id));
 assert.equal(c.fire().ok,false);
 c.advance(.05);assert.ok(c.turretRecoilAmount(m.id)>0);assert.equal(c.turretRecoilAmount(c.turrets[1].id),0);
 for(let i=0;i<7;i++)c.advance(.10);
 assert.equal(c.turretRecoilAmount(m.id),0);
 const launcher=new SpaceCombat();launcher.setWeapon('missile');
 const target=launcher.targets[0];launcher.visible.add(target.id);launcher.acquire(target.id);
 const pod=launcher.turrets[2];pod.aligned=true;pod.targetId=target.id;
 assert.equal(launcher.fire().ok,true);assert.equal(launcher.turretRecoil.size,0);
});

test('automatic close-in defence kicks its own visual mount and disabled defence has no kick',()=>{
 const prepare=enabled=>{
  const c=new SpaceCombat({ciwsEnabled:enabled});
  c.projectiles.push({id:'test',weapon:'enemy-missile',enemy:true,seconds:1,
   position:[0,0,-180],direction:[0,0,1],hp:12});
  c.advanceDefense(.01,null);return c;
 };
 const active=prepare(true);assert.ok(active.turretRecoil.has('ciws'));
 assert.ok(active.ciwsAimPoint?.every(Number.isFinite));
 assert.equal(active.turrets.some(m=>active.turretRecoil.has(m.id)),false);
 assert.equal(prepare(false).turretRecoil.size,0);
});
