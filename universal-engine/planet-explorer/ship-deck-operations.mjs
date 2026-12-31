// Fictional game subsystem: persistent deck stations, serviceable modules and airlock.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), finite=(n,d)=>Number.isFinite(n)?n:d;
const ok=message=>({ok:true,message}), no=message=>({ok:false,message});
export const INNER_HATCH_Z=18.9;
// Upper deck is arranged in bow-to-stern order, with a separate rooftop airlock.
export const UPPER_BULKHEADS=Object.freeze([-4.8,7.6,13.45]);
// The reactor-room entrance straddles the hangar stair opening.
export const upperDoorHalfWidth=z=>z===7.6?2.40:1.425;
export const ROOF_INNER_Z=16.5,ROOF_OUTER_Z=19.35;
export const UPPER_DECK_Y=5.6;
export const ROOF_HULL_Y=UPPER_DECK_Y+3.3;
export const ROOF_DECK_Y=ROOF_HULL_Y+1.0; // interior-local y; exterior frame is 2m higher
export const ROOF_RAMP=Object.freeze({x:0,halfWidth:1.12,start:ROOF_OUTER_Z,end:23.75});
export const ROOF_MIN_Z=-6.65;
// Separate security pads beyond the quarters/roof airlock. Leave the centre ramp and outboard lanes clear.
export const SECURITY_HANGAR_PADS=Object.freeze([{x:-8.8,z:17.2},{x:8.8,z:17.2}].map(Object.freeze));
export const FIRE_CONTROL=Object.freeze({x:3.75,z:-9.9,reach:2.0});
export const BARRIER_MOUNT=Object.freeze({x:-2.8,z:9.0});
export const RADAR_MOUNT=Object.freeze({id:"radar",x:2.8,z:10.4});
export const OPTICAL_MOUNT=Object.freeze({id:"optical",x:0,z:-5.3});
export const SENSOR_MOUNTS=Object.freeze([RADAR_MOUNT,OPTICAL_MOUNT]);
export const ROOF_CIWS=Object.freeze({x:0,z:-2});
export const ROOF_TURRET_MOUNTS=Object.freeze([
 {id:"port",weapon:"pulse",x:-2.7,z:-3},{id:"starboard",weapon:"pulse",x:2.7,z:-3},
 {id:"launcher",weapon:"missile",x:0,z:5},
 {id:"port-aft",weapon:"pulse",x:-2.7,z:4.4},{id:"starboard-aft",weapon:"pulse",x:2.7,z:4.4},
 {id:"machinegun",weapon:"machinegun",x:-5.4,z:.8},
 {id:"machinegun-starboard",weapon:"machinegun",x:5.4,z:.8},
 {id:"machinegun-port-aft",weapon:"machinegun",x:-5.4,z:7.8},
 {id:"machinegun-starboard-aft",weapon:"machinegun",x:5.4,z:7.8}
].map(Object.freeze));
export const MACHINEGUN_IDS=Object.freeze(ROOF_TURRET_MOUNTS.filter(m=>m.weapon==="machinegun").map(m=>m.id));
export const isMachineGun=id=>MACHINEGUN_IDS.includes(id);
const DEFAULT_MOUNTS=ROOF_TURRET_MOUNTS;
export function roofEquipmentNear(i,mounts=i?.roofMounts||DEFAULT_MOUNTS){
 if(!i||i.deck!=="roof"||i.seated||!i.suitOn)return null;
 return [...mounts,{...BARRIER_MOUNT,id:"barrier"},...SENSOR_MOUNTS].filter(m=>Math.hypot(i.x-m.x,i.z-m.z)<=2.15)
  .sort((a,b)=>Math.hypot(i.x-a.x,i.z-a.z)-Math.hypot(i.x-b.x,i.z-b.z))[0]?.id||null;
}
export function roofFixtureBlocked(i,x,z){
 const mounts=i?.roofMounts||DEFAULT_MOUNTS;
 return SECURITY_HANGAR_PADS.some(p=>Math.abs(x-p.x)<1.65&&Math.abs(z-p.z)<1.85)||[...mounts,{...BARRIER_MOUNT,id:"barrier"},...SENSOR_MOUNTS,{...ROOF_CIWS,id:"ciws"}].some(m=>Math.hypot(x-m.x,z-m.z)<((m.id==="ciws"||isMachineGun(m.id)) ? .85 : 1.18));
}
export function accessHeight(deck,z){
 if(deck==="roof")return ROOF_DECK_Y;
 if(deck==="roof-ramp")return UPPER_DECK_Y+(ROOF_DECK_Y-UPPER_DECK_Y)*clamp((z-ROOF_RAMP.start)/(ROOF_RAMP.end-ROOF_RAMP.start),0,1);
 return null;
}
export function accessDeck(deck,x,z,nx,nz){
 const r=ROOF_RAMP,inside=Math.abs(nx-r.x)<=r.halfWidth-.27;
 if(deck==="roof-ramp"){
  if(!inside)return null;
  if(nz<=r.start)return "upper";
  if(nz>=r.end)return "roof";
  return deck;
 }
 if(deck==="roof"){
  if(inside&&z>=r.end&&nz<r.end)return "roof-ramp";
  if(nz>r.start&&nz<r.end&&Math.abs(nx-r.x)<r.halfWidth+.27)return null;
  return deck;
 }
 if(deck==="upper"){
  if(inside&&z<=r.start&&nz>r.start)return "roof-ramp";
  if(nz>r.start)return null;
 }
 return deck;
}
export function stationNear(i){
 if(!i||i.seated||i.buggyMounted)return null;
 const roof=roofEquipmentNear(i);
 if(roof)return ["barrier","radar","optical"].includes(roof)?roof:"turret";
 if(i.deck==="upper"&&Math.hypot(i.x-FIRE_CONTROL.x,i.z-FIRE_CONTROL.z)<=FIRE_CONTROL.reach)return "fire-control";
 if(i.deck==="lower"&&Math.hypot(i.x+3.45,i.z+6.05)<2.35)return "workshop";
 return null;
}
export function roofAirlockNear(i){
 return !!i&&!i.seated&&!i.buggyMounted&&(i.deck==="upper"&&i.z>=ROOF_INNER_Z-2&&i.z<=ROOF_OUTER_Z+.1||
  i.deck==="roof-ramp"||i.deck==="roof"&&i.z>=ROOF_RAMP.end-1.1&&Math.abs(i.x)<3.2);
}
export class ShipAirlock{
 constructor(saved={},outer=false){
  this.inner=!outer&&saved?.inner!==false;
  this.pressure=outer?0:clamp(finite(saved?.pressure,1),0,1);
  this.cycle=null;
  if(this.pressure<.99)this.inner=false;
 }
 snapshot(){return {inner:this.inner,pressure:this.pressure};}
 get sealed(){return this.inner===false;}
 toggleInner({outer,ground,occupied=false}){
  if(occupied)return no("内ハッチの可動範囲に人または車両がいます");
  if(this.cycle!==null||outer||(!ground&&this.pressure<.99))return no("外ハッチを閉じ、与圧を完了してください");
  this.inner=!this.inner;return ok("内ハッチ "+(this.inner?"開":"閉"));
 }
 startCycle(target,{outer,ground,suit}){
  if(this.inner||outer||this.cycle!==null)return no("両ハッチを閉じてください");
  if(target===0&&!ground&&!suit)return no("宇宙服の装着を確認してください");
  this.cycle=target;return ok(target===0?"減圧開始":"再与圧開始");
 }
 tick(dt){if(this.cycle===null||!(dt>0))return;
  const target=this.cycle,direction=Math.sign(target-this.pressure);
  this.pressure=clamp(this.pressure+direction*Math.min(dt,.12)/2,0,1);
  if(Math.abs(this.pressure-target)<.001){this.pressure=target;this.cycle=null;}
 }
}
const ids=ROOF_TURRET_MOUNTS.map(m=>m.id);
export const MODULES=Object.freeze({port:"左舷前部砲塔",starboard:"右舷前部砲塔",launcher:"発射機",machinegun:"左舷前部機銃","machinegun-starboard":"右舷前部機銃","machinegun-port-aft":"左舷後部機銃","machinegun-starboard-aft":"右舷後部機銃","port-aft":"左舷後部砲塔","starboard-aft":"右舷後部砲塔",barrier:"バリア発生器",radar:"レーダー",optical:"光学照準器"});
export const SHOT_RECOVERY=.5,SHOT_FLASH=.12;
// Game-balance settings for the additional fictional rapid-fire deck mount.
export const MACHINEGUN_RECOVERY=.16,MACHINEGUN_AMMO=300,MACHINEGUN_DAMAGE=6;
const recoveryFor=id=>isMachineGun(id)?MACHINEGUN_RECOVERY:SHOT_RECOVERY;
const visualNow=()=>globalThis.performance?.now?.()??Date.now();
export function turretShotVisual(t,now=visualNow()){
 const rapid=t?.weapon==="machinegun",recovery=rapid?MACHINEGUN_RECOVERY:SHOT_RECOVERY;
 // Effects belong to a live shot, not the saved ship or the world/SOL clock.
 // Expire even if simulation updates stop or a render keeps an old copy.
 const elapsed=Number.isFinite(t?.shotAt)&&now>=t.shotAt?(now-t.shotAt)/1000:Infinity;
 const remaining=clamp(Math.min(finite(t?.recoil,0),recovery-elapsed),0,recovery),age=recovery-remaining;
 // Fast kick back, then damped return to the initial position.
 const x=age<.055?age/.055:Math.pow(Math.max(0,remaining/(recovery-.055)),1.6);
 return {recoil:remaining>0?(rapid?.09:.32)*x:0,flash:clamp(Math.min(finite(t?.flash,0),SHOT_FLASH-elapsed)/SHOT_FLASH,0,1),smoke:remaining>0?remaining/recovery:0,age};
}

export class ShipDeckOperations{
 constructor(saved={}){
  this.autoLanding=saved?.autoLanding!==false;
  this.barrierOn=saved?.barrierOn!==false;this.selected=ids.includes(saved?.selected)?saved.selected:"port";
  this.modules=Object.fromEntries(Object.keys(MODULES).map(id=>{
   const a=saved?.modules?.[id];return [id,{integrity:clamp(finite(a?.integrity,100),0,100),
    installed:a?.installed!==false,removed:a?.removed?clamp(finite(a.removed.integrity,0),0,100):null,
    spare:clamp(Math.floor(finite(a?.spare,1)),0,99)}];
  }));
  this.turrets=Object.fromEntries(ids.map(id=>{const a=saved?.turrets?.[id];return [id,{mode:a?.mode==="manual"?"manual":"auto",
   autoCycle:a?.autoCycle!==false,burst:isMachineGun(id)&&Boolean(a?.burst),yaw:finite(a?.yaw,0),pitch:clamp(finite(a?.pitch,0),-Math.PI/2,Math.PI/2),
   ammo:clamp(Math.floor(finite(a?.ammo,isMachineGun(id)?MACHINEGUN_AMMO:60)),0,999),
   chamber:["empty","loaded","spent"].includes(a?.chamber)?a.chamber:"empty",
   cooldown:0,flash:0,recoil:0,shotAt:null,reloadRequested:false}];}));
  this.groundCooldown=0;this.attackCooldown=0;this.groundCursor=0;this.autoGunCooldown=0;this.autoGunCursor=0;
 }
 snapshot(){return {autoLanding:this.autoLanding,barrierOn:this.barrierOn,selected:this.selected,
  modules:Object.fromEntries(Object.entries(this.modules).map(([id,p])=>[id,{...p,removed:p.removed===null?null:{integrity:p.removed}}])),
  turrets:Object.fromEntries(Object.entries(this.turrets).map(([id,p])=>[id,{mode:p.mode,autoCycle:p.autoCycle,...(isMachineGun(id)?{burst:p.burst}:{}),yaw:p.yaw,pitch:p.pitch,ammo:p.ammo,chamber:p.chamber}]))};}
 ready(id){const p=this.modules[id];return !!p?.installed&&p.integrity>0;}
 effectiveShield(){return this.barrierOn&&this.ready("barrier");}
 damage(id,amount){const p=this.modules[id];if(p?.installed&&amount>0)p.integrity=Math.max(0,p.integrity-amount);}
 tick(dt,mechanismDt=dt){const step=clamp(finite(dt,0),0,.12);this.groundCooldown=Math.max(0,this.groundCooldown-step);this.autoGunCooldown=Math.max(0,this.autoGunCooldown-step);this.attackCooldown=Math.max(0,this.attackCooldown-step);
  this.tickMechanisms(mechanismDt);}
 tickMechanisms(dt){
  const step=clamp(finite(dt,0),0,.12);if(!step)return;
  for(const [id,t] of Object.entries(this.turrets)){
   t.cooldown=Math.max(0,t.cooldown-step);if(t.cooldown<1e-8)t.cooldown=0;
   t.flash=Math.max(0,t.flash-step);t.recoil=Math.max(0,t.recoil-step);
   if(t.flash<1e-8)t.flash=0;if(t.recoil<1e-8){t.recoil=0;t.shotAt=null;}
   this.completeReload(id);
  }
 }
 // The physical breech also recovers if the game clock or render step stalled.
 settleMechanism(id,now=visualNow()){
  const t=this.turrets[id];if(!t)return;
  if(Number.isFinite(t.shotAt)&&now-t.shotAt>=recoveryFor(id)*1000){
   t.cooldown=0;t.recoil=0;t.flash=0;t.shotAt=null;
  }
  this.completeReload(id);
 }
 completeReload(id){
  const t=this.turrets[id];
  if(t.mode==="manual"&&(t.autoCycle||t.reloadRequested)&&t.chamber==="spent"&&t.cooldown===0&&this.ready(id)){
   t.reloadRequested=false;t.chamber="empty";if(t.ammo>0){t.ammo--;t.chamber="loaded";}
  }
 }
 markShot(id,now=visualNow()){const t=this.turrets[id];if(!t)return;t.cooldown=recoveryFor(id);t.recoil=recoveryFor(id);t.flash=SHOT_FLASH;t.shotAt=now;t.reloadRequested=false;}

 service(id,action,station,combat){
  const p=this.modules[id];if(!p)return no("部品が見つかりません");
  if(action==="repair"){
   if(station!=="workshop"||p.removed===null)return no("取り外した部品を整備室へ運んでください");
   if(p.removed>=100)return no("修理済みです");
   if(!(combat.supplies.kits>0))return no("修理キットがありません");
   combat.supplies.kits--;p.removed=Math.min(100,p.removed+35);return ok(MODULES[id]+" 修理 "+p.removed+"%");
  }
  if(station!==(this.turrets[id]?"turret":id))return no("対象の操作室へ移動してください");
  if(this.turrets[id]&&this.turrets[id].mode!=="manual")return no("手動に切り替えてから整備してください");
  if(id==="barrier"&&this.barrierOn)return no("バリアを停止してください");
  if(action==="remove"){
   if(!p.installed||p.removed!==null)return no("既に取り外し済み、または整備待ち部品があります");
   p.removed=p.integrity;p.installed=false;return ok(MODULES[id]+" を取り外し、整備室へ搬送しました");
  }
  if(action==="install"&&p.installed&&p.removed!==null&&p.removed>0){const previous=p.integrity;p.integrity=p.removed;p.removed=previous;return ok("整備済み部品と交換しました");}
  if(p.installed)return no("先に装着部品を取り外してください");
  if(action==="install"){
   if(p.removed===null||p.removed<=0)return no("修理済み部品が必要です");
   p.integrity=p.removed;p.removed=null;p.installed=true;return ok("修理部品を取り付けました");
  }
  if(action==="replace"&&p.spare>0){p.spare--;p.integrity=100;p.installed=true;return ok("予備部品へ交換しました");}
  return no("装着できる部品がありません");
 }
 manual(id,action,value){
  const t=this.turrets[id];if(!t)return no("砲塔がありません");
  this.settleMechanism(id);
  if(action==="mode"){t.mode=value==="auto"?"auto":"manual";if(t.mode==="auto")t.reloadRequested=false;return ok("砲塔 "+t.mode);}
  if(t.mode!=="manual")return no("手動へ切り替えてください");
  if(!this.ready(id))return no("砲塔を整備してください");
  if(action==="burst"&&isMachineGun(id)){t.burst=Boolean(value);return ok(t.burst?"短連射":"連射");}
  if(action==="auto-cycle"){t.autoCycle=Boolean(value);return ok(t.autoCycle?"自動排莢・再装填 ON":"自動排莢・再装填 OFF");}
  if(action==="yaw"||action==="pitch"){if(!Number.isFinite(value))return no("角度が無効です");t[action]=action==="yaw"?Math.atan2(Math.sin(value),Math.cos(value)):clamp(value,-Math.PI/2,Math.PI/2);return ok("照準を変更");}
  if(action==="load"){
   if(t.chamber==="loaded")return ok(t.cooldown>0?"装填済み：復座待ち":"装填済み：発射可能");
   if(t.ammo<=0)return no("残弾がありません");
   if(t.chamber==="spent"){
    t.reloadRequested=true;this.completeReload(id);
    return ok(t.chamber==="loaded"?"排莢・次弾装填完了":"復座後に次弾を装填します");
   }
   t.ammo--;t.chamber="loaded";return ok("装填完了");
  }
  if(action==="eject"){t.reloadRequested=false;if(t.chamber==="empty")return no("薬室は空です");if(t.chamber==="loaded")t.ammo++;t.chamber="empty";return ok("排莢完了");}
  if(action==="fire"){if(t.chamber!=="loaded"||t.cooldown>0)return no("装填・復座を確認してください");t.chamber="spent";this.markShot(id);return ok("発射");}
  return no("無効な操作");
 }
 // Automatic and manual controls consume the same persistent game rounds.
 automaticMachineGun(mount){
  const id=mount?.id,t=this.turrets[id];
  if(!isMachineGun(id)||!t)return false;
  this.settleMechanism(id);
  if(!mount.enabled||!this.ready(id)||t.mode!=="auto"||t.cooldown>0||(!t.ammo&&t.chamber!=="loaded"))return false;
  if(t.chamber!=="loaded")t.ammo--;t.chamber="empty";this.markShot(id);return true;
 }
 autoMachineGunShots(mounts,enemies,aim,allowed=null){
  if(!this.autoLanding||!this.ready("radar")||!this.ready("optical"))return [];
  const target=enemies.find(e=>e.hp>0&&!["unknown","neutral","friendly"].includes(e.faction)&&e.local&&Math.hypot(e.local[0],e.local[2])>=9&&Math.hypot(e.local[0],e.local[2])<=180);
  if(!target)return [];
  const shots=[],guns=mounts.filter(m=>m.weapon==="machinegun");
  // Game balance: alternate the ready automatic mounts on a shared cadence.
  for(let k=0;k<guns.length;k++){
   const index=(this.autoGunCursor+k)%guns.length,m=guns[index];
   const t=this.turrets[m.id];
   if(allowed&&!allowed.has(m.id)||!m.enabled||!this.ready(m.id)||t.mode!=="auto"||(!t.ammo&&t.chamber!=="loaded"))continue;
   aim(m,target.local,.12);Object.assign(t,{yaw:m.yaw,pitch:m.pitch});
   if(m.aligned&&this.autoGunCooldown<=0&&this.automaticMachineGun(m)){shots.push({target,damage:4,mount:m});this.autoGunCooldown=.36;this.autoGunCursor=(index+1)%guns.length;break;}
  }
  return shots;
 }
 // Legacy single-mount callers still use the original saved gun ID.
 autoMachineGunShot(mounts,enemies,aim){
  return this.autoMachineGunShots(mounts.filter(m=>m.id==="machinegun"),enemies,aim)[0]||null;
 }
 // Auto defense uses only the active in-game conquest wave, never unrelated NPCs.
 autoShot(mounts,enemies,aim){
  if(!this.autoLanding||!this.ready("radar")||!this.ready("optical"))return null;
  const target=enemies.find(e=>e.hp>0&&!["unknown","neutral","friendly"].includes(e.faction)&&e.local&&Math.hypot(e.local[0],e.local[2])>=9&&Math.hypot(e.local[0],e.local[2])<=180);
  if(!target)return null;
  const available=mounts.filter(m=>{const t=this.turrets[m.id];return m.weapon!=="machinegun"&&m.enabled&&t?.mode==="auto"&&this.ready(m.id)&&(t.ammo>0||t.chamber==="loaded");});
  // Track every automatic mount, even between shots. Keep the existing shared
  // cadence, alternating available mounts rather than draining the first one.
  for(const m of available){aim(m,target.local,.12);Object.assign(this.turrets[m.id],{yaw:m.yaw,pitch:m.pitch});}
  if(this.groundCooldown>0)return null;
  for(let k=0;k<mounts.length;k++){
   const index=(this.groundCursor+k)%mounts.length,m=mounts[index],t=this.turrets[m.id];
   if(!available.includes(m)||!m.aligned||t.cooldown>0)continue;
   if(t.chamber!=="loaded")t.ammo--;t.chamber="empty";this.markShot(m.id);
   this.groundCursor=(index+1)%mounts.length;this.groundCooldown=1.05;return {target,damage:18,mount:m};
  }
  return null;
 }
}
