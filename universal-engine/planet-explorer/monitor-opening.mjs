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
 if(phase==="recovery"&&order===1&&time>=1&&time<2)return [1,"機関員","再起動失敗！ 予備電源に自動切替します！"];
 return cues[phase]?.findLast(c=>time>=c[0])||[0,"船長",orders[order]];
}
const timed={wake:[9,"stand"],rise:[1.3,"walk"],approach:[37,"decision"],recovery:[10,"complete"]};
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
 v.throttle=0;v.volThrottle=0;v.heading=0;v.pitchDeg=0;v.attitudeYawDeg=0;
 if(blackout(o)){
  v.powerPlant.trip("tutorial",0);v.powerPlant.reserveSeconds=0;
  v.powerOn=false;v.engineRunning=false;v.autopilot=false;
 }else if(o.phase==="recovery"||o.phase==="complete"){
  if(!v.powerPlant.reserveSeconds)v.powerPlant.reserveSeconds=60;
  v.powerOn=true;v.engineRunning=true;
  if(o.time>=6||o.phase==="complete"){v.monitorBelly=true;v.enterAtmosphere();v.pitchDeg=emergencyPitch(0);}
 }
}

// The initial sight line passes 5% above the limb. After loss of control
// the nose turns into the planet while the range continues to fall.
export function approachCenter(o){
 const d=planetDistance(o);
 const fall=o.phase==="approach"?Math.max(0,o.time-33):o.phase==="decision"?4:o.phase==="recovery"?4+o.time:0;
 const x=630*(1-smooth(fall/10));
 return [x,-.025*d,-Math.sqrt(d*d-x*x)];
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
 return -6-65*smooth(p/.66)+54*smooth((p-.66)/.34);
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
export function glideStep(v,story,dt){
 const t=story.glideTime=Math.min(glideDuration,(story.glideTime||0)+dt);
 v.monitorBelly=true;v.gearMode="up";v.throttle=0;v.volThrottle=0;v.attitudeYawDeg=0;
 const u=t/glideDuration;
 v.airSpeed=215-167*u;v.pitchDeg=-17+19*smooth(u);
 v.airEast=0;v.airNorth=glideNorth(t);
 v.airAltitude=700*(1-u)*(1-.84*u);v.airVerticalVelocity=-(700/glideDuration)*(1.84-1.68*u);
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
  low.gain.setTargetAtTime(entry ? .45+1.9*v.stageProgress:4.5*hit+drag,now,skid ? .012:.24);
  grit.filter.frequency.setTargetAtTime(490+drag*1440,now,.04);
  grit.gain.setTargetAtTime(.54*hit+drag*(.45+.14*Math.sin(now*43)+.09*Math.sin(now*117)),now,.015);
  wind.filter.frequency.setTargetAtTime(480+690*speed+70*Math.sin(now*2.1),now,.1);
  wind.gain.setTargetAtTime(glide&&!skid ? .28+.55*speed:0,now,.23);
 };
}
