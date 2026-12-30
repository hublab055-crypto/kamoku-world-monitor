/** Monitor-only navigation: move the NPC, never mutate the player's pose. */
export const MONITOR_GUIDE_LEAD_M=3.8;
export const MONITOR_GUIDE_SPEED_MPS=1.65;
export function guideDistance(guide,player){
 if(!guide||!player)return Infinity;
 const planar=Math.hypot(guide.x-player.x,guide.z-player.z);
 return guide.deck&&player.deck&&guide.deck!==player.deck?Math.hypot(planar,2):planar;
}
export function guideNear(guide,player,distance=MONITOR_GUIDE_LEAD_M){return guideDistance(guide,player)<distance;}
/** Each waypoint is a legal point on the existing cabin collision grid. A guide
 * follows it at a realistic walking speed, stopping whenever the captain lags. */
export function stepCabinGuide(guide,route,player,dt,transition,canOccupy){
 guide.moving=false;
 while(route?.length&&Math.hypot(route[0].x-guide.x,route[0].z-guide.z)<.035&&route[0].deck===guide.deck)route.shift();
 if(!route?.length)return "arrived";
 if(!guideNear(guide,player))return "waiting";
 if(!(dt>0))return "waiting";
 const target=route[0],dx=target.x-guide.x,dz=target.z-guide.z,d=Math.hypot(dx,dz);
 const step=Math.min(d,MONITOR_GUIDE_SPEED_MPS*Math.min(.12,dt));
 if(d<1e-6){const deck=transition(guide.deck,guide.x,guide.z,target.x,target.z);if(deck!==target.deck)return "blocked";guide.deck=deck;route.shift();return "moving";}
 const x=guide.x+dx/d*step,z=guide.z+dz/d*step,deck=transition(guide.deck,guide.x,guide.z,x,z);
 if(!deck||!canOccupy(x,z,deck))return "blocked";
 Object.assign(guide,{x,z,deck,yaw:Math.atan2(dx,dz),moving:true});
 if(step>=d-.001&&deck===target.deck)route.shift();
 return "moving";
}
export function guideArrow(player,guide,local=false){
 if(!guide||!player)return null;
 const dx=guide.x-player.x,dz=guide.z-player.z;
 const yaw=Math.atan2(dx,local?-dz:dz),delta=yaw-(player.yaw||0);
 return {distance:Math.hypot(dx,dz),relative:Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI};
}
