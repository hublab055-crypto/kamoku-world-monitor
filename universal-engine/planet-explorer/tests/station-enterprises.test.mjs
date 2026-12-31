import test from "node:test";
import assert from "node:assert/strict";
import {INVESTOR_ID,INVESTOR_START_UC,STATION_ENTERPRISES,restoreEnterpriseEconomy,enterprisePortfolio,advanceEnterpriseEconomy} from "../station-enterprises.mjs";
import {CITY_NPCS,cityResidents,cityNearby,beginCityChat} from "../station-city.mjs";
import {portAvatarProfile} from "../port-avatar-profiles.mjs";
import {CITY_GOODS,restoreCityMarket,stationCityAction} from "../station-city-market.mjs";
const fixture=()=>({balance:10000,stationCity:restoreCityMarket()});
test("the investor has a separate UC wallet and funded shares in seventeen actual station businesses",()=>{
 const e=restoreEnterpriseEconomy(),portfolio=enterprisePortfolio(e);
 assert.equal(portfolio.length,17);
 for(const k of ['energy','insurance','manufacturing','shipbuilding','investment','bank'])assert.ok(portfolio.some(p=>p.id===k));
 assert.equal(e.cash+portfolio.reduce((sum,c)=>sum+c.invested,0),INVESTOR_START_UC);
 for(const c of portfolio){assert.ok(c.stake>0&&c.stake<.5);assert.ok(c.cash>=STATION_ENTERPRISES[c.id].cash);}
});
test("elder investor NPC is reachable in the office, has persistent dialogue and a senior avatar",()=>{
 assert.ok(CITY_NPCS.some(n=>n.id===INVESTOR_ID));
 const investor=cityResidents(500).find(n=>n.id===INVESTOR_ID);
 const person={x:investor.x-1,z:investor.z,elapsed:500};
 assert.ok(cityNearby(person).find(n=>n.npc===INVESTOR_ID).available);
 assert.ok(beginCityChat(person,INVESTOR_ID));
 assert.equal(portAvatarProfile(INVESTOR_ID).model,"type16");
 const market=fixture();
 assert.match(stationCityAction(market,"chat",{npc:INVESTOR_ID,topic:"investment"}).message,/17社/);
 assert.match(stationCityAction(market,"chat",{npc:INVESTOR_ID,topic:"management"}).message,/取締役/);
 assert.equal(market.stationCity.social[INVESTOR_ID],2);
 assert.equal(stationCityAction(market,"chat",{npc:"mio",topic:"investment"}).ok,false);
});
test("a real player purchase credits the correct business and does not touch investor funds",()=>{
 const m=fixture(),before=m.stationCity.enterprise.companies.cafe.cash,investor=m.stationCity.enterprise.cash;
 assert.ok(stationCityAction(m,"buy",{id:"coffee",shop:"cafe",quantity:2}).ok);
 assert.equal(m.balance,9860);assert.equal(m.stationCity.enterprise.companies.cafe.cash,before+140);
 assert.equal(m.stationCity.enterprise.companies.cafe.storeSales,140);assert.equal(m.stationCity.enterprise.cash,investor);
 const snapshot=JSON.stringify(m);
 assert.equal(stationCityAction(m,"buy",{id:"coffee",shop:"cafe"},()=>{throw Error("quota");}).ok,false);
 assert.equal(JSON.stringify(m),snapshot);
});
test("autonomous board decisions reinvest, improve equipment, restock and pay dividends without player UC",()=>{
 const m=fixture();m.stationCity.stock.coffee=0;
 const e0=JSON.parse(JSON.stringify(m.stationCity.enterprise));
 for(let i=0;i<12;i++)assert.ok(stationCityAction(m,"enterprise-period").ok);
 const e=m.stationCity.enterprise,portfolio=enterprisePortfolio(e);
 assert.equal(m.balance,10000);assert.equal(e.period,12);
 assert.equal(m.stationCity.stock.coffee,CITY_GOODS.coffee.stock);
 assert.ok(portfolio.some(c=>c.equipment>0));
 assert.ok(portfolio.some(c=>c.invested>e0.companies[c.id].invested));
 assert.ok(e.dividends>0);
 assert.ok(portfolio.every(c=>c.cash>=0&&c.stake<.5&&c.revenue>=0&&c.expenses>=0));
 assert.deepEqual(restoreCityMarket(JSON.parse(JSON.stringify(m.stationCity))),m.stationCity);
 const after=JSON.stringify(m);
 assert.equal(stationCityAction(m,"enterprise-period",{},()=>{throw Error("disk");}).ok,false);
 assert.equal(JSON.stringify(m),after);
});
test("loss of capital triggers actual rescue investment, bounded share issue and deterministic settlement",()=>{
 let e=restoreEnterpriseEconomy(),stock=restoreCityMarket().stock;
 e.companies.cafe.cash=0;
 const before=JSON.parse(JSON.stringify(e)),copy=JSON.parse(JSON.stringify(e)),s=JSON.parse(JSON.stringify(stock));
 advanceEnterpriseEconomy(e,stock,CITY_GOODS);advanceEnterpriseEconomy(copy,s,CITY_GOODS);
 assert.deepEqual(e,copy);assert.deepEqual(stock,s);
 assert.equal(e.companies.cafe.policy,"rescue");assert.ok(e.companies.cafe.lastInjection>0);
 assert.ok(e.companies.cafe.shares>before.companies.cafe.shares);
 const unfunded=restoreEnterpriseEconomy({cash:0,companies:{cafe:{cash:0,shares:960}}});
 const out=restoreCityMarket().stock;out.coffee=0;advanceEnterpriseEconomy(unfunded,out,CITY_GOODS);
 assert.equal(unfunded.companies.cafe.shares,960);assert.ok(unfunded.companies.cafe.cash>=0);
});

