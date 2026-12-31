import {FACILITY_INTERACT_M} from "./starway-facility-scene.mjs?v=20261231-physical";
import {MATERIALS,STARS,FACILITIES,TRADES,HELP,BUILD_ORDERS,outputFor} from "./starway-industries.mjs?v=20261231-physical";
import {SECTORS,FLEET_TYPES,FLEET_PHASES,companyOrders,fleetProgress,DISPATCHER} from "./starway-company.mjs?v=20261231-orbital-nav";
import {STATION_ENTERPRISES} from "./station-enterprises.mjs?v=20261231-starway-business";
const fmt=n=>(n||0).toLocaleString("ja-JP");
const status={offered:"新規依頼",accepted:"積込待ち",loaded:"配送中",transit:"航行中",unloading:"荷下ろし中",delivered:"決済済み"};
// A company radio and ledger is available after the transport agreement.
// All interactions use the existing local workshop transaction and real
// player proximity supplied by app.mjs rather than a remote complete button.
export function installStarwayUI({getLedger,getContext,bodyName,destinationName,available,notify,foundFaction,inspectFacility}){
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
  const result=ledger.stationCity("starway-"+action,{...args,...((action==="load"||action==="deliver")?context:action.startsWith("industry-help")?{nearNpc:context.nearNpc}:(action==="industry-build"&&args.type!=="solar"||action==="industry-place")?{site:context.site,anchor:context.anchor,ground:context.ground,radius:context.radius}:action==="industry-run"?{site:context.site,ground:context.ground,distance:context.distances?.[args.id]}:action.startsWith("industry-raid-")?{orbital:context.orbital,orbitBody:context.orbitBody,raidId:context.raidId,raidDistance:context.raidDistance,surrendered:context.surrendered,destroyed:context.destroyed}:{})});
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
  p(panel,"事業売上 "+fmt(s.earned)+" UC ／ 累計現金支出 "+fmt(s.expenses)+" UC ／ 累計配当 "+fmt(s.dividends)+" UC");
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
 function production(s){
  const i=s.industries,ctx=getContext();heading(panel,"設備建設・生産");
  p(panel,"会社資材倉庫（輸送委託貨物と別管理）");
  p(panel,"作業員 "+i.operators+"人 ｜ 自動運転配置 "+i.facilities.filter(f=>f.auto).length+"人");btn(panel,"作業員雇用 6,000 UC",()=>act("industry-hire-operator"),!s.completed||s.cash<6000||i.operators>=24);
  p(panel,Object.entries(MATERIALS).map(([k,n])=>n+" "+i.stock[k]).join(" ／ "));
  for(const [type,t] of Object.entries(FACILITIES)){
   const c=card(panel);heading(c,t.name+" ｜ "+fmt(t.cost)+" UC");
   p(c,"建設 "+t.build+"秒・稼働費 "+fmt(t.run)+" UC/回・入力 "+(Object.entries(t.input).map(([k,n])=>MATERIALS[k]+"×"+n).join("／")||"なし"));
   if(type==="solar"){
    const r=row(c),star=el(r,"select"),au=el(r,"select");
    for(const [id,n] of Object.entries(STARS)){const o=el(star,"option",n);o.value=id;}
    for(const d of [.2,.3,.5]){const o=el(au,"option",d+" AU");o.value=d;}
    p(c,"建設資材：精錬材6・加工部品4。恒星からの距離に応じて発電量が変化します。");
    btn(r,"軌道建設を発注",()=>act("industry-build",{type,site:star.value,au:Number(au.value)}),!s.completed||s.cash<t.cost);
   }else{
    p(c,"建設地："+bodyName(ctx.site)+(type==="mine"?"":" ｜ 精錬材1")+"。正面38mの平坦な空き地に配置。"+(ctx.anchor?" 建設可能":" 建設場所を探してください"));
    btn(c,"建設を発注",()=>act("industry-build",{type}),!s.completed||s.cash<t.cost||!ctx.anchor);
   }
  }
  for(const f of i.facilities){
   const c=card(panel),t=FACILITIES[f.type];heading(c,t.name+" ｜ "+(f.type==="solar"?STARS[f.site]+" "+f.au+" AU":bodyName(f.site)));
   p(c,({building:"建設中",idle:"待機",working:"稼働中"})[f.phase]+" ｜ "+Math.ceil(f.remaining)+"秒 ｜ 完了 "+f.cycles+"回");
   p(c,"生産量："+Object.entries(outputFor(f)).map(([k,n])=>MATERIALS[k]+"×"+n).join("／"));
   if(f.type==="solar"){
    p(c,"恒星系マップに軌道を表示。整備接近表示は局所航行での模型確認です。");
    btn(c,ctx.inspection===f.id?"整備接近表示を解除":"整備接近表示",()=>{const r=inspectFacility?.(f.id);if(r?.message)notify(r.message);render();},ctx.inspection!==f.id&&ctx.orbitStar!==f.site);
   }else if(f.anchor){
    p(c,"座標 "+f.anchor.lat.toFixed(5)+", "+f.anchor.lon.toFixed(5)+(Number.isFinite(ctx.distances?.[f.id])?" ｜ 距離 "+Math.round(ctx.distances[f.id])+"m":""));
   }else{
    p(c,"旧設備：現地未配置。既存の生産設備を追加費用なしで配置できます。");
    btn(c,"地上に配置",()=>act("industry-place",{id:f.id}),ctx.site!==f.site||!ctx.anchor);
   }
   btn(c,"稼働開始",()=>act("industry-run",{id:f.id}),f.phase!=="idle"||!!f.anchor&&!(ctx.distances?.[f.id]<=FACILITY_INTERACT_M));
   btn(c,f.auto?"自動稼働を停止":"社員による自動稼働",()=>act("industry-auto",{id:f.id,enabled:!f.auto}));
  }
  heading(panel,"請負建設");
  for(const [id,t] of Object.entries(BUILD_ORDERS)){const c=card(panel),o=i.construction[id];heading(c,t.name+" ｜ "+fmt(t.reward)+" UC");p(c,Object.entries(t.input).map(([k,n])=>MATERIALS[k]+"×"+n).join("／")+" ｜ "+({offered:"受注可",working:"工事中 "+Math.ceil(o.remaining)+"秒",done:"引渡し済み"})[o.phase]);if(o.phase==="offered")btn(c,"建設を請け負う",()=>act("industry-construct",{order:id}));}
  heading(panel,"資材・製品・電力の売買");
  for(const [id,t] of Object.entries(TRADES)){
   const r=row(panel);el(r,"span",MATERIALS[id]+" ｜ 在庫 "+i.stock[id]+" ｜ 買 "+fmt(t.buy)+" / 売 "+fmt(t.sell)+" UC");
   const qty=el(r,"input");qty.type="number";qty.min="1";qty.max="1000";qty.value="1";qty.style.width="62px";qty.setAttribute("aria-label",MATERIALS[id]+"数量");
   btn(r,"購入",()=>act("industry-buy",{item:id,qty:Number(qty.value)}));btn(r,"販売",()=>act("industry-sell",{item:id,qty:Number(qty.value)}));
  }
 }
 function career(s){
  const i=s.industries,ctx=getContext();heading(panel,"よろず屋・生き方");
  p(panel,"住民からの信用 "+i.reputation+" ／ 指名手配度 "+i.heat+" ／ 所属勢力 "+(ctx.faction||"無所属"));
  for(const [id,t] of Object.entries(HELP)){
   const c=card(panel);heading(c,t.name+"： "+t.task);p(c,MATERIALS[t.item]+" × "+t.qty+" ｜ 報酬 "+fmt(t.reward)+" UC");
   p(c,({offered:"未受注",accepted:"受注済み",done:"完了"})[i.tasks[id]]);
   if(i.tasks[id]!=="done")btn(c,ctx.nearNpc===id?(i.tasks[id]==="offered"?"依頼を受ける":"品物を渡す"):"街で依頼人に近づく",()=>act(i.tasks[id]==="offered"?"industry-help-accept":"industry-help-deliver",{npc:id}),ctx.nearNpc!==id);
  }
  heading(panel,"活動方針");
  const r=row(panel);for(const [id,n] of [["civilian","市民・実業家"],["outlaw","海賊・無法者"],["rebel","反乱・独立勢力"]])btn(r,n,()=>act("industry-career",{career:id}),i.career===id);
  if(i.career==="outlaw"){p(panel,"裏社会の貨物取引：手配費2,500 UC、成功報酬12,000 UC。摘発・指名手配上昇、公認販売停止のリスクがあります。");btn(panel,i.illicit?"裏取引中 "+Math.ceil(i.illicit.remaining)+"秒":"違法貨物取引を手配",()=>act("industry-illicit"),!!i.illicit||i.heat>=80);}
  if(i.career==="outlaw"){
   heading(panel,"海賊任務：無人保安艇の拿捕");const m=i.raidMission;
   if(m?.phase!=="active"){p(panel,"周回軌道で受注。降伏の受諾後、150m以内で貨物を回収。成功報酬26,000 UC、手配度+35。撃沈は失敗。");btn(panel,"拿捕任務を受注（3,500 UC）",()=>act("industry-raid-accept"),!ctx.orbital||i.heat>=80);}
   else{
    p(panel,"宙域 "+bodyName(m.body)+" ｜ "+(Number.isFinite(ctx.raidDistance)?Math.round(ctx.raidDistance)+"m":"対象宙域へ航行")+" ｜ "+(ctx.surrendered?"降伏済み":"交戦・降伏交渉待ち"));
    if(!m.wing)btn(panel,"随伴艇を雇う（4,000 UC）",()=>act("industry-raid-wing"));
    else btn(panel,m.assist?"随伴艇：攻撃停止":"随伴艇：援護攻撃",()=>act("industry-raid-assist",{enabled:!m.assist}));
    btn(panel,"貨物回収・売却",()=>act("industry-raid-capture"),!ctx.surrendered||ctx.raidDistance>150||ctx.orbitBody!==m.body);
    btn(panel,"任務を放棄",()=>act("industry-raid-abort"));
   }
  }
  if(i.heat>0)btn(panel,"制裁金 "+fmt(i.heat*350)+" UC を精算",()=>act("industry-restitution"),!!i.illicit||i.raidMission?.phase==="active");
  if(i.career==="rebel"){p(panel,"空母の任務受付で独立勢力を創設し、惑星のコンクエストポイントを攻略してください。既存の占領・税率・国庫システムで国取りを進めます。");
   if(!ctx.faction){const r=row(panel),name=el(r,"input"),mark=el(r,"input");name.placeholder="勢力名";name.maxLength=24;mark.placeholder="紋章";mark.maxLength=3;mark.style.width="60px";
    btn(r,"独立勢力を創設",()=>{const result=foundFaction?.(name.value,mark.value);if(result?.message){notify(result.message);say(result.message);}render();},!ctx.guildAtPort);}
  }
 }
 function render(){
  const s=get();if(!s||!available()){close();return;}
  revision=s.revision;panel.replaceChildren();const h=el(panel,"header");el(h,"strong",s.name+" ｜ 会社管理");btn(h,"閉じる",close);
  p(panel,"資金 "+fmt(s.cash)+" UC ｜ 納品 "+s.completed+"件 ｜ 艦隊 "+s.fleet.length+"隻");
  const nav=el(panel,"nav");for(const [id,label] of [["orders","輸送依頼"],["fleet","艦隊・社員"],["finance","経営・金融"],["sectors","取引先"],["production","生産・建設"],["career","よろず屋・勢力"]]){const b=btn(nav,label,()=>{tab=id;render();});b.setAttribute("aria-pressed",String(tab===id));}
  if(tab==="orders")orders(s);else if(tab==="fleet")fleet(s);else if(tab==="finance")finance(s);else if(tab==="production")production(s);else if(tab==="career")career(s);else sectors(s);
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
  const stamp=JSON.stringify([ctx.loadAtPort,ctx.body,ctx.destination,ctx.nearNpc,ctx.guildAtPort,ctx.ground,!!ctx.anchor,ctx.orbitStar,ctx.inspection,ctx.orbital,ctx.orbitBody,ctx.surrendered,Number.isFinite(ctx.raidDistance)?Math.floor(ctx.raidDistance/5):null,Object.values(ctx.distances||{}).map(n=>Math.floor(n/5)),ctx.site,ctx.faction,Number.isFinite(ctx.distance)?Math.floor(ctx.distance/5):null]);
  if((revision!==s.revision||stamp!==lastContext)&&!panel.contains(document.activeElement?.closest?.("input,select"))){lastContext=stamp;render();}
 }
 return {update,open,close};
}
