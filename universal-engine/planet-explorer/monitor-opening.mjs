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
 if(blackout(o))return 0;
 if(o.phase==="wake")return smooth((o.time-6)/3);
 return o.phase==="recovery"?smooth((o.time-2)/.45):1;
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
  if(o.time>=6||o.phase==="complete")v.enterAtmosphere();
 }
}
