import {inCarousel} from "./hangar-carousel.mjs?v=20261222-walk-clearance";
import {SHIP_STERN,EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {INNER_HATCH_Z} from "./ship-deck-operations.mjs?v=20261229-mech-return";
import {drivingSurface,footprint} from "./buggy-drive.mjs?v=20270101-bridge-five";
import {collides,workshopObstacles} from "./vehicle-fleet.mjs?v=m01-fall3";
import {DEFAULT_ARM} from "./purchased-vehicle.mjs?v=m01-fall3";
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function ready(model,v,automatic){
 const p=model.drive??model.fleet.drive;
 return !!(p&&v?.active&&v.isGrounded?.()&&v.hatchOpen&&!model.surfaceActive&&!model.fleet.surfaceActive&&
  !model.carousel.moving&&!model.turntableMotion&&!model.floorError&&!model.fleetError&&
  (!v.airlock||!v.airlock.inner)&&p.z>=SHIP_STERN&&p.z<=EXIT_RAMP.end+(automatic?Math.max(2,(p.spec.halfLength??1.1)+1.2):0)&&Math.abs(p.x)<=1&&(automatic?p.speed>=0&&p.speed<=3.6:Math.abs(p.speed)<.1)&&Math.abs(wrap(p.yaw))<.35);
}
export const entryReady=(model,v)=>ready(model,v,false);
export const autoEntryReady=(model,v)=>ready(model,v,true);
// Index the vehicle's own vacant slot, pull in, then turn on the pad.
export function beginParking(model,v,automatic=false){
 if(!ready(model,v,automatic))return null;
 const fleet=model.fleet,item=fleet.get(fleet.activeId),owner=model.drive?model:fleet,p=owner.drive;
 if(item?.kind==="excavator"&&Object.entries(DEFAULT_ARM).some(([k,n])=>Math.abs(item.arm[k]-n)>1))return null;
 if(owner===fleet&&model.parkedPose&&!model.parkedOnCarousel&&inCarousel(model.parkedPose,1.45))return null;
 if(model.floor.visualParts().some(q=>inCarousel(q,Math.hypot(q.w,q.d)/2)))return null;
 const index=owner===model?0:item.bay+1;
 if(!model.carousel.align(index))return null;
 Object.assign(p,{speed:0,rpm:0,engine:false,steer:0,bank:0});
 return {owner,index,p,start:{...p},progress:0};
}
export function advanceParking(job,model,v,dt,ground,save,onHatch,retainPilot=false){
 const {owner,index,p,start}=job,c=model.carousel;
 if(owner.drive!==p||!v?.active||!v.isGrounded?.()||(!v.hatchOpen&&!job.gatePassed))return "停止";
 // On a grounded ship, stop completely inside the vehicle chamber before
 // sealing the outside and opening the inner door. Never pass both open.
 if(v.airlock&&!job.gatePassed){
  const points=footprint(p);
  if(points.every(([x,z])=>Math.abs(x)<EXIT_RAMP.halfWidth-.08&&z>INNER_HATCH_Z+.25&&z<SHIP_STERN-.25)){
   const closed=onHatch?onHatch():v.toggleHatch();
   if(!closed?.ok||v.hatchOpen)return "外ハッチ閉鎖失敗・手動で操作してください";
   const opened=v.airlockAction("inner");
   if(!opened?.ok||!v.airlock.inner)return "内ハッチ開放失敗・手動で操作してください";
   job.gatePassed=true;
  }
 }
 if(c.moving){c.tick(dt,false);return "スロット呼出中";}
 const target=c.slot(index),duration=(start.z-target.z)/1.65;
 const progress=job.progress+Math.max(0,Math.min(.05,dt));
 const u=Math.min(1,progress/duration),t=Math.min(1,Math.max(0,(progress-duration)/2));
 const q={...p,x:start.x*(1-u),z:start.z+(target.z-start.z)*u,yaw:wrap(start.yaw)*(1-u)+Math.PI*t*t*(3-2*t),
  pitch:(start.pitch??0)*(1-u),wheelAngle:(start.wheelAngle??0)+(start.z-target.z)*u/p.spec.wheelRadius};
 if(Number.isFinite(p.trailerAngle))q.trailerAngle=start.trailerAngle*(1-u);
 if(p.spec?.mech){q.mechStance=1;q.gaitPhase=(start.gaitPhase??0)+progress*3;q.gaitBlend=u<1?.72:0;q.gaitForward=1;}
 q.y=drivingSurface(q,{hatch:v.hatchOpen,innerHatch:v.airlock?.inner!==false,ground});
 const obstacles=model.fleet.obstacles();
 if(owner!==model)obstacles.push(...workshopObstacles(model));
 else obstacles.push(...workshopObstacles(model).slice(1));
 if(q.y===null||collides(q,obstacles))return "障害物のため停止";
 job.progress=progress;Object.assign(p,q);
 if(t<1)return u<1?"自動入庫中":"ハッチ方向へ旋回中";
 const old={parkedPose:model.parkedPose,parkedOnCarousel:model.parkedOnCarousel};
 if(owner===model){model.parkedPose=null;model.parkedOnCarousel=true;}
 try{save();}catch{Object.assign(model,old);return "保存失敗・手動で駐車してください";}
 if(owner===model)model.drive=null;else if(!retainPilot||!p.spec?.mech)owner.abort();
 return "駐機完了";
}
