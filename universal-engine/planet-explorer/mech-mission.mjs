import {restoreMechDefense} from "./mech-defense.mjs?v=20261228-mech-arsenal";
// Original game-only M-01 mission state. Values are virtual equipment balance.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
export const MECH_BOOT_SECONDS=5;
export const MECH_EVA_RADIUS=500000;
export const MECH_FUEL_MAX=200;
export const MECH_HULL_MAX=200;
const HEAT={cannon:22,missile:22,autocannon:7,shotgun:16};
const AMMO={cannon:12,missile:8,autocannon:100,shotgun:8};
const GEAR=["none","cannon","missile","autocannon","shotgun","sword","hammer","axe","drill","grapple"];
export const mechFuelMax=p=>(p?.spec?.frame??p?.frame)==="M02"?400:MECH_FUEL_MAX;
export const mechCapacity=(id,s)=>id==="missile"&&s?.frame==="M02"?12:AMMO[id]??0;
export function restoreMechSystems(raw={},frame=raw?.frame){
 const interceptor=frame==="M02",max=mechFuelMax({frame});
 const equipment=Object.fromEntries(GEAR.map(k=>{
  const s=raw?.equipment?.[k]??{},cap=mechCapacity(k,{frame});
  // One-time capacity upgrade for existing vehicles: preserve ammunition
  // already consumed, add only the new capacity, and mark the saved schema.
  const legacyCap=k==="missile"?4:k==="autocannon"?40:cap;
  const increase=!(raw?.version>=2)&&raw?.equipment?.[k]?AMMO[k]-legacyCap:0;
  let loaded=finite(s.loaded,cap-increase)+increase,reserve=finite(s.reserve,k==="missile"?24-cap-increase*2:(cap-increase)*2)+increase*2;
  if(interceptor&&k==="missile"&&!s.spent&&!s.reloadRemaining&&raw?.frame!=="M02"){
   const n=Math.min(Math.max(0,cap-loaded),Math.max(0,reserve));loaded+=n;reserve-=n;
  }
  return [k,{condition:clamp(finite(s.condition,100),0,100),loaded:clamp(Math.floor(loaded),0,cap),reserve:clamp(Math.floor(reserve),0,k==="missile"?Math.min(16,24-clamp(Math.floor(loaded),0,cap)):cap*2),uses:clamp(Math.floor(finite(s.uses)),0,1000000),heat:clamp(finite(s.heat),0,100),overheat:finite(s.heat)>=100||!!s.overheat&&finite(s.heat)>35,jam:!!s.jam,spent:!!s.spent&&!!cap,ejectRemaining:s.spent&&cap?clamp(finite(s.ejectRemaining,.16),0,.16):0,reloadRemaining:cap&&!s.spent?clamp(finite(s.reloadRemaining,0),0,1):0}];
 }));
 return {...(interceptor?{frame}:{}),...(raw?.tankStored>0?{tankStored:clamp(finite(raw.tankStored),0,200)}:{}),version:3,gatherMode:["organic","both"].includes(raw?.gatherMode)?raw.gatherMode:"ore",autoRepair:raw?.autoRepair===true,equipment,defense:restoreMechDefense(raw?.defense),fuel:clamp(finite(raw?.fuel,max)+(raw?.equipment&&!(raw?.version>=3)&&Number.isFinite(raw?.fuel)?100:0),0,max),hull:clamp(finite(raw?.hull,MECH_HULL_MAX),0,MECH_HULL_MAX),kits:clamp(Math.floor(finite(raw?.kits,4)),0,4)};
}
// The detachable tank stays in the bay on conversion. No ammo or fuel is created.
export function refitSystems(s,p,frame){
 const m=s.equipment.missile,cap=mechCapacity("missile",{frame});
 const total=m.loaded+m.reserve,loaded=m.spent||m.reloadRemaining?Math.min(cap,m.loaded):Math.min(cap,total);
 const fuel=(p.fuel??s.fuel)+(s.tankStored||0),max=mechFuelMax({frame});
 const next=restoreMechSystems({...s,fuel,tankStored:Math.max(0,fuel-max),
  equipment:{...s.equipment,missile:{...m,loaded,reserve:total-loaded}}},frame);
 return next;
}
export function resupplyMech(s){for(const [id,g] of Object.entries(s.equipment)){const cap=mechCapacity(id,s);g.loaded=cap;g.reserve=id==="missile"?24-cap:cap*2;g.spent=false;g.ejectRemaining=0;g.reloadRemaining=0;g.jam=false;g.condition=100;g.heat=0;g.overheat=false;}s.defense=restoreMechDefense();s.kits=4;s.fuel=mechFuelMax(s);s.hull=MECH_HULL_MAX;return {ok:true,message:"格納庫：燃料・機体・弾薬を補給整備"};}
export function coolMechSystems(s,dt){
 for(const g of Object.values(s?.equipment??{})){g.heat=Math.max(0,finite(g.heat)-Math.max(0,finite(dt))*12);if(g.heat<=35)g.overheat=false;}
}
export function mechEquipmentCommand(s,id,action,requested=1){
 const gun=s?.equipment?.[id],cap=mechCapacity(id,s);if(!gun||id==="none")return {ok:false,message:"装備を選択してください"};
 let fired=0;
 if(action==="repair"){
  if(gun.condition>=100&&!gun.jam)return {ok:false,message:"整備不要"};
  if(s.kits<=0)return {ok:false,message:"修理キット不足"};
  s.kits--;gun.condition=Math.min(100,gun.condition+45);gun.jam=false;
 }else if(action==="eject"){
  if(!gun.spent&&!gun.jam)return {ok:false,message:"排莢・詰まり解除は不要"};
  gun.spent=false;gun.ejectRemaining=0;gun.jam=false;
 }else if(action==="reload"){
  if(!cap||gun.jam||gun.spent||gun.loaded===cap||!gun.reserve)return {ok:false,message:"排莢・残弾・予備弾を確認"};
  const n=Math.min(cap-gun.loaded,gun.reserve);gun.loaded+=n;gun.reserve-=n;gun.reloadRemaining=0;
 }else if(action==="fire"){
  if(gun.condition<=0||gun.jam)return {ok:false,message:"装備故障：排莢・修理してください"};
  if(gun.overheat)return {ok:false,message:"過熱停止：冷却してください"};
  if(gun.reloadRemaining>0)return {ok:false,message:"自動装填中"};
  if(cap&&!gun.loaded)return {ok:false,message:gun.reserve?"再装填してください":"弾薬切れ：格納庫で補給してください"};
  if(gun.spent)return {ok:false,message:"排莢してください"};
  fired=id==="missile"?Math.min(gun.loaded,clamp(Math.floor(finite(requested,1)),1,cap)):1;
  if(cap)gun.loaded-=fired;
  gun.uses+=fired;gun.condition=Math.max(0,gun.condition-(id==="autocannon"?.32:cap?1.1:1.5)*fired);
  if(cap){gun.spent=true;gun.ejectRemaining=.16;gun.heat=Math.min(100,finite(gun.heat)+(HEAT[id]??0)+(id==="missile"?(fired-1)*2:0));if(gun.heat>=100)gun.overheat=true;}
  if(gun.condition<35&&gun.uses%7===0)gun.jam=true;
 }else return {ok:false,message:"操作不明"};
 return {ok:true,...(action==="fire"?{fired}:{}),message:({repair:"修理完了",eject:"排莢・解除",reload:"装填完了",fire:"作動"})[action]};
}
// Persistent automatic ejection/empty-magazine reload. No ammunition is created.
export function advanceMechWeaponCycle(s,id,dt){
 const g=s?.equipment?.[id],cap=mechCapacity(id,s),step=Math.max(0,finite(dt));if(!g||!cap||!step||g.jam||g.condition<=0)return null;
 if(g.spent){g.ejectRemaining=Math.max(0,finite(g.ejectRemaining,.16)-step);if(g.ejectRemaining>1e-6)return null;g.spent=false;g.ejectRemaining=0;return "eject";}
 if(g.loaded===0&&g.reserve>0){
  if(!(g.reloadRemaining>0)){g.reloadRemaining=1;return "reload-start";}
  g.reloadRemaining=Math.max(0,g.reloadRemaining-step);
  if(g.reloadRemaining<=1e-6&&mechEquipmentCommand(s,id,"reload").ok)return "reload";
 }
 return null;
}
export function mechWeaponState(s,id){
 const g=s?.equipment?.[id],cap=mechCapacity(id,s);if(!g||id==="none")return "未装備";
 if(g.jam||g.condition<=0)return "故障・修理";
 if(g.overheat)return "冷却 "+Math.ceil(Math.max(0,g.heat-35)/12)+"秒";
 if(g.spent)return "排莢中";
 if(g.reloadRemaining>0)return "装填 "+g.reloadRemaining.toFixed(1)+"秒";
 if(cap&&!g.loaded)return g.reserve?"装填待ち":"弾薬切れ";
 return "射撃可能";
}
export function repairMechHull(s){
 if(!s||s.hull>=MECH_HULL_MAX)return {ok:false,message:"機体の修理は不要"};
 if(s.kits<=0)return {ok:false,message:"修理キットがありません。格納庫で補給してください"};
 s.kits--;s.hull=Math.min(MECH_HULL_MAX,s.hull+65);return {ok:true,message:"機体応急修理："+s.hull+"/"+MECH_HULL_MAX};
}
export function mechTargetDistance(p,t){return Math.hypot(t.x-p.x,(t.y??p.y+finite(p.spec?.eyeHeight))-p.y-finite(p.spec?.eyeHeight),t.z-p.z);}
export function mechLockedContact(p,contacts,range,id){
 const target=contacts.find(t=>t.id===id&&t.faction==="hostile"&&t.hp>0&&!t.surrendered);
 return target&&mechTargetDistance(p,target)<=range?target:null;
}
export function mechRadarTargets(p,contacts,range){
 const seen=new Set();
 return contacts.filter(t=>t.faction==="hostile"&&t.hp>0&&!t.surrendered&&Number.isFinite(t.x)&&Number.isFinite(t.z))
  .map(t=>({target:t,distance:mechTargetDistance(p,t)})).filter(t=>t.distance<=range).sort((a,b)=>a.distance-b.distance).map(t=>t.target).filter(t=>!seen.has(t.id)&&seen.add(t.id)).slice(0,p.spec?.frame==="M02"?50:Infinity);
}
// Select only live hostile contacts, prioritising the pilot's existing lock.
export function mechSalvoTargets(p,contacts,range,count=1,preferred=null){
 const radar=mechRadarTargets(p,contacts,range),first=preferred&&radar.find(t=>t.id===preferred);
 if(first){radar.splice(radar.indexOf(first),1);radar.unshift(first);}
 if(!radar.length)return [];
 return Array.from({length:clamp(Math.floor(finite(count,1)),1,mechCapacity("missile",p.spec))},(_,i)=>radar[i%radar.length]);
}
export function mechParkYaw(p,hub={x:0,z:8.5}){return Math.atan2(hub.x-p.x,p.z-hub.z);}
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function mountMechPose(p,surface=false,targetYaw=p.yaw){
 return {...p,engine:false,bootRemaining:MECH_BOOT_SECONDS,bootFrom:p.yaw,bootTo:targetYaw,mechStance:0,standRequested:surface,fuel:clamp(finite(p.fuel,mechFuelMax(p)),0,mechFuelMax(p)),charge:clamp(finite(p.fuel,mechFuelMax(p)),0,mechFuelMax(p)),hull:clamp(finite(p.hull,MECH_HULL_MAX),0,MECH_HULL_MAX),flightEngaged:false,upHeld:0,lift:0,vy:0,aimPitch:0};
}
export function advanceMechBoot(p,dt){
 if(!(p.bootRemaining>0))return p;
 const delta=p.bootRemaining-Math.max(0,dt),left=delta<1e-6?0:delta,t=1-left/MECH_BOOT_SECONDS,b=t*t*(3-2*t);
 return {...p,bootRemaining:left,mechStance:p.standRequested?b:p.mechStance,yaw:p.bootFrom+angle(p.bootFrom,p.bootTo)*b,engine:left===0,speed:0,rpm:0};
}
export function mechCanMount(v){return !!(v?.active&&!v.seated&&!v.carrierDocking?.visitor&&(v.isGrounded?.()||v.orbitalAirlockAllowed?.()));}
export function mechReady(p){return !!(p?.engine&&!(p.bootRemaining>0)&&p.standRequested!==false);}
export function mechAimTarget(p,targets,range,heading=p.yaw,pitch=p.aimPitch??0,{faction="hostile",cone=.48}={}){
 const ori=[Math.sin(heading)*Math.cos(pitch),Math.sin(pitch),-Math.cos(heading)*Math.cos(pitch)];
 const eye=finite(p.y)+finite(p.spec?.eyeHeight);
 return (targets??[]).filter(t=>t.faction===faction&&(faction!=="hostile"||t.hp>0)&&!t.surrendered&&Number.isFinite(t.x)&&Number.isFinite(t.z))
 .map(t=>{const dx=t.x-p.x,dz=t.z-p.z,dy=Number.isFinite(t.y)?t.y-eye:0,d=Math.hypot(dx,dy,dz);const dot=(ori[0]*dx+ori[1]*dy+ori[2]*dz)/Math.max(.00001,d);return {t,d,a:Math.acos(clamp(dot,-1,1))};})
 .filter(q=>q.d>0&&q.d<=range&&q.a<=cone).sort((a,b)=>a.a-b.a||a.d-b.d)[0]?.t??null;
}
// Lock acquisition is narrow; an existing lock is retained only within range and a wider viewing cone.
export function mechLockTarget(p,targets,range,heading,pitch,lockId=null){
 return lockId?mechAimTarget(p,targets.filter(t=>t.id===lockId),range,heading,pitch,{cone:.95}):mechAimTarget(p,targets,range,heading,pitch,{cone:.32});
}
// A launch is a continuous motion from the existing ship-local ramp pose.
export function canMechEVALaunch(p,v,rampEnd){
 return !!(mechReady(p)&&!p.space&&(p.hull??MECH_HULL_MAX)>0&&v?.active&&v.orbitalAirlockAllowed?.()&&v.hatchOpen&&v.interior?.orbitalExterior&&v.interior.suitOn&&v.airlock?.inner===false&&v.airlock.pressure<=.01&&v.airlock.cycle===null&&p.z>=rampEnd-2&&p.z<=rampEnd+.25&&Math.abs(p.x)<.8);
}
export function beginMechEVALaunch(p,rampEnd,{jump=true}={}){
 return {...p,y:0,z:jump?p.z:rampEnd+.1,yaw:jump?Math.PI:p.yaw,aimPitch:0,space:true,standRequested:true,mechStance:1,
  speed:0,vx:0,vy:0,vz:0,lift:0,flightEngaged:false,boostMode:false,upHeld:0,flightLean:0,flightVisualYaw:jump?Math.PI:p.yaw,
  evaLaunchRemaining:jump?.58:0,thrust:false,spec:{...p.spec,eyeHeight:4.42}};
}
export function stepMechEVA(p,input,dt,{blocked=()=>false}={}){
 dt=clamp(finite(dt),0,.05);
 if(!(dt>0))return p;
 const ready=mechReady(p)&&!input.disabled,healthy=(p.hull??MECH_HULL_MAX)>0;
 const ax=k=>ready?clamp(finite(input[k]),-1,1):0;
 const yaw=p.yaw+ax("turn")*1.6*dt,pitch=clamp(finite(p.aimPitch)+ax("look")*1.3*dt,-1.35,1.35);
 const fuel=clamp(finite(p.fuel,mechFuelMax(p)),0,mechFuelMax(p)),upHeld=ready&&healthy&&input.up?finite(p.upHeld)+dt:0;
 const flightEngaged=healthy&&fuel>0&&!input.endFlight&&!!(p.flightEngaged||upHeld>=.32||input.navFlight&&ready);
 const launch=ready&&!flightEngaged&&finite(p.evaLaunchRemaining)>0,remaining=launch?Math.max(0,p.evaLaunchRemaining-dt):0;
 const f=ax("forward"),s=ax("side"),u=Number.isFinite(input.vertical)?ax("vertical"):ready?Number(!!input.up)-Number(!!input.down):0;
 const travelPitch=input.levelFlight?0:pitch;
 // Keep precise manoeuvring beside the carrier. Brake before entering its perimeter.
 const clearance=Math.max(0,Math.hypot(p.x,p.y,p.z)-85);
 const boostTime=flightEngaged&&input.dash&&(input.navigation||Math.hypot(f,s,u)>.05)?(p.boostTime||0)+dt:0;
 const boostLimit=Math.min(p.spec?.spaceSpeed??14500,48+720*(p.spec?.acceleration??1)*Math.max(0,boostTime-(p.spec?.boostDelay??.65)),Math.sqrt(48**2+1200*(p.spec?.acceleration??1)*clearance),input.navigation?input.navLimit??48:Infinity);
 const n=Math.max(1,Math.hypot(f,s,u)),speed=(fuel>0?(flightEngaged?(input.dash?boostLimit:24):(input.dash?32:14)):4)*(input.carrying?.65:1)*(healthy?1:.35);
 let vx=(Math.sin(yaw)*f*Math.cos(travelPitch)+Math.cos(yaw)*s)/n*speed;
 let vy=(Math.sin(travelPitch)*f+u)/n*speed,vz=(-Math.cos(yaw)*f*Math.cos(travelPitch)+Math.sin(yaw)*s)/n*speed;
 // Navigation uses the same speed, fuel, collision and tether constraints as sticks.
 const nav=input.navigation;
 if(ready&&!launch&&nav&&[nav.x,nav.y,nav.z].every(Number.isFinite)){
  const length=Math.max(1,Math.hypot(nav.x,nav.y,nav.z));vx=nav.x/length*speed;vy=nav.y/length*speed;vz=nav.z/length*speed;
 }
 if(launch){vx=0;vy=1.8;vz=9;}
 const moving=Math.hypot(vx,vy,vz)>.0001,used=moving&&fuel>0&&!launch?Math.min(fuel,dt*(1.15+(input.dash?(p.spec?.frame==="M02"?1.25:.9):0))):0;
 const leanTarget=flightEngaged&&moving?Math.min(1.45,Math.atan2(Math.hypot(vx,vz),Math.max(2,Math.abs(vy)))):0;
 const lean=finite(p.flightLean)+(leanTarget-finite(p.flightLean))*Math.min(1,dt*5);
 const travelYaw=Math.hypot(vx,vz)>.05?Math.atan2(vx,-vz):yaw,visualYaw=finite(p.flightVisualYaw,yaw);
 const q={...p,boostTime,boost:!!input.dash&&moving,fuel:fuel-used,charge:fuel-used,x:p.x+vx*dt,y:p.y+vy*dt,z:p.z+vz*dt,yaw,aimPitch:pitch,mechStance:1,space:true,flightEngaged:flightEngaged&&fuel-used>0,upHeld,evaLaunchRemaining:remaining,flightLean:lean,flightVisualYaw:lean>.02?visualYaw+angle(visualYaw,travelYaw)*Math.min(1,dt*6):yaw,thrust:moving&&!launch&&fuel>0,flightMode:launch?"jump":flightEngaged?"powered":"eva",speed:Math.hypot(vx,vy,vz),vx,vy,vz,actionTime:Math.max(0,finite(p.actionTime)-dt),ejectTime:Math.max(0,finite(p.ejectTime)-dt),spec:{...p.spec,eyeHeight:4.42}};
 if(fuel===0&&!launch&&Math.hypot(q.x,q.y,q.z-32.5)>=Math.hypot(p.x,p.y,p.z-32.5)||Math.hypot(q.x,q.y,q.z)>MECH_EVA_RADIUS||blocked(p,q))return {...q,x:p.x,y:p.y,z:p.z,speed:0,vx:0,vy:0,vz:0,thrust:false,evaLaunchRemaining:0};
 return q;
}
