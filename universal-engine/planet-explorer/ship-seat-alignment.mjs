/** Ship-local seat dimensions and V10 pelvis alignment, in metres. */
export const CREW_CUSHION=Object.freeze({centerY:.51,height:.22});
export const PILOT_CUSHION=Object.freeze({centerY:.53,height:.26});
export const cushionTop=c=>c.centerY+c.height/2;
export function crewSeatYaw(member){
 // Models face +Z; the navigator faces the bow (-Z).
 return member.id==="navigator"?Math.PI:member.yaw;
}
export function shipSeatOffset(rig,pose,top){
 const index=rig.nodes.findIndex(n=>/^(pelvis|hips|hip)$/i.test(n.name||""));
 const m=pose.world[index],s=rig.scale,c=rig.center;
 // The pelvis joint is above the contact surface by the nominal 120 mm
 // gluteal thickness. The actual animated joint is used, not a floor offset.
 const y=m&&Number.isFinite(s)&&s>0&&c?(m[13]-c[1])*s:.46;
 const x=m&&c?(m[12]-c[0])*s:0,z=m&&c?(m[14]-c[2])*s:0;
 return [Number.isFinite(x)?-x:0,top+.12-(Number.isFinite(y)?y:.46),Number.isFinite(z)?-z:0];
}
