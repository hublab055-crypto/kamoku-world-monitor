// Screen-space selection for rendered fictional game contacts only.
// It does not rotate the view or perform a shot; a button press is required.
export function portableViewContact(projected,targets,width,height){
 if(!(width>0&&height>0))return null;
 const allowed=new Set((targets||[]).filter(t=>t.compatible&&t.hp>0&&t.faction==='hostile').map(t=>String(t.id)));
 const limit=Math.min(width,height)*.12;
 let result=null,best=limit;
 for(const p of projected||[]){
  if(!p?.onScreen||!allowed.has(String(p.id))||!Number.isFinite(p.u)||!Number.isFinite(p.v))continue;
  const d=Math.hypot((p.u-.5)*width,(p.v-.5)*height);
  if(d<best){best=d;result=String(p.id);}
 }
 return result;
}
// Temporary avatar-eye camera, independent of saved camera preferences.
export function portableAvatarView({px,pz,feet,yaw,pitch=0}){
 const eye=[px,feet+1.62,pz],c=Math.cos(pitch);
 const target=[eye[0]+Math.sin(yaw)*c,eye[1]+Math.sin(pitch),eye[2]+Math.cos(yaw)*c];
 return {eye,target,fovDeg:70,heightM:2.5,marker:false,actorPos:eye};
}
