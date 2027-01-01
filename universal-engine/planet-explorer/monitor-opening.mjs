// The clock pauses at player actions. Persist only the phase, time and order.
export const orders=["予備電源に切り替えろ！","スラスターを再起動しろ！"];
export const newOpening=()=>({phase:"wake",time:0,order:null});
const cues={
 wake:[[0,"副官","・・・ちょう"],[3,"副官","船長"],[6,"副官","もうすぐスイングバイです。"]],
 walk:[[0,"副官","コックピットへ。私についてきてください。"]],
 approach:[[0,"副官","あれがテラプライムです。"],[10,"副官","亜光速航行からスイングバイで減速します。"],
  [20,"副官","重力圏に入ります。"],[30,"副官","スイングバイまで10秒"],[31,"副官","9"],[32,"副官","8"],
  [33,"船長","なんだ！？"],[34,"機関員","エネルギー発生器が重力場細動を起こしました！ 主出力を喪失！"],[35,"副官","スラスター起動しません！"]],
 recovery:[[2,"機関員","予備エネルギーに切り替わりました！"],[4,"副官","軌道を外れました！"],
  [6,"副官","大気圏に入りました！"],[8,"副官","総員、不時着に備えてください！"]]
};
export function dialogue(o){
 const {phase,time,order}=o;
 if(phase==="decision")return cues.approach.at(-1);
 if(phase==="stand"||phase==="rise")return cues.wake.at(-1);
 if(phase==="recovery"&&order==null&&time<2)return [0,"機関員","予備電源へ自動で切り替えます！"];
 if(phase==="recovery"&&order===1&&time>=1&&time<2)return [1,"機関員","再起動失敗！ 予備電源に自動切替します！"];
 return cues[phase]?.findLast(c=>time>=c[0])||[0,"船長",orders[order]];
}
export const orderWindow=5;
const timed={wake:[9,"stand"],rise:[1.3,"walk"],approach:[37,"decision"],decision:[orderWindow,"recovery"],recovery:[10,"complete"]};
export function advanceOpening(o,dt,action){
 const target={stand:"rise",walk:"approach",decision:"recovery"}[o.phase];
 if(target&&action===target){
  o.phase=target;o.time=0;
 }else if(timed[o.phase]){
  const [end,next]=timed[o.phase];
  o.time+=Math.max(0,dt);
  if(o.time>=end-1e-8){o.phase=next;o.time=0;}
 }
}
export function blackout(o){
 return o.phase==="approach"&&o.time>=33||o.phase==="decision"||o.phase==="recovery"&&o.time<2;
}
function smooth(t){t=Math.max(0,Math.min(t,1));return t*t*(3-2*t);}
export function aperture(o){
 return o.phase==="wake"?smooth((o.time-6)/3):1;
}
export function placeBedside(i){
 Object.assign(i,{x:-6.85,z:-2.35,deck:"upper",pitch:0,yaw:Math.atan2(-.65,-1.2)});
 const n=i.crew.find(c=>c.id==="navigator");
 Object.assign(n,{x:-7.5,z:-1.15,deck:"upper",yaw:Math.atan2(1.85,-1.9),name:"副官",
  monitorGuide:true,seated:false,returning:false,following:false,moving:false,duty:null,cabinOrder:null,routineTarget:null});
 i.duties.navigator=false;
}
export function bedCamera(o,y){
 const t=o.phase==="rise"?smooth(o.time/1.3):0;
 return {eye:[-5.65-1.2*t,y+.9+.72*t,-3.05+.7*t],target:[-7.5,y+1.5+.12*t,-1.15],fovDeg:94-15*t};
}
export function planetDistance(o){
 const t=o.phase==="approach"?o.time:o.phase==="decision"?37:o.phase==="recovery"?37+o.time:0;
 return 680+15320*Math.max(0,1-t/43)**3;
}
export function openingSystems(v,o){
 if(v.status!=="orbit")return;
 v.throttle=0;v.volThrottle=0;v.heading=0;
 const fall=fallFraction(o);
 v.pitchDeg=-6*smooth(fall);
 v.attitudeYawDeg=entryPose(0).attitudeYawDeg+8*(1-smooth(fall));
 v.rollDeg=12*smooth(fall);
 if(blackout(o)){
  v.powerPlant.trip("tutorial",0);v.powerPlant.reserveSeconds=0;
  v.powerOn=false;v.engineRunning=false;v.autopilot=false;
 }else if(o.phase==="recovery"||o.phase==="complete"){
  if(!v.powerPlant.reserveSeconds)v.powerPlant.reserveSeconds=60;
  v.powerOn=true;v.engineRunning=true;
  if(o.time>=6||o.phase==="complete"){v.monitorBelly=true;if(v.enterAtmosphere().ok)Object.assign(v,entryPose(0));}
 }
}

// The initial sight line passes 5% above the limb. After loss of control
// the nose turns into the planet while the range continues to fall.
function fallFraction(o){
 return (o.phase==="approach"?Math.max(0,o.time-33):o.phase==="decision"?4:o.phase==="recovery"?4+o.time:0)/10;
}
export function approachCenter(o){
 // Port is -X. Let the limb sink below the nose instead of crossing to starboard.
 const d=planetDistance(o),f=smooth(fallFraction(o));
 const x=630*(f-1),down=.025+f*(Math.asin(600/680)-6*Math.PI/180-.025);
 const range=Math.sqrt(d*d-x*x);
 return [x,-range*Math.sin(down),-range*Math.cos(down)];
}
export function cabinLight(o){
 if(!o)return 1;
 if(o.phase==="approach"&&o.time>=32.15&&o.time<33){
  const t=o.time-32.15;
  return t<.17||t>.37&&t<.59 ? .24 : .88;
 }
 if(blackout(o))return .16;
 return o.phase==="recovery" ? .16+.84*smooth((o.time-2)/.65):1;
}

const glideLines=[
 [0,"操縦士","滑空に移行します！","companion"],
 [2.2,"機関士","経験はあるのか！？","engineer"],
 [4.4,"操縦士","士官学校の訓練以来です。","companion"],
 [7.1,"機関士","なんてことだ！","engineer"],
 [9,"副官","あなたはエネルギーの復旧に専念して！","navigator"]
];
export const glideLine=t=>glideLines.findLast(line=>t>=line[0]);
export const glideDuration=12;
// The ship initially skims the limb, then drops and finally flares.
export function emergencyPitch(p){
 // Begin easing out sooner. Both sides of the glide boundary pitch up at 3.8 deg/s.
 const u=Math.max(0,(p-.55)/.45);
 return p>=1?-17:-6-65*smooth(p/.55)+54*smooth(u)+(3.8*.45/entryRate)*u*u*(u-1);
}
export const skidDuration=7;
export function skidMotion(t){
 const u=Math.max(0,1-t/skidDuration);
 return {speed:48*u*u,north:-48*skidDuration*u**3/3,
  shake:.29*Math.exp(-7*t)+.057*u*u};
}
// Integrate 215 -> 48 m/s backwards from the beginning of the skid.
export function glideNorth(t){
 const remaining=Math.max(0,glideDuration-t);
 return skidMotion(0).north-remaining*(48+83.5*remaining/glideDuration);
}
export const entryRate=.055;
const glideSink=700*1.84/glideDuration;
function course(north,speed){
 // East offset and its tangent come from the same arc. The heading decreases
 // all the way to zero, where the belly skid runs straight along the pad.
 const d=Math.max(0,-north+skidMotion(0).north),k=d/(d+3000);
 const slope=.45*k*(2-k);
 return {airNorth:north,airEast:-.45*d*k,airSpeed:speed*Math.hypot(1,slope),
  attitudeYawDeg:Math.atan(slope)*180/Math.PI,rollDeg:12*smooth(d/3500)};
}
export function entryPose(p){
 const q=1-p,a=215/entryRate,b=(167/glideDuration)/(2*entryRate**2),c=11710-a-b;
 const north=glideNorth(0)-q*(a+q*(b+q*c));
 const speed=entryRate*(a+2*b*q+3*c*q*q);
 // Hermite altitude matches the glide's 700 m height and downward velocity.
 const h=glideSink/entryRate,j=3*6300-2*h-130/entryRate,k=6300-h-j;
 return {...course(north,speed),airAltitude:700+q*(h+q*(j+q*k)),
  airVerticalVelocity:-entryRate*(h+2*j*q+3*k*q*q),pitchDeg:emergencyPitch(p)};
}
/** Same tangent-plane flight coordinates before and after the entry boundary. */
export function preEntryPose(opening){
 const t=Math.max(0,6-(opening?.time||0)),first=entryPose(0);
 const north=first.airNorth-first.airSpeed/Math.hypot(1,Math.tan(first.attitudeYawDeg*Math.PI/180))*t;
 return {...course(north,first.airSpeed),airAltitude:first.airAltitude-first.airVerticalVelocity*t};
}
export function glidePose(t){
 const u=t/glideDuration;
 return {...course(glideNorth(t),215-167*u),
  pitchDeg:-17+19*smooth(u)+3.8*glideDuration*u*(1-u)**2,
  airAltitude:700*(1-u)*(1-.84*u),airVerticalVelocity:-(700/glideDuration)*(1.84-1.68*u)};
}
export function glideStep(v,story,dt){
 const t=story.glideTime=Math.min(glideDuration,(story.glideTime||0)+dt);
 v.monitorBelly=true;v.gearMode="up";v.throttle=0;v.volThrottle=0;
 Object.assign(v,glidePose(t));
 if(t<glideDuration)return;
 const elapsed=story.skidTime=story.skidTime==null?0:Math.min(skidDuration,story.skidTime+dt);
 const motion=skidMotion(elapsed);
 v.skidTime=elapsed;v.airSpeed=motion.speed;v.airNorth=motion.north;v.airVerticalVelocity=0;
 v.pitchDeg=2*Math.exp(-elapsed*4);
 if(elapsed>=skidDuration){v.airNorth=0;v.status="touchdown";v.touchdownElapsed=0;v.pitchDeg=0;}
}

// Shared effects bus volume, no separate audio context or downloaded samples.
export function flightNoise(){
 let nodes=null;
 return function update(ctx,v,volume){
  const entry=v?.status==="entry",glide=v?.status==="atmosphere",skid=glide&&v.skidTime!=null;
  if(!ctx||ctx.state!=="running"||!volume||!(entry||glide)){
   if(nodes){
    const {source,master}=nodes,now=source.context.currentTime;
    master.gain.setTargetAtTime(0,now,.06);source.stop(now+.35);nodes=null;
   }
   return;
  }
  const now=ctx.currentTime;
  if(!nodes){
   const source=ctx.createBufferSource(),master=ctx.createGain();
   const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.76+.17*Math.sin(24*Math.PI*i/data.length)+.07*Math.sin(130*Math.PI*i/data.length));
   source.buffer=buffer;source.loop=true;
   function band(type,hz,q){
    const filter=ctx.createBiquadFilter(),level=ctx.createGain();
    filter.type=type;filter.frequency.value=hz;filter.Q.value=q;level.gain.value=0;
    source.connect(filter);filter.connect(level);level.connect(master);
    return {filter,gain:level.gain};
   }
   nodes={source,master,low:band("lowpass",165,.9),wind:band("bandpass",940,2.8),grit:band("bandpass",1750,.8)};
   master.gain.value=0;master.connect(ctx.destination);
   source.onended=()=>{source.disconnect();master.disconnect();};source.start();
  }
  const {master,low,wind,grit}=nodes,speed=Math.min(1,(v.airSpeed||0)/90);
  master.gain.setTargetAtTime(Math.min(1,volume),now,.1);
  const hit=skid?Math.exp(-v.skidTime*9):0;
  const drag=skid?Math.sqrt(v.airSpeed/48):0;
  const blend=entry?smooth((v.stageProgress-.81)/.19):1;
  low.gain.setTargetAtTime(entry ? (.45+1.9*v.stageProgress)*(1-blend):4.5*hit+drag,now,skid ? .012:.24);
  grit.filter.frequency.setTargetAtTime(490+drag*1440,now,.04);
  grit.gain.setTargetAtTime(.54*hit+drag*(.45+.14*Math.sin(now*43)+.09*Math.sin(now*117)),now,.015);
  wind.filter.frequency.setTargetAtTime(480+690*speed+70*Math.sin(now*2.1),now,.1);
  wind.gain.setTargetAtTime(skid?0:blend*(.28+.55*speed),now,.23);
 };
}
