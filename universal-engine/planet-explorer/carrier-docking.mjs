/** Local encounter docking coordinates in metres. The carrier is stationary
 * in this encounter frame; ship +Z in the encounter points forward while
 * mesh-local +Z points aft. No planetary landing or scene replacement. */
export const CARRIER_ID="fleet-carrier";
export const CARRIER_DECK_Y=12;
export const CARRIER_GATE=Object.freeze([0,55,-240]);
export const CARRIER_OVERHEAD=Object.freeze([0,55,0]);
export const CARRIER_BERTH=Object.freeze([0,CARRIER_DECK_Y+2,0]);
export const CARRIER_RANGE=5000;
export const CARRIER_CAPTURE_RADIUS=24;
export const CARRIER_CAPTURE_SPEED=18;
const UNIT=12000, COUNTDOWN=5;
const stages=new Set(["countdown","approach","align","descend","docked","depart-rise","depart-exit"]);
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const add=(a,b)=>a.map((n,i)=>n+b[i]);
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const len=a=>Math.hypot(...a);
const scale=(a,s)=>a.map(n=>n*s);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const dockingPosition=v=>[v.crossTrack,v.routeVertical,v.routeAlong].map(n=>n*UNIT);
export const dockingVelocity=v=>[v.routeVelocity.cross,v.verticalVelocity,v.routeVelocity.along].map(n=>n*UNIT);
export const dockingPoint=(state,local)=>add(state.carrier,local);
export function restoreCarrierDocking(data){
 if(!data||!stages.has(data.stage)||!vec(data.carrier))return null;
 return {stage:data.stage,carrier:[...data.carrier],countdown:clamp(Number(data.countdown)||0,0,COUNTDOWN),assist:data.assist!==false};
}
export function carrierDockingLabel(v){
 const d=v?.carrierDocking;if(!d)return "";
 const distance=Math.round(len(sub(dockingPoint(d,CARRIER_GATE),dockingPosition(v))));
 return {countdown:"着艦許可・進入開始まで "+Math.ceil(d.countdown)+" 秒",
  approach:"ドック A-01 進入点まで "+distance+" m / "+Math.round(len(dockingVelocity(v)))+" m/s"+(d.assist?"・誘導中":"・手動進入"),
  align:"自動着艦・甲板上へ進入",descend:"自動着艦・垂直降下",
  docked:"着艦完了・ドック A-01", "depart-rise":"発艦・上昇中","depart-exit":"発艦・離脱中"}[d.stage];
}
export function requestCarrierDocking(v,contact){
 if(v?.carrierDocking)return {ok:false,message:"着艦手続き中です"};
 if(!v?.canTranslate||!v.seated||v.inWarp||v.isCrewTest||v.powerOn===false||v.engineRunning===false||v.radioEnabled===false||v.hatchOpen||v.fuel<2)
  return {ok:false,message:"宇宙航行中、着席・通信ON・ハッチ閉・燃料2%以上で申請してください"};
 if(len(dockingVelocity(v))>150)return {ok:false,message:"相対速度150m/s以下に減速して着艦申請してください"};
 if(contact?.id!==CARRIER_ID||contact.faction!=="friendly"||!vec(contact.position)||len(sub(contact.position,dockingPosition(v)))>CARRIER_RANGE)
  return {ok:false,message:"連邦空母との通信圏（5km）に入ってください"};
 v.carrierDocking={stage:"countdown",carrier:[...contact.position],countdown:COUNTDOWN,assist:true};
 v.navigationTarget=null;v.autopilot=false;v.throttle=0;v.volThrottle=0;
 return {ok:true,message:"連邦空母管制：着艦を許可。ドック A-01、5秒後に進入開始"};
}
export function toggleCarrierAssist(v){
 const d=v?.carrierDocking;
 if(!d||!["countdown","approach"].includes(d.stage))return {ok:false,message:"進入支援は自動着艦開始前に変更できます"};
 d.assist=!d.assist;v.autopilot=false;v.navigationTarget=null;v.throttle=0;v.volThrottle=0;
 return {ok:true,message:"進入支援 "+(d.assist?"ON":"OFF（進入灯まで手動操縦）")};
}
export function cancelCarrierDocking(v){
 const d=v?.carrierDocking;if(!d)return {ok:false,message:"着艦許可はありません"};
 if(d.stage==="docked")return {ok:false,message:"着艦中です。発艦を選択してください"};
 if(["align","descend"].includes(d.stage)){
  if(!v.seated||v.fuel<=0)return {ok:false,message:"着席・燃料を確認してください"};
  d.stage="depart-rise";return {ok:true,message:"着艦中止。甲板上空へ離脱します"};
 }
 if(d.stage.startsWith("depart"))return {ok:false,message:"安全な離脱中です"};
 v.carrierDocking=null;v.autopilot=false;v.navigationTarget=null;v.throttle=0;v.volThrottle=0;
 return {ok:true,message:"着艦許可を取り消しました。手動操縦へ復帰"};
}
export function departCarrier(v){
 const d=v?.carrierDocking;
 if(d?.stage!=="docked"||!v.seated||v.hatchOpen||v.fuel<2||v.powerOn===false||v.engineRunning===false)
  return {ok:false,message:"着席・ハッチ閉・燃料を確認して発艦してください"};
 d.stage="depart-rise";v.throttle=0;v.volThrottle=0;
 return {ok:true,message:"連邦空母管制：発艦許可。自動離脱開始"};
}
function setPose(v,p,vel){
 [v.crossTrack,v.routeVertical,v.routeAlong]=scale(p,1/UNIT);
 const [cross,vertical,along]=scale(vel,1/UNIT);
 v.routeVelocity={cross,along};v.verticalVelocity=vertical;
 v.progress=clamp(v.routeAlong,0,1);
}
function align(v,dt){
 const delta=((0-(v.attitudeYawDeg||0)+540)%360)-180;
 v.attitudeYawDeg+=clamp(delta,-45*dt,45*dt);
 v.pitchDeg+=clamp(-v.pitchDeg,-45*dt,45*dt);v.rollDeg*=Math.exp(-dt*5);
}
/** Capped velocity and acceleration; no position jump except sub-metre
 * final capture after relative velocity is essentially zero. */
function move(v,target,dt,maxSpeed){
 const p=dockingPosition(v),velocity=dockingVelocity(v),delta=sub(target,p),distance=len(delta);
 const desired=scale(delta,Math.min(maxSpeed,distance*1.8,Math.sqrt(2*24*distance))/(distance||1));
 const change=sub(desired,velocity),next=add(velocity,scale(change,Math.min(1,48*dt/(len(change)||1))));
 if(distance<=.35&&len(next)<=.75){setPose(v,target,[0,0,0]);return true;}
 setPose(v,add(p,scale(next,dt)),next);return false;
}
function brake(v,dt){
 const p=dockingPosition(v),vel=dockingVelocity(v),next=scale(vel,Math.max(0,1-48*dt/(len(vel)||1)));
 setPose(v,add(p,scale(next,dt)),next);
}
const held=(v,step)=>{v.throttle=0;v.volThrottle=0;v.autopilot=false;v.navigationTarget=null;v.elapsedSeconds+=step;return {days:0,advanced:0,status:v.status};};
/** Return null for manual approach; all other stages own translation. */
export function tickCarrierDocking(v,step){
 const d=v.carrierDocking;if(!d)return null;
 if(d.stage==="docked"){setPose(v,dockingPoint(d,CARRIER_BERTH),[0,0,0]);v.attitudeYawDeg=0;v.pitchDeg=0;v.rollDeg=0;v.gearMode="down";return held(v,step);}
 if(!v.seated||v.fuel<=0||v.engineRunning===false){
  if(["countdown","approach"].includes(d.stage)){cancelCarrierDocking(v);return null;}
  // An interrupted final approach holds its last safe position until the
  // pilot returns / propulsion is restored. Never snap to the deck.
  setPose(v,dockingPosition(v),[0,0,0]);return held(v,step);
 }
 const gate=dockingPoint(d,CARRIER_GATE),p=dockingPosition(v),local=sub(p,d.carrier);
 if(d.stage==="countdown"){
  d.countdown=Math.max(0,d.countdown-step);brake(v,step);
  if(d.countdown===0)d.stage="approach";return held(v,step);
 }
 if(d.stage==="approach"){
  if(len(sub(gate,p))<=CARRIER_CAPTURE_RADIUS&&len(dockingVelocity(v))<=CARRIER_CAPTURE_SPEED){
   d.stage="align";v.gearMode="down";
  }else if(!d.assist)return null;
  else {
   // Avoid driving directly through the carrier from its bow/side.
   // First climb above the hull, then approach the aft gate.
   const target=local[2]>-205&&local[1]<55?[p[0],d.carrier[1]+55,p[2]]:gate;
   move(v,target,step,Math.min(110,Math.max(8,len(sub(gate,p))*.5)));align(v,step);
   v.fuel=Math.max(0,v.fuel-step*.035);return held(v,step);
  }
 }
 align(v,step);v.gearMode="down";
 if(d.stage==="align"&&move(v,dockingPoint(d,CARRIER_OVERHEAD),step,25))d.stage="descend";
 else if(d.stage==="descend"&&move(v,dockingPoint(d,CARRIER_BERTH),step,6)){
  d.stage="docked";v.attitudeYawDeg=0;v.pitchDeg=0;v.rollDeg=0;
 }else if(d.stage==="depart-rise"){
  // Abort from anywhere in the final corridor without cutting through the hull.
  const target=[p[0],d.carrier[1]+CARRIER_OVERHEAD[1],p[2]];
  if(move(v,target,step,8))d.stage="depart-exit";
 }else if(d.stage==="depart-exit"&&move(v,gate,step,35)){
  v.carrierDocking=null;v.gearMode="auto";
 }
 v.fuel=Math.max(0,v.fuel-step*.025);return held(v,step);
}
