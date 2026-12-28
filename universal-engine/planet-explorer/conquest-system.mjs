// Planetary conquest: each settlement has a distinct geographic anchor.
// One standard SOL is one day on the existing shared game calendar (24h).
export const HOLD_SOL=10, CAPTURE_RADIUS=45, TAX_RADIUS=250, WAVE_AT=[0,2,4,6,8];
export const BASE_PAY=10000;
export const BUILTIN_FACTIONS=Object.freeze([{id:"federation",name:"連邦",mark:"◆"},{id:"union",name:"外縁同盟",mark:"●"},{id:"coalition",name:"星間連合",mark:"▲"}]);
const n=(x,defaultValue=0)=>Number.isFinite(x)?x:defaultValue,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),copy=x=>JSON.parse(JSON.stringify(x));
const yes=message=>({ok:true,message}),no=message=>({ok:false,message});
const hash=s=>[...s].reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,0);
export const contribution=m=>clamp(100+n(m?.priorKills)+n(m?.kills)+(n(m?.priorConquests)+n(m?.conquests))*10,100,200);
export const solPay=m=>Math.round(BASE_PAY*contribution(m)/100);
export function pointKey(body,site){return body+":"+site;}
export class ConquestSystem{
 constructor(saved,legacyOwners={}){
  this.data={version:2,points:{},customFactions:[],policies:{},treasuries:{},carry:{},active:null,completed:[],serial:0,npcAt:{},...copy(saved||{})};
  this.legacyOwners=legacyOwners;
 }
 get factions(){return [...BUILTIN_FACTIONS,...this.data.customFactions];}
 faction(id){return this.factions.find(f=>f.id===id);}
 defaultOwner(body,site){return this.legacyOwners[body]||BUILTIN_FACTIONS[hash(body+":"+site)%BUILTIN_FACTIONS.length].id;}
 owner(body,site){return this.data.points[pointKey(body,site)]?.owner||this.defaultOwner(body,site);}
 policy(id){return this.data.policies[id]||{mining:10,trade:10};}
 treasury(id){return this.data.treasuries[id]??={UC:0,coin:0,resources:{},npcTransactions:0,npcMined:0};}
 create(name,mark,day){
  name=String(name||"").trim();mark=String(mark||"").trim();
  if(!name||name.length>24||!mark||[...mark].length>3||/[\x00-\x1f<>]/.test(name+mark))return no("勢力名1〜24文字、マーク1〜3文字を入力してください");
  if(this.factions.some(f=>f.name===name||f.mark===mark))return no("既存勢力と名前またはマークが重複しています");
  const id="player-faction-"+(++this.data.serial),f={id,name,mark,founder:true,created:day};
  this.data.customFactions.push(f);this.data.policies[id]={mining:10,trade:10};return {...yes(name+"を創設しました"),id};
 }
 setTax(id,mining,trade){
  if(!this.faction(id)?.founder)return no("勢力創設者だけが税率を設定できます");
  if(![mining,trade].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=50))return no("税率は0〜50%の整数で設定してください");
  this.data.policies[id]={mining,trade};return yes("採掘税 "+mining+"%／取引税 "+trade+"% に設定");
 }
 /** Tax quote is side-effect free. The next fractional remainder is committed
  * only after the underlying trade succeeds. Apply the same policy to NPCs. */
 quote(body,site,kind,gross,unit,actor="player"){
  if(!body||!site||!Number.isSafeInteger(gross)||gross<0)return null;
  const owner=this.owner(body,site),rate=this.policy(owner)[kind];
  if(!Number.isSafeInteger(rate)||rate<0)return null;
  const key=[owner,kind,unit,actor].join("|"),raw=gross*rate+(this.data.carry[key]||0);
  return {owner,kind,unit,actor,key,gross,rate,tax:Math.floor(raw/100),remainder:raw%100};
 }
 commit(q){
  if(!q)return 0;
  const t=this.treasury(q.owner);this.data.carry[q.key]=q.remainder;
  if(q.kind==="mining"){t.resources[q.unit]=(t.resources[q.unit]||0)+q.tax;if(q.actor!=="player")t.npcMined+=q.gross;}
  else {t[q.unit]=(t[q.unit]||0)+q.tax;if(q.actor!=="player")t.npcTransactions++;}
  return q.tax;
 }
 taxMining(body,site,drops,actor="player"){
  const net={...drops},duty={};
  for(const [unit,gross] of Object.entries(net)){
   const q=this.quote(body,site,"mining",gross,unit,actor);if(!q)continue;
   const tax=this.commit(q);net[unit]-=tax;if(tax)duty[unit]=tax;
  }
  return {net,duty};
 }
 // Residents' offline economic activity: deterministic discrete transactions,
 // processed per point/SOL, with exactly the same tax and remainder code.
 advanceNPC(body,sites,day){
  if(!Number.isFinite(day))return;
  const sol=Math.floor(day);
  for(const site of sites){
   const key=pointKey(body,site);let last=this.data.npcAt[key];
   if(!Number.isFinite(last)){this.data.npcAt[key]=sol;continue;}
   const count=Math.max(0,sol-last);
   if(!count)continue;
   // Aggregate equivalent integer transactions without a day-by-day loop.
   const t=this.treasury(this.owner(body,site));
   const mine=(8+hash(key)%7)*count,trade=(55+hash(key+"trade")%46)*count;
   this.taxMining(body,site,{stone:mine},"npc-local-miners");
   this.commit(this.quote(body,site,"trade",trade,"coin","npc-local-merchants"));t.npcTransactions+=count-1;
   this.data.npcAt[key]=last+count;
  }
 }
 get active(){return this.data.active;}
 cancel(){const had=!!this.active;this.data.active=null;return had;}
 /** A hostile point is contested automatically on arrival as a member.
  * Wave timings cannot be skipped with a clock jump: time is capped at the
  * next wave boundary until defenders for the current wave are defeated. */
 advance({body,site,member,eligible,delta=0,day=0}){
  const a=this.active;
  if(!eligible||!body||!site||!member||this.owner(body,site)===member.id){
   return this.cancel()?{kind:"abandoned",message:"攻略圏を離脱したため継続滞在記録をリセットしました"}:null;
  }
  if(a&&(a.body!==body||a.site!==site||a.attacker!==member.id)){
   this.cancel();return {kind:"abandoned",message:"攻略圏を離脱したため継続滞在記録をリセットしました"};
  }
  if(!a){
   const id="assault-"+(++this.data.serial),next={id,body,site,attacker:member.id,defender:this.owner(body,site),held:0,wave:0,units:[],started:day};
   this.data.active=next;this.makeWave(next,0);return {kind:"started",message:"コンクエスト開始：旧勢力の奪還部隊が接近中"};
  }
  const living=a.units.some(u=>u.hp>0);
  const nextAt=WAVE_AT[a.wave+1]??HOLD_SOL;
  a.held=Math.min(nextAt,a.held+Math.max(0,n(delta)));
  if(living)return null;
  if(a.wave+1<WAVE_AT.length&&a.held+1e-8>=nextAt){
   this.makeWave(a,a.wave+1);return {kind:"wave",message:"奪還部隊 第"+(a.wave+1)+"波が接近中"};
  }
  if(a.wave===WAVE_AT.length-1&&a.held+1e-8>=HOLD_SOL){
   const key=pointKey(body,site),id="conquest-point:"+a.id;
   this.data.points[key]={owner:member.id,capturedAt:day,previous:a.defender};
   this.data.completed.push({id,body,site,attacker:member.id,defender:a.defender,day});
   member.conquests=(member.conquests||0)+1;this.data.active=null;
   return {kind:"captured",message:"コンクエスト達成！ 領域を確保し、貢献度が増加しました",id};
  }
  return null;
 }
 makeWave(a,index){
  a.wave=index;const count=index===0?2:3;
  a.units=Array.from({length:count},(_,i)=>{const mech=index>=3&&i===count-1,hp=mech?160:index>=3?80:65;return {id:a.id+"-w"+index+"-"+i,kind:mech?"mech":"infantry",hp,maxHp:hp};});
 }
 updateUnit(id,hp,member){
  const a=this.active,u=a?.units.find(x=>x.id===id);
  if(!a||!u||!member||a.attacker!==member.id||u.hp<=0||!Number.isFinite(hp))return false;
  u.hp=clamp(hp,0,u.maxHp);
  if(u.hp===0){member.kills=(member.kills||0)+1;return true;}
  return false;
 }
}
