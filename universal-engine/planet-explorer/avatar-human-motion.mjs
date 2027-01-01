import {bridgeTouch} from "./bridge-layout.mjs?v=20270101-forward";
import {sampleAvatarDailyPose} from "./avatar-daily-actions.mjs?v=20261118-extended-motion";

const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
const digits=["Index","Middle","Ring","Pinky"];
export function actorPhase(id){
 let h=0;
 for(const c of String(id))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;
 return (h%997)/997*6.283185;
}
// Local rotations preserve the bind orientation and authored clip.
function turn(joint,axis,radians){
 if(!joint||!Number.isFinite(radians)||!radians)return;
 const q=joint.rotation,s=Math.sin(radians*.5),c=Math.cos(radians*.5);
 const i=axis,j=(i+1)%3,k=(i+2)%3,a=q[i],b=q[j],d=q[k],w=q[3];
 q[i]=a*c+w*s;q[j]=b*c+d*s;q[k]=d*c-b*s;q[3]=w*c-a*s;
}
// Move a fraction of hand roll to the forearm. Right multiplication
// about the elbow-to-wrist axis leaves the wrist pivot fixed. Inverse
// rotation on the hand preserves the world orientation of every finger.
export function shareWristRoll(lower,hand){
 const v=hand?.translation,q=hand?.rotation;
 if(!lower?.rotation||!v||!q||lower.scale?.some(s=>Math.abs(s-1)>1e-5))return;
 const len=Math.hypot(...v);
 if(!(len>1e-6))return;
 const [x,y,z]=v.map(a=>a/len);
 const d=q[0]*x+q[1]*y+q[2]*z;
 if(Math.hypot(d,q[3])<1e-5)return;
 const roll=2*Math.atan2(d*(q[3]<0?-1:1),Math.abs(q[3]));
 const half=.42*Math.tanh(.75*roll),s=Math.sin(half),w=Math.cos(half);
 const a=x*s,b=y*s,c=z*s;
 const [i,j,k,r]=lower.rotation;
 lower.rotation=[i*w+r*a+j*c-k*b,j*w+r*b+k*a-i*c,k*w+r*c+i*b-j*a,r*w-i*a-j*b-k*c];
 const [u,vv,l,h]=q;
 hand.rotation=[w*u-a*h-b*l+c*vv,w*vv-b*h-c*u+a*l,w*l-c*h-a*vv+b*u,w*h+a*u+b*vv+c*l];
}

export function animateHuman(rig,pose,kind,time,opts={},clip){
 const names=rig.jointsByName;
 if(!names||opts.motionActor)return;
 const get=name=>pose[names.get(name)];
 const gesture=opts.gesture?.motion, panel=gesture==="crew_hologram";
 if(gesture&&!panel&&gesture!=="stand_neutral"&&gesture!=="wave")return;
 const t=Number.isFinite(time)?time:0,phase=opts.phase||0;
 const wave=gesture==="wave"||kind==="wave";
 const walk=kind==="walk"||kind==="run",idle=kind==="idle"||kind==="talk";
 const pick=kind==="pickup"||kind==="lift",eat=kind==="eat";
 const seated=opts.shipSeatPose||kind==="Seated"||kind==="sit";
 if(!(idle||walk||pick||eat||seated||wave||panel))return;
 const p=Number.isFinite(opts.motionProgress)?opts.motionProgress:0;
 const beat=t*2*Math.PI/(clip?.duration>0?clip.duration:kind==="run"?.62:1.03);
 const breath=Math.sin(t*1.56+phase)+.18*Math.sin(t*3.12+phase);
 if(!panel&&!gesture&&!seated&&(idle||walk)){
  turn(get("Chest"),0,.012*breath);
  turn(get("Chest"),1,walk?.047*Math.sin(beat):.018*Math.sin(t*.81+phase));
  if(!opts.lookAt){
   turn(get("Head"),1,.033*Math.sin(t*.89+phase));
   turn(get("Head"),0,kind==="talk"?.032*Math.sin(t*4.25):-.009*breath);
  }
 }
 // Only supply missing daily actions. Authored clips and IK take priority.
 const daily=!gesture&&!seated&&(pick||eat||wave)&&(!clip||/^(idle|stand)$/i.test(clip.name))
  ?sampleAvatarDailyPose(kind,{time:t,progress:p,hand:opts.hand}):null;
 if(daily){
  const hips=get("Hips");
  if(hips&&rig.scale>0)hips.translation[1]+=(daily.rootY||0)/rig.scale;
  turn(get("Chest"),0,daily.torsoX);turn(get("Head"),1,daily.headY);
 }
 for(const side of ["L","R"]){
  const sign=side==="L"?1:-1,prefix=sign>0?"left":"right";
  const joint=name=>get(name+"_"+side);
  if(daily){
   turn(joint("UpperArm"),0,daily[prefix+"ShoulderX"]);
   turn(joint("UpperArm"),2,daily[prefix+"ShoulderZ"]);
   turn(joint("LowerArm"),0,daily[prefix+"ElbowX"]);
   turn(joint("Hand"),0,daily[prefix+"WristX"]);
   turn(joint("UpperLeg")||joint("Thigh")||joint("LegUpper")||joint("Hip"),0,daily[prefix+"HipX"]);
   turn(joint("LowerLeg")||joint("Shin")||joint("LegLower")||joint("Calf"),0,daily[prefix+"KneeX"]);
   turn(joint("Foot"),0,daily[prefix+"AnkleX"]);
  }
  const active=kind==="lift"||prefix===(opts.hand||"right");
  const press=panel?bridgeTouch(opts.gesture.time??t,sign)[3]:0;
  if(walk&&!gesture&&!seated){
   turn(joint("Hand"),0,sign*.075*Math.sin(beat-.55));
   turn(joint("LowerArm"),0,-.052*(1+sign*Math.sin(beat-.24)));
  }
  const open=wave&&side==="R";
  const grip=pick&&active?smooth((p-.43)/.16):eat?.43:0;
  const wrist=joint("Hand");
  if(!gesture&&!seated){
   if(idle&&!wave)turn(wrist,2,-sign*(.036+.017*Math.sin(t*1.56+phase+sign)));
   if(walk)turn(wrist,1,.065*Math.sin(beat-.72)*sign);
   if(pick&&active){
    const reach=smooth((p-.15)/.29)*(1-smooth((p-.52)/.27));
    turn(wrist,2,sign*(.10*reach-.065*grip));
    turn(wrist,1,sign*(.16*reach+.075*grip));
   }
   if(open)turn(wrist,1,.16*Math.sin(t*5.5-.4));
   shareWristRoll(joint("LowerArm"),wrist);
  }
  for(let i=0;i<4;i++){
   const curl=panel?(i===0?-.13*press:.13+.055*i):
    open?.025*Math.sin(t*5-i*.43):
    pick&&active?.04+(.65+.045*i)*smooth((p-.43-i*.012)/.16):
    .11+.052*i+.026*Math.sin(t*1.7+phase+i*.41+sign)+.45*grip;
   for(let j=1;j<=3;j++){
    const bone=joint(digits[i]+j);
    turn(bone,2,-sign*curl*(j===1?.82:j===2?1:.64));
    if(open&&j===1)turn(bone,0,(i-1.5)*.078);
   }
  }
  turn(joint("Thumb"),0,.055+.21*grip);
  turn(joint("ThumbTip"),2,-sign*(.055+.26*grip));
  turn(joint("PalmFlex"),2,-sign*.08*grip);
 }
}

const builds={
 ren:[.15,-.13,.02,.12,.09],noah:[.27,.12,.07,.23,.17],elio:[.04,-.17,-.06,-.08,.03],
 lyra:[.05,-.12,.05,.03,.09],mina:[-.11,-.07,.04,-.08,-.04],sera:[.17,.05,.09,.15,.13]
};
export function humanBuild(model){return Object.hasOwn(builds,model)?builds[model]:[0,0,0,0,0];}
