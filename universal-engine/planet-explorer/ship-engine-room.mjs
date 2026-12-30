// Lower deck engine-room layout; shared by navigation, collision and rendering.
export const ENGINE_ROOM=Object.freeze({wallZ:-8.6,doorHalf:1.15,doorHeight:2.7,wallThickness:.24});
export const GENERATOR=Object.freeze({x:-4.5,z:-10.8,width:3,depth:2.7});
export const RESERVE_BANK=Object.freeze({x:4.6,z:-10.8,width:1.8,depth:2.3});
export const ENGINE_PANEL=Object.freeze({x:2.8,z:-8,width:1.4,depth:.65});
export const ENGINE_CREW=Object.freeze([
 {id:"engineer",name:"機関士",role:"発電機・配電制御",x:2.8,z:-6.85,yaw:Math.PI,deck:"lower",seated:false,fixedDuty:true},
 {id:"engineer-machining",name:"加工担当",role:"機械加工",x:1.6,z:-3.9,yaw:Math.PI/2,deck:"lower",seated:false,fixedDuty:true},
 {id:"engineer-maintenance",name:"整備担当",role:"車両・部品整備",x:-2,z:-6.05,yaw:-Math.PI/2,deck:"lower",seated:false,fixedDuty:true},
 {id:"security-engine",name:"機関室保安員",role:"機関室警備",x:1.9,z:-9.8,yaw:0,deck:"lower",seated:false,fixedDuty:true}
]);
export function engineWallBlocked(x,z,open,r=.27){return Math.abs(z-ENGINE_ROOM.wallZ)<ENGINE_ROOM.wallThickness/2+r&&(!open||Math.abs(x)>ENGINE_ROOM.doorHalf-r);}
