import {mechFlightPoint} from "./mech-motion.mjs?v=m01-water7";

// A single grip frame for the rendered barrel and the projectile spawn point.
export function gunMount(p,slot,yaw=p.gunYaw??p.yaw??0,pitch=p.gunPitch??p.aimPitch??0){
 const sign=slot==="left"?-1:1,lean=p.flightLean??0,stream=Math.min(1,lean/1.45);
 const s=p.mechStance??1,grip=[sign*1.14,
  ((sign<0?.40:1.02)*(1-s)+(3.55+Math.sin(pitch)*.38)*s)*(1-stream)+3.78*stream,
  ((sign<0?-.93:-.47)*(1-s)-.96*s)*(1-stream)-.44*stream];
 const open=p.spread||0;
 if(open)[sign*2.88,4.02,-.08].forEach((n,i)=>grip[i]+=(n-grip[i])*open);
 const delta=yaw-(p.flightVisualYaw??p.yaw??0),c=Math.cos(lean),sn=Math.sin(lean);
 const x=Math.sin(delta)*Math.cos(pitch),y=Math.sin(pitch),z=-Math.cos(delta)*Math.cos(pitch);
 const ry=Math.atan2(-x,-(sn*y+c*z)),rx=Math.atan2(c*y-sn*z,Math.hypot(x,sn*y+c*z));
 function point(dx,dy,dz){
  const a=dy*Math.sin(rx)+dz*Math.cos(rx);
  return [grip[0]+dx*Math.cos(ry)+a*Math.sin(ry),grip[1]+dy*Math.cos(rx)-dz*Math.sin(rx),grip[2]-dx*Math.sin(ry)+a*Math.cos(ry)];
 }
 const muzzle=mechFlightPoint(p,point(0,.01,-1.235));
 return {grip,point,rx,ry,muzzle};
}
