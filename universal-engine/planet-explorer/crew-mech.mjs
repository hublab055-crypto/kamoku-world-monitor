import {wakeKind,wakeSegment} from "./mech-wake.mjs";
import {M02_PROFILE,M02_LOADOUT,interceptorPack,updateWings} from "./m02.mjs?v=m02-1-ops1";
import {shieldParts} from "./mech-shield.mjs?v=ops1";
import {airEffects,atmosphereParts} from "./m01-atmosphere.mjs?v=m01-water7";
import {gunMount} from "./m01-mount.mjs?v=m01-water7";
import {meleeParts} from "./m01-weapons.mjs?v=m01-line5";
import {jetPlume} from "./m01-exhaust.mjs";
import {updateTrail} from "./m01-flight.mjs?v=m01-water7-ops1";
import {flightVelocity,landingEffect,sonicState} from "./mech-aerospace.mjs?v=m02-1";
import {advanceMechGait,mechGaitLegs,mechFlightRoot,mechFlightPoint} from "./mech-motion.mjs?v=m01-water7";
import {advanceMechBoot,mechReady,mechAimTarget,stepMechEVA,mechFuelMax,refitSystems} from "./mech-mission.mjs?v=m02-1-ops1";
// UE original M-01 walker, all dimensions in game metres. This is a game
// movement and equipment model, not a real machine or weapon specification.
export const MECH_SPEC=Object.freeze({name:"M-01 汎用作業ロボ",mech:true,displacement:0,ratio:1,mass:8000,wheelRadius:.45,wheelbase:1.5,halfWidth:1.43,halfLength:1.6,maxSpeed:29.1,idleRPM:0,maxRPM:100,maxSteer:1.6,suspensionTravel:.35,eyeHeight:2.18});
export const MECH_WORK_LOADOUT=Object.freeze({hand:"drill",left:"grapple",shoulder:"none"});
export const MECH_DEFENSE_LOADOUT=Object.freeze({hand:"autocannon",left:"grapple",shoulder:"cannon"});
export const MECH_GEAR=Object.freeze({
 none:{name:"肩部ユニットなし",slot:"shoulder",range:0,cooldown:0,inactive:true},
 cannon:{name:"砲塔",slot:"shoulder",range:95,damage:24,cooldown:1.2},
 missile:{name:"ミサイル",slot:"shoulder",range:140,damage:38,cooldown:2.0},
 autocannon:{name:"機関砲",slot:"hand",range:36,damage:8,cooldown:.2},
 shotgun:{name:"ショットガン",slot:"hand",range:12,damage:18,cooldown:.85},
 sword:{name:"剣",slot:"hand",range:4.2,damage:24,cooldown:.8},
 hammer:{name:"ハンマー",slot:"hand",range:4.0,damage:32,cooldown:1.2,mineTool:true},
 axe:{name:"斧",slot:"hand",range:4.0,damage:26,cooldown:1,mineTool:true},
 drill:{name:"採掘ドリル",slot:"hand",range:4.5,tool:"mine",cooldown:.6},
 grapple:{name:"採取グラッパー",slot:"hand",range:4,tool:"mine",cooldown:.85}
});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const unit=n=>Number.isFinite(n)?clamp(n,-1,1):0;
export function restoreMechGear(raw){
 const hand=MECH_GEAR[raw?.hand]?.slot==="hand"?raw.hand:"drill",left=MECH_GEAR[raw?.left]?.slot==="hand"&&raw.left!==hand?raw.left:hand==="grapple"?"drill":"grapple";return {hand,left,shoulder:MECH_GEAR[raw?.shoulder]?.slot==="shoulder"?raw.shoulder:MECH_WORK_LOADOUT.shoulder};
}
// Physical unit exchange only while stopped at a ship service berth.
export function mechCanRefit(fleet,item,p){
 if(!fleet||item?.kind!=="mech"||!p||fleet.surfaceActive||p.space||p.freeSpace||!mechReady(p)||Math.abs(p.speed??Infinity)>=.1||p.landingRemaining>0||item.mechCargo)return false;
 const bay=fleet.bayPose?.(item.bay);return !!bay&&Math.hypot(p.x-bay.x,p.z-bay.z)<.7;
}
export const frameSpec=frame=>frame==="M02"?{...MECH_SPEC,...M02_PROFILE}:{...MECH_SPEC};
// Each chassis keeps its own fittings. Shared systems retain damage, ammo and fuel.
export function exchangeFrame(fleet,item,p,save){
 if(!mechCanRefit(fleet,item,p)||fleet.drive!==p||item.id!==fleet.activeId||item.service?.removed||fleet.carousel?.moving)return false;
 const old={mechSystems:item.mechSystems,spec:item.spec,gear:item.gear,alternateGear:item.alternateGear};
 const pose={...p};
 const toM02=item.spec.frame!=="M02";
 item.spec=frameSpec(toM02?"M02":"M01");
 item.mechSystems=refitSystems(old.mechSystems,p,item.spec.frame??"M01");
 p.fuel=p.charge=item.mechSystems.fuel;
 p.missileSalvo=1;
 p.autoGather=null;
 item.alternateGear=old.gear;
 item.gear=restoreMechGear(old.alternateGear??(toM02?M02_LOADOUT:MECH_WORK_LOADOUT));
 Object.assign(p,{spec:{...item.spec,eyeHeight:p.spec.eyeHeight},wingSpread:0,shieldPulse:null,mineMode:false,mineModeLeft:false,lockId:null,sight:false,sightBlend:0});
 try{save();return true;}catch(e){
  Object.assign(item,old);
  for(const key of Object.keys(p))if(!(key in pose))delete p[key];
  Object.assign(p,pose);
  throw e;
 }
}
export function stepMech(p,input,dt,{surface=false,space=false,ground,water,blocked=()=>false,environment={}}={}){
 if(!Number.isFinite(dt)||dt<=0)return p;
 dt=Math.min(dt,.05);
 if(p.shieldPulse){
  const remaining=p.shieldPulse.remaining-dt;
  p={...p,shieldPulse:remaining>0?{...p.shieldPulse,remaining}:null};
 }
 if(p.bootRemaining>0)return advanceMechBoot(p,dt);
 if(space){
  const q=stepMechEVA({...p,trail:[],jetTime:(p.jetTime??0)+dt},input,dt,{blocked});
  q.escapeSpeed=Math.sqrt(2*(environment.gravity??9.81)*(environment.radiusM??6371000));
  return updateWings(p,q,dt);
 }
 const recovery=Math.max(0,(p.landingRemaining??0)-dt);
 const enabled=mechReady(p)&&!input.disabled&&!recovery,forward=enabled?unit(input.forward):0,side=enabled?unit(input.side):0;
 const yaw=p.yaw+(enabled?unit(input.turn):0)*1.6*dt;
 const oldLift=surface?Math.max(0,p.lift??0):0;
 let lift=oldLift,vy=surface?p.vy??0:0,fuel=clamp(p.fuel??p.charge??mechFuelMax(p),0,mechFuelMax(p));
 const up=surface&&enabled&&(p.hull??200)>0&&!!input.up,down=surface&&enabled&&!!input.down,upHeld=up?(p.upHeld??0)+dt:0;
 let flightEngaged=surface&&!!p.flightEngaged&&!input.endFlight&&fuel>0&&(p.hull??200)>0;
 if(up&&(!p.inWater||p.depth<=.01)&&upHeld>=.32&&fuel>0&&!down&&!input.endFlight)flightEngaged=true;
 const thrust=surface&&enabled&&fuel>0&&flightEngaged;
 const diving=surface&&enabled&&!thrust&&oldLift>8&&vy<0&&!p.brakeRequested&&(input.down||input.dash);
 const braking=surface&&enabled&&!thrust&&oldLift>1&&vy<0&&!!p.brakeRequested;
 const spread=oldLift>.1?(p.spread||0)+(Number(braking)-(p.spread||0))*(1-Math.exp(-dt*6)):0;
 const norm=Math.max(1,Math.hypot(forward,side)),walkLimit=(p.inWater?(input.dash?12:5):surface?(oldLift>.05?5.5:input.dash?29.1:6.7):1.8)*(input.carrying?.65:1)*((p.hull??200)>0?1:.35);
 let vx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)/norm*walkLimit,vz=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)/norm*walkLimit,boost=false,boostTime=0;
 const oldGround=ground?.(p.x,p.z),oldY=Number.isFinite(p.y)?p.y:(oldGround??0)+oldLift;
 if(p.inWater&&!thrust)vy=0;
 if(surface&&(thrust||oldLift>.001||up&&!p.inWater)){
  const d=flightVelocity({...p,diving,spread,y:oldY,vx:p.vx??vx,vz:p.vz??vz},{forward:forward*(input.carrying?.65:1),side:side*(input.carrying?.65:1),yaw,up,down,levelFlight:input.levelFlight,verticalAxis:input.vertical,travelSpeed:input.travelSpeed,dash:!!input.dash,thrust,dt,environment,fuel,oldLift});
  ({vx,vz,vy,fuel,boost,boostTime}=d);
  if(!thrust&&oldLift<.05&&up){vx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)/norm*walkLimit;vz=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)/norm*walkLimit;}
 }
 let x=p.x+vx*dt,z=p.z+vz*dt,h=ground?.(x,z);
 if(!Number.isFinite(h)){x=p.x;z=p.z;h=oldGround;vx=vz=0;}
 let newY=surface&&(oldLift>.001||thrust||up)?oldY+vy*dt:h??oldY;
 const basin=surface&&water?.(x,z);
 const inWater=!!(basin?.depth>0&&newY<=h&&(!thrust||down));
 let depth=0;
 if(inWater){
  flightEngaged=false;
  // Depth is measured at the feet. Neutral buoyancy holds the selected depth.
  const entry=p.inWater?p.depth:0;
  depth=clamp(entry+(Number(down)-Number(up))*dt*5,0,basin.depth);
  if(!up&&!down&&depth<Math.min(1.7,basin.depth))depth=Math.min(1.7,basin.depth,depth+dt*2);
  vy=p.inWater?(p.depth-depth)/dt:0;
  newY=h-depth;
 }else if(p.inWater&&!thrust)newY=h;
 const impact=!inWater&&surface&&oldLift>.001&&Number.isFinite(h)&&newY<=h&&vy<-.3;
 const effect=impact?landingEffect(-vy):null;
 lift=surface?Math.max(0,newY-(h??oldY)):0;
 if(lift===0){if(!inWater)vy=0;if(!up||down||fuel<=0)flightEngaged=false;if(impact)vx=vz=0;}
 const landingRemaining=effect?effect.landingDuration:recovery;
 const landingDuration=effect?.landingDuration??p.landingDuration??1.05;
 const stance=surface?(landingRemaining>landingDuration*.46?.17:1):p.standRequested===true?1:0,progress=clamp((p.mechStance??stance)+(stance-(p.mechStance??stance))*Math.min(1,dt*6),0,1);
 const speed=Math.hypot(vx,vz)*(forward<0?-1:1);
 const hull=Math.max(0,(p.hull??200)-(effect?.impactDamage??0));
 // Tuck before contact so the feet, not the front armour, absorb the landing.
 const flare=clamp((lift-1)/Math.max(5,-vy*.85),0,1);
 const horizontal=Math.hypot(vx,vz),leanTarget=diving?Math.PI*flare:spread>.001&&!thrust?spread*flare*Math.PI/2:lift>.5&&thrust&&(horizontal>45||input.cruise&&horizontal>5)?Math.min(1.45,Math.atan2(horizontal,Math.max(1,Math.abs(vy)))):0;
 const flightLean=impact||lift<=.05?0:(p.flightLean??0)+(leanTarget-(p.flightLean??0))*Math.min(1,dt*4.5);
 const travelYaw=leanTarget>0&&horizontal>.5?Math.atan2(vx,-vz):yaw,oldVisual=p.flightVisualYaw??yaw;
 const flightVisualYaw=flightLean>.02?oldVisual+Math.atan2(Math.sin(travelYaw-oldVisual),Math.cos(travelYaw-oldVisual))*Math.min(1,dt*6):yaw;
 const strength=effect?.landingStrength??p.landingStrength??0,telemetry=sonicState({...p,x,y:(h??oldY)+lift,z},Math.hypot(vx,vz,vy),(h??oldY)+lift,environment,dt);
 let q={...p,x,z,y:(h??oldY)+lift,yaw,speed,rpm:Math.round(fuel),lift,vx,vz,vy,fuel,charge:fuel,hull,thrust,boost,boostTime,boostMode:lift>.05&&flightEngaged&&fuel>0&&hull>0&&!!p.boostMode,flightEngaged:flightEngaged&&fuel>0&&hull>0,flightLean,flightVisualYaw,upHeld,thrustSide:side,thrustForward:forward,thrustVertical:vy,mechStance:impact?.25:progress,landingRemaining,landingDuration,landingStrength:strength,dustStrength:effect?.dustStrength??p.dustStrength??0,impactSpeed:effect?.impactSpeed??p.impactSpeed??0,impactRadius:effect?.impactRadius??p.impactRadius??0,landingSerial:(p.landingSerial??0)+(impact?1:0),flightMode:lift>.1?(telemetry.freeSpace?"space":thrust?"powered":p.flightEngaged||p.flightMode==="glide"||p.flightMode==="space"||oldLift>30?"glide":"jump"):landingRemaining>0?"landing":input.dash&&Math.abs(speed)>.05?"run":"walk",...telemetry,...advanceMechGait(p,{forward,side,speed,running:!!input.dash,air:lift>.08||landingRemaining>0,dt}),
  actionTime:Math.max(0,(p.actionTime??0)-dt),ejectTime:Math.max(0,(p.ejectTime??0)-dt),aimPitch:clamp((p.aimPitch??0)+(enabled?unit(input.look):0)*1.3*dt,-1.25,1.25),pitch:0,steer:0,wheelAngle:((p.wheelAngle??0)+Math.abs(speed)*dt*2)%(2*Math.PI),
  spec:{...p.spec,eyeHeight:2.18+2.24*(impact?.25:progress)}};
 Object.assign(q,{inWater,depth,waterDepth:inWater?basin.depth:0});
 if(inWater)Object.assign(q,{y:newY,flightMode:depth>=basin.depth-.01?"seabed":depth>4.42?"dive":"wade",
  thrust:false,boost:false,flightLean:0,airDensity:0,mach:0,sonicTime:0,sonicSerial:p.sonicSerial??0,vy});
 if(!Number.isFinite(h)||p.inWater&&!inWater&&!thrust&&p.depth>2.5||!inWater&&!p.inWater&&(!surface||lift<.05&&!impact)&&Math.abs(h-(p.y-oldLift))>.45||blocked(p,q)){
  q={...q,inWater:p.inWater,depth:p.depth,waterDepth:p.waterDepth,x:p.x,z:p.z,y:p.inWater?p.y:Number.isFinite(oldGround)?oldGround+lift:p.y,speed:0,vx:0,vz:0,gaitPhase:p.gaitPhase??0,gaitBlend:Math.max(0,(p.gaitBlend??0)-dt*5),wheelAngle:p.wheelAngle??0,yaw:p.yaw};
 }
 q.diving=!!diving&&!inWater&&lift>8;
 q.escapeSpeed=telemetry.freeSpace?Math.sqrt(2*(environment.gravity??9.81)*(environment.radiusM??6371000)/(1+q.y/(environment.radiusM??6371000))):0;
 q.spread=lift>.1?spread:0;
 q.brakeRequested=!!p.brakeRequested&&!flightEngaged&&lift>.1;
 Object.assign(q,airEffects(q,dt));
 q.jetTime=(p.jetTime??0)+dt;
 q.trail=updateTrail(q,dt);
 return updateWings(p,q,dt);
}
export function mechCanUse(p,surface){return !!(mechReady(p)&&(p.hull??200)>0&&!(p.landingRemaining>0)&&(surface||p?.space));}
export function mechTarget(p,targets,range,heading=p.yaw,pitch=p.aimPitch??0,options){return mechAimTarget(p,targets,range,heading,pitch,options);}
export const BOARD_SECONDS=3.6;
export function boardingPose(t){
 const smooth=(a,b)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);};
 // One reversible timeline. Face the hull (+Z) until both boots reach the sill.
 const hatch=smooth(0,.16)*(1-smooth(.88,1));
 const approach=smooth(.16,.36),climb=smooth(.38,.63),turn=smooth(.65,.74);
 const sit=smooth(.75,.86),enter=smooth(.86,.88);
 const stride=climb*4,phase=stride*Math.PI;
 const grip=smooth(.31,.38)*(1-smooth(.61,.65));
 return {hatch,climb,enter,sit,grip,phase,seatZ:.03,
  z:-2.30+.79*approach+.56*climb+.37*smooth(.61,.65)+.61*sit,
  y:.88*climb,step:.026*Math.sin(phase)**2,turn:Math.PI*turn,
  walking:t>.02&&t<.36||t>.61&&t<.75};
}
export function mechVisual(v,p){
 const interceptor=(v.spec??p.spec)?.frame==="M02";
 const steel=interceptor?[.16,.26,.39]:[.38,.48,.49],armor=interceptor?[.81,.86,.89]:[.64,.67,.57],
  dark=[.09,.14,.17],blue=interceptor?[.09,.93,1]:[.15,.60,.72],silver=[.69,.73,.74],orange=interceptor?[1,.26,.06]:[.90,.57,.15];
 const parts=[],s=clamp(p.mechStance??(v.surfacePose?1:0),0,1),air=p.space||p.lift>.1,gait=mechGaitLegs({...p,mechStance:s});
 const lerp=(a,b)=>a+(b-a)*s;
 const box=(x,y,z,w,h,d,color,rx=0)=>({shape:"cube",x,y,z,w,h,d,color,rx,center:true});
 const cyl=(x,y,z,w,h,d,color,axis="x")=>({shape:"cylinder",x,y,z,w,h,d,color,axis,center:true});
 const link=(a,b,w,color)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];return {...box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,w,Math.hypot(dx,dy,dz),color,Math.atan2(-dy,Math.hypot(dx,dz))),ry:Math.atan2(dx,dz)};};
 const hydraulic=(a,b,k)=>{
  // Telescoping ornamental cylinder follows the two changing joint centres.
  const t=f=>a.map((n,i)=>n+(b[i]-n)*f),off=q=>[q[0]+k*.25,q[1],q[2]+.15],u=off(t(.13)),v=off(t(.62)),w=off(t(.92));
  const tube=(a,b,d,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];return {shape:"cylinder",x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,z:(a[2]+b[2])/2,w:d,h:Math.hypot(dx,dy,dz),d,color:c,rx:Math.atan2(Math.hypot(dx,dz),dy),ry:Math.atan2(dx,dz),center:true};};
  const hose=f=>{const q=off(t(f));return [q[0]+k*(.12+.075*Math.sin(f*Math.PI)),q[1],q[2]+.08];};
  return [tube(hose(.14),hose(.48),.044,dark),tube(hose(.48),hose(.87),.044,dark),
   tube(hose(.44),hose(.49),.061,silver),tube(off(t(.16)),off(t(.22)),.202,silver),tube(u,v,.18,dark),tube(off(t(.45)),w,.091,silver),tube(off(t(.53)),off(t(.69)),.21,steel),cyl(...u,.23,.14,.23,orange),cyl(...w,.18,.11,.18,silver)];
 };
 const root=mechFlightRoot(p),stream=clamp((p.flightLean??0)/1.45,0,1);
 const emit=(role,details)=>{if(v.service?.removed===role)return;
  // Mark only structural materials. Cargo, lamps, exhaust and safety paint keep their own finish.
  if(role!=="cargo"&&!role.endsWith("Fx"))for(const q of details){
   if(q.color===armor)q.metal="plate";
   else if(q.color===silver)q.metal="polished";
   else if(q.color===steel||q.color===dark)q.metal="satin";
  }
  parts.push({id:v.id+"-mech-"+role,shape:"cube",...root,details});};
 const hipY=gait.hipY,bob=hipY-lerp(1.22,2.71),chestY=lerp(1.81,3.75)+bob,shoulderY=lerp(2.14,4.28)+bob;
 // Outer bearing stacks track joint centres through kneeling and flight.
 const bearing=([x,y,z],k,offset,r)=>[
  cyl(x+k*offset,y,z,r,.13,r,dark),
  cyl(x+k*(offset+.075),y,z,r*.74,.055,r*.74,steel),
  cyl(x+k*(offset+.11),y,z,r*.34,.04,r*.34,orange)
 ];
 // Clear bay: x ±0.53, local floor -0.93, roof +0.86.
 // Carry the hip loads behind the seat, leaving the toe box open.
 emit("frame",[
  box(0,chestY-.99,-.21,1.55,.12,1.48,steel),
  box(0,chestY,.49,1.62,1.86,.22,dark),
  box(0,chestY+.935,-.20,1.65,.15,1.52,armor),
  box(0,chestY-.69,.16,.50,.48,.44,steel),
  box(0,chestY-.45,.03,.59,.10,.53,dark),
  box(0,chestY-.03,.31,.56,.78,.11,dark,-.08),
  box(0,chestY+.45,.335,.35,.22,.12,steel),
  ...[-1,1].flatMap(k=>[
   box(k*.68,chestY,-.17,.30,1.83,1.42,steel),
   box(k*.68,chestY,-.91,.31,1.83,.09,dark),
   box(k*.69,chestY+.12,-.972,.23,1.22,.07,armor),
   box(k*.69,chestY-.62,-.99,.19,.11,.05,orange),
   box(k*.69,chestY+.55,-1.02,.17,.075,.04,blue),
   ...[-.41,.66].flatMap(y=>[-1,1].map(a=>({...cyl(k*.69+a*.066,chestY+y,-1.02,.038,.03,.038,silver,"z"),rx:Math.PI/2}))),
   ...[0,1,2,3].map(i=>box(k*.69,chestY+.30-i*.13,-1.02,.18,.064,.06,dark,-.36)),
   box(k*.44,chestY-.24,-.12,.14,.31,.39,dark),
   box(k*.44,chestY-.035,-.22,.075,.15,.075,orange),
   box(k*.61,hipY,.20,.32,.47,.55,dark),
   link([k*.7,hipY,.22],[k*.7,chestY+.38,.31],.14,silver)
  ])]);
 // The chest hatch opens visibly during boarding, then closes over the seat.
 const hatchOpen=clamp(v.boardingProgress??(v.boarding?1:0),0,1),ha=hatchOpen*Math.PI/2;
 // Keep the visor frame and inspection lamps rigidly attached to the hinge.
 const trim=(x,y,z,w,h,d,c)=>box(x,chestY+.86+y*Math.cos(ha)-z*Math.sin(ha),-1.06+y*Math.sin(ha)+z*Math.cos(ha),w,h,d,c,ha);
 if(hatchOpen>0)emit("access",[box(0,.85,-.95,.70,.06,.42*hatchOpen,steel),...[-1,1].flatMap(k=>[
  link([k*.32,.88,-.95],[k*.32,.88-.88*hatchOpen,-.95-.56*hatchOpen],.049,steel),
  link([k*.36,1.95,-.63],[k*.36,1.95-.88*hatchOpen,-.63-.56*hatchOpen],.055,orange),
  link([k*.36,1.95,-.63],[k*.36,.88,-.85],.045,steel),
  link([k*.36,1.95-.88*hatchOpen,-.63-.56*hatchOpen],[k*.32,.88-.88*hatchOpen,-.95-.56*hatchOpen],.043,steel),
  ...[.25,.5,.75].map(f=>box(k*.16,.858-.88*f*hatchOpen,-.95-.56*f*hatchOpen,.32,.044,.17,silver))])]);
 emit("hatch",[
  trim(0,-.89,0,1.09,1.79,.14,steel),
  trim(0,-1.24,-.11,1.02,.98,.12,armor),
  trim(0,-1.55,-.18,.92,.095,.03,dark),
  ...[-1,1].flatMap(k=>[trim(k*.43,-.93,-.185,.10,.24,.05,orange),trim(k*.43,-1.36,-.185,.10,.22,.05,steel)]),
  trim(0,-.45,-.085,.98,.16,.05,steel),
  ...[-1,1].flatMap(k=>[trim(k*.485,-.27,-.087,.065,.49,.05,armor),
   trim(k*.37,-.45,-.12,.14,.06,.03,orange)]),trim(0,-.31,-.016,1.08,.62,.15,hatchOpen>.03?armor:dark),
  trim(0,-.19,-.105,.86,.24,.016,blue),
  // Recessed controls on the inside of the upward-opening hatch.
  trim(0,-.30,.086,.84,.31,.032,dark),
  ...(interceptor?[-1,1].flatMap(k=>[
   trim(k*.36,-1.3,.196,.09,.76,.035,orange),
   trim(k*.21,-1.57,.20,.13,.14,.05,steel),
   trim(k*.21,-1.57,.235,.076,.076,.02,blue)]):[]),
  trim(0,-.26,.106,.52,.13,.012,blue),
  ...[-1,1].flatMap(k=>[trim(k*.35,-.29,.11,.085,.2,.018,steel),
    ...[0,1,2].map(j=>trim(k*(.07+j*.09),-.39,.11,.063,.033,.014,j===2?orange:silver))])]);
 let rightHand=null,leftHand=null;
 for(const {k,knee,hip,foot,armSwing:walk} of gait.legs){
  emit(k<0?"leftLeg":"rightLeg",[
   ...bearing(knee,k,.29,.45),
   ...[.22,.52,.80].map(f=>{
    const q=u=>knee.map((n,i)=>n+(foot[i]-n)*u+[k*.09,.04,-.235][i]);
    return link(q(f-.11),q(f+.11),.205,armor);
   }),
   box(foot[0],foot[1]+.072,foot[2]-.38,.62,.134,.29,armor,-.24),
   box(foot[0],Math.max(.15,foot[1]-.1),foot[2]-.515,.44,.074,.034,orange),
   link(hip,knee,.55,steel),link(knee,foot,.46,armor),...hydraulic(hip,knee,k),...hydraulic(knee,foot,k),cyl(...knee,.55,.24,.55,dark),cyl(...hip,.48,.25,.48,silver),
   box(foot[0],Math.max(.15,foot[1]-.10),foot[2],.74,.30,1.02,dark),
   box(k*.61,knee[1]+.05,knee[2]-.29,.43,.30,.12,armor),
   ...[-1,1].map(j=>box(foot[0]+j*.23,Math.max(.12,foot[1]-.15),foot[2]-.34,.16,.15,.32,steel)),box(foot[0],foot[1]+.06,foot[2]-.12,.67,.12,.66,steel)]);
  const reach=p.actionSlot===(k>0?"hand":"left")?Math.sin(Math.PI*clamp((p.actionTime??0)/.45,0,1))*.83:0;
  const slot=k>0?"hand":"left",gun=restoreMechGear(v.gear)[slot],carrying=v.mechCargo&&(v.mechCargo.hand??"hand")===slot,aiming=s>.45&&["autocannon","shotgun"].includes(gun)&&!carrying;
  const shoulder=[k*1.02,shoulderY,.04],elbow=[k*1.12,lerp(1.05,aiming?3.30:3.34),lerp(-.67,aiming?-.40:-walk*.55-reach*.45)],hand=[k*1.14,lerp(k<0?.40:1.02,aiming?3.55+Math.sin(p.aimPitch??0)*.38:carrying?3.12:2.55+Math.sin(p.aimPitch??0)*.42),lerp(k<0?-.93:-.47,aiming?-.96:carrying?-.95:.06+walk*.55-reach)];
  if(stream>.01){
   elbow[1]=elbow[1]*(1-stream)+(k>0?3.42:3.16)*stream;elbow[2]=elbow[2]*(1-stream)+.16*stream;
   hand[1]=hand[1]*(1-stream)+(k>0&&aiming?3.78:2.80)*stream;hand[2]=hand[2]*(1-stream)+(k>0&&aiming?-.44:.12)*stream;
  }
  if(aiming)hand.splice(0,3,...gunMount(p,slot).grip);
  const open=p.spread||0;
  if(open){
   const blend=(a,b)=>a.forEach((n,i)=>a[i]=n+(b[i]-n)*open);
   blend(elbow,[k*1.98,shoulderY-.15,.12]);
   if(!aiming)blend(hand,[k*2.88,shoulderY-.26,-.08]);
  }
  if(k>0)rightHand=hand;else leftHand=hand;
  emit(k<0?"leftArm":"rightArm",[
   ...(k<0?[cyl(elbow[0]-.27,elbow[1],elbow[2],.38,.17,.38,dark),
    cyl(elbow[0]-.37,elbow[1],elbow[2],.29,.045,.29,orange),
    box(hand[0]-.23,hand[1],hand[2]-.12,.16,.19,.37,steel)]:[]),
   ...bearing(elbow,k,.225,.32),
   box(k*1.05,shoulderY+.37,.015,.76,.17,.84,armor,-.12),
   box(k*1.38,shoulderY+.15,.015,.10,.39,.75,steel),
   ...[-1,1].map(j=>cyl(k*1.44,shoulderY+.19,j*.23,.084,.046,.084,silver)),
   ...[-1,1].map(j=>link([k*.64,chestY+.31,.34],[k*1.07,shoulderY+.12,.41+j*.055],.055,j<0?dark:steel)),
   ...bearing(shoulder,k,.32,.42),
   box(k*1.02,shoulderY+.06,-.38,.49,.28,.05,dark),
   ...[-1,0,1].map(i=>box(k*1.02,shoulderY+.06+i*.085,-.414,.41,.04,.055,i===1?orange:steel,-.28)),
   cyl(...shoulder,.60,.33,.60,dark),box(k*1.02,shoulderY+.06,0,.61,.52,.74,armor),
   link(shoulder,elbow,.36,steel),link(elbow,hand,.40,armor),...hydraulic(shoulder,elbow,k),...hydraulic(elbow,hand,k),cyl(...elbow,.40,.23,.40,silver),
   box(...hand,.40,.32,.37,dark),...[-1,0,1].map(j=>box(hand[0]+j*.11,hand[1]-.19,hand[2]-.07,.08,.15,.19,steel))]);
  emit("thruster"+k,[...(interceptor?interceptorPack(k,chestY,p,{box,cyl,armor,steel,dark,orange,blue,silver}):[]),box(k*.52,chestY-.09,.67,.48,.85,.43,dark),
   box(k*.52,chestY+.19,.89,.39,.13,.065,armor),
   ...[0,1,2].map(i=>box(k*.52,chestY-.02-i*.13,.9,.35,.055,.1,steel,.28)),
   cyl(k*.52,chestY-.49,.70,.43,.09,.43,orange,"y"),
   cyl(k*.52,chestY-.72,.70,.41,.075,.41,dark,"y"),
   cyl(k*.52,chestY-.59,.70,.35,.24,.35,silver,"y"),
   ...(p.thrust||p.diving&&p.boost?[jetPlume(k*.52,chestY-.76,.70,p,k)]:[]),
   ...(p.thrust&&k*(p.thrustSide??0)<-.05?[jetPlume(k*.76,chestY-.12,.67,p,k,true)]:[])]);
 }
 const gear=restoreMechGear(v.gear);
 const handY=rightHand?.[1]??lerp(.24,2.54),handZ=(rightHand?.[2]??lerp(-.88,-.18))-.15;
 for(const slot of ["hand","left"]){
 const sign=slot==="hand"?1:-1,g=gear[slot],hand=sign>0?rightHand:leftHand,handY=hand?.[1]??lerp(.24,2.54),handZ=(hand?.[2]??lerp(-.88,-.18))-.15,carrying=v.mechCargo&&(v.mechCargo.hand??"hand")===slot;
 if(carrying){const c=v.mechCargo.part;emit("cargo",[c.shape==="cylinder"?cyl(hand[0],handY,handZ-.33,c.w,c.h,c.d,c.color??[.66,.71,.73],"y"):box(hand[0],handY,handZ-.33,c.w,c.h,c.d,c.color??[.66,.71,.73])]);}
 if(s>.45&&!carrying){
  const swing=p.actionSlot===slot?Math.sin(Math.PI*clamp((p.actionTime??0)/.45,0,1)):0;
  const ranged=["autocannon","shotgun"].includes(g),kick=p.actionSlot===slot?Math.min(.13,(p.actionTime??0)*.6):0;
  if(ranged){
   const {point,rx,ry}=gunMount(p,slot);
   const part=(y,z,w,h,d,color)=>({...box(...point(0,y,z),w,h,d,color,rx),ry});
   emit(slot==="hand"?"handGear":"leftGear",[
    part(.03,-.47,.40,.40,1.12,dark),part(.09,-.80+kick,.33,.29,.54,steel),
    part(.29,-.44,.16,.10,.29,blue),part(-.24,-.30,.28,.32,.30,armor),
    part(.01,-1.09,.26,.24,.29,dark)]);
  }else if(g==="drill"||g==="grapple"){
   const x=hand[0],remaining=p.actionSlot===slot?clamp((p.actionTime??0)/MECH_GEAR[g].cooldown,0,1):0;
   const stroke=Math.sin(Math.PI*remaining),z=handZ;
   const shaft=(depth,width,height,color)=>cyl(x,handY-depth,z,width,height,width,color,"y");
   const tool=[shaft(.215,.29,.28,steel),shaft(.34,.36,.085,orange)];
   if(g==="drill"){
    tool.push(shaft(.45,.31,.15,dark),shaft(.635,.165,.34,silver),shaft(.84,.085,.12,steel));
    for(let i=0;i<7;i++){
     const width=.32-i*.032;
     tool.push({...box(x,handY-.53-i*.045,z,width,.055,.08,orange),ry:i*.65-remaining*Math.PI*6});
    }
   }else{
    tool.push(box(x,handY-.44,z,.55,.16,.28,dark));
    for(const side of [-1,1]){
     const pivot=x+side*.21,tip=x+side*(.31-.18*stroke);
     tool.push({...shaft(.44,.15,.31,orange),x:pivot,rx:Math.PI/2},
      link([pivot,handY-.44,z],[tip,handY-.76,z],.115,steel),
      box(tip-side*.05,handY-.76,z,.20,.09,.15,armor));
    }
   }
   emit(slot==="hand"?"handGear":"leftGear",tool);
  }else emit(slot==="hand"?"handGear":"leftGear",meleeParts(g,hand[0],handY,handZ,swing));
 }
 }
 if(s>.45&&gear.shoulder!=="none") {emit("shoulderGear",gear.shoulder==="missile"?[
  box(-1.03,shoulderY+(interceptor?.51:.37),.10,1.16,interceptor?.94:.66,.83,steel),
  box(-1.03,shoulderY+(interceptor?.51:.37),-.34,1.12,interceptor?.91:.63,.08,dark),
  ...Array.from({length:interceptor?12:8},(_,i)=>box(-1.03+(i%4-1.5)*.25,shoulderY+.23+Math.floor(i/4)*.28,-.40,.19,.19,.13,orange))
 ]:[box(-1.03,shoulderY+.15,.15,.52,.35,.57,steel),box(-1.03,shoulderY+.16,-.18,.35,.22,.25,dark)]);
 }
 if(p.landingRemaining>0&&(p.landingStrength>0||p.dustStrength>0)){const t=1-p.landingRemaining/(p.landingDuration??1.05),r=.65+t*(p.impactRadius||3*p.dustStrength);
  emit("landingFx",Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,x=Math.cos(a)*r,z=Math.sin(a)*r;return [
   ...(p.landingStrength>0?[{...box(x,.045,z,.045,.065,Math.max(.20,r*.27),[.68,.72,.65]),ry:-a}]:[]),
   {shape:"sphere",x:x*.8,y:.15+t*.40,z:z*.8,w:(.3+t*.55)*(p.dustStrength??1),h:(.13+t*.42)*(p.dustStrength??1),d:(.3+t*.55)*(p.dustStrength??1),color:[.67-t*.20,.60-t*.19,.43-t*.14],center:true}
  ];}).flat());
 }
 if(s>.45&&p.ejectTime>0&&!p.cases?.length){const t=1-p.ejectTime/.5;emit("ejected",[box(1.45+t*.75,handY+.3+t*(1-t),handZ,.08,.16,.08,orange,t*6)]);}
 const worldFx=(id,position,details,yaw=0,pitch=0)=>parts.push({id:v.id+"-mech-shotFx-"+id,shape:"cube",x:position[0],y:position[1],z:position[2],yaw,pitch,details});
 if(p.wire){
  const start=mechFlightPoint(p,[leftHand[0]-.23,leftHand[1],leftHand[2]-.31]);
  worldFx("wire",start,[link([0,0,0],p.wire.point.map((v,i)=>v-start[i]),.055,[.98,.72,.24])]);
 }
 const tail=p.trail??[],last=tail.at(-1);
 const wake=last&&last.age>0&&last.age<.30&&wakeKind(p)?[...tail,{...last,x:p.x,y:p.y+2.7,z:p.z,age:0,breakBefore:false}]:tail;
 for(let i=1;i<wake.length;i++){
  const a=wake[i-1],b=wake[i];
  const details=wakeSegment({...a,x:0,y:0,z:0},{...b,x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z));
  if(details.length)worldFx("vapor"+i,[a.x,a.y,a.z],details);
 }
 shieldParts(p,worldFx);
 if(p.sonicTime>0)atmosphereParts({...p,plasma:0,cone:0},worldFx);
 const trailFx=(id,a,b,c,w=.075)=>{const d=b.map((x,i)=>x-a[i]),l=Math.max(.0001,Math.hypot(...d));worldFx(id,a.map((x,i)=>(x+b[i])/2),[box(0,0,0,w,w,l,c)],Math.atan2(d[0],d[2]),Math.atan2(-d[1],Math.hypot(d[0],d[2])));};
 for(const shot of p.shots??[]){
  // A newly launched shot has no swept segment until its first physics tick.
  if(shot.position===shot.previous)continue;
  trailFx("p"+shot.id,shot.previous,shot.position,shot.kind==="missile"?[1,.66,.19]:[1,.85,.32],shot.kind==="missile"?.17:.075);
  // Missile trails are rolling buffers. Hand tracers use the fixed muzzle origin.
  if(shot.origin&&shot.aimDistance>.01&&shot.kind!=="missile"&&(shot.slot==="hand"||shot.slot==="left")){
   const travel=Math.hypot(...shot.previous.map((v,i)=>v-shot.origin[i]));
   parts.at(-1).tracer={slot:shot.slot,origin:shot.origin,travel,aimDistance:shot.aimDistance};
  }
  if(shot.kind==="missile"){const t=shot.trail??[];for(let j=1;j<t.length;j++)trailFx("mt"+shot.id+"-"+j,t[j-1],t[j],[.86,.72,.52],.08);}
 }
 for(const m of p.incoming??[])trailFx("incoming"+m.id,m.previous,m.position,m.broken||m.decoy?[.56,.66,.71]:[1,.23,.1],.16);
 for(const f of p.decoys??[]){trailFx("flareTrail"+f.id,f.previous,f.position,[1,.51,.13],.12);worldFx("flare"+f.id,f.position,[{shape:"sphere",x:0,y:0,z:0,w:.42,h:.42,d:.42,color:[1,.79,.31],center:true}]);}
 for(const f of p.defenseBursts??[])worldFx("defenseBurst"+f.id,f.position,[{shape:"sphere",x:0,y:0,z:0,w:.7,h:.7,d:.7,color:[1,.48,.18],center:true}]);
 if(p.jamFx>0){const r=3.2+(5-p.jamFx)%1*3;worldFx("jam",[p.x,p.y+2.8,p.z],Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return {...box(Math.cos(a)*r,0,Math.sin(a)*r,.08,.08,.62,[.25,.81,.96]),ry:-a};}));}
 for(const f of p.flashes??[]){const r=f.impact?.55:.28;worldFx((f.impact?"f":"flash-")+f.id,f.position,[{shape:"sphere",x:0,y:0,z:0,w:r,h:r,d:r,color:f.impact?[1,.50,.14]:[1,.88,.40],center:true}]);}
 for(const c of p.cases??[])worldFx("c"+c.id,c.position,[box(0,0,0,.08,.16,.08,orange,c.spin)],c.spin);
 return parts;
}
