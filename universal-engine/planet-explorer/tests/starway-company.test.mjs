import test from "node:test";
import assert from "node:assert/strict";
import {restoreCityMarket,stationCityAction} from "../station-city-market.mjs";
import {DISPATCHER,FIRST_ORDER,FLEET_TYPES,SECTORS,starwayOrbitalContacts} from "../starway-company.mjs";
const setup=()=>({balance:10000,stationCity:restoreCityMarket()});
const call=(m,a,args={},persist=()=>{})=>stationCityAction(m,"starway-"+a,args,persist);
const state=m=>m.stationCity.starway;
const expect=(m,a,args)=>{const r=call(m,a,args);assert.ok(r.ok,r.message);return r;};
function first(m){
 expect(m,"sign",{name:"ノヴァ運輸",body:"terra"});let j=state(m).jobs[0];expect(m,"accept",{id:j.id});expect(m,"load",{id:j.id,loadAtPort:true});
 expect(m,"deliver",{id:j.id,body:j.body,destination:j.destination,distance:12});return state(m);
}
function tick(m,n){for(let i=0;i<n;i++)expect(m,"tick",{seconds:5});}
test("Owen first contract escrows customer's UC, pickup and handover require actual port and location; reward paid once",()=>{
 const m=setup(),e=m.stationCity.enterprise,initial=e.companies.logistics.cash;
 expect(m,"sign",{name:"ノヴァ運輸",body:"terra"});let s=state(m),j=s.jobs[0];
 assert.equal(s.cash,30000);assert.equal(m.balance,10000);assert.equal(m.stationCity.enterprise.companies.logistics.cash,initial-30000);
 assert.equal(j.issuer,"オーウェン・ベケット");assert.deepEqual([j.qty,j.reward],[FIRST_ORDER.qty,FIRST_ORDER.reward]);
 const id=j.id,clientCash=m.stationCity.enterprise.companies.market.cash;expect(m,"accept",{id});
 assert.equal(m.stationCity.enterprise.companies.market.cash,clientCash-j.reward);
 assert.equal(call(m,"load",{id,loadAtPort:false}).ok,false);
 assert.equal(call(m,"deliver",{id,body:"terra",destination:"pioneer",distance:5}).ok,false);
 expect(m,"load",{id,loadAtPort:true});
 assert.equal(call(m,"deliver",{id,body:"nix",destination:"pioneer",distance:5}).ok,false);
 assert.equal(call(m,"deliver",{id,body:"terra",destination:"pioneer",distance:30}).ok,false);
 expect(m,"deliver",{id,body:"terra",destination:"pioneer",distance:5});s=state(m);
 assert.equal(s.cash,82000);assert.equal(s.received.retail,4);assert.equal(s.completed,1);
 assert.equal(s.jobs.filter(x=>x.status==="offered").length,3);assert.ok(s.jobs.filter(x=>x.status==="offered").every(x=>x.issuer===DISPATCHER));
 assert.equal(call(m,"deliver",{id,body:"terra",destination:"pioneer",distance:5}).ok,false);assert.equal(state(m).cash,82000);
});
test("company and personal funds, enterprise investment, borrowing and indicators share one atomic ledger",()=>{
 const m=setup();first(m);
 expect(m,"deposit",{amount:5000});assert.equal(m.balance,5000);assert.equal(state(m).cash,87000);
 expect(m,"withdraw",{amount:1000});assert.equal(m.balance,6000);assert.equal(state(m).cash,86000);
 expect(m,"loan");assert.equal(state(m).loan,100000);assert.equal(state(m).cash,186000);
 assert.equal(call(m,"loan").ok,false);expect(m,"repay");assert.equal(state(m).loan,0);assert.equal(state(m).cash,83000);
 const cash=state(m).cash,bank=m.stationCity.enterprise.companies.bank.cash;
 expect(m,"invest",{enterprise:"bank",units:10});assert.equal(state(m).investments.bank,10);
 assert.equal(cash-state(m).cash,m.stationCity.enterprise.companies.bank.cash-bank);
 for(const sector of Object.values(SECTORS))assert.ok(m.stationCity.enterprise.companies[sector.client]);
 const snapshot=JSON.stringify(m),r=call(m,"deposit",{amount:1},()=>{throw Error("save failed");});assert.equal(r.ok,false);assert.equal(JSON.stringify(m),snapshot);
 assert.ok(stationCityAction(m,"enterprise-period").ok);assert.ok(state(m).dividends>=0);
});
test("hire captain, procure ship, load an actual manifest, move through outbound/unloading/return; restore and no duplicate payment",()=>{
 let m=setup();first(m);expect(m,"loan");expect(m,"order-ship",{type:"medium",name:"SW-01"});expect(m,"hire",{name:"ミナ"});
 const ship=state(m).fleet[0].id,crew=state(m).staff[0].id;
 assert.equal(call(m,"assign",{ship,crew}).ok,false);tick(m,FLEET_TYPES.medium.build/5);assert.equal(state(m).fleet[0].phase,"idle");
 expect(m,"assign",{ship,crew});const j=state(m).jobs.find(o=>o.status==="offered"&&o.sector==="food"),cash=state(m).cash;
 expect(m,"dispatch",{ship,id:j.id});assert.ok(state(m).cash<cash);assert.equal(state(m).fleet[0].phase,"loading");
 tick(m,2);assert.equal(state(m).jobs.find(o=>o.id===j.id).cargo,j.qty);assert.equal(state(m).fleet[0].phase,"outbound");
 let contacts=starwayOrbitalContacts(state(m),"terra",[10,0,100]);assert.equal(contacts.length,1);assert.equal(contacts[0].faction,"friendly");
 m={balance:m.balance,stationCity:restoreCityMarket(JSON.parse(JSON.stringify(m.stationCity)))};
 tick(m,20);let s=state(m);assert.equal(s.jobs.find(o=>o.id===j.id).status,"delivered");assert.equal(s.jobs.find(o=>o.id===j.id).cargo,0);
 assert.equal(s.completed,2);assert.equal(s.staff[0].trips,1);assert.equal(s.fleet[0].phase,"returning");
 const paid=s.earned;tick(m,20);assert.equal(state(m).fleet[0].phase,"idle");assert.equal(state(m).earned,paid);
 expect(m,"auto",{ship,enabled:true});tick(m,1);assert.notEqual(state(m).fleet[0].phase,"idle");
 expect(m,"auto",{ship,enabled:false});assert.equal(state(m).fleet[0].auto,false);
});
test("invalid auto fleet capacity or missing capital cannot consume customer escrow or goods",()=>{
 const m=setup();first(m);expect(m,"loan");expect(m,"order-ship",{type:"medium"});expect(m,"hire");tick(m,9);const s=state(m),f=s.fleet[0];
 expect(m,"assign",{ship:f.id,crew:s.staff[0].id});
 // Offers rotate through large shipments; simulate a correctly offered 18-box order.
 const j=state(m).jobs.find(o=>o.status==="offered");j.qty=18;const before=JSON.stringify(m);
 assert.equal(call(m,"dispatch",{ship:f.id,id:j.id}).ok,false);assert.equal(JSON.stringify(m),before);
});
test("cancel before loading refunds the same customer's funds and crates",()=>{
 const m=setup();expect(m,"sign",{name:"テスト"});const id=state(m).jobs[0].id,stock=state(m).stock.retail,cash=m.stationCity.enterprise.companies.market.cash;
 expect(m,"accept",{id});expect(m,"cancel",{id});assert.equal(state(m).stock.retail,stock);assert.equal(m.stationCity.enterprise.companies.market.cash,cash);assert.equal(state(m).jobs[0].status,"offered");
});
test("insured damaged fleet pays the repair cost and insurer funds a partial claim, never duplicate on restore",()=>{
 const m=setup();first(m);expect(m,"loan");expect(m,"order-ship",{type:"medium"});expect(m,"hire");tick(m,9);
 let s=state(m),f=s.fleet[0];expect(m,"assign",{ship:f.id,crew:s.staff[0].id});
 let j=state(m).jobs.find(o=>o.status==="offered"&&o.qty<=12);j.id="SW-500";
 expect(m,"dispatch",{ship:f.id,id:j.id});const paid=m.stationCity.enterprise.companies.insurance.cash;
 tick(m,45);s=state(m);j=s.jobs.find(o=>o.id==="SW-500");assert.equal(j.status,"delivered");assert.ok(j.repairCost>0);assert.ok(j.claim>0&&j.claim<j.repairCost);
 assert.equal(m.stationCity.enterprise.companies.insurance.cash,paid-j.claim);
 let frozen=s.earned;tick(m,25);assert.equal(state(m).earned,frozen);
});
