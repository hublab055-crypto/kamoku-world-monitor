// ASTRA-01: six spokes, an inner rotating docking collar and four lifts per spoke.
// Station coordinates are metres, local +Z aft. The collar is forward of the fixed port.
export const SPOKE_COUNT=6, LIFTS_PER_SPOKE=4, INNER_RADIUS=230, OUTER_RADIUS=980;
export const SPOKE_CENTER=Object.freeze([0,12,-1800]);
export const DOCK_CENTER=Object.freeze([0,12,-775]);
export const COLLAR_OMEGA=Math.sqrt(9.80665/1000);
export const LIFT_SECONDS=24;
export const spokeAngle=(i,seconds=0)=>(581-173)/1000+Math.PI*2*i/SPOKE_COUNT+COLLAR_OMEGA*seconds;
export const radialPoint=(radius,a,z=SPOKE_CENTER[2])=>[Math.sin(a)*radius,12-Math.cos(a)*radius,z];
export function ringDockPose(seconds,slot=0){
 const a=spokeAngle(slot,seconds),position=radialPoint(INNER_RADIUS,a,DOCK_CENTER[2]);
 // Convert from mesh local coords into carrier encounter coordinates.
 return {angle:a,position:[position[0],position[1],-position[2]],velocity:[INNER_RADIUS*COLLAR_OMEGA*Math.cos(a),INNER_RADIUS*COLLAR_OMEGA*Math.sin(a),0]};
}
export const portClass=length=>Number(length)>80?"external":"rotating";
export function beginSpokeLift(visitor,destination,seconds=Date.now()/1000){
 if(!visitor||visitor.spokeLift||!["inner","outer","hq"].includes(destination))return false;
 const from=visitor.spokeLevel||"outer";if(from===destination)return false;
 visitor.spokeLift={from,to:destination,start:seconds,spoke:0,cab:Math.floor(Math.abs(visitor.x||0))%LIFTS_PER_SPOKE};
 return true;
}
const radius={inner:INNER_RADIUS,hq:560,outer:OUTER_RADIUS};
// Separate radial districts reuse the existing walkable city chart. Matrix and
// inverse preserve the original navigation and collision coordinates.
export function spokeDistrictMatrix(level,inverse=false){
 const k=level==="inner"?INNER_RADIUS/1000:level==="hq"?560/1000:1,s=inverse?1/k:k;
 return [s,0,0,0,0,s,0,0,0,0,1,0,0,12*(1-s),0,1];
}
export function spokeLiftPose(visitor,seconds=Date.now()/1000){
 const l=visitor?.spokeLift;if(!l)return null;
 const t=Math.max(0,Math.min(1,(seconds-l.start)/LIFT_SECONDS)),e=t*t*(3-2*t),r=radius[l.from]+(radius[l.to]-radius[l.from])*e;
 const a=spokeAngle(l.spoke,seconds),cab=l.cab*8-12;
 return {progress:t,radius:r,angle:a,position:radialPoint(r,a,SPOKE_CENTER[2]+cab),destination:l.to};
}
export function finishSpokeLift(visitor,seconds=Date.now()/1000){
 const p=spokeLiftPose(visitor,seconds);if(!p||p.progress<1)return false;
 visitor.spokeLevel=p.destination;visitor.habitatRing=0;visitor.x=32;visitor.z=-581;delete visitor.spokeLift;return true;
}
// Lightweight geometry for collar, six open-sided shaft structures and HQ.
export function spokeGeometry(){
 const g={positions:[],normals:[],colors:[],indices:[]};
 function quad(a,b,c,d,color){for(const [u,v,w] of [[a,b,c],[a,c,d]]){const ab=v.map((n,i)=>n-u[i]),ac=w.map((n,i)=>n-u[i]),n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],len=Math.hypot(...n)||1,idx=g.positions.length/3;g.positions.push(...u,...v,...w);g.normals.push(...n.map(x=>x/len),...n.map(x=>x/len),...n.map(x=>x/len));g.colors.push(...color,...color,...color);g.indices.push(idx,idx+1,idx+2);}}
 const metal=[.35,.49,.59],glow=[.17,.70,.92],glass=[.18,.38,.53];
 for(let i=0;i<96;i++){const a=i*Math.PI/48,b=(i+1)*Math.PI/48;
  for(const [rad,z] of [[INNER_RADIUS,DOCK_CENTER[2]],[INNER_RADIUS,SPOKE_CENTER[2]]]){
   if(z===DOCK_CENTER[2] && Math.abs(Math.sin(3*((a+b)/2-spokeAngle(0))))<.68)continue;
   quad(radialPoint(rad-8,a,z-20),radialPoint(rad+8,a,z-20),radialPoint(rad+8,b,z-20),radialPoint(rad-8,b,z-20),i%4?metal:glow);
   quad(radialPoint(rad+8,a,z-20),radialPoint(rad+8,b,z-20),radialPoint(rad+8,b,z+20),radialPoint(rad+8,a,z+20),metal);
  }
 }
 // Six tangent pads rotate with ringDockPose. +Z is the approach side.
 for(let i=0;i<SPOKE_COUNT;i++){
  const a=spokeAngle(i),point=(x,z,h)=>radialPoint(INNER_RADIUS-h,a,DOCK_CENTER[2]+z)
    .map((v,k)=>v+[x*Math.cos(a),x*Math.sin(a),0][k]);
  function strip(x,y,z,w,h,color){
   quad(point(x,z,h),point(x,w,h),point(y,w,h),point(y,z,h),color);
  }
  strip(-54,54,-60,60,0,[.22,.29,.34]);
  for(const side of [-1,1]){
   const x=side*46;
   strip(x-1,x+1,-57,57,.13,[1,.65,.18]);
   for(let z=-56;z<60;z+=12)strip(x-2,x+2,z,z+5,.25,glow);
  }
  for(let z=-48;z<52;z+=16)strip(-.8,.8,z,z+8,.12,[.92,.95,1]);
 }
 for(let i=0;i<SPOKE_COUNT;i++){const a=spokeAngle(i);for(let j=0;j<LIFTS_PER_SPOKE;j++){
  const z=SPOKE_CENTER[2]+j*8-12;
  for(const side of [-1,1])quad(radialPoint(INNER_RADIUS,a+side*.013,z-3),radialPoint(OUTER_RADIUS,a+side*.003,z-3),radialPoint(OUTER_RADIUS,a+side*.003,z+3),radialPoint(INNER_RADIUS,a+side*.013,z+3),j%2?metal:glow);
 } // HQ wraps around spoke 0; glass panels with open viewing corridors
 if(i===0)for(let k=0;k<10;k++){const r=480+k*16;
  for(const side of [-1,1])quad(radialPoint(r,a+side*.09,SPOKE_CENTER[2]-48),radialPoint(r+15,a+side*.09,SPOKE_CENTER[2]-48),radialPoint(r+15,a+side*.09,SPOKE_CENTER[2]+48),radialPoint(r,a+side*.09,SPOKE_CENTER[2]+48),k%3?glass:glow);
 }
 }return g;
}
