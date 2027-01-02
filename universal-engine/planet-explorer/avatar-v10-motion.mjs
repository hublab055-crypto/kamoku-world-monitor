import {bridgeTouch} from "./bridge-layout.mjs?v=20270101-forward";
import {crewPhase} from "./ship-crew-greetings.mjs?v=acting19";
import {actingSpec,isMeal,pulse} from "./avatar-acting.mjs?v=portrait20";
import {MEAL_CONTACT} from "./avatar-meal-props.mjs?v=acting19";

const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const mul=(v,n)=>v.map(x=>x*n);
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const inverse=q=>[-q[0],-q[1],-q[2],q[3]];
const identity=[0,0,0,1];
const yAxis=[0,1,0],down=[0,-1,0],front=[0,0,1];
const combine=(a,b)=>{
 const u=a.slice(0,3),v=b.slice(0,3);
 return [...add(add(mul(v,a[3]),mul(u,b[3])),cross(u,v)),a[3]*b[3]-dot(u,v)];
};
function rotate(v,q){
 const u=q.slice(0,3),t=mul(cross(u,v),2);
 return add(v,add(mul(t,q[3]),cross(u,t)));
}
function angle(axis,value){
 return [...mul(axis,Math.sin(value/2)),Math.cos(value/2)];
}
function aim(from,to){
 const a=norm(from),b=norm(to),d=dot(a,b);
 if(d<-.99999)return angle(norm(cross(a,Math.abs(a[1])>.85?[1,0,0]:yAxis)),Math.PI);
 return norm([...cross(a,b),1+d]);
}
function mix(a,b,weight){
 const end=dot(a,b)<0?mul(b,-1):b;
 return norm(a.map((x,i)=>x+(end[i]-x)*weight));
}
function orientation(direction,up){
 const finger=norm(direction),base=aim(down,finger);
 const side=rotate(front,base),reference=norm(sub(up,mul(finger,dot(up,finger))));
 const theta=Math.atan2(dot(finger,cross(side,reference)),dot(side,reference));
 return combine(angle(finger,theta),base);
}

function jointWorld(pose,parents,index) {
 const bone=pose[index],parent=parents[index];
 if(parent<0)return {p:bone.translation,q:bone.rotation};
 const world=jointWorld(pose,parents,parent);
 return {p:add(world.p,rotate(bone.translation,world.q)),q:combine(world.q,bone.rotation)};
}

function poseArm(rig,pose,side,goal,handRotation,bend,weight,fingers,thumbDirection=null) {
 if(weight<=0)return;
 const index=rig.jointsByName;
 const upper=index.get("UpperArm_"+side),lower=index.get("LowerArm_"+side),hand=index.get("Hand_"+side);
 if([upper,lower,hand].some(i=>i===undefined))return;
 const parent=jointWorld(pose,rig.parents,rig.parents[upper]);
 const shoulder=jointWorld(pose,rig.parents,upper);
 const arm=pose[lower].translation,forearm=pose[hand].translation;
 const armLength=Math.hypot(...arm),forearmLength=Math.hypot(...forearm);
 const delta=sub(goal,shoulder.p),axis=norm(delta);
 const distance=Math.min(armLength+forearmLength-.002,Math.max(.025,Math.abs(armLength-forearmLength)+.002,Math.hypot(...delta)));
 const pole=norm(sub(bend,mul(axis,dot(bend,axis))));
 const reach=(armLength**2-forearmLength**2+distance**2)/(2*distance);
 const elbow=add(mul(axis,reach),mul(pole,Math.sqrt(Math.max(0,armLength**2-reach**2))));
 const upperWorld=combine(aim(rotate(arm,shoulder.q),elbow),shoulder.q);
 const lowBase=combine(upperWorld,pose[lower].rotation);
 const lowerWorld=combine(aim(rotate(forearm,lowBase),sub(mul(axis,distance),elbow)),lowBase);
 pose[upper].rotation=mix(pose[upper].rotation,combine(inverse(parent.q),upperWorld),weight);
 pose[lower].rotation=mix(pose[lower].rotation,combine(inverse(upperWorld),lowerWorld),weight);
 pose[hand].rotation=mix(pose[hand].rotation,combine(inverse(lowerWorld),handRotation),weight);
 const sign=side==="L"?1:-1;
 for(const name of ["Index","Middle","Ring","Pinky"]){
  for(const [segment,gain] of [[1,.82],[2,1],[3,.64]]){
   const finger=pose[index.get(name+segment+"_"+side)];
   if(finger)finger.rotation=mix(finger.rotation,angle(front,-sign*fingers*gain),weight);
  }
 }
 const palm=pose[index.get("PalmFlex_"+side)],thumb=pose[index.get("Thumb_"+side)],thumbTip=pose[index.get("ThumbTip_"+side)];
 if(palm)palm.rotation=mix(palm.rotation,identity,weight);
 if(thumb){
  const bone=pose[index.get("ThumbTip_"+side)];
  const thumbPose=thumbDirection&&bone?aim(bone.translation,rotate(thumbDirection,inverse(handRotation))):angle([1,0,0],.10);
  thumb.rotation=mix(thumb.rotation,thumbPose,weight);
 }
 if(thumbTip)thumbTip.rotation=mix(thumbTip.rotation,identity,weight);
}

export function poseAvatarV10Gesture(rig,pose,{motion,time=0,grip,actorScale=1,yaw=0,x=0,z=0,seated=false,saluteTime}) {
 const names=rig.jointsByName;
 const head=names.get("Head"),hips=names.get("Hips"),chest=names.get("Chest");
 if(head===undefined||hips===undefined||chest===undefined)return;
 const native=point=>point.map((v,i)=>v/rig.scale+rig.center[i]);
 const place=(world)=>{
  const dx=world[0]-x,dz=world[2]-z;
  // The grip is in world coordinates. The renderer applies avatar height
  // after posing, so invert that scale before solving the arm in rig space.
  const local=[dx*Math.cos(yaw)-dz*Math.sin(yaw),world[1],dx*Math.sin(yaw)+dz*Math.cos(yaw)];
  return native(mul(local,1/Math.max(.01,actorScale)));
 };
 const arm=(side,goal,finger,palm,weight,curl,bend,thumbDirection=null)=>
  poseArm(rig,pose,side,goal,orientation(finger,palm),bend,weight,curl,thumbDirection);
 const envelope=(on,ready,release,end=actingSpec(motion).seconds)=>pulse(time,on,ready,release,end);
 const turn=(name,radians,axis=[1,0,0])=>{
  const joint=pose[names.get(name)];
  if(joint&&radians)joint.rotation=combine(angle(axis,radians),joint.rotation);
 };
 const at=(joint,offset)=>{
  const frame=jointWorld(pose,rig.parents,joint);
  return add(frame.p,rotate(mul(offset,1/rig.scale),frame.q));
 };
 if(motion==="mech_ladder"){
  // Slide each hand along the sloping rails, alternating the loaded leg.
  for(const [side,sign] of [["L",1],["R",-1]]){
   const lift=Math.max(0,sign*Math.sin(time))*grip;
   arm(side,native([sign*.36,1.17+.095*lift,.235+.06*lift]),[0,-1,0],[-sign,0,0],grip,1.1,[sign*.62,-1,-.25]);
   for(const [joint,bend] of [["UpperLeg",-.82],["LowerLeg",1.33],["Foot",-.51]]){
    const bone=pose[names.get(joint+"_"+side)];
    if(bone)bone.rotation=combine(bone.rotation,angle([1,0,0],bend*lift));
   }
  }
  return;
 }
 // A real seated posture on a registered zabuton, not the standing idle pose.
 // Bone names are resolved from the GLB rig; missing optional leg joints are tolerated.
 const posture={
  floor_legs_out:[.21,-1.36,.02,0,0,0],
  floor_crosslegged:[.25,-1.20,1.30,.32,.02,0],
  floor_seiza:[.23,-.12,2.15,.05,.03,0],
  floor_side_sit:[.22,-.82,1.72,.44,.06,0],
  floor_knees_up:[.26,-.80,1.82,.05,-.16,0],
  chair_upright:[.48,-1.32,1.42,0,0,0],
  chair_relaxed:[.45,-1.30,1.38,.04,.18,0],
  chair_ankles_crossed:[.47,-1.28,1.47,.12,.02,0],
  chair_edge:[.49,-1.10,1.30,0,-.12,0],
  sofa_relaxed:[.43,-1.30,1.46,.02,.20,0],
  sofa_upright:[.46,-1.22,1.42,0,0,0],
  sofa_sideways:[.44,-1.23,1.44,.20,.08,.17],
  sofa_legs_crossed:[.44,-1.20,1.50,.18,.06,0]
 };
 if(posture[motion]){
  const [defaultY,hipFlex,kneeFlex,splay,lean,twist]=posture[motion];
  const options=arguments[2]||{},seatY=Number.isFinite(options.seatY)?options.seatY:defaultY;
  const adjust=options.adjust||{},deg=value=>Math.max(-35,Math.min(35,Number(value)||0))*Math.PI/180;
  const target=native([0,Math.max(.12,Math.min(.85,seatY||defaultY)),0])[1];
  const current=jointWorld(pose,rig.parents,hips).p[1];
  pose[hips].translation[1]+=Math.max(-.55/rig.scale,Math.min(.18/rig.scale,target-current));
  const get=(name,alt)=>names.get(name)??names.get(alt);
  for(const [side,sign] of [["L",1],["R",-1]]){
   const top=get("UpperLeg_"+side,"Thigh_"+side)??get("LegUpper_"+side,"Hip_"+side);
   const knee=get("LowerLeg_"+side,"Shin_"+side)??get("LegLower_"+side,"Calf_"+side);
   if(top!==undefined){
    const spread=angle([0,0,1],sign*(splay+deg(adjust.hip)));
    pose[top].rotation=combine(spread,combine(angle([1,0,0],hipFlex),pose[top].rotation));
   }
   if(knee!==undefined)pose[knee].rotation=combine(angle([1,0,0],kneeFlex+deg(adjust.knee)),pose[knee].rotation);
  }
  pose[chest].rotation=combine(angle([1,0,0],lean+deg(adjust.back)),pose[chest].rotation);
  if(twist)pose[hips].rotation=combine(angle(yAxis,twist),pose[hips].rotation);
  return;
 }
 if(motion==="crew_training_guard"||motion==="crew_training_forms"){
  const t=(time||0)*Math.PI*2,wave=Math.sin(t),forms=motion==="crew_training_forms";
  arm("R",native([-.24,1.28+.04*wave,.35+(forms?.10*wave:0)]),[0,-.3,1],[0,1,.3],.95,.24,[-.65,-1,.1]);
  arm("L",native([.24,1.28-.04*wave,.35-(forms?.10*wave:0)]),[0,-.3,1],[0,1,.2],.9,.22,[.65,-1,.1]);
  pose[chest].rotation=combine(angle(yAxis,forms?.18*wave:0),pose[chest].rotation);
  return;
 }
 if(motion==="crew_sword"){
  const t=Math.max(0,Math.min(1,time||0)),a=-1.35+2.7*Math.min(1,Math.max(0,(t-.20)/.50));
  const extension=.36+.25*Math.sin(Math.PI*t);
  arm("R",native([-.15+Math.sin(a)*extension,1.22+.14*Math.sin(Math.PI*t),Math.cos(a)*extension]),[Math.sin(a),-.12,Math.cos(a)],[0,1,0],.98,.4,[-.65,-1,.2]);
  arm("L",native([.25,1.12,.22]),[0,-1,.2],[0,0,1],.7,.4,[.6,-1,.1]);
  pose[chest].rotation=combine(angle(yAxis,.35*Math.sin(a)),pose[chest].rotation);
  return;
 }
 if(motion==="crew_hologram"){
  // Release both controls before raising the right arm. The left hand
  // returns to the lap until the salute has finished.
  const operation=Number.isFinite(saluteTime)?
   1-crewPhase(saluteTime,0,.36)*(1-crewPhase(saluteTime,1.92,2.2)):1;
  for(const side of [-1,1]){
   const [px,py,pz]=bridgeTouch(time,side);
   arm(side<0?"R":"L",native([px,py,pz-.09]),[0,.06,1],[0,1,0],.98*operation,.18,[side*.68,-1,.08]);
  }
  pose[head].rotation=combine(angle(yAxis,.09*operation*Math.sin(time*1.35)),pose[head].rotation);
  return;
 }
 if(motion?.startsWith("crew_")){
  const seated=motion!=="crew_panel",h=seated?1.12:1.28,wave=Math.sin((time||0)*4);
  arm("R",native([-.26,h+.035*wave,.38+.04*wave]),[0,-.3,1],[0,1,.3],.95,.24,[-.65,-1,.1]);
  arm("L",native([.26,h-.025*wave,.32]),[0,-.3,1],[0,1,.2],.9,.22,[.65,-1,.1]);
  pose[head].rotation=combine(angle(yAxis,.10*Math.sin((time||0)*1.4)),pose[head].rotation);
  return;
 }
 if(motion?.startsWith("stand_")){
  const options=arguments[2]||{},adjust=options.adjust||{},degrees=v=>Math.max(-35,Math.min(35,Number(v)||0))*Math.PI/180;
  if(motion==="stand_attention")pose[chest].rotation=mix(pose[chest].rotation,identity,.88);
  if(motion==="stand_weight_shift")pose[hips].rotation=combine(angle(front,.11),pose[hips].rotation);
  if(motion==="stand_hands_hips"){
   for(const side of ["L","R"]){
    const sign=side==="L"?1:-1;
    arm(side,native([sign*.20,.93,.10]),[0,-1,.05],[0,0,1],1,.23,[sign*.65,-1,.1]);
   }
  }
  if(motion==="stand_arms_crossed"){
   arm("L",native([-.1,1.19,.22]),[1,0,.08],[0,0,1],1,.18,[.5,-1,.25]);
   arm("R",native([.1,1.20,.24]),[-1,0,.08],[0,0,1],1,.18,[-.5,-1,.25]);
  }
  pose[chest].rotation=combine(angle([1,0,0],degrees(adjust.back)),pose[chest].rotation);
  return;
 }
 if(isMeal(motion)){
  const cup=motion==="drink",end=actingSpec(motion).seconds;
  const hold=envelope(0,.47,end-.48,end);
  const lift=cup?envelope(.48,1.12,2.03,2.72):envelope(.42,.95,1.35,2.23);
  const tip=cup?envelope(.88,1.55,1.81,2.36):envelope(.54,.96,1.36,1.85);
  const chew=cup?0:envelope(1.4,1.6,2.55,2.95)*Math.sin(15*(time-1.5));
  // Reach with the shoulder. The chin rises briefly on the swallow, then
  // follows the rim down. Compute the contact after these offsets.
  const swallow=cup?envelope(1.75,1.99,2.02,2.34):0;
  turn("Chest",.045*lift,yAxis);
  turn("Clavicle_R",-.065*lift,front);
  turn("Neck",.08*(hold-lift)-.028*swallow);
  turn("Head",-.045*lift,yAxis);
  turn("Head",cup?-.105*tip+.048*envelope(2.16,2.42,2.47,2.87):.085*lift+.018*chew);
  const face=jointWorld(pose,rig.parents,head);
  const [scale,,,,,mouth]=rig.faceLandmarks||[1,0,0,0,0,1.545];
  // The rim travels on a short arc, then stays on the lip while the
  // wrist tips. Solve in the tracked head frame, including seated actors.
  const lips=add(face.p,rotate([0,scale*(mouth-1.588)-(cup?.003:.007),scale*.114],face.q));
  const start=at(chest,[-.167,-.073,.279]);
  const contact=add(add(mul(start,1-lift),mul(lips,lift)),[0,0,.053*Math.sin(Math.PI*lift)]);
  const tilt=cup?.42*lift+.37*tip:.88*tip;
  const hand=combine(mix(identity,face.q,lift),angle([1,0,0],-Math.PI/2-tilt));
  const goal=sub(contact,rotate(MEAL_CONTACT[motion],hand));
  poseArm(rig,pose,"R",goal,hand,[-.89,-1,.82],hold,cup?.95:1.02,rotate([.96,.42,-.21],hand));
  return;
 }
 if(["read","rest","watchTV"].includes(motion)){
  if(motion==="read"){
   arm("L",native([.18,.94,.36]),[0,-1,.1],[0,0,1],.9,.26,[.6,-1,.25]);
   arm("R",native([-.14,.96,.36]),[0,-1,.1],[0,0,1],.9,.26,[-.6,-1,.25]);
   pose[head].rotation=combine(angle([1,0,0],.17),pose[head].rotation);
  }else if(motion==="rest")pose[chest].rotation=combine(angle([1,0,0],.12),pose[chest].rotation);
  else pose[head].rotation=combine(angle(yAxis,.04*Math.sin(time*.7)),pose[head].rotation);
  return;
 }
 // Subtle breathing while holding an expression. The ordinary idle
 // controller yields to gestures; keep these offsets in the upper body.
 const spec=actingSpec(motion);
 if(spec&&!["salute","handshake","formalBow","nod","bellyLaugh"].includes(motion)){
  const breath=envelope(0,.30,spec.seconds-.44)*Math.sin(1.91*time-.38);
  turn("Chest",-.016*breath);
  turn("Neck",.009*breath);
  turn("Clavicle_L",.036*breath,front);
  turn("Clavicle_R",-.029*breath,front);
 }
 if(motion==="grin"){
  const w=envelope(.07,.48,1.18);
  // A brief dip towards the listener before the smile settles.
  turn("Chest",.031*envelope(.04,.42,.77,1.56));
  turn("Head",-.081*w,front);
  turn("Head",.042*w-.057*envelope(.50,.88,1.02,1.77));
 }else if(motion==="delight"){
  // A hand over the heart and a small, relaxed sway.
  const w=envelope(.07,.68,2.01),sway=Math.sin(3.6*time);
  turn("Chest",.045*w*sway,front);
  turn("Chest",.066*w,yAxis);
  turn("Head",-.066*w,yAxis);
  turn("Head",.116*envelope(.18,.87,1.73),front);
  turn("Head",-.055*w+.078*envelope(.92,1.32,1.42,1.94));
  arm("R",at(chest,[-.047,-.08+.007*sway,.186]),[1,.56,.06],yAxis,w,.15,[-.7,-1,.18]);
 }else if(motion==="joy"||motion==="surprise"){
  // The reflex leads at the chest. The first fist pump is stronger than
  // the second, with the non-dominant hand following a little later.
  const startle=motion==="surprise";
  const w=startle?envelope(0,.29,.64,1.88):envelope(.04,.52,1.49);
  const lift=startle?envelope(0,.20,.25,.72):
   envelope(.17,.53,.56,.92)+.65*envelope(.89,1.16,1.21,1.64);
  turn("SpineLower",startle?-.088*w:.045*envelope(0,.15,.18,.37)-.035*lift);
  turn("Chest",startle?-.065*w-.055*lift:-.030*w);
  turn("Chest",(startle?.047:.059)*w,front);
  turn("Head",startle?.087*w-.079*lift:-.065*w+.056*lift);
  turn("Head",startle?.058*w:-.084*w,front);
  for(const side of ["L","R"]){
   const sign=side==="L"?1:-1;
   const left=side==="L";
   turn("Clavicle_"+side,sign*(.08*w+.044*lift),front);
   const pole=[sign*.60,-1,.22];
   if(startle){
    const hand=left?envelope(.055,.47,.78,1.84):envelope(.02,.38,1.05);
    arm(side,at(chest,[sign*.199,-.084-sign*.043+.065*lift,.236-sign*.035]),[sign*.32,1,.16],
     [-sign,.36,-.25],hand,.18-.11*lift,pole);
   }else{
    const hand=left?envelope(.13,.6,1.53,2.39):envelope(.04,.52,1.82);
    const pump=left?envelope(.26,.61,.64,.98)+.53*envelope(.99,1.23,1.28,1.64):lift;
    arm(side,at(chest,[sign*(.183+.016*pump),-.033+.11*pump-sign*.012,.202+.02*pump]),
     [-sign*.27,1,.13],[-sign*.38,.12,-1],hand,1.05+.22*pump,pole);
   }
  }
 }else if(motion==="anger"||motion==="sadness"){
  const sad=motion==="sadness",w=sad?envelope(.12,1.05,2.24):envelope(.06,.52,1.85);
  const accent=sad?envelope(.68,1.42,1.60,2.47):envelope(.08,.31,.37,.73);
  turn("SpineLower",.055*w);
  turn("Chest",sad?.065*w+.032*accent:.05*w+.033*accent);
  turn("Chest",(sad?-.048:.076)*w,yAxis);
  turn("Head",sad?.193*envelope(.01,.86,2.35):.018*w+.036*accent);
  turn("Head",sad?.14*accent:-.076*w,yAxis);
  if(sad)turn("Head",.091*w,front);
  for(const side of ["L","R"]){
   const sign=side==="L"?1:-1;
   turn("Clavicle_"+side,sign*(sad?-.081*w-.036*accent:.062*w+.043*accent),front);
   if(sad){
    const hand=side==="L"?envelope(.35,1.22,2.29,3.24):w;
    arm(side,at(hips,[sign*.078-.017*w,(seated?.13:.038)+sign*.036,.207+sign*.014]),
     [-sign,-.22,.05],yAxis,hand,.22,[sign*.57,-1,.18]);
   }else{
    arm(side,at(hips,[sign*.235,(seated?.094:.013)-sign*.027,.126-sign*.038]),[0,-1,.38],
     front,w,1.18+.14*accent,[sign*.57,-1,-.09]);
   }
  }
 }else if(motion==="wave"){
  const w=envelope(.08,.56,1.84,2.32);
  const phase=(time-.42)*9.73,amplitude=envelope(.32,.60,1.34,2.08);
  const sway=Math.sin(phase)*amplitude,wrist=Math.sin(phase-.36)*amplitude;
  const lead=envelope(0,.43,1.66,2.29);
  turn("Chest",.059*lead,yAxis);
  turn("Head",-.059*lead,yAxis);
  turn("Head",-.066*w,front);
  turn("Head",.061*envelope(.18,.53,.59,.99));
  turn("Clavicle_R",-.106*lead,front);
  arm("R",at(chest,[-.325+.044*sway,.135-.014*sway*sway+.022*envelope(.36,.57,.64,1),.220]),
   [.36*wrist,1,.08],[1,-.36*wrist,.12*sway],w,.06,[-.66,-1,.22]);
 }else if(motion==="formalBow"||motion==="nod"||motion==="bow"){
  // The neck leads a nod. In a bow it follows the waist and finishes
  // straightening after the shoulders, with a small recovery at the top.
  const deep=motion!=="nod",w=deep?envelope(.10,.93,1.53,2.55):envelope(.06,.46,.75,1.37);
  const lean=w*(deep?(seated?.43:.62):.105);
  const settle=deep?envelope(2.24,2.47,2.50,2.65):envelope(1.02,1.23,1.24,1.45);
  turn("Lumbar",.69*lean);
  turn("SpineLower",.22*lean);
  turn("Chest",.09*lean-.017*settle);
  turn("Neck",deep?.058*envelope(.20,1.03,1.64,2.58):.064*envelope(.02,.36,.58,1.19));
  turn("Head",(deep?.057*envelope(.24,1.10,1.73,2.63):.14*envelope(0,.40,.53,1.15))-.035*settle);
  if(deep)for(const side of ["L","R"]){
   const sign=side==="L"?1:-1;
   const target=seated?[sign*.154,.036,.195]:[sign*.207,-.063,.108];
   arm(side,at(hips,target),seated?[0,-.12,1]:[0,-1,-.12],seated?[-sign,0,0]:front,w,.10,[sign,-1,.36]);
  }
 }else if(motion==="bellyLaugh"){
  const w=envelope(.12,.82,2.67,3.51),beat=Math.sin(14*time-1.2);
  // A short intake of breath before folding forward. Stronger contractions
  // at the start of each burst, followed by the neck and then the head.
  const inhale=envelope(.01,.19,.24,.50),intensity=.74+.26*Math.cos((time-1.45)*4.6);
  const squeeze=w*(.5+.5*beat)*intensity,lean=(seated?.75:1)*(.25*w+.129*squeeze-.060*inhale);
  turn("Lumbar",lean*.45);
  turn("SpineLower",lean*.25);
  turn("Chest",lean*.30);
  turn("Chest",.072*w*Math.sin(3*time),front);
  turn("Neck",-.037*inhale+.027*w*Math.sin(14*time-1.64));
  turn("Head",-.152*w+.076*w*intensity*(.5+.5*Math.sin(14*time-2.13)));
  turn("Head",-.063*w*Math.sin(3*time-.79),front);
  for(const side of ["L","R"]){
   const sign=side==="L"?1:-1;
   turn("Clavicle_"+side,sign*(.048*w+.084*squeeze),front);
   const mid=names.get("SpineMid")??chest;
   const hand=side==="R"?envelope(.09,.73,2.78,3.53):envelope(.24,.93,2.53,3.35);
   const wrist=at(mid,[sign*(.109-.005*squeeze),side==="R"?-.025:-.116,.173+.011*squeeze]);
   arm(side,wrist,[-sign,-.10,.04],yAxis,hand,.16+.055*squeeze,[sign*.65,-1,.19]);
  }
 }else if(motion==="salute"){
  const formal=envelope(0,.30,1.93,2.20);
  // Keep the seated pelvis anchored while the right arm salutes.
  // The head already tracks the visitor. Keep the hand in that same frame.
  if(!seated)for(const i of [hips,chest])pose[i].rotation=mix(pose[i].rotation,identity,formal*.94);
  if(!seated)for(const side of ["L","R"]){
   const sign=side==="L"?1:-1;
   arm(side,native([sign*.239,.855,.025]),down,front,formal,.07,[sign,-1,0]);
  }
  const salute=envelope(.40,.92,1.55,1.92);
  const temple=jointWorld(pose,rig.parents,head);
  const local=v=>rotate(v,temple.q);
  arm("R",add(temple.p,local([-.202,.025,.133])),local([.92,.21,-.12]),local([0,0,-1]),
   salute,.02,[-1,.06,.03]);
 }else if(motion==="handshake"){
  const weight=envelope(.18,.72,1.95,2.63);
  if(grip){
   // Lead with the right shoulder for the low part of the shake rather
   // than stretching the elbow beyond its reach on the taller bodies.
   turn("Lumbar",.15*weight);
   turn("Chest",.14*weight,yAxis);
   turn("Head",-.11*weight);
   turn("Head",-.12*weight,yAxis);
  }
  const hand=orientation([.32,-.075,1],yAxis);
  const anchor=rig.nodes[names.get("Review_grip_R")]?.translation||[0,-.052,0];
  // The editor has no partner. Use a virtual contact point only there.
  const shake=.026*Math.sin((time-.72)*10)*envelope(.66,.86,1.72,1.98);
  const contact=grip?place(grip):at(hips,[-.10,.20+shake,.405]);
  const goal=sub(contact,rotate(anchor,hand));
  poseArm(rig,pose,"R",goal,hand,[-.68,-1,.15],weight,.53);
 }else if(motion==="handhold"&&grip){
  // Both players extend their right hands to a shared contact point.
  const weight=envelope(.13,.63,1.82,2.59);
  const hand=orientation([.24,-.56,1],[.05,1,.15]);
  const anchor=rig.nodes[names.get("Review_grip_R")]?.translation||[0,-.052,0];
  const goal=sub(place(grip),rotate(anchor,hand));
  poseArm(rig,pose,"R",goal,hand,[-.48,-1,.18],weight,.19);
  pose[head].rotation=mix(pose[head].rotation,angle([1,0,0],.08),weight);
 }else if(motion==="kiss"){
  // A brief, non-explicit affectionate pose; no intimate contact simulation.
  const weight=envelope(.18,.66,1.67,2.38);
  pose[chest].rotation=mix(pose[chest].rotation,angle([1,0,0],.075),weight);
  pose[head].rotation=mix(pose[head].rotation,
   combine(angle([1,0,0],.11),angle([0,0,1],.11)),weight);
  for(const side of ["L","R"]){
   const sign=side==="L"?1:-1;
   arm(side,native([sign*.25,1.17,.30]),[-sign*.18,-.10,.92],[0,1,-.12],
    weight*.80,.12,[sign*.78,-.45,0]);
  }
 }else if(motion==="hug"){
  const weight=envelope(.13,.79,1.88,2.74);
  pose[chest].rotation=mix(pose[chest].rotation,angle([1,0,0],.10),weight);
  pose[head].rotation=mix(pose[head].rotation,combine(angle(yAxis,.12),angle(front,.18)),weight);
  for(const side of ["L","R"]){
   const sign=side==="L"?1:-1;
   arm(side,native([sign*(.278+.18*(1-weight)),side==="R"?1.38:1.18,.45+.13*weight]),
    [-sign,.08,.42],[0,.9,-.3],weight,.26,[sign*.95,-.25,0]);
  }
 }else if(motion==="thumbsUp"||motion==="doubleThumbs"){
  const weight=envelope(.05,.53,1.53,motion==="thumbsUp"?2.0:2.15);
  for(const side of motion==="doubleThumbs"?["R","L"]:["R"]){
   const sign=side==="L"?1:-1;
   arm(side,native([sign*.285,1.30+.027*Math.sin(time*9)*weight,.267]),
    [-sign*.24,-.13,1],[sign,0,.17],weight,1.35,[sign*.5,-1,.12],[0,1,.04]);
  }
 }
}

/** Raise, strike, recover with the selected V10 avatar's own arm and hand.
 * UpperArm_R/L, LowerArm_R/L and Hand_R/L are the authored V10 joints.
 */
export function poseAvatarV10Mining(rig,pose,progress,hand="right"){
 const names=rig.jointsByName;
 const side=hand==="left"?"L":"R",sign=side==="L"?1:-1;
 const shoulder=names?.get("UpperArm_"+side),elbow=names?.get("LowerArm_"+side),wrist=names?.get("Hand_"+side);
 if([shoulder,elbow,wrist].some(i=>i===undefined)||!Number.isFinite(progress)||!(rig.scale>0))return false;
 const t=Math.max(0,Math.min(1,progress));
 const raise=crewPhase(t,0,.28),strike=crewPhase(t,.28,.68),recover=crewPhase(t,.68,1);
 const lift=raise*(1-strike),impact=strike*(1-recover);
 const chest=names.get("Chest");
 if(chest!==undefined)pose[chest].rotation=combine(angle([1,0,0],.20*impact-.05*lift),pose[chest].rotation);
 const head=names.get("Head");
 if(head!==undefined)pose[head].rotation=combine(angle([1,0,0],.13*impact),pose[head].rotation);
 // Anchor to the real shoulder so different body proportions remain intact.
 const base=jointWorld(pose,rig.parents,shoulder).p;
 const goal=add(base,mul([sign*(.09+.07*lift),-.36+.66*lift-.13*impact,.24-.16*lift+.22*impact],1/rig.scale));
 const finger=[-sign*.12,-.75+.5*lift,.28+.50*impact];
 const palm=[0,.30+.50*lift-.75*impact,1-.25*lift];
 poseArm(rig,pose,side,goal,orientation(finger,palm),[sign*.7,-.25,.2],.98,.82);
 return true;
}

/** Applies recorded HMD + controller poses to a real V10 skinned skeleton.
 * User height calibrates against the initial HMD; missing controllers fall
 * back to the original idle animation. Legs/feet are never claimed tracked.
 * A yaw-aligned replay requires no WebXR session or external assets.
 */
export function poseAvatarV10MotionActor(rig,pose,frame){
 if(!frame?.head?.p?.length||!frame?.first?.p?.length)return false;
 const index=rig.jointsByName,headID=index?.get("Head"),pelvisID=index?.get("Hips");
 if(headID===undefined||pelvisID===undefined)return false;
 const origin=frame.first.p;
 const metresPerBody=frame.floorTracked?clampActor(1.60/(origin[1]||1.60),.78,1.24):1;
 const normalized=raw=>[
  (raw[0]-origin[0])*metresPerBody,
  (frame.floorTracked?raw[1]*metresPerBody:1.58+(raw[1]-origin[1])),
  (origin[2]-raw[2])*metresPerBody
 ];
 const native=raw=>normalized(raw).map((v,i)=>v/rig.scale+rig.center[i]);
 const mirrorQuat=q=>norm([-q[0],-q[1],q[2],q[3]]);
 pose[headID].rotation=mix(pose[headID].rotation,mirrorQuat(frame.head.q||identity),.78);
 // Approximate bobbing and crouching from HMD height. This is inferred
 // centre-of-mass motion, NOT knee or foot position sensing.
 if(frame.floorTracked){
  const dy=clampActor((frame.head.p[1]-origin[1])*metresPerBody,-.42,.18);
  pose[pelvisID].translation[1]+=dy*.55/rig.scale;
 }
 for(const [side,tracked] of [["L",frame.left],["R",frame.right]]){
  if(!tracked?.p?.length||!tracked?.q?.length)continue;
  const goal=native(tracked.p),rot=mirrorQuat(tracked.q);
  const bend=side==="L"?[.7,-1,.2]:[-.7,-1,.2];
  poseArm(rig,pose,side,goal,rot,bend,.94,.11);
 }
 return true;
}
function clampActor(n,a,b){return Math.max(a,Math.min(b,n));}

