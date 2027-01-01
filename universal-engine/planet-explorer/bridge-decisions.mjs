// A decision is data, not a transient speech timer. Time advances only with gameplay.
const definitions={
 navigation:{seconds:5,speakerId:"navigator",text:"艦長、航法を自動航行に切り替えますか？",options:[["auto","自動航行"],["manual","手動航行"],["delegate","副官に航法を任せる"]]},
 tactical:{speakerId:"companion",text:"艦長、警戒対象を捕捉。火器管制の指示をお願いします。",seconds:15,options:[["engage","自動迎撃を許可"],["hold","自動射撃停止"],["delegate","火器管制官に委任"]]}
};
export class BridgeDecisions{
 constructor(data={}){
  this.pending=Object.entries(data?.pending||{}).filter(([id])=>Object.hasOwn(definitions,id)).reduce((o,[id,p])=>{
   const d=definitions[id];if(id==="navigation"&&p?.remaining===null)p={remaining:d.seconds};if(!d.seconds||Number.isFinite(p?.remaining)&&p.remaining>0)o[id]={remaining:d.seconds?Math.min(d.seconds,p.remaining):null};return o;
  },{});
  this.alert=Boolean(data?.alert);
  this.navigationOffered=Boolean(data?.navigationOffered);
  this.reports=new Map();
 }
 report(speakerId,text,remaining=6){
  if(!speakerId||!text||!(remaining>0))return;
  this.reports.delete(speakerId);
  this.reports.set(speakerId,{speakerId,text,remaining});
 }
 get last(){return [...this.reports.values()].at(-1)||null;}
 set last(value){if(value)this.report(value.speakerId,value.text,value.remaining);else this.reports.clear();}
 speeches(routine){
  const bySpeaker=new Map();
  if(routine)bySpeaker.set(routine.speakerId,routine);
  for(const p of this.items)bySpeaker.set(p.speakerId,{...p,topic:"判断待ち"});
  for(const p of this.reports.values())bySpeaker.set(p.speakerId,{...p,topic:"報告"});
  return [...bySpeaker.values()];
 }
 request(id){const d=definitions[id];if(!d||this.pending[id])return false;this.pending[id]={remaining:d.seconds??null};return true;}
 get items(){return Object.keys(this.pending).map(id=>({id,...definitions[id],...this.pending[id]})).sort((a,b)=>(a.remaining??Infinity)-(b.remaining??Infinity));}
 answer(id,choice,v,combat){
  const p=this.pending[id],d=definitions[id];
  if(!p||!d?.options.some(([key])=>key===choice)||!v?.interior)return {ok:false,message:"判断案件は終了しています"};
  if(id==="navigation"){
   if(choice!=="manual"&&(!v.engineRunning||!v.powerPlant?.available||v.carrierDocking))return {ok:false,message:"現在は自動航行に切り替えられません"};
   v.setAutopilot(choice!=="manual");
   if(choice==="delegate")v.interior.duties.navigator=true;
  }else{
   if(choice==="engage"&&!combat)return {ok:false,message:"火器管制システムが利用できません"};
   if(choice!=="delegate"){
    v.autoFire=choice==="engage";v.interior.duties.fire=choice==="engage";
    if(combat)combat.autoFire=v.autoFire;
   }else v.interior.duties.fire=true;
  }
  delete this.pending[id];this.last={speakerId:d.speakerId,text:"了解しました。"+d.options.find(([key])=>key===choice)[1],remaining:5};
  return {ok:true,message:this.last.text};
 }
 advance(dt,{voyage:v,combat,conquest=false,notify}={}){
  if(!Number.isFinite(dt)||dt<=0)return;
  for(const [id,line] of this.reports)if((line.remaining-=dt)<=0)this.reports.delete(id);
  if(!v||v.isCrewTest)return;
  if(v.seated&&!v.monitorIntro&&v.status==="orbit"&&!this.navigationOffered){this.navigationOffered=true;this.request("navigation");}
  // Only a new actual sensor/ground alert creates a timed decision.
  const alert=Boolean(conquest||combat?.visible?.size);
  if(alert&&!this.alert)this.request("tactical");
  this.alert=alert;
  for(const item of this.items){
   if(item.remaining===null)continue;
   if((this.pending[item.id].remaining-=dt)<=1e-8){
    delete this.pending[item.id];
    // No unapproved escalation: keep the existing standing orders.
    this.last={speakerId:item.speakerId,text:"判断猶予終了。既定の指示を継続します。",remaining:5};
    notify?.(this.last.text);
   }
  }
 }
 snapshot(){return {pending:Object.fromEntries(Object.entries(this.pending).map(([id,p])=>[id,{...p}])),alert:this.alert,navigationOffered:this.navigationOffered};}
}
