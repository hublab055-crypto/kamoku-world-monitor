/** Ground mining targets are the streamed, persistent world resources, not demo loot. */
export const MINING_REACH_M=2.6;
export function miningDistance(player,node){
 return Math.hypot(player.x-node.x,player.z-node.z);
}
export function selectMiningTarget(nodes,player,selectedId=null,reach=MINING_REACH_M){
 const candidates=(nodes||[]).filter(n=>n.kind==="stone"&&typeof n.id==="string"&&
  Number.isFinite(miningDistance(player,n))&&miningDistance(player,n)<=reach);
 return candidates.find(n=>n.id===selectedId)||
  candidates.sort((a,b)=>miningDistance(player,a)-miningDistance(player,b))[0]||null;
}
export function miningYaw(player,target){
 const dx=target.x-player.x,dz=target.z-player.z;
 if(Math.hypot(dx,dz)<.01)return 0;
 const delta=Math.atan2(dx,dz)-player.yaw;
 return Math.atan2(Math.sin(delta),Math.cos(delta));
}
