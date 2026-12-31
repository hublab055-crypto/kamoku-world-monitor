import {restoreFacilityAnchor,facilitySiteClear,FACILITY_INTERACT_M} from "./starway-facility-scene.mjs?v=20261231-physical";
// Company operations share the atomic Starway account; these are game units, not real prices.
const MAX=1_000_000_000, LIMIT=10000;
export const MATERIALS={ore:"鉄鉱石",water:"水",food:"農産物",metal:"精錬材",parts:"加工部品",energy:"電力（MWh）",goods:"生活用品"};
export const STARS={helios:"ヘリオス",aster:"アスター",lyra:"リラ"};
export const FACILITIES={
 mine:{name:"採掘場",cost:18000,build:20,run:1100,input:{},output:{ore:12},client:"engineering"},
 farm:{name:"水耕栽培場",cost:22000,build:25,run:900,input:{water:4,energy:2},output:{food:10},client:"garden-shop"},
 refinery:{name:"精錬・加工工場",cost:30000,build:30,run:1200,input:{ore:6,energy:3},output:{metal:4,parts:2},client:"manufacturing"},
 factory:{name:"生活用品製造工場",cost:32000,build:35,run:1000,input:{parts:2,metal:2,energy:2},output:{goods:6},client:"manufacturing"},
 solar:{name:"恒星近傍宇宙発電所",cost:65000,build:45,run:1000,input:{},output:{energy:0},client:"energy"}
};
export const TRADES={
 ore:{buy:700,sell:420,client:"hardware"},water:{buy:130,sell:80,client:"market"},food:{buy:850,sell:550,client:"bakery"},
 metal:{buy:2200,sell:1500,client:"manufacturing"},parts:{buy:3400,sell:2400,client:"engineering"},
 energy:{buy:320,sell:200,client:"energy"},goods:{buy:1600,sell:1100,client:"market"}
};
export const BUILD_ORDERS={
 habitat:{name:"居住区の設備工事",client:"hotel",input:{metal:2,parts:1},reward:16000},
 warehouse:{name:"物流倉庫の建設",client:"logistics",input:{metal:4,parts:2},reward:31000},
 relay:{name:"送電中継設備の建設",client:"energy",input:{metal:5,parts:3},reward:42000}
};
export const HELP={
 hana:{name:"ハナ",task:"生活用品の調達",item:"goods",qty:2,reward:3800,client:"market"},
 samir:{name:"サミール",task:"整備用部品の調達",item:"parts",qty:2,reward:7800,client:"engineering"},
 lina:{name:"リナ",task:"水耕栽培用の水の調達",item:"water",qty:8,reward:1500,client:"garden-shop"},
 bella:{name:"ベーカリーのベラ",task:"農産物の納品",item:"food",qty:4,reward:4200,client:"bakery"}
};
const int=(n,a=0,b=MAX)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const safe=(n,b=MAX)=>int(n,0,b)?n:0;
const must=(c,m)=>{if(!c)throw Error(m);};
const bounded=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(0,n)):0;
export function restoreIndustries(raw){
 return {version:1,sequence:safe(raw?.sequence),stock:Object.fromEntries(Object.keys(MATERIALS).map(k=>[k,safe(raw?.stock?.[k],LIMIT)])),
  facilities:(Array.isArray(raw?.facilities)?raw.facilities:[]).filter(f=>f&&Object.hasOwn(FACILITIES,f.type)&&typeof f.id==="string").slice(0,24).map(f=>({id:f.id,type:f.type,site:String(f.site||"terra").slice(0,48),anchor:f.type==="solar"?null:restoreFacilityAnchor(f.anchor),au:[.2,.3,.5].includes(f.au)?f.au:.3,remaining:bounded(f.remaining,60),phase:["building","idle","working"].includes(f.phase)?f.phase:"idle",auto:!!f.auto,cycles:safe(f.cycles)})),
  operators:safe(raw?.operators,24),construction:Object.fromEntries(Object.keys(BUILD_ORDERS).map(k=>{const r=raw?.construction?.[k];return [k,r&&["working","done"].includes(r.phase)?{phase:r.phase,remaining:bounded(r.remaining,40),escrow:safe(r.escrow)}:{phase:"offered",remaining:0,escrow:0}];})),
  tasks:Object.fromEntries(Object.keys(HELP).map(k=>[k,["accepted","done"].includes(raw?.tasks?.[k])?raw.tasks[k]:"offered"])),
  reputation:safe(raw?.reputation,100),heat:safe(raw?.heat,100),career:["civilian","outlaw","rebel"].includes(raw?.career)?raw.career:"civilian",illicit:raw?.illicit&&int(raw.illicit.remaining,0,30)?{remaining:raw.illicit.remaining}:null,raidMission:raw?.raidMission&&typeof raw.raidMission.id==="string"&&typeof raw.raidMission.body==="string"&&["active","captured","failed"].includes(raw.raidMission.phase)?{id:raw.raidMission.id,body:raw.raidMission.body,phase:raw.raidMission.phase,wing:!!raw.raidMission.wing,assist:!!raw.raidMission.assist}:null,
  raids:safe(raw?.raids),sales:safe(raw?.sales),costs:safe(raw?.costs)};
}
function pay(s,e,id,n){
 const c=e.companies[id];must(c&&s.cash>=n&&c.cash+n<=MAX,"会社資金または取引先残高を確認してください");
 s.cash-=n;c.cash+=n;c.contractSales=Math.min(MAX,c.contractSales+n);s.industries.costs=Math.min(MAX,s.industries.costs+n);s.expenses=Math.min(MAX,s.expenses+n);
}
function receive(s,e,id,n){
 const c=e.companies[id];must(c&&c.cash>=n&&s.cash+n<=MAX,"買い手の決済資金または会社残高上限を確認してください");
 c.cash-=n;c.contractExpenses=Math.min(MAX,c.contractExpenses+n);s.cash+=n;s.industries.sales=Math.min(MAX,s.industries.sales+n);s.earned=Math.min(MAX,s.earned+n);
}
const has=(i,items)=>Object.entries(items).every(([k,n])=>i.stock[k]>=n);
const fits=(i,items)=>Object.entries(items).every(([k,n])=>i.stock[k]+n<=LIMIT);
const adjust=(i,items,sign)=>{for(const [k,n] of Object.entries(items))i.stock[k]+=n*sign;};
export const outputFor=f=>f.type==="solar"?{energy:Math.floor(12/(f.au*f.au))}:FACILITIES[f.type].output;
function start(s,e,f){
 const i=s.industries,t=FACILITIES[f.type];
 must(f.phase==="idle","設備の完成・前工程の終了を待ってください");
 must(has(i,t.input),"原材料・電力が不足しています");must(fits(i,outputFor(f)),"製品倉庫が満杯です");
 pay(s,e,t.client,t.run);adjust(i,t.input,-1);f.phase="working";f.remaining=20;
}
export function industryActive(s){const i=s?.industries;return !!i&&(!!i.illicit||Object.values(i.construction).some(c=>c.phase==="working")||i.facilities.some(f=>f.phase!=="idle"||f.auto));}
export function advanceIndustry(s,e,seconds){
 const i=s.industries;if(!i)return false;let changed=false;
 for(const [id,c] of Object.entries(i.construction)){
  if(c.phase!=="working")continue;
  if(c.remaining>0){changed=true;c.remaining=Math.max(0,c.remaining-seconds);}
  if(c.remaining===0&&c.escrow===BUILD_ORDERS[id].reward&&s.cash+c.escrow<=MAX){changed=true;s.cash+=c.escrow;s.earned=Math.min(MAX,s.earned+c.escrow);i.sales=Math.min(MAX,i.sales+c.escrow);c.escrow=0;c.phase="done";s.notice="建設部門： "+BUILD_ORDERS[id].name+"の引渡し・決済が完了しました。";}
 }
 for(const f of i.facilities){
  if(f.phase==="idle"&&f.auto){try{start(s,e,f);changed=true;}catch{}}
  if(f.phase==="idle")continue;
  if(f.phase==="working"&&f.remaining===0&&!fits(i,outputFor(f)))continue;
  changed=true;f.remaining=Math.max(0,f.remaining-seconds);
  if(f.remaining>0)continue;
  if(f.phase==="working"){const out=outputFor(f);if(!fits(i,out))continue;adjust(i,out,1);f.cycles++;}
  f.phase="idle";
 }
 if(i.illicit){changed=true;i.illicit.remaining=Math.max(0,i.illicit.remaining-seconds);if(!i.illicit.remaining){
   const risk=i.heat>=45||i.raids%3===2,c=e.companies.logistics;
   if(risk){i.heat=Math.min(100,i.heat+25);s.notice="連邦保安局：違法貨物が押収されました。";}
   else if(c.cash>=12000&&s.cash+12000<=MAX){receive(s,e,"logistics",12000);i.heat=Math.min(100,i.heat+20);s.notice="裏社会：違法貨物取引完了。連邦での指名手配度が上昇しました。";}
   else {i.heat=Math.min(100,i.heat+10);s.notice="裏社会：取引相手の資金不足。報酬なし。";}
   i.raids++;i.illicit=null;
 }}
 return changed;
}
export function industryAction(s,e,action,a){
 const i=s.industries;must(s.completed>0,"最初の輸送任務を完了してください");
 const f=i.facilities.find(x=>x.id===a.id);
 if(action==="build"){
  const t=FACILITIES[a.type];must(t&&i.facilities.length<24,"設備種別・建設枠を確認してください");
  const solar=a.type==="solar";must(solar?Object.hasOwn(STARS,a.site)&&[.2,.3,.5].includes(a.au):typeof a.site==="string"&&a.site.length>0&&a.site.length<=48,"建設予定地が不正です");
  const anchor=solar?null:restoreFacilityAnchor(a.anchor);
  must(solar||anchor&&a.ground===true&&facilitySiteClear(i.facilities,a.site,anchor,a.radius),"地上の平坦な空き地に建設地点を指定してください");
  // Advanced construction uses actual processed company inventory.
  const materials=solar?{metal:6,parts:4}:a.type==="mine"?{}:{metal:1};
  must(has(i,materials),"建設資材が不足しています（精錬材・加工部品）");
  pay(s,e,"engineering",t.cost);adjust(i,materials,-1);
  i.facilities.push({id:"FAC-"+(++i.sequence),type:a.type,site:a.site,anchor,au:solar?a.au:.3,phase:"building",remaining:t.build,auto:false,cycles:0});
  return t.name+"の建設を発注しました。";
 }
 if(action==="place"){
  must(f&&f.type!=="solar"&&!f.anchor&&f.site===a.site&&a.ground===true,"未配置の旧設備と同じ惑星の建設地点を選んでください");
  const anchor=restoreFacilityAnchor(a.anchor);
  must(anchor&&facilitySiteClear(i.facilities,f.site,anchor,a.radius),"地上の平坦な空き地に建設地点を指定してください");f.anchor=anchor;return "既存設備の実物を配置しました（追加費用なし）。";
 }
 if(action==="run"){must(f,"設備を選んでください");must(!f.anchor||(a.site===f.site&&a.ground===true&&Number.isFinite(a.distance)&&a.distance>=0&&a.distance<=FACILITY_INTERACT_M),"地上設備28m以内で操作してください");start(s,e,f);return "生産を開始しました。";}
 if(action==="hire-operator"){
  must(i.operators<24,"作業員雇用上限");pay(s,e,"engineering",6000);i.operators++;return "生産・設備作業員を1人雇用しました。";
 }
 if(action==="construct"){
  const t=BUILD_ORDERS[a.order],c=i.construction[a.order];must(t&&c.phase==="offered"&&has(i,t.input),"未受注の建設依頼と資材を確認してください");
  const client=e.companies[t.client];must(client.cash>=t.reward,"依頼主の決済資金不足");
  client.cash-=t.reward;client.contractExpenses=Math.min(MAX,client.contractExpenses+t.reward);adjust(i,t.input,-1);
  c.phase="working";c.remaining=40;c.escrow=t.reward;return "建設工事を開始しました。";
 }
 if(action==="auto"){must(f,"設備を選んでください");must(!a.enabled||f.auto||i.facilities.filter(x=>x.auto).length<i.operators,"自動稼働には未配属の作業員が必要です");f.auto=!!a.enabled;return f.auto?"自動運転を許可しました。":"自動運転を停止しました。";}
 if(action==="buy"||action==="sell"){
  const t=TRADES[a.item],n=a.qty;must(t&&int(n,1,1000),"商品と数量を確認してください");
  if(action==="buy"){must(fits(i,{[a.item]:n}),"倉庫上限");pay(s,e,t.client,t.buy*n);i.stock[a.item]+=n;}
  else {must(has(i,{[a.item]:n}),"在庫不足");must(i.heat<60,"指名手配により公認取引停止中");receive(s,e,t.client,t.sell*n);i.stock[a.item]-=n;}
  return MATERIALS[a.item]+" "+n+"単位の"+(action==="buy"?"購入":"販売")+"を完了しました。";
 }
 if(action==="help-accept"||action==="help-deliver"){
  const t=HELP[a.npc];must(t&&a.nearNpc===a.npc,"依頼人に歩いて近づいてください");
  if(action==="help-accept"){must(i.tasks[a.npc]==="offered","受注済みまたは完了済み");i.tasks[a.npc]="accepted";return t.name+"： "+t.task+"をお願いします。";}
  must(i.tasks[a.npc]==="accepted"&&has(i,{[t.item]:t.qty}),"受注と必要品を確認してください");
  receive(s,e,t.client,t.reward);i.stock[t.item]-=t.qty;i.tasks[a.npc]="done";i.reputation=Math.min(100,i.reputation+10);
  return t.name+"： 助かりました。報酬をお支払いします。";
 }
 if(action==="career"){must(["civilian","outlaw","rebel"].includes(a.career),"進路を選択してください");must(!i.illicit&&i.raidMission?.phase!=="active","進行中の裏取引・海賊任務を完了してください");i.career=a.career;return "活動方針を変更しました。指名手配履歴は維持されます。";}
 if(action==="raid-accept"){
  must(i.career==="outlaw"&&i.heat<80&&i.raidMission?.phase!=="active"&&a.orbital===true&&typeof a.orbitBody==="string","無法者として周回軌道に出てください");
  pay(s,e,"logistics",3500);i.raidMission={id:"RAID-"+(++i.sequence),body:a.orbitBody,phase:"active",wing:false,assist:false};
  return "裏社会：無人貨物保安艇を拿捕してください。撃沈では報酬を受け取れません。";
 }
 if(action==="raid-wing"){
  const m=i.raidMission;must(m?.phase==="active"&&!m.wing,"随伴艇を雇える任務がありません");pay(s,e,"logistics",4000);m.wing=true;return "海賊傭兵の随伴艇が合流します。";
 }
 if(action==="raid-assist"){
  const m=i.raidMission;must(m?.phase==="active"&&m.wing,"随伴艇未配属");m.assist=!!a.enabled;return m.assist?"随伴艇：援護攻撃を開始。":"随伴艇：攻撃を停止、待機します。";
 }
 if(action==="raid-capture"||action==="raid-failed"){
  const m=i.raidMission;must(m?.phase==="active"&&a.raidId===m.id&&a.orbitBody===m.body,"進行中の任務と宙域を確認してください");
  if(action==="raid-capture"){
   must(a.surrendered===true&&Number.isFinite(a.raidDistance)&&a.raidDistance>=0&&a.raidDistance<=150,"降伏した対象船150m以内で貨物を回収してください");
   receive(s,e,"logistics",26000);m.phase="captured";i.heat=Math.min(100,i.heat+35);return "違法貨物を回収・売却しました。指名手配度が上昇しました。";
  }
  must(a.destroyed===true,"撃沈または任務放棄が必要です");m.phase="failed";i.heat=Math.min(100,i.heat+45);return "保安艇撃沈：任務失敗。指名手配度が上昇しました。";
 }
 if(action==="raid-abort"){
  const m=i.raidMission;must(m?.phase==="active","進行中の任務がありません");m.phase="failed";i.heat=Math.min(100,i.heat+10);return "任務を放棄しました。手配履歴と費用は残ります。";
 }
 if(action==="illicit"){must(i.career==="outlaw"&&!i.illicit&&i.heat<80,"裏社会の依頼を受けられません");pay(s,e,"logistics",2500);i.illicit={remaining:30};return "裏社会：違法貨物の取引を手配しました。摘発される危険があります。";}
 if(action==="restitution"){must(i.heat>0&&!i.illicit&&i.raidMission?.phase!=="active","精算対象がありません");pay(s,e,"bank",i.heat*350);i.heat=0;return "ゲーム内の制裁金を精算しました。公認取引を再開できます。";}
 throw Error("事業操作が不明です");
}
