// Fixed microgravity water reserve and separated aquaculture pens; no open free-water simulation.
import {HABITAT_RADIUS,HABITAT_CENTER,HABITAT_OMEGA} from "./rotating-habitat.mjs?v=20261228-terraces";
export const SHAFT_HOLLOW_FRACTION=.75, SHAFT_VOID_HALF=HABITAT_RADIUS*SHAFT_HOLLOW_FRACTION;
export const WATER_RADIUS=150, WATER_CAPACITY_M3=4*Math.PI*WATER_RADIUS**3/3;
export const INNER_TRANSFER_RADIUS=230, RADIAL_LIFT_SECONDS=24, SYNC_SECONDS=16;
export const TRANSFER_SECONDS=2*RADIAL_LIFT_SECONDS+SYNC_SECONDS;
export const FISH_PENS=Object.freeze([
 {species:"ニジマス",center:[-65,0,0],radius:28},{species:"ティラピア",center:[65,0,0],radius:28},
 {species:"ニジマス",center:[0,-65,0],radius:28},{species:"ティラピア",center:[0,65,0],radius:28},
 {species:"ニジマス",center:[0,0,-65],radius:28},{species:"ティラピア",center:[0,0,65],radius:28}
].map(p=>Object.freeze({...p,center:Object.freeze(p.center)})));
export const CORE_STATUS=Object.freeze({waterCapacityM3:WATER_CAPACITY_M3,waterRadius:WATER_RADIUS,hollowFraction:SHAFT_HOLLOW_FRACTION,pens:FISH_PENS.length,innerTransferRadius:INNER_TRANSFER_RADIUS,waterTreatment:"循環ろ過・酸素供給",fishSpecies:["ニジマス","ティラピア"]});
export const innerSyncSpeed=()=>HABITAT_OMEGA*INNER_TRANSFER_RADIUS;
export const innerSyncAcceleration=()=>2*innerSyncSpeed()/SYNC_SECONDS;
// Fish paths are bounded inside each closed aquaculture pen. A small rendered school
// represents the facility; it is not an inventory or harvesting simulation.
export function coreFishPose(seconds,penIndex,fishIndex){
 const pen=FISH_PENS[penIndex],period=20*Math.PI/.09,t=((seconds%period)+period)%period,phase=t*.09+fishIndex*2*Math.PI/8+penIndex*.67;
 const r=13+(fishIndex%3)*3,vertical=4*Math.sin(phase*.7+fishIndex);
 const local=[Math.cos(phase)*r,vertical,Math.sin(phase)*r],position=local.map((v,i)=>v+pen.center[i]+HABITAT_CENTER[i]);
 return {position,yaw:Math.atan2(-Math.sin(phase),Math.cos(phase)),pen:penIndex,species:pen.species};
}
