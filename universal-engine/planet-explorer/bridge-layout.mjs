// Shared stair geometry and crew positions in ship-local metres (bow = -Z).
export const BRIDGE_SEAT_Z=-9.9;
export const BRIDGE_ACCESS_Z=-8.35;
export const BRIDGE_CREW_Z=-11.75;
export const BRIDGE_CREW_X=1.55;
export const BRIDGE_STEPS=Object.freeze([
 {from:-13.1,to:-11.32,y:-.45},
 {from:-11.32,to:-11.12,y:-.30},
 {from:-11.12,to:-10.92,y:-.15}
]);
export function bridgeFloorOffset(z){return BRIDGE_STEPS.find(s=>z<s.to)?.y??0;}

// Ship camera uses a vertical FOV; preserve the crew's horizontal framing on phones.
export function bridgePortraitFov(fov,aspect){
 if(!(aspect>0&&aspect<1))return fov;
 return Math.min(150,Math.max(fov,2*Math.atan(Math.tan(48*Math.PI/180)/aspect)*180/Math.PI));
}
