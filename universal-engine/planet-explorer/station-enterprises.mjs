// Fictional, local single-player UC economy. No external prices or investments.
export const INVESTOR_ID="investor-hart";
export const INVESTOR_NAME="オーウェン・ベケット";
export const ENTERPRISE_PERIOD_SECONDS=60;
export const INVESTOR_START_UC=2000000;
const MAX=1_000_000_000, FOUNDER_SHARES=1000, MAX_INVESTOR_SHARES=960;
const spec=(name,sector,cash,shares,sales,cost)=>Object.freeze({name,sector,cash,shares,sales,cost});
export const STATION_ENTERPRISES=Object.freeze({
 market:spec("生活用品店","生活・小売",80000,300,10500,7200),
 cafe:spec("星見カフェ","飲食",45000,350,8000,4900),
 hardware:spec("資材・部品商","工業資材",180000,280,23000,16000),
 book:spec("書籍・雑貨店","文化・小売",50000,180,5200,3400),
 bakery:spec("軌道ベーカリー","食品製造",80000,400,13000,8400),
 "garden-shop":spec("園芸・水耕用品店","食料・水耕",130000,440,18000,12500),
 electronics:spec("電子機器店","電子技術",190000,350,29000,20800),
 diner:spec("セレス食堂","飲食",70000,220,11500,8100),
 engineering:spec("技術者ギルド","設備・設計",220000,480,34000,25200),
 logistics:spec("物流サービスセンター","物流・輸送",240000,450,39000,27500),
 hotel:spec("オービタルホテル","宿泊",150000,260,20000,14800),
 energy:spec("スターウェイ・エナジー","エネルギー",520000,420,78000,52000),
 insurance:spec("スターウェイ・アシュアランス","保険",450000,400,52000,32000),
 manufacturing:spec("スターウェイ精密製造","製造",420000,420,66000,44000),
 shipbuilding:spec("スターウェイ造船","製造・造船",650000,460,96000,68000),
 investment:spec("スターウェイ・キャピタル","投資",600000,460,48000,26000),
 bank:spec("スターウェイ銀行","金融",850000,450,65000,39000)
});
export const ENTERPRISE_POLICIES=Object.freeze({stable:"安定経営・配当",expand:"設備・事業拡張",efficient:"原価・運営改善",rescue:"資金・経営再建"});
const int=(n,min,max,fallback)=>Number.isSafeInteger(n)&&n>=min&&n<=max?n:fallback;
const capped=n=>Math.min(MAX,Math.max(0,Math.round(n)));
const initialPrice=100;
const initialContribution=Object.values(STATION_ENTERPRISES).reduce((a,b)=>a+b.shares*initialPrice,0);
function restoreCompany(d,raw){
 const c={cash:d.cash+d.shares*initialPrice,shares:d.shares,invested:d.shares*initialPrice,storeSales:0,contractSales:0,contractExpenses:0,externalShares:0,pendingExternalDividend:0,revenue:0,expenses:0,profit:0,equipment:0,lastInjection:0,lastDividend:0,totalDividends:0,policy:"stable"};
 for(const k of ["cash","invested","storeSales","contractSales","contractExpenses","externalShares","pendingExternalDividend","revenue","expenses","lastInjection","lastDividend","totalDividends"])c[k]=int(raw?.[k],0,MAX,c[k]);
 c.shares=int(raw?.shares,0,MAX_INVESTOR_SHARES,c.shares);
 c.profit=int(raw?.profit,-MAX,MAX,0);c.equipment=int(raw?.equipment,0,30,0);
 if(Object.hasOwn(ENTERPRISE_POLICIES,raw?.policy))c.policy=raw.policy;
 return c;
}
export function restoreEnterpriseEconomy(raw){
 return {version:1,period:int(raw?.period,0,1000000,0),cash:int(raw?.cash,0,MAX,INVESTOR_START_UC-initialContribution),
  dividends:int(raw?.dividends,0,MAX,0),companies:Object.fromEntries(Object.entries(STATION_ENTERPRISES).map(([id,d])=>[id,restoreCompany(d,raw?.companies?.[id])]))};
}
export const enterpriseStake=c=>c.shares/(FOUNDER_SHARES+c.shares+(c.externalShares||0));
export function enterprisePortfolio(e){
 return Object.entries(STATION_ENTERPRISES).map(([id,def])=>{const c=e.companies[id];return {id,...def,...c,stake:enterpriseStake(c),policyLabel:ENTERPRISE_POLICIES[c.policy]};});
}
// Record the real station shop purchase inside the same transaction as the
// player wallet and inventory, not in a separate write or with fictional revenue.
export function recordEnterpriseSale(e,shop,amount){
 const c=e.companies[shop];
 if(!c||!Number.isSafeInteger(amount)||amount<=0||c.cash+amount>MAX||c.storeSales+amount>MAX)return false;
 c.cash+=amount;c.storeSales+=amount;return true;
}
function invest(e,c,limit){
 const price=Math.max(50,Math.floor(c.cash/(FOUNDER_SHARES+c.shares+(c.externalShares||0))));
 const shares=Math.min(MAX_INVESTOR_SHARES-c.shares,Math.floor(Math.min(limit,e.cash,MAX-c.cash,MAX-c.invested)/price));
 if(shares<=0)return 0;
 const amount=shares*price;e.cash-=amount;c.cash+=amount;c.shares+=shares;c.invested+=amount;return amount;
}
function spend(c,cost){
 const actual=Math.max(0,Math.min(c.cash,Math.round(cost)));c.cash-=actual;return actual;
}
// One discrete settlement: NPC demand and operating costs are generated
// deterministically; shop purchases are separately counted and never duplicated.
export function advanceEnterpriseEconomy(e,stock,goods){
 if(e.period>=1000000)return false;
 e.period++;
 for(const [i,[id,d]] of Object.entries(STATION_ENTERPRISES).entries()){
  const c=e.companies[id],cycle=((e.period*17+i*13)%21-10)/100;
  const efficiency=(c.policy==="efficient"||c.policy==="rescue") ? .85 : 1;
  const npc=Math.min(MAX-c.cash,Math.max(0,Math.round(d.sales*(1+cycle+c.equipment*.035)*(c.policy==="expand"?1.06:1))));
  c.cash+=npc;let costs=spend(c,d.cost*efficiency*(1+Math.abs(cycle)*.35));
  // Replenish actual shop stock; no goods are created if the business lacks UC.
  for(const [key,g] of Object.entries(goods))if(g.shop===id&&stock[key]<g.stock){
   const unitCost=Math.max(1,Math.ceil(g.price*.55)),qty=Math.min(g.stock-stock[key],Math.floor(c.cash/unitCost));
   if(qty>0){stock[key]+=qty;costs+=spend(c,qty*unitCost);}
  }
  if(c.policy==="expand"&&c.equipment<30&&c.cash>d.cost*6+8000){
   costs+=spend(c,8000);c.equipment++;
  }
  c.revenue=capped(npc+c.storeSales+c.contractSales);c.expenses=capped(costs+c.contractExpenses);c.profit=c.revenue-c.expenses;c.storeSales=0;c.contractSales=0;c.contractExpenses=0;
  c.lastInjection=0;c.lastDividend=0;
  // Board decision based on finances, not the player balance.
  if(c.cash<d.cost*5){c.policy="rescue";c.lastInjection=invest(e,c,Math.max(0,d.cost*7-c.cash));}
  else if(c.profit<0){c.policy="efficient";}
  else if(c.profit>d.sales*.14&&c.equipment<30&&(e.period+i)%3===0){
   c.policy="expand";c.lastInjection=invest(e,c,15000);
  }else{
   c.policy="stable";
   const payment=Math.max(0,Math.min(Math.floor(c.profit*.25),c.cash-d.cost*5));
   // Limit distribution if the investor wallet is full; founders receive the remainder.
   const received=Math.min(MAX-e.cash,Math.floor(payment*enterpriseStake(c)));
   const external=Math.min(MAX-c.pendingExternalDividend,Math.floor(payment*c.externalShares/(FOUNDER_SHARES+c.shares+(c.externalShares||0))));
   if(payment>0&&(received>0||external>0)){c.cash-=payment;e.cash+=received;e.dividends=capped(e.dividends+received);c.lastDividend=received;c.totalDividends=capped(c.totalDividends+received);c.pendingExternalDividend+=external;}
  }
 }
 return true;
}
export function investorDialogue(e,topic){
 const portfolio=enterprisePortfolio(e),good=portfolio.filter(c=>c.profit>0).length,expanding=portfolio.filter(c=>c.policy==="expand").length;
 const money=n=>n.toLocaleString("ja-JP");
 if(topic==="investment")return portfolio.length+"社に出資しています。私の手元資金は "+money(e.cash)+" UC。長く価値を生む事業を選びます。";
 if(topic==="management")return "取締役として資金繰りと設備計画を見ています。現在"+expanding+"社で事業拡張を判断しています。利益が出ない場合は原価を先に見直します。";
 if(topic==="news")return e.period?"第"+e.period+"期は"+good+"社が黒字です。累計で "+money(e.dividends)+" UC の配当を受け取りました。":"各社の最初の決算を準備しています。";
 return null;
}
