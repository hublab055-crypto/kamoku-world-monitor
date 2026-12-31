import {SECTORS,FLEET_TYPES,FLEET_PHASES,companyOrders,fleetProgress,DISPATCHER} from "./starway-company.mjs";
import {STATION_ENTERPRISES} from "./station-enterprises.mjs?v=20261231-starway-business";
const fmt=n=>(n||0).toLocaleString("ja-JP");
const status={offered:"新規依頼",accepted:"積込待ち",loaded:"配送中",transit:"航行中",unloading:"荷下ろし中",delivered:"決済済み"};
// A company radio and ledger is available after the transport agreement.
// All interactions use the existing local workshop transaction and real
// player proximity supplied by app.mjs rather than a remote complete button.
export function installStarwayUI({getLedger,getContext,bodyName,destinationName,available,notify}){
 const host=document.querySelector(".canvas-wrap")||document.body;
 const style=document.createElement("style");style.textContent=`
 #starway-launch{position:absolute;right:12px;top:90px;z-index:40;color:#e9f7ff;border:1px solid #7098a9;background:#102938eb;border-radius:8px;padding:8px;font:12px system-ui;cursor:pointer}
 #starway-panel{position:absolute;right:10px;top:14%;z-index:51;width:min(420px,calc(100% - 20px));max-height:74%;box-sizing:border-box;overflow:auto;background:#0c202ef8;border:1px solid #628898;border-radius:10px;color:#e7f6fc;padding:12px;font:13px/1.5 system-ui;box-shadow:0 8px 28px #0009}
 #starway-panel[hidden],#starway-launch[hidden],#starway-radio[hidden]{display:none!important}
 #starway-panel header,#starway-panel nav,#starway-panel .sw-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
 #starway-panel header strong,#starway-panel .sw-row span{flex:1}
 #starway-panel button,#starway-panel select,#starway-panel input{background:#173c4d;color:#e9f8ff;border:1px solid #5b8799;border-radius:6px;font:inherit;padding:6px;max-width:100%}
 #starway-panel button:disabled{opacity:.45}#starway-panel button[aria-pressed=true]{background:#316c82;border-color:#91d8eb}
 #starway-panel article{border:1px solid #355668;border-radius:8px;padding:8px;margin:8px 0}
 #starway-panel p{margin:5px 0}#starway-panel h3{margin:12px 0 6px}#starway-panel progress{width:100%;height:10px;accent-color:#74ccde}
 #starway-radio{position:absolute;z-index:46;top:17%;left:50%;transform:translateX(-50%);width:min(330px,75%);border:1px solid #96d5e3;border-radius:12px;background:#102d40f2;padding:9px 12px;color:#f0fbff;pointer-events:none;font:13px/1.5 system-ui}
 #starway-radio:after{content:"";position:absolute;left:20px;bottom:-7px;width:12px;height:12px;transform:rotate(45deg);background:#102d40;border-right:1px solid #96d5e3;border-bottom:1px solid #96d5e3}
 #starway-radio strong{display:block;color:#99e1ed;font-size:11px}#starway-radio p{margin:4px 0 0}
 @media(max-width:620px){#starway-launch{font-size:11px;right:5px;top:78px;padding:6px}#starway-panel{right:5px;top:15%;width:min(390px,calc(100% - 10px));max-height:74%}}
 `;document.head.append(style);
 const launch=document.createElement("button");launch.id="starway-launch";launch.textContent="会社";launch.hidden=true;host.append(launch);
 const panel=document.createElement("section");panel.id="starway-panel";panel.hidden=true;panel.setAttribute("aria-label","スターウェイ社 輸送会社管理");host.append(panel);
 const radio=document.createElement("aside");radio.id="starway-radio";radio.hidden=true;radio.setAttribute("role","status");host.append(radio);
 let tab="orders",revision=-1,lastNotice="",radioUntil=0;
 const get=()=>getLedger()?.market?.stationCity?.starway;
 const el=(parent,tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;parent.append(e);return e;};
 const btn=(parent,label,fn,disabled=false)=>{const b=el(parent,"button",label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
 const p=(parent,text)=>el(parent,"p",text);
 const row=parent=>{const r=el(parent,"div");r.className="sw-row";return r;};
 const heading=(parent,text)=>el(parent,"h3",text);
 const card=parent=>el(parent,"article");
 function say(text){
  if(!text)return;const i=text.indexOf("：");radio.replaceChildren();
  el(radio,"strong",i>=0?text.slice(0,i):DISPATCHER);el(radio,"p",i>=0?text.slice(i+1).trim():text);
  radio.hidden=false;radioUntil=performance.now()+8000;
 }
 function act(action,args={}){
  const ledger=getLedger();if(!ledger||!available())return;
  const s=get(),j=s?.jobs.find(j=>j.id===args.id);
  const context=getContext(j);
  const result=ledger.stationCity("starway-"+action,{...args,...((action==="load"||action==="deliver")?context:{})});
  if(result?.message){notify(result.message);say(result.message);}
  render();
 }
 function open(){if(!available()||!get())return;panel.hidden=false;radio.hidden=true;render();}
 function close(){panel.hidden=true;}
 launch.onclick=()=>panel.hidden?open():close();
 function orderCard(s,j){
  const c=card(panel),sector=SECTORS[j.sector];heading(c,sector.name+" ｜ "+sector.cargo);
  p(c,j.id+" ・ "+status[j.status]+" ・ "+j.issuer);
  p(c,"配送先："+bodyName(j.body)+" / "+destinationName(j.destination));
  p(c,"貨物 "+j.qty+"箱 ｜ 運賃 "+fmt(j.reward)+" UC");
  if(j.status==="offered")btn(c,"自船で受注する",()=>act("accept",{id:j.id}),s.jobs.some(x=>x.assignee==="player"&&!["delivered","offered"].includes(x.status)));
  if(j.assignee==="player"){
   const context=getContext(j);
   if(j.status==="accepted"){
    p(c,bodyName(s.signedBody)+" のASTRA-01固定宇宙港・任務受付（貨物受渡所）へ。");
    btn(c,context.loadAtPort?"貨物を積み込む":"貨物受渡所へ移動",()=>act("load",{id:j.id}),!context.loadAtPort);btn(c,"積込前の受注取消",()=>act("cancel",{id:j.id}));
   }else if(j.status==="loaded"){
    p(c,"積載済み "+j.cargo+"箱。目的地の集落に着陸・下船し、受渡地点へ。");
    if(Number.isFinite(context.distance))p(c,"受渡地点まで "+Math.round(context.distance)+" m");
    const ready=context.body===j.body&&context.destination===j.destination&&Number.isFinite(context.distance)&&context.distance<=25;
    btn(c,ready?"貨物を引き渡す":"受渡地点25m以内で引渡し",()=>act("deliver",{id:j.id}),!ready);
   }
  }
  if(j.assignee&&j.assignee!=="player"){const f=s.fleet.find(f=>f.id===j.assignee);if(f)p(c,"担当："+f.name+" ／ "+FLEET_PHASES[f.phase]);}
 }
 function orders(s){
  if(!s.completed)p(panel,"最初の依頼はオーウェン・ベケット氏から。艦長自身が貨物を運び、信頼を築いてください。");
  else p(panel,"スターウェイ運輸部門・"+DISPATCHER+"から新しい依頼が入ります。");
  const jobs=companyOrders(s);for(const j of jobs)orderCard(s,j);
  if(!jobs.length)p(panel,"受注可能な依頼はありません。");
  const done=s.jobs.filter(j=>j.status==="delivered").slice(-5).reverse();
  if(done.length){heading(panel,"直近の配送実績");for(const j of done)p(panel,j.id+" ／ "+SECTORS[j.sector].cargo+" "+j.qty+"箱 ／ "+fmt(j.reward)+" UC");}
 }
 function fleet(s){
  if(!s.completed)p(panel,"初回配送を完了すると、艦船発注と船長の雇用ができます。");
  for(const [type,t] of Object.entries(FLEET_TYPES)){const r=row(panel);el(r,"span",t.name+"・"+t.capacity+"箱・"+fmt(t.price)+" UC");btn(r,"発注",()=>act("order-ship",{type}),!s.completed||s.cash<t.price||s.fleet.length>=16);}
  const h=row(panel);el(h,"span","貨物船船長の雇用費 8,000 UC");btn(h,"雇用する",()=>act("hire"),!s.completed||s.cash<8000||s.staff.length>=16);
  for(const f of s.fleet){
   const c=card(panel),t=FLEET_TYPES[f.type],crew=s.staff.find(x=>x.id===f.captain);
   heading(c,f.name);p(c,FLEET_PHASES[f.phase]+" ｜ 積載上限 "+t.capacity+"箱 ｜ "+f.trips+"便完了");
   if(f.phase!=="idle"){const bar=el(c,"progress");bar.max=1;bar.value=fleetProgress(f);p(c,"残り "+Math.ceil(f.remaining)+"秒");}
   p(c,"船長："+(crew?.name||"未配属")+" ｜ 燃料 "+Math.round(f.fuel)+"%");
   const j=s.jobs.find(j=>j.id===f.jobId);if(j)p(c,"ASTRA-01 → "+bodyName(j.body)+" / "+destinationName(j.destination)+" ｜ 積荷 "+j.cargo+"箱");
   if(f.phase==="idle"){
    const staff=s.staff.filter(x=>!s.fleet.some(ship=>ship!==f&&ship.captain===x.id));
    if(staff.length){const a=row(c),select=el(a,"select");for(const v of staff){const option=el(select,"option",v.name);option.value=v.id;option.selected=v.id===f.captain;}btn(a,"船長配属",()=>act("assign",{ship:f.id,crew:select.value}));}
    if(crew){const options=s.jobs.filter(j=>j.status==="offered"&&j.qty<=t.capacity);
     if(options.length){const r=row(c),sel=el(r,"select");for(const j of options){const o=el(sel,"option",j.id+" "+SECTORS[j.sector].cargo+" "+j.qty+"箱");o.value=j.id;}btn(r,"出航指示",()=>act("dispatch",{ship:f.id,id:sel.value}));}
    }
   }
   if(crew)btn(c,f.auto?"自動受注を停止":"自動受注・輸送を許可",()=>act("auto",{ship:f.id,enabled:!f.auto}));
  }
  heading(panel,"社員台帳");for(const crew of s.staff)p(panel,crew.name+" ｜ "+crew.trips+"便 ｜ 累計報酬 "+fmt(crew.earned)+" UC");
  if(!s.fleet.length)p(panel,"保有貨物船なし");
 }
 function finance(s){
  p(panel,"会社資金 "+fmt(s.cash)+" UC ／ 個人資金 "+fmt(getLedger().market.balance)+" UC");
  p(panel,"輸送売上 "+fmt(s.earned)+" UC ／ 累計現金支出 "+fmt(s.expenses)+" UC ／ 累計配当 "+fmt(s.dividends)+" UC");
  const r=row(panel),amount=el(r,"input");amount.type="number";amount.min="1";amount.max="1000000";amount.value="10000";amount.style.width="90px";amount.setAttribute("aria-label","振替額");
  btn(r,"資本拠出",()=>act("deposit",{amount:Number(amount.value)}));btn(r,"個人へ振替",()=>act("withdraw",{amount:Number(amount.value)}));
  heading(panel,"エネルギー・保険");
  p(panel,"船の燃料はスターウェイ・エナジーから購入し、乗員報酬と保険料は出港時に会社資金から支払います。");
  p(panel,"貨物保険：新規航行の運賃2.5%、対象故障修理費の最大80%を補償。");
  btn(panel,s.insurance?"保険加入中（次便から停止）":"次便から保険加入",()=>act("insurance",{enabled:!s.insurance}));
  heading(panel,"スターウェイ銀行");
  p(panel,"借入残高 "+fmt(s.loan)+" UC ／ 固定手数料 "+fmt(s.loanInterest)+" UC");
  btn(panel,"100,000 UC融資申請（返済総額103,000）",()=>act("loan"),!s.completed||!!s.loan);
  btn(panel,"一括返済",()=>act("repay"),!s.loan||s.cash<s.loan+s.loanInterest);
  heading(panel,"企業投資");
  for(const [id,d] of Object.entries(STATION_ENTERPRISES)){const r=row(panel),c=getLedger().market.stationCity.enterprise.companies[id];if(!c)continue;
   el(r,"span",d.name+" ｜ 保有 "+(s.investments[id]||0)+"株");
   const price=Math.max(100,Math.ceil(c.cash/(1000+c.shares+(c.externalShares||0))));
   btn(r,"100株 "+fmt(price*100)+" UC",()=>act("invest",{enterprise:id,units:100}),s.cash<price*100);
  }
 }
 function sectors(s){
  const e=getLedger().market.stationCity.enterprise;
  for(const [id,d] of Object.entries(SECTORS)){const c=card(panel),client=e.companies[d.client];heading(c,d.name+" ｜ "+STATION_ENTERPRISES[d.client].name);
   p(c,d.cargo+"：出荷倉庫 "+s.stock[id]+"箱 ／ 累計納品 "+s.received[id]+"箱");
   if(client)p(c,"取引先資金 "+fmt(client.cash)+" UC ｜ 前期売上 "+fmt(client.revenue)+" UC ｜ 前期利益 "+fmt(client.profit)+" UC");
  }
 }
 function render(){
  const s=get();if(!s||!available()){close();return;}
  revision=s.revision;panel.replaceChildren();const h=el(panel,"header");el(h,"strong",s.name+" ｜ 会社管理");btn(h,"閉じる",close);
  p(panel,"資金 "+fmt(s.cash)+" UC ｜ 納品 "+s.completed+"件 ｜ 艦隊 "+s.fleet.length+"隻");
  const nav=el(panel,"nav");for(const [id,label] of [["orders","輸送依頼"],["fleet","艦隊・社員"],["finance","経営・金融"],["sectors","事業部門"]]){const b=btn(nav,label,()=>{tab=id;render();});b.setAttribute("aria-pressed",String(tab===id));}
  if(tab==="orders")orders(s);else if(tab==="fleet")fleet(s);else if(tab==="finance")finance(s);else sectors(s);
 }
 let lastContext="",lastCheck=0;
 function update(){
  const s=get(),show=!!s&&available();launch.hidden=!show;if(!show){close();radio.hidden=true;return;}
  const requested=s.jobs.filter(j=>j.status==="offered").length;launch.textContent="会社"+(requested?" "+requested+"件":"");
  if(s.notice&&s.notice!==lastNotice){lastNotice=s.notice;say(s.notice);}
  if(performance.now()>radioUntil)radio.hidden=true;
  if(panel.hidden)return;
  // Refresh reachability even while walking. Do not rebuild an actively edited field.
  if(performance.now()-lastCheck<500)return;lastCheck=performance.now();
  const j=s.jobs.find(j=>j.assignee==="player"&&j.status!=="delivered"),ctx=getContext(j);
  const stamp=JSON.stringify([ctx.loadAtPort,ctx.body,ctx.destination,Number.isFinite(ctx.distance)?Math.floor(ctx.distance/5):null]);
  if((revision!==s.revision||stamp!==lastContext)&&!panel.contains(document.activeElement?.closest?.("input,select"))){lastContext=stamp;render();}
 }
 return {update,open,close};
}
