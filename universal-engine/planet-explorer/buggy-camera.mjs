// A presentation-only chase camera. Vehicle yaw is clockwise from -Z in
// BOTH ship-local and planetary metre frames; never feed camera orbit into steering.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function buggyChaseCamera(p,{lookYaw=0,lookPitch=0,inside=false,allowed=()=>true,ground=null}={}){
 const yaw=p.yaw+(Number.isFinite(lookYaw)?lookYaw:0);
 const pitch=clamp(Number.isFinite(lookPitch)?lookPitch:0,-.78,.78);
 const half=Math.max(1,p.spec?.halfLength??1.1);
 const pull=!inside&&p.spec?.mech?p.cameraPull||0:0;
 const distance=inside?Math.max(3.2,half+2.2):p.spec?.mech?8.2+15*pull:Math.max(4.6,half+3.2);
 const target=[p.x,p.y+(p.spec?.mech?(inside?Math.min(2.75,(p.spec.eyeHeight??2.18)*.63):2.75):1),p.z];
 const height=inside?clamp((p.spec?.mech?4.25:2.45)-pitch*1.4,1.6,p.spec?.mech?5.0:2.85):p.spec?.mech?clamp(5.8-pitch*2.4,3.5,8):clamp(3.05-pitch*2.4,1.65,5);
 // Shorten the camera ray in tight hangars; if blocked, try nearby
 // angles before accepting a closer shot. Avoid the upper deck/roof.
 const candidate=(angle,d)=>{
  const shoulder=p.spec?.mech&&!inside?1.6+6*pull:0,back=d*(1-pull+pull*Math.cos(aimPitch)), x=p.x-Math.sin(angle)*back+Math.cos(angle)*shoulder,z=p.z+Math.cos(angle)*back+Math.sin(angle)*shoulder;
  let y=p.y+height+pull*(3-d*Math.sin(aimPitch));
  if(inside)y=Math.min(y,p.spec?.mech?5.1:2.75);
  if(ground){ // Raise the ray over terrain between target and camera.
   for(let t=.2;t<=1.001;t+=.2){
    const h=ground(p.x+(x-p.x)*t,p.z+(z-p.z)*t);
    if(Number.isFinite(h))y=Math.max(y,target[1]+(h+.32-target[1])/t);
   }
  }
  return [x,y,z];
 };
 const valid=eye=>{
  for(let t=.2;t<=1.001;t+=.2){
   const x=target[0]+(eye[0]-target[0])*t,z=target[2]+(eye[2]-target[2])*t,y=target[1]+(eye[1]-target[1])*t;
   if(!allowed(x,y,z,Math.hypot(x-p.x,z-p.z)))return false;
  }
  return true;
 };
 // For a mech in open terrain, aim the chase camera at a point on the
 // same pilot aim ray instead of centring the crosshair on the robot.
 const aimPitch=clamp(Number.isFinite(lookPitch)?lookPitch:0,-1.25,1.25);
 const sight=p.spec?.mech&&!inside?[p.x+Math.sin(yaw)*Math.cos(aimPitch)*36,p.y+(p.spec.eyeHeight??4.42)+Math.sin(aimPitch)*36,p.z-Math.cos(yaw)*Math.cos(aimPitch)*36]:target;
 for(const d of [distance,distance*.75,distance*.5]){
  for(const offset of [0,-Math.PI/4,Math.PI/4,-Math.PI/2,Math.PI/2,Math.PI]){
   const eye=candidate(yaw+offset,d);
   if(valid(eye))return {eye,target:sight,fovDeg:78-(p.spec?.mech&&!inside?28*(p.sightBlend||0):0),heightM:eye[1]-p.y,marker:false};
  }
 }
 // No legal exterior shot: keep the camera inside the vehicle's footprint
 // instead of showing the player through a closed hull wall.
 const eye=candidate(yaw,.38);
 return {eye,target:sight,fovDeg:94,heightM:eye[1]-p.y,marker:false};
}
export function cameraInRenderPatch(camera,cx,cz){
 const local=v=>[v[0]-cx,v[1],v[2]-cz];
 return {...camera,eye:local(camera.eye),target:local(camera.target)};
}
