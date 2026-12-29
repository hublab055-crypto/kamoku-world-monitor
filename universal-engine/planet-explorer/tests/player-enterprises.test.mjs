import test from "node:test";
import assert from "node:assert/strict";
import {INVESTOR_ID} from "../station-enterprises.mjs";
import {COMPANY_FEE,restorePlayerCompanies,quotePlayerCompanyInvestment,investorCompanyStake,companyUpgradeCost,advancePlayerCompanies} from "../player-enterprises.mjs";
import {restoreCityMarket,stationCityAction} from "../station-city-market.mjs";
import {showCityPanel} from "../station-city-ui.mjs";
import {cityResidents} from "../station-city.mjs";
const fixture=(balance=10000)=>({balance,stationCity:restoreCityMarket()});
const act=(m,a,args={},persist)=>stationCityAction(m,a,args,persist);
const create=(m,name="軌道カフェ")=>act(m,"player-company-create",{name,sector:"cafe",capital:5000});
const company=m=>m.stationCity.playerCompanies.companies[0];
const tick=(m,n=1)=>{for(let i=0;i<n;i++)assert.ok(act(m,"enterprise-period").ok);};
test("foundation transfers capital from the player, with registration fee and old save compatibility",()=>{
 const m=fixture();assert.equal(m.stationCity.playerCompanies.companies.length,0);
 assert.ok(create(m).ok);assert.equal(m.balance,10000-5000-COMPANY_FEE);
 assert.equal(company(m).cash,5000);assert.equal(company(m).playerShares,1000);assert.equal(company(m).investorShares,0);
 const before=JSON.stringify(m);assert.equal(create(m).ok,false);assert.equal(create(m,"別会社").ok,false);assert.equal(JSON.stringify(m),before);
 const richer=fixture(50000),bad=JSON.stringify(richer);assert.equal(act(richer,"player-company-create",{name:"不成立",sector:"cafe",capital:5000},()=>{throw Error("quota");}).ok,false);assert.equal(JSON.stringify(richer),bad);
 assert.deepEqual(restoreCityMarket(JSON.parse(JSON.stringify(m.stationCity))),m.stationCity);
});
test("investor requires two actual profitable periods, then transfers UC into the company for minority shares",()=>{
 const m=fixture();assert.ok(create(m).ok);
 assert.equal(quotePlayerCompanyInvestment(company(m),m.stationCity.enterprise,5000).ok,false);
 tick(m,2);const c=company(m),e=m.stationCity.enterprise,q=quotePlayerCompanyInvestment(c,e,5000);
 assert.ok(q.ok,q.message);assert.ok(q.stake<=.49);assert.equal(c.profitStreak,2);
 const before={player:m.balance,investor:e.cash,cash:c.cash};
 assert.ok(act(m,"player-company-invest",{id:c.id,amount:5000,token:q.token}).ok);
 assert.equal(m.balance,before.player);assert.equal(m.stationCity.enterprise.cash,before.investor-q.amount);
 assert.equal(company(m).cash,before.cash+q.amount);assert.equal(company(m).investorShares,q.shares);
 assert.equal(company(m).investorCapital,q.amount);
 assert.ok(investorCompanyStake(company(m))<.5);
 assert.match(act(m,"chat",{npc:INVESTOR_ID,topic:"investment"}).message,/あなたの会社にも1社/);
 const snap=JSON.stringify(m);assert.equal(act(m,"player-company-invest",{id:c.id,amount:5000,token:q.token}).ok,false);assert.equal(JSON.stringify(m),snap);
});
test("quote expiry and saving failure cannot move either wallet",()=>{
 const m=fixture(30000);create(m);tick(m,2);let c=company(m),q=quotePlayerCompanyInvestment(c,m.stationCity.enterprise,5000);assert.ok(q.ok);
 tick(m);const b=JSON.stringify(m);assert.equal(act(m,"player-company-invest",{id:c.id,amount:5000,token:q.token}).ok,false);assert.equal(JSON.stringify(m),b);
 c=company(m);q=quotePlayerCompanyInvestment(c,m.stationCity.enterprise,5000);assert.ok(q.ok);
 assert.equal(act(m,"player-company-invest",{id:c.id,amount:5000,token:q.token},()=>{throw Error("disk");}).ok,false);assert.equal(JSON.stringify(m),b);
});
test("management, equipment and owner stock issuance use the correct wallets",()=>{
 const m=fixture(30000);create(m);tick(m,2);let c=company(m),q=quotePlayerCompanyInvestment(c,m.stationCity.enterprise,6000);assert.ok(q.ok);assert.ok(act(m,"player-company-invest",{id:c.id,amount:6000,token:q.token}).ok);
 c=company(m);const before=investorCompanyStake(c),player=m.balance,cash=c.cash;
 assert.ok(act(m,"player-company-deposit",{id:c.id,amount:1000}).ok);
 const paid=player-m.balance;assert.ok(paid>0&&paid<=1000);assert.equal(company(m).cash,cash+paid);assert.ok(investorCompanyStake(company(m))<before);
 c=company(m);const fee=companyUpgradeCost(c),personal=m.balance,treasury=c.cash;
 assert.ok(act(m,"player-company-upgrade",{id:c.id}).ok);assert.equal(company(m).cash,treasury-fee);assert.equal(m.balance,personal);assert.equal(company(m).equipment,1);
 assert.ok(act(m,"player-company-policy",{id:c.id,policy:"efficient"}).ok);assert.equal(company(m).policy,"efficient");
 assert.equal(act(m,"player-company-policy",{id:c.id,policy:"invalid"}).ok,false);
});
test("shareholders receive only actual company cash dividends; retain mode leaves personal UC unchanged",()=>{
 const m=fixture(30000);create(m);tick(m,2);let c=company(m),q=quotePlayerCompanyInvestment(c,m.stationCity.enterprise,5000);assert.ok(q.ok);act(m,"player-company-invest",{id:c.id,amount:5000,token:q.token});
 const p=m.balance;tick(m,2);assert.equal(m.balance,p);assert.equal(company(m).playerDividends,0);
 assert.ok(act(m,"player-company-payout",{id:c.id,enabled:true}).ok);
 const before=JSON.parse(JSON.stringify(m)),e=m.stationCity.enterprise,state=m.stationCity.playerCompanies;
 advancePlayerCompanies(state,e,m,e.period+1);c=company(m);
 const total=c.lastPlayerDividend+c.lastInvestorDividend;
 assert.ok(total>0&&c.lastPlayerDividend>0&&c.lastInvestorDividend>0);
 assert.equal(m.balance,before.balance+c.lastPlayerDividend);assert.equal(e.cash,before.stationCity.enterprise.cash+c.lastInvestorDividend);
 assert.equal(c.cash,before.stationCity.playerCompanies.companies[0].cash+c.revenue-c.expenses-total);
 assert.deepEqual(restoreCityMarket(JSON.parse(JSON.stringify(m.stationCity))),m.stationCity);
});
test("underfunded firm stops operations, valid deposits can restart it, and quote cannot exceed 49%",()=>{
 const m=fixture(30000);create(m);company(m).cash=0;tick(m);assert.equal(company(m).operating,false);assert.equal(company(m).revenue,0);
 assert.ok(act(m,"player-company-deposit",{id:company(m).id,amount:6000}).ok);tick(m,2);assert.ok(company(m).operating);
 const q=quotePlayerCompanyInvestment(company(m),m.stationCity.enterprise,50000);
 assert.ok(q.ok&&q.stake<=.49);
 const corrupt=restorePlayerCompanies({companies:[{id:"firm-1",name:"A社",sector:"cafe",cash:-1,playerShares:1000,investorShares:999999}]});
 assert.equal(corrupt.companies[0].cash,0);assert.equal(corrupt.companies[0].investorShares,0);
});
class Elem{
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.textContent="";this.disabled=false;this._value=undefined;}
 append(e){this.children.push(e);}
 get value(){return this._value??(this.tagName==="select"?this.children[0]?.value||"":"");}
 set value(v){this._value=v;}
}
const search=(node,fn)=>fn(node)?node:node.children.map(n=>search(n,fn)).find(Boolean);
test("office UI creates company, refreshes same panel, and refuses stale out-of-range actions",()=>{
 const m=fixture(),n=cityResidents(0).find(n=>n.id===INVESTOR_ID),person={x:n.x-1,z:n.z,elapsed:0},refreshes=[],notifications=[];
 const old=globalThis.document;globalThis.document={createElement:tag=>new Elem(tag)};
 try{
  const host=new Elem("div"),ledger={get market(){return m;},stationCity:(a,args)=>act(m,a,args)};
  let closed=false;showCityPanel(host,{id:"city-company",person,ledger,getPerson:()=>person,notify:s=>notifications.push(s),refresh:x=>refreshes.push(x),close:()=>{closed=true;}});
  const nfield=search(host,e=>e.tagName==="input"&&e.type==="text"),submit=search(host,e=>e.tagName==="button"&&e.textContent==="企業を設立");
  assert.ok(submit.disabled);nfield.value="宇宙サービス";nfield.oninput();assert.equal(submit.disabled,false);submit.onclick();
  assert.equal(company(m).name,"宇宙サービス");assert.deepEqual(refreshes,[undefined]);assert.ok(notifications[0].includes("設立"));
  person.x=0;person.z=-180;const frozen=JSON.stringify(m);submit.onclick();assert.equal(closed,true);assert.equal(JSON.stringify(m),frozen);
 }finally{globalThis.document=old;}
});
