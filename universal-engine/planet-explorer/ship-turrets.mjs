/** Editable ship-local hardpoints (metres); -Z is the bow. */
import {ROOF_TURRET_MOUNTS} from "./ship-deck-operations.mjs?v=20261231-m01-utility";
import {SHIP_ROOF_Y} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
// The fixed base extends down from this datum to the roof.
export const TURRET_BASE_RADIUS_Y=.5;
export const TURRET_MOUNT_Y=SHIP_ROOF_Y+TURRET_BASE_RADIUS_Y;
export const CIWS_MOUNT=Object.freeze({weapon:'ciws',x:0,y:TURRET_MOUNT_Y,z:-2,enabled:true});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const DEFAULT_TURRETS=Object.freeze(ROOF_TURRET_MOUNTS.map(m=>Object.freeze({...m,y:TURRET_MOUNT_Y,enabled:true})));
export function normalizeTurrets(data){
 return DEFAULT_TURRETS.map((base,i)=>{
  const input=Array.isArray(data)?(data.find(m=>m?.id===base.id)??(data[i]?.id==null?data[i]:null)):null;
  const legacyCenter=base.id==="machinegun"&&Number.isFinite(input?.x)&&Math.abs(input.x)<3.2;
  const coord=(key,min,max)=>!legacyCenter&&Number.isFinite(input?.[key])?clamp(input[key],min,max):base[key];
  return {...base,x:coord("x",base.weapon==="machinegun"?-7:-2.8,base.weapon==="machinegun"?7:2.8),y:TURRET_MOUNT_Y,z:coord("z",-5.2,9),
   enabled:input?.enabled!==false};
 });
}
const wrap=n=>((n+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
export function aimTurret(mount,target,dt){
 const delta=[target[0]-mount.x,target[1]-mount.y,target[2]-mount.z];
 const yaw=Math.atan2(-delta[0],-delta[2]);
 const pitch=Math.atan2(delta[1],Math.hypot(delta[0],delta[2]));
 const rate=(mount.weapon==="missile"?120:180)*Math.PI/180*Math.max(0,Math.min(.12,dt||0));
 mount.yaw=(mount.yaw||0)+clamp(wrap(yaw-(mount.yaw||0)),-rate,rate);
 mount.pitch=(mount.pitch||0)+clamp(pitch-(mount.pitch||0),-rate,rate);
 mount.aligned=Math.abs(wrap(yaw-mount.yaw))<.06&&Math.abs(pitch-mount.pitch)<.06;
 return mount;
}
