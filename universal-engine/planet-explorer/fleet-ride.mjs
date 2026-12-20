import {vehiclePoint} from "./buggy-drive.mjs?v=20261220-free-bike";
// Shared proximity and ride lifecycle for purchased, starter and fabricated vehicles.
export function fleetRideCandidates(model,voyage,ctx,{blocked=false}={}){
 const fleet=model.fleet;
 if(blocked||model.drive||fleet.drive||model.fleetError||model.floorError||model.carousel.moving||model.turntableMotion||model.removalMotion||model.handling?.transit)return [];
 const inside=!!voyage?.active;
 const avatar=inside?voyage.interior:ctx?.controller;
 if(!avatar||![avatar.x,avatar.z].every(Number.isFinite))return [];
 if(inside){
  if(voyage.seated||avatar.seated||avatar.greetings?.pair||avatar.buggyMounted||voyage.carrierDocking?.visitor||avatar.deck!=="lower"||!voyage.isGrounded?.())return [];
 }else if(!ctx?.canDrive||!avatar.nearGround||model.surfaceActive)return [];
 return fleet.vehicles.flatMap(v=>{
  const p=inside?(!v.surfacePose?fleet.bayPose(v.bay):null):fleet.surfacePosition(v,ctx);
  if(!p)return [];
  const distance=Math.hypot(avatar.x-p.x,avatar.z-p.z);
  return distance<=(inside?2.5:3)?[{id:v.id,name:v.spec.name,kind:v.kind,distance}]:[];
 }).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
}
export function syncFleetInterior(i,p,{resetLook=false}={}){
 if(!i||!p)return;
 if(resetLook){i.buggyLookYaw=0;i.pitch=0;}
 i.buggyMounted=true;i.buggyQuickDrive=true;i.deck="lower";
 i.x=p.x;i.z=p.z;i.buggyHeading=p.yaw;
 i.yaw=p.yaw+(i.buggyLookYaw??0);i.buggyEyeY=p.y+(p.spec?.eyeHeight??1.35);
}
export function clearFleetInterior(i){
 if(!i)return;
 i.buggyMounted=false;
 for(const key of ["buggyQuickDrive","buggyEyeY","buggyHeading","buggyLookYaw"])delete i[key];
}
export function mountFleetRide(model,id,voyage,ctx,options){
 if(!fleetRideCandidates(model,voyage,ctx,options).some(q=>q.id===id))return false;
 const fleet=model.fleet,v=fleet.get(id);
 if(voyage?.active){
  if(!fleet.mount(id,voyage.interior))return false;
  syncFleetInterior(voyage.interior,fleet.drive,{resetLook:true});
 }else{
  const p=fleet.surfacePosition(v,ctx);
  if(!p||!fleet.mountAt(v,p,true))return false;
  ctx.placePlayer?.(fleet.drive,fleet.drive,0);
 }
 fleet.drive.engine=true;
 return true;
}
// Find a safe walking point beside the parked vehicle, not inside its wheels.
export function parkFleetRide(model,interior){
 const fleet=model.fleet,p=fleet.drive,v=fleet.get(fleet.activeId);
 if(!interior||!p||!v||fleet.surfaceActive||Math.abs(p.speed)>.1)return false;
 const bay=fleet.bayPose(v.bay);
 if(Math.hypot(p.x-bay.x,p.z-bay.z)>.65)return false;
 const w=v.spec.halfWidth+.65,l=v.spec.halfLength+.65;
 const spot=[[w,0],[-w,0],[0,-l],[0,l]].map(([x,z])=>vehiclePoint(bay,x,z))
  .find(([x,z])=>!interior.canOccupy||interior.canOccupy(x,z,{deck:"lower"}));
 if(!spot||!fleet.park())return false;
 clearFleetInterior(interior);interior.x=spot[0];interior.z=spot[1];return true;
}
// Hold-to-drive: releasing a pedal or losing focus brakes; changing direction
// brakes to a standstill before applying opposite torque.
export function fleetRideInput(held,speed,{steer=0,blocked=false}={}){
 const accel=!!held.accel,reverse=!!held.back;
 const changing=(reverse&&speed>.1)||(accel&&speed<-.1);
 const brake=blocked||!!held.brake||accel===reverse||changing;
 const turn=held.left||held.right?Number(!!held.right)-Number(!!held.left):Math.max(-1,Math.min(1,Number(steer)||0));
 return {throttle:brake?0:1,brake:brake?1:0,reverse:reverse&&!accel,steer:turn};
}
