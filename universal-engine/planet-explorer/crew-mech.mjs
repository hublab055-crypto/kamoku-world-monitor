import {advanceMechBoot,mechReady,mechAimTarget,stepMechEVA} from "./mech-mission.mjs?v=20261228-mech-ops";
// UE original M-01 walker, all dimensions in game metres. This is a game
// movement and equipment model, not a real machine or weapon specification.
export const MECH_SPEC=Object.freeze({name:"M-01 大型搭乗ロボ",mech:true,displacement:0,ratio:1,mass:8000,wheelRadius:.45,wheelbase:1.5,halfWidth:1.43,halfLength:1.6,maxSpeed:9.7,idleRPM:0,maxRPM:100,maxSteer:1.6,suspensionTravel:.35,eyeHeight:2.18});
export const MECH_GEAR=Object.freeze({
 cannon:{name:"砲塔",slot:"shoulder",range:95,damage:24,cooldown:1.2},
 missile:{name:"ミサイル",slot:"shoulder",range:140,damage:38,cooldown:2.0},
 autocannon:{name:"機関砲",slot:"hand",range:36,damage:8,cooldown:.2},
 shotgun:{name:"ショットガン",slot:"hand",range:12,damage:18,cooldown:.85},
 sword:{name:"剣",slot:"hand",range:4.2,damage:24,cooldown:.8},
 hammer:{name:"ハンマー",slot:"hand",range:4.0,damage:32,cooldown:1.2},
 axe:{name:"斧",slot:"hand",range:4.0,damage:26,cooldown:1},
 drill:{name:"採掘ドリル",slot:"hand",range:4.5,tool:"mine",cooldown:.6},
 grapple:{name:"採取グラッパー",slot:"hand",range:4,tool:"mine",cooldown:.85}
});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const unit=n=>Number.isFinite(n)?clamp(n,-1,1):0;
export function restoreMechGear(raw){
 return Object.fromEntries(["hand","shoulder"].map(slot=>[slot,MECH_GEAR[raw?.[slot]]?.slot===slot?raw[slot]:slot==="hand"?"drill":"missile"]));
}
export function stepMech(p,input,dt,{surface=false,space=false,ground,blocked=()=>false}={}){
 if(!Number.isFinite(dt)||dt<=0)return p;
 dt=Math.min(dt,.05);
 if(p.bootRemaining>0)return advanceMechBoot(p,dt);
 if(space)return stepMechEVA(p,input,dt,{blocked});
 const enabled=mechReady(p)&&!input.disabled,forward=enabled?unit(input.forward):0,side=enabled?unit(input.side):0;
 const yaw=p.yaw+(enabled?unit(input.turn):0)*1.6*dt;
 const norm=Math.max(1,Math.hypot(forward,side)),limit=surface?(input.dash?9.7:3.35):1.8;
 const lx=side/norm*limit,lz=forward/norm*limit;
 const x=p.x+(Math.sin(yaw)*lz+Math.cos(yaw)*lx)*dt,z=p.z+(-Math.cos(yaw)*lz+Math.sin(yaw)*lx)*dt;
 const oldLift=surface?Math.max(0,p.lift??0):0;
 let lift=oldLift,vy=surface?p.vy??0:0,charge=clamp(p.charge??100,0,100);
 const thrust=surface&&enabled&&input.up&&charge>0;
 if(surface){
  if(thrust){if(!p.thrust&&oldLift<.05&&charge>=2){vy=Math.max(4.8,vy);charge-=2;}vy=clamp(vy+18*dt,-3,8);charge=Math.max(0,charge-9*dt);}
  else if(input.down&&oldLift>0)vy=clamp(vy-15*dt,-9,8);
  else vy=Math.max(-9,vy-9.8*dt);
  lift=clamp(oldLift+vy*dt,0,24);
  if(lift===0){vy=0;if(!thrust)charge=Math.min(100,charge+7*dt);}
  if(lift>=24)vy=Math.min(0,vy);
 }else charge=Math.min(100,charge+18*dt);
 const stance=surface?1:p.standRequested===true?.16:0,progress=clamp((p.mechStance??stance)+(stance-(p.mechStance??stance))*Math.min(1,dt*6),0,1);
 const h=ground?.(x,z),oldGround=ground?.(p.x,p.z);
 const speed=Math.hypot(lx,lz)*(forward<0?-1:1);
 let q={...p,x,z,y:(h??0)+lift,yaw,speed,rpm:Math.round(charge),lift,vy,charge,thrust,mechStance:progress,
  actionTime:Math.max(0,(p.actionTime??0)-dt),ejectTime:Math.max(0,(p.ejectTime??0)-dt),aimPitch:clamp((p.aimPitch??0)+(enabled?unit(input.look):0)*1.3*dt,-1.25,1.25),pitch:0,steer:0,wheelAngle:((p.wheelAngle??0)+Math.abs(speed)*dt*2)%(2*Math.PI),
  spec:{...p.spec,eyeHeight:2.18+2.24*progress}};
 if(!Number.isFinite(h)||(!surface||lift<.05)&&Math.abs(h-(p.y-oldLift))>.45||blocked(p,q)){
  q={...q,x:p.x,z:p.z,y:Number.isFinite(oldGround)?oldGround+lift:p.y,speed:0,wheelAngle:p.wheelAngle??0,yaw:p.yaw};
 }
 return q;
}
export function mechCanUse(p,surface){return !!(mechReady(p)&&(surface||p?.space));}
export function mechTarget(p,targets,range,heading=p.yaw,pitch=p.aimPitch??0,options){return mechAimTarget(p,targets,range,heading,pitch,options);}
export function mechVisual(v,p){
 const steel=[.38,.48,.49],armor=[.64,.67,.57],dark=[.09,.14,.17],blue=[.15,.60,.72],silver=[.69,.73,.74],orange=[.90,.57,.15];
 const parts=[],s=clamp(p.mechStance??(v.surfacePose?1:0),0,1),stride=Math.sin(p.wheelAngle??0)*Math.min(.46,Math.abs(p.speed??0)*.15),air=p.space||p.lift>.1,walk=air?0:stride;
 const lerp=(a,b)=>a+(b-a)*s;
 const box=(x,y,z,w,h,d,color,rx=0)=>({shape:"cube",x,y,z,w,h,d,color,rx,center:true});
 const cyl=(x,y,z,w,h,d,color,axis="x")=>({shape:"cylinder",x,y,z,w,h,d,color,axis,center:true});
 const link=(a,b,w,color)=>{const dy=b[1]-a[1],dz=b[2]-a[2];return box(a[0],(a[1]+b[1])/2,(a[2]+b[2])/2,w,w,Math.hypot(dy,dz),color,Math.atan2(-dy,dz));};
 const emit=(role,details)=>{if(v.service?.removed===role)return;parts.push({id:v.id+"-mech-"+role,shape:"cube",x:p.x,y:p.y??0,z:p.z,yaw:-p.yaw,details});};
 const hipY=lerp(1.22,2.75),chestY=lerp(1.95,3.75),shoulderY=lerp(2.14,4.28);
 emit("frame",[
  box(0,hipY,0,1.32,.54,.8,dark),box(0,chestY,.04,1.50,lerp(1.06,1.36),.97,armor),
  box(0,chestY+.36,-.46,1.18,.19,.09,blue),box(0,chestY-.37,-.44,1.05,.18,.14,steel),
  box(0,chestY+.47,.10,.88,.23,.72,steel),box(-.31,chestY+.52,-.29,.28,.10,.18,blue),box(.31,chestY+.52,-.29,.28,.10,.18,blue),
  ...[-1,1].flatMap(k=>[box(k*.65,chestY,.48,.25,.72,.38,orange),box(k*.65,chestY-.12,-.43,.13,.57,.10,dark)])]);
 // The chest hatch opens visibly during boarding, then closes over the seat.
 const hatchOpen=clamp(v.boardingProgress??(v.boarding?1:0),0,1),ha=hatchOpen*2.55;
 emit("hatch",[box(0,chestY+.29-Math.cos(ha)*.31,-.52-Math.sin(ha)*.31,1.08,.62,.15,hatchOpen>.03?armor:dark,-ha),
  ...(hatchOpen<.03?[box(0,chestY+.10,-.60,.86,.24,.06,blue)]:[box(0,chestY-.22,-.35,.55,.35,.18,silver)])]);
 let rightHand=null;
 for(const k of [-1,1]){
  const knee=[k*.61,lerp(k<0?.28:.67,air?1.63:1.45+Math.max(0,k*walk)*.35),lerp(k<0?-.28:-.78,air?.22:k*walk*.5)],hip=[k*.61,hipY,0],foot=[k*.61,lerp(k<0?.16:.18,air?.42:.26+Math.max(0,-k*walk)*.34),lerp(k<0?.75:-.80,air?.38:-k*walk)];
  emit(k<0?"leftLeg":"rightLeg",[
   link(hip,knee,.55,steel),link(knee,foot,.46,armor),cyl(...knee,.55,.24,.55,dark),cyl(...hip,.48,.25,.48,silver),
   box(foot[0],Math.max(.15,foot[1]-.10),foot[2],.74,.30,1.02,dark),box(foot[0],foot[1]+.06,foot[2]-.12,.67,.12,.66,steel)]);
  const reach=k>0&&p.actionSlot==="hand"?Math.sin(Math.PI*clamp((p.actionTime??0)/.24,0,1))*.45:0;
  const shoulder=[k*1.02,shoulderY,.04],elbow=[k*1.12,lerp(1.05,3.34),lerp(-.67,-k*walk*.55-reach*.45)],hand=[k*1.14,lerp(k<0?.40:1.02,2.55+Math.sin(p.aimPitch??0)*.42),lerp(k<0?-.93:-.47,.06+k*walk*.55-reach)];
  if(k>0)rightHand=hand;
  emit(k<0?"leftArm":"rightArm",[
   cyl(...shoulder,.60,.33,.60,dark),box(k*1.02,shoulderY+.06,0,.61,.52,.74,armor),
   link(shoulder,elbow,.36,steel),link(elbow,hand,.40,armor),cyl(...elbow,.40,.23,.40,silver),
   box(...hand,.40,.32,.37,dark)]);
  emit("thruster"+k,[box(k*.52,chestY-.09,.67,.48,.85,.43,dark),
   cyl(k*.52,chestY-.59,.70,.35,.24,.35,silver,"y"),
   ...(p.thrust?[cyl(k*.52,chestY-.94,.70,.27,.55,.27,blue,"y")]:[])]);
 }
 const gear=restoreMechGear(v.gear),g=gear.hand,handY=rightHand?.[1]??lerp(.24,2.54),handZ=(rightHand?.[2]??lerp(-.88,-.18))-.15;
 if(s>.45){
  const h=g==="sword"||g==="axe"||g==="hammer"?1.05:.36;
  emit("handGear",[box(1.14,handY-.25,handZ,.28,h,.65,g==="drill"?orange:steel),
   ...(g==="drill"?[cyl(1.14,handY-.53,handZ,.29,.56,.29,silver,"y")]:g==="sword"?[box(1.14,handY-.78,handZ,.11,.85,.15,silver)]:g==="hammer"||g==="axe"?[box(1.14,handY-.8,handZ,.52,.22,.44,orange)]:[box(1.14,handY-.14,handZ-.40,.25,.20,.54,dark)])]);
  emit("shoulderGear",[box(-.68,shoulderY+.15,.15,.52,.35,.57,steel),box(-.68,shoulderY+.16,-.18,.35,.22,.25,gear.shoulder==="missile"?orange:dark)]);
 }
 if(s>.45&&p.actionTime>0){const shoulder=p.actionSlot==="shoulder",tool=MECH_GEAR[gear[p.actionSlot]];emit("action",[box(shoulder?-.68:1.14,shoulder?shoulderY+.15:handY+Math.sin(p.aimPitch??0)*.35,shoulder?-.4:handZ-.65,.23,.23,.25,tool?.tool?blue:orange)]);}
 if(s>.45&&p.ejectTime>0){const t=1-p.ejectTime/.5;emit("ejected",[box(1.45+t*.75,handY+.3+t*(1-t),handZ,.08,.16,.08,orange,t*6)]);}
 return parts;
}
