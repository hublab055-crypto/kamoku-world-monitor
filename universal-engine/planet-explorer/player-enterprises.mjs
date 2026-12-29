// Completely fictional single-player UC company accounting.
export const COMPANY_FEE=500,MAX_PLAYER_COMPANIES=5;
const MAX=1_000_000_000,MAX_EQUIPMENT=20;
const spec=(name,min,revenue,cost)=>Object.freeze({name,min,revenue,cost});
export const COMPANY_SECTORS=Object.freeze({
 cafe:spec("小規模飲食・サービス",5000,1600,1050),
 retail:spec("生活用品・小売",6000,1850,1250),
 hydro:spec("水耕栽培・食品生産",8000,2400,1630),
 factory:spec("機械加工・技術サービス",12000,3500,2400),
 logistics:spec("貨物・物流サービス",15000,4150,2900)
});
export const COMPANY_POLICIES=Object.freeze({stable:"安定経営",expand:"事業拡大",efficient:"コスト改善"});
const safe=(n,a,b,f)=>Number.isSafeInteger(n)&&n>=a&&n<=b?n:f;
const cleanName=s=>typeof s==="string"?s.trim().replace(/[\x00-\x1f\x7f]/g,"").slice(0,32):"";
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const clip=n=>Math.max(0,Math.min(MAX,Math.round(n)));
const fields=["cash","playerCapital","investorCapital","revenue","expenses","equipmentCost","playerDividends","investorDividends","lastPlayerDividend","lastInvestorDividend"];
function restoreCompany(raw){
 const id=raw?.id,name=cleanName(raw?.name);
 if(!/^firm-[1-9]\d{0,7}$/.test(id||"")||!name||!Object.hasOwn(COMPANY_SECTORS,raw?.sector))return null;
 const c={id,name,sector:raw.sector,cash:0,playerCapital:0,investorCapital:0,revenue:0,expenses:0,profit:0,equipment:0,equipmentCost:0,periods:0,profitStreak:0,playerShares:1000,investorShares:0,playerDividends:0,investorDividends:0,lastPlayerDividend:0,lastInvestorDividend:0,policy:"stable",payout:false,operating:true};
 for(const k of fields)c[k]=safe(raw[k],0,MAX,c[k]);
 c.playerShares=safe(raw.playerShares,1000,MAX,1000);
 c.investorShares=safe(raw.investorShares,0,Math.floor(c.playerShares*49/51),0);
 c.profit=safe(raw.profit,-MAX,MAX,0);c.equipment=safe(raw.equipment,0,MAX_EQUIPMENT,0);
 c.periods=safe(raw.periods,0,1000000,0);c.profitStreak=safe(raw.profitStreak,0,c.periods,0);
 if(Object.hasOwn(COMPANY_POLICIES,raw.policy))c.policy=raw.policy;
 c.payout=raw.payout===true;c.operating=raw.operating!==false;return c;
}
export function restorePlayerCompanies(raw){
 const companies=[],ids=new Set(),names=new Set();
 for(const row of Array.isArray(raw?.companies)?raw.companies:[]){
  const c=restoreCompany(row);if(!c||ids.has(c.id)||names.has(c.name)||companies.length>=MAX_PLAYER_COMPANIES)continue;
  ids.add(c.id);names.add(c.name);companies.push(c);
 }
 const high=Math.max(0,...companies.map(c=>Number(c.id.slice(5))));
 return {version:1,nextId:Math.max(high+1,safe(raw?.nextId,1,99999999,1)),companies};
}
export const investorCompanyStake=c=>c.investorShares/(c.playerShares+c.investorShares);
export const playerCompanyStake=c=>1-investorCompanyStake(c);
export const companyValue=c=>Math.max(1000,Math.min(MAX,c.cash+Math.round(c.equipmentCost*.7)+Math.max(0,c.profit)*4));
export const companySharePrice=c=>Math.max(1,Math.ceil(companyValue(c)/(c.playerShares+c.investorShares)));
export const companyUpgradeCost=c=>2500+c.equipment*1500;
const deny=message=>({ok:false,message});
export function quotePlayerCompanyInvestment(c,investor,requested){
 if(!c||!investor||!integer(requested,1000,50000))return deny("希望出資額は1,000〜50,000 UC");
 if(c.periods<2||c.profitStreak<2||c.profit<=0)return deny("2期連続の黒字実績が必要です");
 if(!c.operating)return deny("会社の資金繰りを改善してください");
 const price=companySharePrice(c),cap=Math.floor(c.playerShares*49/51)-c.investorShares;
 const shares=Math.min(cap,Math.floor(Math.min(requested,investor.cash,MAX-c.cash,MAX-c.investorCapital)/price));
 const amount=price*shares;
 if(shares<=0||amount<1000)return deny("投資家資金または持株上限のため出資できません");
 const stake=(c.investorShares+shares)/(c.playerShares+c.investorShares+shares);
 return {ok:true,amount,shares,stake,valuation:companyValue(c),token:[c.id,c.periods,c.cash,c.equipmentCost,c.profit,c.playerShares,c.investorShares,investor.cash,requested,price,shares].join(":")};
}
const fail=message=>{throw Error(message);};
function debitWallet(m,n){
 if(!integer(m.balance,0,MAX)||m.balance<n)fail("プレイヤーのUC残高不足");
 m.balance-=n;
}
function companyFor(state,id){const c=state.companies.find(c=>c.id===id);if(!c)fail("会社を選択してください");return c;}
export function applyPlayerCompanyAction(state,investor,market,action,args={}){
 if(action==="player-company-create"){
  const name=cleanName(args.name),d=COMPANY_SECTORS[args.sector],capital=args.capital;
  if(!name||name.length<2||name!==String(args.name||"").trim())fail("会社名は2〜32文字で入力してください");
  if(!Object.hasOwn(COMPANY_SECTORS,args.sector)||!integer(capital,d?.min??MAX,1000000))fail("業種と創業資本金を確認してください");
  if(state.companies.length>=MAX_PLAYER_COMPANIES||state.nextId>99999999||state.companies.some(c=>c.name===name))fail("会社数上限または同名企業があります");
  debitWallet(market,capital+COMPANY_FEE);
  const c=restoreCompany({id:"firm-"+state.nextId++,name,sector:args.sector,cash:capital,playerCapital:capital,playerShares:1000});
  state.companies.push(c);return name+" を設立しました（資本金 "+capital+" UC・登録料 "+COMPANY_FEE+" UC）";
 }
 const c=companyFor(state,args.id);
 if(action==="player-company-deposit"){
  const a=args.amount;if(!integer(a,100,1000000)||c.cash+a>MAX||c.playerCapital+a>MAX)fail("追加出資額を確認してください");
  const price=companySharePrice(c),shares=Math.floor(a/price),paid=shares*price;
  if(shares<=0||c.playerShares+shares>MAX)fail("追加出資が1株分に満たないか発行株数の上限です");
  debitWallet(market,paid);c.cash+=paid;c.playerCapital+=paid;c.playerShares+=shares;return "自己資金から追加出資 "+paid+" UC";
 }
 if(action==="player-company-policy"){
  if(!Object.hasOwn(COMPANY_POLICIES,args.policy))fail("経営方針不正");
  c.policy=args.policy;return c.name+"："+COMPANY_POLICIES[c.policy];
 }
 if(action==="player-company-payout"){
  if(typeof args.enabled!=="boolean")fail("配当方針不正");
  c.payout=args.enabled;return c.payout?"利益の一部を株主へ配当":"利益を社内に留保";
 }
 if(action==="player-company-upgrade"){
  const cost=companyUpgradeCost(c),d=COMPANY_SECTORS[c.sector];
  if(c.equipment>=MAX_EQUIPMENT||c.cash-cost<d.cost*2||c.equipmentCost+cost>MAX)fail("設備資金または運転資金の不足");
  c.cash-=cost;c.equipment++;c.equipmentCost+=cost;return "設備投資 "+cost+" UC（生産能力向上）";
 }
 if(action==="player-company-invest"){
  const q=quotePlayerCompanyInvestment(c,investor,args.amount);
  if(!q.ok)fail(q.message);
  if(args.token!==q.token)fail("出資条件が変動しました。最新の提案を確認してください");
  investor.cash-=q.amount;c.cash+=q.amount;c.investorCapital+=q.amount;c.investorShares+=q.shares;
  return "ハート氏の出資 "+q.amount+" UC を受領（持株比率 "+(investorCompanyStake(c)*100).toFixed(1)+"%）";
 }
 fail("企業経営操作不正");
}
// No player cash is created by office actions. Periods simulate NPC customers
// and operating expenses; dividends transfer actual company cash.
export function advancePlayerCompanies(state,investor,market,period){
 for(const [i,c] of state.companies.entries()){
  if(c.periods>=1000000)continue;
  const d=COMPANY_SECTORS[c.sector],phase=((period*13+i*9)%21-10)/100;
  const scale=1+c.equipment*.12,eff=c.policy==="efficient"?.88:c.policy==="expand"?1.16:1;
  const cost=Math.round(d.cost*scale*eff*(1+Math.abs(phase)*.25));
  c.periods++;c.lastPlayerDividend=0;c.lastInvestorDividend=0;c.revenue=0;c.expenses=0;
  if(c.cash<cost){c.profit=0;c.profitStreak=0;c.operating=false;continue;}
  c.operating=true;c.cash-=cost;c.expenses=cost;
  const sales=Math.min(MAX-c.cash,Math.round(d.revenue*scale*(1+phase)*(c.policy==="expand"?1.17:c.policy==="efficient"?.96:1)));
  c.cash+=sales;c.revenue=sales;c.profit=sales-cost;c.profitStreak=c.profit>0?c.profitStreak+1:0;
  if(c.payout&&c.profit>0){
   const amount=Math.floor(Math.max(0,Math.min(Math.floor(c.profit*.35),c.cash-d.cost*scale*3)));
   const inv=Math.floor(amount*investorCompanyStake(c)),owner=amount-inv;
   if(amount>0&&market.balance+owner<=MAX&&investor.cash+inv<=MAX){
    c.cash-=amount;market.balance+=owner;investor.cash+=inv;investor.dividends=clip(investor.dividends+inv);
    c.lastPlayerDividend=owner;c.lastInvestorDividend=inv;c.playerDividends=clip(c.playerDividends+owner);c.investorDividends=clip(c.investorDividends+inv);
   }
  }
 }
}
export function playerCompanyBoardAdvice(c){
 const d=COMPANY_SECTORS[c.sector];
 if(c.cash<d.cost*3)return "まず運転資金を確保してください。設備投資より資金繰りを優先します。";
 if(c.profit<0)return "採算が悪化しています。原価改善を優先しましょう。";
 if(c.periods<2)return "安定した黒字を2期確認できれば、出資を検討します。";
 if(c.equipment<MAX_EQUIPMENT&&c.cash>companyUpgradeCost(c)+d.cost*4)return "余剰資金で段階的に設備能力を増やせます。";
 return "利益を維持し、急激な拡張より長期の成長を優先しましょう。";
}
