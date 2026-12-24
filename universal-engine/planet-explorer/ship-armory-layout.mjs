// Shared fictional ship-room layout. The two rows leave a walkable centre aisle.
export const ARMORY_SLOTS=Object.freeze(['smg','aa','at','sniper','drone'].map((key,i)=>Object.freeze({key,x:-8.9+i*1.08})));
export const ARMORY_SHELVES=Object.freeze([
 Object.freeze({x:-6.74,z:15.96,width:5.40,depth:.60,kind:'weapons'}),
 Object.freeze({x:-6.74,z:13.98,width:5.40,depth:.60,kind:'ammo'})
]);
export const ARMORY_POSITION=Object.freeze({x:-6.74,z:14.97,radius:3.1});
export function armoryNear(i){
 return !!i&&i.deck==='upper'&&!i.seated&&!i.buggyMounted&&i.x>=-9.8&&i.x<=-3.8&&i.z>=14.52&&i.z<=15.44;
}
