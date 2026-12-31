import {ARMORY_POSITION,armoryNear} from "./ship-armory-layout.mjs?v=20261224-access";
import {PORTABLE_GEAR} from './surface-security.mjs?v=20261231-personal-combat';
// The interaction locations and distance are game-scene eligibility checks,
// not real weapon range or performance. All attacks are abstract HP actions.
export const PLAYER_ARMORY_POSITION=ARMORY_POSITION;
export function playerPortableZone({interior=null,shipActive=false,grounded=false,guest=false,groundAllowed=false,blocked=false}={}){
 if(guest||blocked)return 'none';
 if(shipActive){
  if(!interior||interior.seated||interior.buggyMounted)return 'none';
  if(armoryNear(interior))return 'rack';
  if(grounded&&interior.deck==='roof'&&interior.suitOn)return 'combat';
  return 'none';
 }
 return groundAllowed?'combat':'none';
}
export function playerPortableTargets(candidates,position,gearKey){
 if(!position||!Object.hasOwn(PORTABLE_GEAR,gearKey))return [];
 const gear=PORTABLE_GEAR[gearKey];
 return candidates.filter(t=>t?.id!=null&&t.faction==='hostile'&&t.hp>0&&Number.isFinite(t.x)&&Number.isFinite(t.z)&&Math.hypot(t.x-position.x,t.z-position.z)<=180)
  .map(t=>({...t,distance:Math.hypot(t.x-position.x,t.z-position.z),compatible:gear.targets.includes(t.kind)&&(!gear.melee||Math.hypot(t.x-position.x,t.z-position.z)<=3)}));
}
