import {COMPANY_FEE,MAX_PLAYER_COMPANIES,COMPANY_SECTORS,COMPANY_POLICIES,companyValue,companySharePrice,companyUpgradeCost,investorCompanyStake,playerCompanyStake,quotePlayerCompanyInvestment,playerCompanyBoardAdvice} from "./player-enterprises.mjs?v=20261229-player-company";
const fmt=n=>(n??0).toLocaleString("ja-JP");
const pct=n=>(n*100).toFixed(1)+"%";
export function renderPlayerCompanyPanel(host,{ledger,act,refresh,back}){
 const market=ledger.market,city=market.stationCity,state=city.playerCompanies;
 const el=(tag,value,parent=host)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;parent.append(e);return e;};
 const row=parent=>{const r=el("div",undefined,parent);r.className="port-row";return r;};
 const button=(parent,title,fn,disabled=false)=>{const b=el("button",title,parent);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
 const field=(parent,title,type,value,min,max)=>{const label=el("label",title+" ",parent),input=el("input",undefined,label);input.type=type;if(value!==undefined)input.value=String(value);
  if(min!==undefined)input.min=String(min);if(max!==undefined)input.max=String(max);if(type==="number"){input.step="1";input.inputMode="numeric";}
  input.style.cssText="max-width:135px;padding:6px;background:#102d3f;color:#e7f6fc;border:1px solid #577f90;border-radius:5px";return input;};
 const select=(parent,title,entries)=>{const label=el("label",title+" ",parent),s=el("select",undefined,label);for(const [id,name] of entries){const o=el("option",name,s);o.value=id;}return s;};
 const section=(title,open=false)=>{const d=el("details");d.open=open;d.style.cssText="border:1px solid #365768;border-radius:7px;padding:8px;margin:7px 0";el("summary",title,d).style.cursor="pointer";return d;};
 el("h3","企業登録・経営");
 el("p","個人残高 "+fmt(market.balance)+" UC ｜ 自社 "+state.companies.length+"/"+MAX_PLAYER_COMPANIES+"社");
 const nav=row(host);button(nav,"投資家との会話",back);button(nav,"最新情報",refresh);
 const create=section("新規企業の設立",!state.companies.length);
 if(state.companies.length<MAX_PLAYER_COMPANIES){
  const name=field(row(create),"企業名","text","");name.maxLength=32;name.placeholder="例：ハート軌道工業";
  const sector=select(row(create),"事業",Object.entries(COMPANY_SECTORS).map(([id,d])=>[id,d.name]));
  const capital=field(row(create),"資本金 UC","number",COMPANY_SECTORS[sector.value].min,COMPANY_SECTORS[sector.value].min,1000000);
  const cost=el("p","",create);
  const submit=button(create,"企業を設立",()=>act("player-company-create",{name:name.value,sector:sector.value,capital:Number(capital.value)}));
  const validate=()=>{const d=COMPANY_SECTORS[sector.value],n=Number(capital.value);cost.textContent="最低資本金 "+fmt(d.min)+" UC・登録料 "+fmt(COMPANY_FEE)+" UC ／ 支払 "+fmt(n+COMPANY_FEE)+" UC";submit.disabled=name.value.trim().length<2||!Number.isSafeInteger(n)||n<d.min||n>1000000||n+COMPANY_FEE>ledger.market.balance;};
  sector.onchange=()=>{const d=COMPANY_SECTORS[sector.value];capital.min=String(d.min);capital.value=String(d.min);validate();};name.oninput=capital.oninput=validate;validate();
 }else el("p","登録可能な会社数の上限です。",create);
 for(const c of state.companies){
  const d=COMPANY_SECTORS[c.sector],company=section(c.name+" ｜ "+fmt(c.cash)+" UC",true);
  const live=()=>ledger.market.stationCity.playerCompanies.companies.find(q=>q.id===c.id);
  el("p",d.name+" ｜ "+(c.operating?"営業中":"資金不足・休業")+" ｜ "+c.periods+"期",company);
  el("p","会社資金 "+fmt(c.cash)+" UC ／ 評価額（ゲーム内） "+fmt(companyValue(c))+" UC",company);
  el("p","あなた "+pct(playerCompanyStake(c))+" ｜ ハート氏 "+pct(investorCompanyStake(c))+" ｜ 1株 "+fmt(companySharePrice(c))+" UC",company);
  el("p","売上 "+fmt(c.revenue)+" UC ／ 費用 "+fmt(c.expenses)+" UC ／ 利益 "+fmt(c.profit)+" UC",company);
  el("p","設備能力 "+c.equipment+"段階 ｜ 連続黒字 "+c.profitStreak+"期",company);
  el("p","累計自己出資 "+fmt(c.playerCapital)+" UC ／ ハート氏からの累計出資 "+fmt(c.investorCapital)+" UC",company);
  el("p","累計配当：あなた "+fmt(c.playerDividends)+" UC ／ ハート氏 "+fmt(c.investorDividends)+" UC",company);
  const management=row(company),policy=select(management,"経営方針",Object.entries(COMPANY_POLICIES));policy.value=c.policy;
  button(management,"変更",()=>act("player-company-policy",{id:c.id,policy:policy.value}));
  const equipment=row(company),upgrade=companyUpgradeCost(c);
  button(equipment,"設備投資 "+fmt(upgrade)+" UC",()=>act("player-company-upgrade",{id:c.id}),c.equipment>=20||c.cash-upgrade<d.cost*2);
  button(equipment,c.payout?"利益留保へ切替":"配当を開始",()=>act("player-company-payout",{id:c.id,enabled:!c.payout}));
  el("p",c.payout?"利益の一部を持株比率に応じて分配します。":"現在は利益を会社に留保します。",company);
  const fund=row(company),own=field(fund,"自己資金 UC","number",1000,100,1000000);
  button(fund,"追加出資",()=>act("player-company-deposit",{id:c.id,amount:Number(own.value)}));
  const advice=el("p","ハート氏：「"+playerCompanyBoardAdvice(c)+"」",company);advice.style.cssText="border-left:3px solid #d0b474;padding-left:8px";
  const pitch=row(company),amount=field(pitch,"希望出資額 UC","number",5000,1000,50000);
  const quote=el("p","",company);let approved=null;
  const accept=button(company,"提示条件で出資を受ける",()=>{if(!approved)return;act("player-company-invest",{id:c.id,amount:Number(amount.value),token:approved.token});},true);
  const evaluate=()=>{approved=quotePlayerCompanyInvestment(live(),ledger.market.stationCity.enterprise,Number(amount.value));accept.disabled=!approved.ok;quote.textContent=approved.ok?"提示額 "+fmt(approved.amount)+" UC ｜ 出資後のハート氏持株 "+pct(approved.stake)+" ｜ あなた "+pct(1-approved.stake):approved.message;};
  button(pitch,"出資条件を確認",evaluate);amount.oninput=()=>{approved=null;accept.disabled=true;quote.textContent="出資条件を確認してください";};evaluate();
 }
}
