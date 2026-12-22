import {ARM_LIMITS} from "./excavator-work.mjs";

export const WORK_COMMANDS=Object.freeze(["scoop","load","unload"]);
export const MAX_ARM_POINTS=96;
const axes=Object.keys(ARM_LIMITS);
const validPose=p=>p&&axes.every(k=>Number.isFinite(p[k])&&p[k]>=ARM_LIMITS[k][0]&&p[k]<=ARM_LIMITS[k][1]);
const pose=p=>Object.fromEntries(axes.map(k=>[k,p[k]]));
const same=(a,b)=>axes.every(k=>Math.abs(a[k]-b[k])<1e-6);

// Old saves lack programs. Discard invalid/oversized recipes, never execute them.
export function restoreArmPrograms(raw){
 const programs={};
 for(const key of WORK_COMMANDS){
  const points=raw?.[key];
  if(Array.isArray(points)&&points.length>0&&points.length<=MAX_ARM_POINTS&&points.every(validPose))
   programs[key]=points.map(pose);
 }
 return programs;
}
export function rememberArmPoint(points,arm){
 if(!validPose(arm))return false;
 if(points.length&&same(points.at(-1),arm))return true;
 if(points.length>=MAX_ARM_POINTS)return false;
 points.push(pose(arm));return true;
}

// Coordinated, rate-limited hydraulic interpolation: all changing joints
// arrive together. A replay starts by returning to its recorded initial pose.
export function advanceArmProgram(arm,program,dt){
 const next=pose(arm);let index=program.index;
 let remaining=Number.isFinite(dt)?Math.min(.15,Math.max(0,dt)):0;
 while(index<program.points.length){
  const target=program.points[index],seconds=Math.max(...axes.map(k=>Math.abs(target[k]-next[k])/ARM_LIMITS[k][2]));
  if(seconds<=1e-9){Object.assign(next,target);index++;continue;}
  if(remaining<=0)break;
  const t=Math.min(1,remaining/seconds);
  for(const k of axes)next[k]+= (target[k]-next[k])*t;
  remaining-=Math.min(remaining,seconds);
  if(t===1){Object.assign(next,target);index++;}else break;
 }
 return {arm:next,index,done:index>=program.points.length};
}
