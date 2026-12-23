import {PORTABLE_GEAR} from './surface-security.mjs?v=20261224-player';
// The interaction locations and distance are game-scene eligibility checks,
// not real weapon range or performance. All attacks are abstract HP actions.
export const PLAYER_ARMORY_POSITION=Object.freeze({x:-5.35,z:14.7,radius:2.4});
export function playerPortableZone({interior=null,shipActive=false,grounded=false,guest=false,groundAllowed=false,blocked=false}={}){
 if(guest||blocked)return 'none';
 if(shipActive){
  if(!interior||interior.seated||interior.buggyMounted)return 'none';
  if(interior.deck==='upper'&&Math.hypot(interior.x-PLAYER_ARMORY_POSITION.x,interior.z-PLAYER_ARMORY_POSITION.z)<=PLAYER_ARMORY_POSITION.radius)return 'rack';
  if(grounded&&interior.deck==='roof'&&interior.suitOn)return 'combat';
  return 'none';
 }
 return groundAllowed?'combat':'none';
}
export function playerPortableTargets(candidates,position,gearKey){
 if(!position||!Object.hasOwn(PORTABLE_GEAR,gearKey))return [];
 const gear=PORTABLE_GEAR[gearKey];
 return candidates.filter(t=>t?.id!=null&&t.faction==='hostile'&&t.hp>0&&Number.isFinite(t.x)&&Number.isFinite(t.z)&&Math.hypot(t.x-position.x,t.z-position.z)<=180)
  .map(t=>({...t,compatible:gear.targets.includes(t.kind)}));
}
