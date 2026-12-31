import {bridgeFloorOffset} from "./bridge-layout.mjs?v=20270101-bridge-five";
import {accessDeck,accessHeight,UPPER_DECK_Y,ROOF_DECK_Y,ROOF_INNER_Z,ROOF_OUTER_Z,ROOF_RAMP,INNER_HATCH_Z} from "./ship-deck-operations.mjs?v=20261229-mech-return";
import {CAROUSEL,CAROUSEL_SLOTS,STERN_Z} from "./hangar-carousel.mjs?v=20261222-walk-clearance";
// Ship-local metres, floor of the lower deck at Y=0.
export const UPPER_Y=UPPER_DECK_Y;
// Exterior main hull roof, in the chase/combat ship-local frame.
// Keep roof geometry and roof-mounted equipment on the same datum.
export const SHIP_ROOF_Y=ROOF_DECK_Y+2;
export const SHIP_STERN=STERN_Z,SHIP_NOSE=-13.1,SHIP_LENGTH=SHIP_STERN-SHIP_NOSE;
export const DECK_RAMP=Object.freeze({x:CAROUSEL.x,halfWidth:.70,start:CAROUSEL.z-3,descentStart:CAROUSEL.z-3,end:CAROUSEL.z+.4,openingEnd:CAROUSEL.z-.95});
export const CAROUSEL_CONSOLE=Object.freeze({x:2.25,z:CAROUSEL.z+1.0,width:.61,depth:.38});
export const EXIT_RAMP=Object.freeze({start:SHIP_STERN,end:SHIP_STERN+8,halfWidth:2.40});
export const HATCH_HEIGHT=5.20;
export const HATCH_SWITCH=Object.freeze({x:EXIT_RAMP.halfWidth+.42,y:1.35,z:SHIP_STERN-.18,reach:3.0});
export const MACHINING_BAY=Object.freeze({x:4.15,z:-3.1,width:5.15,depth:4.8});
export const SERVICE_BAY=Object.freeze({x:-3.8,z:-3.5,width:4.4,depth:5.6});
// Dedicated full-size service rack, immediately forward of the left-side service bay.
export const BUGGY_PARTS_RACK=Object.freeze({x:-5.92,z:-5.18,width:1.35,depth:5.3,levels:Object.freeze([.075,.88,1.69])});
export const ENGINE_SERVICE_BENCH=Object.freeze({x:-3.45,z:-6.05,width:1.62,depth:2.4,top:.88,reach:2.3});
export const PARKING=Object.freeze({x:CAROUSEL_SLOTS[0].x,z:CAROUSEL_SLOTS[0].z});
// Flush turntable in the sample buggy parking bay; forward is local -Z at yaw=0.
export const BUGGY_TURNTABLE=Object.freeze({...PARKING,radius:CAROUSEL.padRadius,captureRadius:.40,yaw:Math.atan2(-PARKING.x,PARKING.z-SHIP_STERN),angularSpeed:Math.PI/2});
export const lowerDeck=i=>!!i&&(i.deck===undefined||i.deck==="lower");
export function deckHeight(deck,z,hatch=true,rampEndY=-2){
 if(deck==="upper")return UPPER_Y+bridgeFloorOffset(z);
 const access=accessHeight(deck,z);if(access!==null)return access;
 if(deck==="ramp")return UPPER_Y*Math.max(0,Math.min(1,(DECK_RAMP.end-z)/(DECK_RAMP.end-DECK_RAMP.descentStart)));
 return hatch&&z>EXIT_RAMP.start?rampEndY*Math.min(1,(z-EXIT_RAMP.start)/(EXIT_RAMP.end-EXIT_RAMP.start)):0;
}
// Direction-sensitive transitions avoid teleporting between overlapping floors.
export function deckTransition(deck,x,z,nx,nz){
 const access=accessDeck(deck,x,z,nx,nz);if(access!==deck||deck==="roof"||deck==="roof-ramp")return access;
 const r=DECK_RAMP,inside=Math.abs(nx-r.x)<=r.halfWidth-.27;
 if(deck==="upper"){
  if(nz>r.start&&inside&&z<=r.start)return "ramp";
  if(nz>r.start&&nz<r.openingEnd&&Math.abs(nx-r.x)<r.halfWidth+.27)return null;
  if(nz>SHIP_STERN-.3)return null;
 }else if(deck==="ramp"){
  if(!inside)return null;
  if(nz<=r.start)return "upper";
  if(nz>=r.end)return "lower";
 }else if(deck==="lower"){
  if(inside&&z>=r.end&&nz<r.end)return "ramp";
  if(nz>r.start&&nz<r.end&&Math.abs(nx-r.x)<r.halfWidth+.27)return null;
 }
 return deck;
}
export function restoredDeck(data){
 if(data.seated)return "upper";
 if(["lower","upper","ramp","roof","roof-ramp"].includes(data.deck))return data.deck;
 return data.z>SHIP_STERN-.3?"lower":"upper";
}

export function hangarShutterPlacement(v,project){
 const i=v?.interior;
 if(!v?.active||v.seated||i?.deck!=="lower"||!(v.canOpenHatch?.()||v.isGrounded?.())||!v.isNearHatch?.())return null;
 const q=project?.([HATCH_SWITCH.x,HATCH_SWITCH.y,HATCH_SWITCH.z]),visible=q?.onScreen&&[q.u,q.v].every(Number.isFinite);
 return {left:visible?Math.max(12,Math.min(88,q.u*100)):50,top:visible?Math.max(12,Math.min(84,q.v*100)):25,open:v.hatchOpen,locked:!!v.hatchLocked};
}
