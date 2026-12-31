// Local, persistent ship log and faction correspondence. Reports describe actual
// game state; they never claim rewards, advance conquest or change equipment.
const num=n=>Number.isFinite(n)?Math.max(0,Math.round(n)):null;
const copy=x=>JSON.parse(JSON.stringify(x));
const bounded=(x,n)=>Array.isArray(x)?x.filter(r=>r&&typeof r.text==="string"&&Number.isFinite(r.day)).slice(-n):[];
const partNames={engine:"機関",hull:"船体",weapons:"兵装",shield:"シールド",port:"左舷前部砲塔",starboard:"右舷前部砲塔","port-aft":"左舷後部砲塔","starboard-aft":"右舷後部砲塔",launcher:"発射機",machinegun:"左舷前部機銃","machinegun-starboard":"右舷前部機銃","machinegun-port-aft":"左舷後部機銃","machinegun-starboard-aft":"右舷後部機銃",barrier:"バリア発生器",radar:"レーダー",optical:"光学照準器",optics:"光学照準器"};
const phaseNames={docked:"停泊",landed:"着陸完了",ascent:"上昇",atmosphere:"大気圏内航行","origin-orbit":"出発天体の軌道",cruise:"巡航",approach:"接近",flyby:"フライバイ",orbit:"周回軌道",entry:"大気圏突入",vtol:"垂直着陸",touchdown:"接地"};
const show=n=>n===null?"未確認":n;
export function inspectShip(v,combat){
 const s=combat||v?.shipSystems||{},ops=s.deckOps||{};
 const fuel=num(v?.fuel),hp=num(s.player?.hp),shield=num(s.player?.shield);
 const supplies={fuel:num(s.supplies?.fuel),kits:num(s.supplies?.kits),ciws:num(s.ciwsAmmo),flare:num(s.flareAmmo),missiles:num(s.missiles)};
 const parts=Object.entries(s.parts||{}).map(([id,value])=>({name:partNames[id]||id,health:num(value)}));
 for(const [id,p] of Object.entries(ops.modules||{}))parts.push({name:partNames[id]||id,health:p.installed===false?0:num(p.integrity)});
 const ammo=Object.entries(ops.turrets||{}).map(([id,p])=>({name:partNames[id]||id,count:num(p.ammo)}));
 const faults=parts.filter(p=>p.health!==null&&p.health<100).map(p=>p.name+" "+p.health+"%");
 const warnings=[];
 if(fuel!==null&&fuel<20)warnings.push("燃料低下");
 if(hp!==null&&hp<70)warnings.push("船体損傷");
 for(const [id,name,limit] of [["fuel","予備燃料",1],["kits","修理キット",2],["ciws","CIWS弾",30],["flare","フレア",2],["missiles","ミサイル",2]])if(supplies[id]!==null&&supplies[id]<=limit)warnings.push(name+"残量少");
 for(const p of parts.filter(p=>p.health!==null&&p.health<65))warnings.push(p.name+"損傷");
 for(const t of ammo.filter(t=>t.count!==null&&t.count<=5))warnings.push(t.name+"残弾少");
 return {fuel,hp,shield,supplies,parts,ammo,faults,warnings,power:!!v?.powerOn,engine:!!v?.engineRunning,outer:!!v?.hatchOpen,roof:!!v?.roofHatchOpen,pressure:num(v?.airlock?.pressure*100)};
}
export function shipStatusText(s){
 if(!s)return "点検待ち";
 return "燃料 "+show(s.fuel)+"%｜船体 "+show(s.hp)+"%｜シールド "+show(s.shield)+"%\n主電源 "+(s.power?"ON":"OFF")+"／機関 "+(s.engine?"ON":"OFF")+"／外ハッチ "+(s.outer||s.roof?"開":"閉")+"／与圧 "+show(s.pressure)+"%\n予備燃料 "+show(s.supplies.fuel)+"｜修理キット "+show(s.supplies.kits)+"｜CIWS "+show(s.supplies.ciws)+"｜フレア "+show(s.supplies.flare)+"｜ミサイル "+show(s.supplies.missiles)+(s.ammo.length?"\n"+s.ammo.map(t=>t.name+" "+show(t.count)).join("／"):"")+"\n損傷箇所："+(s.faults.join("／")||(s.parts.length?"検出なし":"未確認"));
}
export class ShipFirstOfficer{
 constructor(saved={}){
  this.data={logs:bounded(saved?.logs,120),reports:bounded(saved?.reports,80),pending:bounded(saved?.pending,80),lastNav:typeof saved?.lastNav==="string"?saved.lastNav:null,lastWarning:typeof saved?.lastWarning==="string"?saved.lastWarning:null,lastDaily:typeof saved?.lastDaily==="string"?saved.lastDaily:null};
  this.status=null;this.interval=0;this.requested=false;this.activity="航法・通信待機";
 }
 snapshot(){return copy(this.data);}
 append(kind,text,ctx,more={}){
  const row={kind,text,day:Number.isFinite(ctx.day)?ctx.day:0,body:ctx.body||null,...more};
  this.data.logs.push(row);this.data.logs=this.data.logs.slice(-120);ctx.changed?.();return row;
 }
 // Ground events wait until the navigator is able to transmit. Keep original
 // campaign and membership, not whichever faction the player later joins.
 queueConquest(event,action,ctx){
  if(!event||!ctx.faction?.id||action?.attacker!==ctx.faction.id)return;
  const row={kind:"conquest",text:event.message,day:ctx.day,body:action.body,site:action.site,faction:ctx.faction.id,membership:ctx.membership?.payId,held:Math.round((action.held||0)*100)/100,wave:action.wave+1,id:action.id+":"+event.kind+":"+action.wave};
  if([...this.data.pending,...this.data.reports].some(r=>r.id===row.id))return;
  this.data.pending.push(row);this.data.pending=this.data.pending.slice(-80);ctx.changed?.();
 }
 transmit(row,ctx){
  this.data.reports.push({...row,sentDay:ctx.day});this.data.reports=this.data.reports.slice(-80);
  this.append("report",ctx.faction.name+" へ業務報告："+row.text,ctx,{faction:ctx.faction.id});
 }
 request(){this.requested=true;}
 launchNotice(v,combat,ctx,result){
  const s=inspectShip(v,combat);this.status=s;
  const text=result.ok?"全員準備完了、着席及び気密確認。離陸許可、離陸します。":result.started?result.message:"離陸見合わせ。"+result.message;
  this.append("announcement",text,ctx);
  ctx.announce?.(text);this.activity="艦内放送";
 }
 tick(dt,v,combat,ctx){
  if(!(dt>0)||!v?.active)return;
  this.interval-=dt;
  if(this.interval>0&&!this.requested)return;
  this.interval=2;
  this.status=inspectShip(v,combat);this.activity="航行日誌・船内点検";
  const key=[ctx.body,v.originId,v.destinationId,v.status,v.carrierDocking?.stage,!!v.inWarp,Math.floor(ctx.day)].join("|");
  if(key!==this.data.lastNav){
   const previous=this.data.lastNav;this.data.lastNav=key;
   const phase=v.phase||phaseNames[v.status]||v.status;
   const message=phase+"｜現在地 "+(ctx.bodyName||ctx.body||"未確認")+(ctx.destinationName?" → "+ctx.destinationName:"")+"｜燃料 "+show(this.status.fuel)+"%"+(Number.isFinite(v.airAltitude)&&["atmosphere","entry","vtol","ascent"].includes(v.status)?"｜高度 "+Math.round(v.airAltitude)+" m":"")+(v.status==="cruise"&&Number.isFinite(v.progress)?"｜航程 "+Math.round(v.progress*100)+"%":"");
   this.append("navigation",message,ctx);
   if(previous&&previous.split("|")[3]!=="landed"&&v.status==="landed"){const t="着陸完了。艦長の指示を待ってください。";this.append("announcement",t,ctx);ctx.announce?.(t);}
  }
  const warning=this.status.warnings.join("／");
  if(warning!==this.data.lastWarning){
   const previous=this.data.lastWarning;this.data.lastWarning=warning;ctx.changed?.();
   if(warning||previous){const t=warning?"点検警報："+warning:"点検警報解除";this.append("inspection",t,ctx);ctx.announce?.(t);}
  }
  if(!ctx.faction?.id){if(this.requested){this.requested=false;ctx.announce?.("無所属のため勢力への業務報告はありません。");}return;}
  const pending=this.data.pending.filter(r=>r.faction===ctx.faction.id&&r.membership===ctx.membership?.payId);
  if(pending.length){
   for(const row of pending)this.transmit(row,ctx);
   this.data.pending=this.data.pending.filter(r=>!pending.includes(r));
   ctx.changed?.();this.activity="勢力へ任務報告";ctx.announce?.(ctx.faction.name+"へコンクエスト業務報告を記録しました。");
  }
  const daily=ctx.faction.id+"|"+ctx.membership?.payId+"|"+Math.floor(ctx.day);
  if(this.requested||daily!==this.data.lastDaily){
   this.data.lastDaily=daily;this.requested=false;
   const a=ctx.assault,member=ctx.membership;
   const mission=a&&a.attacker===ctx.faction.id?"攻略地点 "+a.site+"／滞在 "+a.held.toFixed(2)+" SOL／第"+(a.wave+1)+"波／残存敵 "+a.units.filter(u=>u.hp>0).length:"攻略任務なし";
   this.transmit({kind:"routine",day:ctx.day,body:ctx.body,faction:ctx.faction.id,membership:member?.payId,text:mission+"｜撃破 "+(member?.kills||0)+"・攻略 "+(member?.conquests||0)+"｜燃料 "+show(this.status.fuel)+"%｜"+(warning||"警報なし")},ctx);
   this.activity="勢力へ定時報告";ctx.announce?.(ctx.faction.name+"への業務報告を記録しました。");
  }
 }
}
