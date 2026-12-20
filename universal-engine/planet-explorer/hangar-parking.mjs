import {inCarousel} from "./hangar-carousel.mjs?v=20261220-central-six";
import {SHIP_STERN,EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20261220-central-six";
import {drivingSurface} from "./buggy-drive.mjs?v=20261220-central-six";
import {collides,workshopObstacles} from "./vehicle-fleet.mjs?v=20261220-fleet-service";
import {DEFAULT_ARM} from "./purchased-vehicle.mjs?v=20261220-fleet-service";
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function ready(model,v,automatic){
 const p=model.drive??model.fleet.drive;
 return !!(p&&v?.active&&v.isGrounded?.()&&v.hatchOpen&&!model.surfaceActive&&!model.fleet.surfaceActive&&
  !model.carousel.moving&&!model.turntableMotion&&!model.floorError&&!model.fleetError&&
  p.z>=SHIP_STERN&&p.z<=EXIT_RAMP.end+(automatic?Math.max(2,(p.spec.halfLength??1.1)+.18):0)&&Math.abs(p.x)<=1&&(automatic?p.speed>=0&&p.speed<=3.6:Math.abs(p.speed)<.1)&&Math.abs(wrap(p.yaw))<.35);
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
export function advanceParking(job,model,v,dt,ground,save){
 const {owner,index,p,start}=job,c=model.carousel;
 if(owner.drive!==p||!v?.active||!v.isGrounded?.()||!v.hatchOpen)return "停止";
 if(c.moving){c.tick(dt,false);return "スロット呼出中";}
 const target=c.slot(index),duration=(start.z-target.z)/1.65;
 job.progress+=Math.max(0,Math.min(.05,dt));
 const u=Math.min(1,job.progress/duration),t=Math.min(1,Math.max(0,(job.progress-duration)/2));
 const q={...p,x:start.x*(1-u),z:start.z+(target.z-start.z)*u,yaw:wrap(start.yaw)*(1-u)+Math.PI*t*t*(3-2*t),
  pitch:(start.pitch??0)*(1-u),wheelAngle:(start.wheelAngle??0)+(start.z-target.z)*u/p.spec.wheelRadius};
 if(Number.isFinite(p.trailerAngle))q.trailerAngle=start.trailerAngle*(1-u);
 q.y=drivingSurface(q,{hatch:true,ground});
 const obstacles=model.fleet.obstacles();
 if(owner!==model)obstacles.push(...workshopObstacles(model));
 else obstacles.push(...workshopObstacles(model).slice(1));
 if(q.y===null||collides(q,obstacles))return "障害物のため停止";
 Object.assign(p,q);
 if(t<1)return u<1?"自動入庫中":"ハッチ方向へ旋回中";
 const old={parkedPose:model.parkedPose,parkedOnCarousel:model.parkedOnCarousel};
 if(owner===model){model.parkedPose=null;model.parkedOnCarousel=true;}
 try{save();}catch{Object.assign(model,old);return "保存失敗・手動で駐車してください";}
 if(owner===model)model.drive=null;else owner.abort();
 return "駐機完了";
}
