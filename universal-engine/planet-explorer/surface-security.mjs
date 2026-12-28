// Fictional game encounter and portable equipment. All combat values are
// abstract HP/charge/cooldown balance, not real weapon performance.
import {GEAR_OWNERS,gearAppearance,normalizeGearAppearances,validAppearance,appearanceLabel} from './gear-appearance.mjs?v=20261225-custom';
const IDS=['security','security-2','security-3','security-4'];
export const PORTABLE_GEAR=Object.freeze({
 smg:{name:'小型機関銃',charges:12,stock:120,effect:8,targets:['infantry']},
 aa:{name:'対空ミサイル',charges:3,stock:18,effect:28,targets:['aircraft','drone','ship']},
 at:{name:'対戦車ミサイル',charges:3,stock:18,effect:28,targets:['armor','light']},
 sniper:{name:'スナイパーライフル',charges:6,stock:48,effect:16,targets:['infantry']},
 drone:{name:'ドローン',charges:8,stock:32,effect:10,targets:['infantry','drone','light']}
});
const TYPES={mech:{name:'敵性大型ロボ',hp:160},infantry:{name:'敵性歩兵',hp:36},drone:{name:'偵察ドローン',hp:28},light:{name:'軽装甲車',hp:48},armor:{name:'重装甲車',hp:76},aircraft:{name:'敵性航空機',hp:64},ship:{name:'敵性小型艦',hp:90}};
// Provisional game-only encounter presets; no economy reward is attached.
export const PROVISIONAL_WAVES=Object.freeze([
 Object.freeze(['infantry','infantry','infantry']),
 Object.freeze(['infantry','light','armor','drone']),
 Object.freeze(['infantry','drone','light','armor','aircraft','ship'])
]);
export const MECH_WAVES=Object.freeze([Object.freeze(['mech']),Object.freeze(['mech','mech']),Object.freeze(['mech','mech','mech'])]);
export const WAVE_BREAK_SECONDS=8;
const valid=(n,min,max,fallback)=>Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
const whole=(n,max,fallback=0)=>Math.floor(valid(n,0,max,fallback));
export class SecurityArmory{
 constructor(saved={}){
  this.portable=!!saved?.portable;
  this.appearances=normalizeGearAppearances(saved?.appearances);
  this.stock=Object.fromEntries(Object.entries(PORTABLE_GEAR).map(([k,g])=>[k,whole(saved?.stock?.[k],g.stock,g.stock)]));
  const player=saved?.player,gear=Object.hasOwn(PORTABLE_GEAR,player?.equipped)?player.equipped:null,capacity=gear?PORTABLE_GEAR[gear].charges:0;
  this.player={equipped:gear,ammo:whole(player?.ammo,capacity),reserve:whole(player?.reserve,capacity*2),ready:false,cooldown:valid(player?.cooldown,0,2.5,0),flash:0};
  this.members=Object.fromEntries(IDS.map((id,i)=>{
   const s=saved?.members?.[id],preferred=Object.hasOwn(PORTABLE_GEAR,s?.preferred)?s.preferred:['smg','aa','at','sniper'][i];
   const equipped=Object.hasOwn(PORTABLE_GEAR,s?.equipped)?s.equipped:null;
   return [id,{preferred,equipped,ammo:equipped?whole(s?.ammo,PORTABLE_GEAR[equipped].charges):0,cooldown:0,flash:0}];
  }));
 }
 snapshot(){return {portable:this.portable,appearances:normalizeGearAppearances(this.appearances),stock:{...this.stock},player:{equipped:this.player.equipped,ammo:this.player.ammo,reserve:this.player.reserve,cooldown:this.player.cooldown},members:Object.fromEntries(IDS.map(id=>{const {preferred,equipped,ammo}=this.members[id];return [id,{preferred,equipped,ammo}];}))};}
 appearance(owner,key){return gearAppearance(key,this.appearances[owner]?.[key]);}
 customize(owner,key,value,{atRack=false}={}){
  if(!atRack)return {ok:false,message:'武器庫の近くで操作してください'};
  if(!GEAR_OWNERS.includes(owner)||!validAppearance(key,value))return {ok:false,message:'外装の選択を確認してください'};
  if(owner!=='player'&&this.members[owner]?.equipped)return {ok:false,message:'保安員が装備を返却してから変更してください'};
  this.appearances[owner][key]=gearAppearance(key,value);
  return {ok:true,message:appearanceLabel(key,value)+' の外装を保存しました'};
 }
 select(id,key){const m=this.members[id];if(!m||m.equipped||!Object.hasOwn(PORTABLE_GEAR,key))return false;m.preferred=key;return true;}
 // Only the caller's verified in-armory crew may checkout/return. Stock holds
 // actual unused charges; switching or returning cannot duplicate them.
 checkout(id){const m=this.members[id];if(!m||m.equipped)return false;const key=m.preferred,amount=Math.min(this.stock[key],PORTABLE_GEAR[key].charges);if(!amount)return false;this.stock[key]-=amount;Object.assign(m,{equipped:key,ammo:amount});return true;}
 putBack(id){const m=this.members[id];if(!m?.equipped)return false;this.stock[m.equipped]=Math.min(PORTABLE_GEAR[m.equipped].stock,this.stock[m.equipped]+m.ammo);Object.assign(m,{equipped:null,ammo:0,cooldown:0,flash:0});return true;}
 // The player owns one carried game item independently of the NPC loadouts.
 // All five use the same finite store; reserve charges are transferred, not copied.
 playerEquip(key,{atRack=false}={}){
  const g=PORTABLE_GEAR[key],p=this.player;
  if(!atRack)return {ok:false,message:'武器庫の近くで操作してください'};
  if(!Object.hasOwn(PORTABLE_GEAR,key))return {ok:false,message:'装備を選択してください'};
  if(p.equipped===key)return this.playerResupply({atRack});
  if(this.stock[key]<=0)return {ok:false,message:'武器庫の予備がありません'};
  this.playerReturn({atRack});
  Object.assign(p,{equipped:key,ammo:0,reserve:0,ready:false,cooldown:0,flash:0});
  return this.playerResupply({atRack});
 }
 playerResupply({atRack=false}={}){
  const p=this.player,g=PORTABLE_GEAR[p.equipped];
  if(!atRack||!g)return {ok:false,message:'武器庫で装備を選んでください'};
  const loaded=Math.min(g.charges-p.ammo,p.reserve+this.stock[p.equipped]);
  const moved=Math.min(p.reserve,loaded);p.reserve-=moved;p.ammo+=loaded;this.stock[p.equipped]-=loaded-moved;
  const extra=Math.min(g.charges*2-p.reserve,this.stock[p.equipped]);p.reserve+=extra;this.stock[p.equipped]-=extra;
  p.ready=false;return {ok:true,message:g.name+' を携行中（残 '+p.ammo+'／予備 '+p.reserve+'）'};
 }
 playerReturn({atRack=false}={}){
  const p=this.player,g=PORTABLE_GEAR[p.equipped];
  if(!atRack||!g)return {ok:false,message:'返却する携行装備がありません'};
  this.stock[p.equipped]=Math.min(g.stock,this.stock[p.equipped]+p.ammo+p.reserve);
  Object.assign(p,{equipped:null,ammo:0,reserve:0,ready:false,cooldown:0,flash:0});return {ok:true,message:'装備と残弾を武器庫へ返却しました'};
 }
 playerReady(ready,{combat=false}={}){
  if(!ready){this.player.ready=false;this.player.flash=0;return true;}
  if(!combat||!this.player.equipped)return false;
  this.player.ready=true;return true;
 }
 playerReload({combat=false}={}){
  const p=this.player,g=PORTABLE_GEAR[p.equipped];
  if(!combat||!p.ready||!g||p.cooldown>0||p.ammo===g.charges||!p.reserve)return {ok:false,message:'今は補充できません'};
  const count=Math.min(g.charges-p.ammo,p.reserve);p.ammo+=count;p.reserve-=count;p.cooldown=1;return {ok:true,message:'携行予備弾から補充しました'};
 }
 playerTick(dt,{combat=false}={}){
  const p=this.player,step=valid(dt,0,.12,0);if(!combat){p.ready=false;p.flash=0;}
  p.cooldown=Math.max(0,p.cooldown-step);p.flash=Math.max(0,p.flash-step);
 }
 // A deliberate game-only shot with no selected contact consumes the same
 // virtual charge and shows the existing flash, but cannot damage any object.
 playerFireEmpty({combat=false}={}){
  const p=this.player,g=PORTABLE_GEAR[p.equipped];
  if(!combat||!p.ready||!g)return {ok:false,message:'甲板または地表で構えてください'};
  if(p.cooldown>0)return {ok:false,message:'装備の準備中'};
  if(!p.ammo)return {ok:false,message:'残弾がありません'};
  p.ammo--;p.cooldown=2.5;p.flash=.22;return {ok:true,message:g.name+'：発射（接触なし）'};
 }
 playerFire(target,{combat=false,damage=()=>false}={}){
  const p=this.player,g=PORTABLE_GEAR[p.equipped];
  if(!combat||!p.ready||!g)return {ok:false,message:'甲板または地表で構えてください'};
  if(p.cooldown>0)return {ok:false,message:'装備の準備中'};
  if(!p.ammo)return {ok:false,message:'残弾がありません'};
  if(!target||!Number.isFinite(target.hp)||target.hp<=0||target.faction!=='hostile'||!g.targets.includes(target.kind))return {ok:false,message:'対応する敵対目標を選択してください'};
  if(!damage(target,g.effect))return {ok:false,message:'目標を確認できません'};
  p.ammo--;p.cooldown=2.5;p.flash=.22;return {ok:true,message:g.name+'：'+target.name+' に命中'};
 }
 advance(dt,crew,targets,{enabled=false,damage=()=>false}={}){
  const step=valid(dt,0,.12,0);if(!step)return;
  for(const m of Object.values(this.members)){m.cooldown=Math.max(0,m.cooldown-step);m.flash=Math.max(0,m.flash-step);}
  if(!enabled||!this.portable)return;
  for(const actor of crew){const m=this.members[actor.id],g=PORTABLE_GEAR[m?.equipped];if(!g||!actor.ready||!m.ammo||m.cooldown)continue;
   const target=targets.find(t=>t.hp>0&&t.faction==='hostile'&&g.targets.includes(t.kind));
   if(!target)continue;
   if(damage(target,g.effect)){m.ammo--;m.cooldown=2.5;m.flash=.22;actor.onAction?.(target);}
  }
 }
}
export class SurfaceEncounter{
 constructor(saved={}){
  this.auto=saved?.auto!==false;this.elapsed=valid(saved?.elapsed,0,60,0);this.started=!!saved?.started;this.sequence=whole(saved?.sequence,1e6);
  this.units=(Array.isArray(saved?.units)?saved.units:[]).slice(0,6).filter(u=>Object.hasOwn(TYPES,u?.kind)&&Number.isFinite(u.x)&&Number.isFinite(u.z)).map((u,i)=>this.make(u.kind,u.x,u.z,u.id??`patrol-${this.sequence}-${i}`,u));
  const wave=saved?.wave,phase=wave?.phase;
  this.wave=['active','intermission','complete','aborted'].includes(phase)&&Number.isInteger(wave?.index)&&wave.index>=0&&wave.index<PROVISIONAL_WAVES.length?{phase,...(wave.mode==='mech'?{mode:'mech'}:{}),index:wave.index,rest:phase==='intermission'?valid(wave.rest,0,WAVE_BREAK_SECONDS,0):0}:null;
  if(this.wave)this.started=true;
  this.hazardTime=0;
 }
 make(kind,x,z,id,old={}){const d=TYPES[kind];return {id:String(id),kind,name:d.name,x:valid(x,-900,900,0),z:valid(z,-900,900,0),hp:whole(old.hp,d.hp,d.hp),maxHp:d.hp,faction:old.faction==='hostile'?'hostile':'unknown',yaw:valid(old.yaw,-7,7,0),flash:0};}
 snapshot(){return {auto:this.auto,elapsed:this.elapsed,started:this.started,sequence:this.sequence,wave:this.wave?{...this.wave}:null,units:this.units.map(({flash,mechStagger,...u})=>({...u}))};}
 reset(){this.units=[];this.elapsed=0;this.started=false;this.wave=null;this.hazardTime=0;}
 get living(){return this.units.filter(u=>u.hp>0);}
 get wavePresets(){return this.wave?.mode==="mech"?MECH_WAVES:PROVISIONAL_WAVES;}
 get waveRunning(){return this.wave?.phase==='active'||this.wave?.phase==='intermission';}
 get waveInfo(){
  if(!this.wave)return null;
  const {phase,index,rest}=this.wave;
  return {phase,number:index+1,total:this.wavePresets.length,remaining:this.living.length,initial:this.wavePresets[index].length,
   cleared:phase==='complete'?this.wavePresets.length:phase==='intermission'?index+1:index,seconds:Math.ceil(rest)};
 }
 spawnKinds(kinds,practice=false){
  this.started=true;this.sequence++;
  this.units=kinds.map((kind,i)=>{const bearing=i*Math.PI*2/kinds.length+.38,radius=practice?(kind==="mech"?40:80):135;
   return this.make(kind,Math.sin(bearing)*radius,Math.cos(bearing)*radius,`patrol-${this.sequence}-${i}`,practice?{faction:'hostile'}:{});
  });
 }
 start(){if(this.living.length||this.waveRunning)return false;this.wave=null;this.spawnKinds(Object.keys(TYPES).filter(k=>k!=="mech"));return true;}
 startWaves(mode="standard"){
  if(this.living.length||this.waveRunning)return false;
  this.wave={phase:'active',...(mode==='mech'?{mode:'mech'}:{}),index:0,rest:0};this.spawnKinds(this.wavePresets[0],true);return true;
 }
 stopWaves(){
  if(!this.waveRunning)return false;
  this.wave={...this.wave,phase:'aborted',rest:0};this.units=[];return true;
 }
 advanceWave(step){
  if(this.wave?.phase==='active'&&!this.living.length){
   if(this.wave.index+1===this.wavePresets.length){this.wave.phase='complete';return {kind:'wave-complete',message:'仮WAVE：全ウェーブクリア！'};}
   this.wave.phase='intermission';this.wave.rest=WAVE_BREAK_SECONDS;
   return {kind:'wave-clear',message:`WAVE ${this.wave.index+1} クリア・次のWAVEを待機`};
  }
  if(this.wave?.phase==='intermission'){
   this.wave.rest=Math.max(0,this.wave.rest-step);
   if(this.wave.rest<=1e-8){this.wave={...this.wave,phase:'active',index:this.wave.index+1,rest:0};this.spawnKinds(this.wavePresets[this.wave.index],true);
    return {kind:'wave-start',message:`WAVE ${this.wave.index+1}/${this.wavePresets.length} 開始`};}
  }
  return null;
 }
 advance(dt,{enabled=true,autoAllowed=true,passable=()=>true,mechTarget=null,onMechAttack=()=>{}}={}){
  const step=valid(dt,0,.12,0);if(!enabled||!step)return null;
  const event=this.advanceWave(step);
  if(this.auto&&autoAllowed&&!this.started){this.elapsed=Math.min(60,this.elapsed+step);if(this.elapsed>=60)this.start();}
  for(const u of this.living){
   u.flash=Math.max(0,u.flash-step);
   if(u.mechStagger>0){u.mechStagger=Math.max(0,u.mechStagger-step);continue;}
   if(u.kind==="mech"){
    const target=mechTarget??{x:0,z:0,lift:0,hp:0},dx=target.x-u.x,dz=target.z-u.z,d=Math.hypot(dx,dz);
    u.yaw=Math.atan2(dx,-dz);u.actionTime=Math.max(0,(u.actionTime??0)-step);u.cooldown=Math.max(0,(u.cooldown??.6)-step);u.faction="hostile";
    const n=Math.max(0,Math.min(d-12,step*3.6)),x=u.x+dx/Math.max(.001,d)*n,z=u.z+dz/Math.max(.001,d)*n;
    let moving=false;if(n&&passable(x,z,u)){u.x=x;u.z=z;moving=true;u.gaitPhase=((u.gaitPhase??0)+n/2.1*Math.PI*2)%(Math.PI*2);}
    u.gaitBlend=Math.max(0,Math.min(1,(u.gaitBlend??0)+(moving?1:-1)*step*5));u.gaitForward=1;
    if(mechTarget?.hp>0&&Math.hypot(d,mechTarget.lift??0)<30&&u.cooldown===0){u.cooldown=2.4;u.actionTime=.24;onMechAttack(u,mechTarget);}
    continue;
   }
   const d=Math.hypot(u.x,u.z);if(d<=72)u.faction='hostile';
   if(d<=32)continue;
   const n=Math.min(d-32,step*2.6),x=u.x*(1-n/d),z=u.z*(1-n/d);
   u.yaw=Math.atan2(-u.x,-u.z);
   if(passable(x,z,u)){u.x=x;u.z=z;}else if(u.faction==='unknown')u.faction='hostile';
  }
  return event;
 }
 damage(unit,effect){const u=this.units.find(t=>t===unit||t.id===unit?.id);if(!u||u.hp<=0||u.faction!=='hostile'||!Number.isFinite(effect)||effect<=0)return false;u.hp=Math.max(0,u.hp-effect);u.flash=.22;return true;}
 get status(){if(this.wave){const w=this.waveInfo;return w.phase==='complete'?'仮WAVE 全クリア':w.phase==='aborted'?'仮WAVE 中止':w.phase==='intermission'?`WAVE ${w.number}/${w.total} クリア・次まで ${w.seconds}秒`:`WAVE ${w.number}/${w.total}・残り ${w.remaining}/${w.initial}`;}return this.living.length?`${this.living.length}接触（敵対 ${this.living.filter(u=>u.faction==='hostile').length}）`:this.started?'警戒解除':this.auto?'自動接近待機':'接近イベント停止';}
}
export const encounterAltitude=kind=>kind==='aircraft'?18:kind==='ship'?24:kind==='drone'?5:0;
