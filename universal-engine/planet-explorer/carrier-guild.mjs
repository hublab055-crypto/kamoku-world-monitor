import {ShipFirstOfficer} from "./ship-first-officer.mjs?v=20261223-defense-watch";
import {ConquestSystem,BUILTIN_FACTIONS,contribution,solPay} from "./conquest-system.mjs?v=20261228-mech-flight";
// All records are local single-player state, shared across planet saves.
// Proofs are written by actual gameplay events, not a "complete quest" button.
export const PORT_FACTIONS=BUILTIN_FACTIONS;
export const QUESTS=Object.freeze({explore:{name:"探索",reward:45000},mine:{name:"採掘",reward:30000},delivery:{name:"配送",reward:18000},escort:{name:"護衛",reward:35000},bounty:{name:"討伐",reward:25000},conquest:{name:"コンクエスト",reward:0}});
const copy=x=>JSON.parse(JSON.stringify(x));
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export const QUEST_GUARDS=["pirate-alpha","pirate-beta","pirate-gamma"];
export class CarrierGuild{
 constructor(data={}){
  this.data={version:1,discoveries:{},defeats:{},missions:{},receipts:{},history:[],membership:null,sectors:{},conquests:{},sequence:0,...copy(data||{})};
  this.conquest=new ConquestSystem(this.data.conquestV2,this.data.sectors);this.data.conquestV2=this.conquest.data;this.data.version=2;
  this.firstOfficer=new ShipFirstOfficer(this.data.firstOfficer);
  for(const m of [...this.data.history,...(this.data.membership?[this.data.membership]:[])]){
   m.conquests=Number(m.conquests)||0;m.payId??="legacy-"+m.id+"-"+String(m.start);m.paidSol=Number(m.paidSol)||0;
  }
 }
 snapshot(){return copy({...this.data,firstOfficer:this.firstOfficer.snapshot()});}
 get factions(){return this.conquest.factions;}
 get current(){return this.conquest.faction(this.data.membership?.id);}
 get rate(){return contribution(this.data.membership);}
 get wage(){return solPay(this.data.membership);}
 payroll(day,credit){
  const pending=[...this.data.history,...(this.data.membership?[this.data.membership]:[])];let paid=0;
  for(const m of pending){
   const through=Math.max(0,Math.floor(Math.min(day,m.end??day)-m.start+1e-8));
   if(through<=m.paidSol)continue;
   const r=credit(m.payId,through,solPay(m));if(!r.ok)continue;
   m.paidSol=Math.max(m.paidSol,r.through);paid+=r.amount||0;
  }
  return paid;
 }
 found(name,mark,day){
  if(this.current)return no("勢力を離脱してから創設してください");
  const r=this.conquest.create(name,mark,day);if(!r.ok)return r;
  this.data.membership={id:r.id,start:day,kills:0,conquests:0,paidSol:0,payId:"member-"+(++this.data.sequence)+"-"+Date.now()};
  return r;
 }
 setTax(mining,trade){return this.current?this.conquest.setTax(this.current.id,mining,trade):no("勢力未加盟です");}
 displayName(name){return this.current?this.current.mark+" "+name:name;}
 discover(body,day){if(!this.data.discoveries[body])this.data.discoveries[body]={day,walk:0,mined:0,landed:false};}
 land(body){const d=this.data.discoveries[body];if(d)d.landed=true;}
 survey(body,metres){const d=this.data.discoveries[body];if(d?.landed&&metres>0&&metres<20)d.walk=Math.min(100,d.walk+metres);}
 mine(body,units){const d=this.data.discoveries[body];if(d?.landed&&units>0)d.mined+=units;}
 resume(day){return this.data.history.concat(this.data.membership?[{...this.data.membership,end:day}]:[]);}
 join(id,day){
  if(!this.conquest.faction(id))return no("勢力が存在しません");
  if(this.current)return no("現在の勢力を離脱してから申請してください");
  if(this.data.history.some(h=>h.id!==id&&h.kills>=3&&day-h.end<365))return no("履歴書審査：直近1年の敵対勢力所属・撃破実績により加盟を拒否されました");
  const previous=this.data.history.filter(h=>h.id===id);
  this.data.membership={id,start:day,kills:0,conquests:0,priorKills:previous.reduce((n,h)=>n+(h.kills||0),0),priorConquests:previous.reduce((n,h)=>n+(h.conquests||0),0),paidSol:0,payId:"member-"+(++this.data.sequence)+"-"+Date.now()};return ok(this.current.name+"に加盟しました");
 }
 resign(day){if(!this.current)return no("無所属です");this.data.history.push({...this.data.membership,end:day});this.data.membership=null;this.conquest.cancel();return ok("勢力を離脱し、所属期間と撃破数を記録しました");}
 defeat(body,id){
  if(!QUEST_GUARDS.includes(id))return;
  if(this.data.membership)this.data.membership.kills++;
  this.data.defeats[body+":"+id]=true;
 }
 accept(kind,body,destination){
  if(!["delivery","escort"].includes(kind)||!body)return no("申請先を指定してください");
  if(Object.values(this.data.missions).some(m=>m.kind===kind&&!m.claimed))return no("同種の未精算任務があります");
  const id=kind+"-"+(++this.data.sequence)+"-"+Date.now();
  this.data.missions[id]={id,kind,body,destination:destination||null,done:false,claimed:false,progress:0};return ok("任務申請を受理しました");
 }
 get activeDelivery(){return Object.values(this.data.missions).find(m=>m.kind==="delivery"&&!m.done);}
 get activeEscort(){return Object.values(this.data.missions).find(m=>m.kind==="escort"&&!m.done);}
 deliver(body,destination,distance){const m=this.activeDelivery;if(!m||m.body!==body||m.destination!==destination||!Number.isFinite(distance)||distance>25)return no("指定配送先の受渡地点（25m以内）に到達してください");m.done=true;return ok("配送品を引き渡しました。空母で報酬を受け取れます。");}
 escortTick(body,step,ship,contacts){
  const m=this.activeEscort;if(!m||m.body!==body)return;
  const lead=contacts.find(c=>c.id==="trade-caravan");if(!lead)return;
  if(!m.start){if(dist(lead.position,ship)>350)return;m.start=[...lead.position];m.progress=0;}
  const pos=[m.start[0],m.start[1],m.start[2]+m.progress];
  if(dist(pos,ship)<=450)m.progress=Math.min(1200,m.progress+step*18);
  for(const [i,c] of contacts.filter(c=>["trade-caravan","trade-wing-1","trade-wing-2"].includes(c.id)).entries()){
   c.position=[m.start[0]+(i===1?36:i===2?-36:0),m.start[1],m.start[2]+m.progress-(i?45:0)];
   c.distance=dist(c.position,ship);
  }
  if(m.progress>=1200)m.done=true;
 }
 proofs(){
  const rows=[];
  for(const [body,d] of Object.entries(this.data.discoveries)){
   if(d.landed&&d.walk>=100)rows.push({id:"explore:"+body,kind:"explore",body});
   if(d.landed&&d.mined>=5)rows.push({id:"mine:"+body,kind:"mine",body});
  }
  for(const id of Object.keys(this.data.defeats))rows.push({id:"bounty:"+id,kind:"bounty",body:id.split(":")[0],detail:id.split(":")[1]});
  for(const m of Object.values(this.data.missions))if(m.done&&!m.claimed)rows.push({id:m.id,kind:m.kind,body:m.body,detail:m.destination});
  for(const c of this.conquest.data.completed)rows.push({id:c.id,kind:"conquest",body:c.body,detail:c.site});
  return rows.filter(r=>!this.data.receipts[r.id]);
 }
 claim(id,credit){
  const proof=this.proofs().find(r=>r.id===id);if(!proof)return no("報告条件未達成または受取済みです");
  const reward=QUESTS[proof.kind].reward;if(reward>0){const r=credit(reward,"carrier:"+id);if(!r.ok)return r;}
  this.data.receipts[id]=true;
  if(this.data.missions[id])this.data.missions[id].claimed=true;
  return ok(QUESTS[proof.kind].name+"任務報告完了"+(reward?": "+reward.toLocaleString()+" UC":"・領域支配と貢献度は反映済み"));
 }
}
