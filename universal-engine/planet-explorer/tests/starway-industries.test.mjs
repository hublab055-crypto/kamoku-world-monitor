import test from "node:test";
import assert from "node:assert/strict";
import {restoreCityMarket,stationCityAction} from "../station-city-market.mjs";
import {outputFor} from "../starway-industries.mjs";
const run=(m,a,args={},ok=true)=>{const r=stationCityAction(m,"starway-"+a,args);assert.equal(r.ok,ok,r.message);return r;};
const op=(m,a,args={},ok=true)=>run(m,"industry-"+a,args,ok);
const s=m=>m.stationCity.starway;
const i=m=>s(m).industries;
const tick=(m,n)=>{for(let t=0;t<n;t++)run(m,"tick",{seconds:5});};
function setup(){
 const m={balance:10000,stationCity:restoreCityMarket()};run(m,"sign",{name:"試験会社",body:"terra"});let j=s(m).jobs[0];run(m,"accept",{id:j.id});run(m,"load",{id:j.id,loadAtPort:true});run(m,"deliver",{id:j.id,body:j.body,destination:j.destination,distance:5});return m;
}
test("industry: mine construction and operation use funds, actual material inputs, staff and saved production",()=>{
 const m=setup();op(m,"build",{type:"mine",site:"terra"});const id=i(m).facilities[0].id;
 op(m,"run",{id},false);tick(m,4);op(m,"auto",{id,enabled:true},false);op(m,"hire-operator");op(m,"auto",{id,enabled:true});tick(m,4);
 assert.equal(i(m).stock.ore,12);assert.equal(i(m).operators,1);op(m,"auto",{id,enabled:false});
 const old=s(m).cash;op(m,"sell",{item:"ore",qty:3});assert.equal(i(m).stock.ore,9);assert.equal(s(m).cash-old,1260);
 op(m,"buy",{item:"metal",qty:1});op(m,"build",{type:"refinery",site:"terra"});tick(m,6);const r=i(m).facilities[1].id;op(m,"run",{id:r},false);op(m,"buy",{item:"energy",qty:3});op(m,"run",{id:r});assert.equal(i(m).stock.ore,3);assert.equal(i(m).stock.energy,0);
 m.stationCity=restoreCityMarket(JSON.parse(JSON.stringify(m.stationCity)));tick(m,4);assert.equal(i(m).stock.parts,2);assert.equal(i(m).stock.metal,4);
});
test("solar plant reserves materials, uses stellar distance, stores electricity and pays from energy buyer",()=>{
 const m=setup();run(m,"loan");op(m,"build",{type:"solar",site:"helios",au:.1},false);op(m,"build",{type:"solar",site:"helios",au:.2},false);
 op(m,"buy",{item:"metal",qty:6});op(m,"buy",{item:"parts",qty:4});op(m,"build",{type:"solar",site:"helios",au:.2});
 assert.equal(i(m).stock.metal,0);tick(m,9);const f=i(m).facilities[0];assert.ok(outputFor(f).energy>outputFor({...f,au:.5}).energy);
 op(m,"run",{id:f.id});tick(m,4);const energy=i(m).stock.energy,buyer=m.stationCity.enterprise.companies.energy.cash;
 op(m,"sell",{item:"energy",qty:energy});assert.equal(i(m).stock.energy,0);assert.equal(m.stationCity.enterprise.companies.energy.cash,buyer-energy*200);
});
test("citizen request requires NPC context, consumes goods and settles once; construction reserves client payment",()=>{
 const m=setup();op(m,"help-accept",{npc:"hana"},false);op(m,"help-accept",{npc:"hana",nearNpc:"hana"});op(m,"help-deliver",{npc:"hana",nearNpc:"hana"},false);op(m,"buy",{item:"goods",qty:2});op(m,"help-deliver",{npc:"hana",nearNpc:"hana"});op(m,"help-deliver",{npc:"hana",nearNpc:"hana"},false);assert.equal(i(m).reputation,10);
 op(m,"buy",{item:"metal",qty:2});op(m,"buy",{item:"parts",qty:1});op(m,"construct",{order:"habitat"});const cash=s(m).cash;tick(m,8);assert.equal(s(m).cash,cash+16000);op(m,"construct",{order:"habitat"},false);
});
test("illegal career risk persists on switching, restricts lawful sales, restitution removes heat",()=>{
 const m=setup();op(m,"illicit",{},false);op(m,"career",{career:"outlaw"});for(let n=0;n<3;n++){op(m,"illicit");tick(m,6);}assert.ok(i(m).heat>=60);op(m,"career",{career:"civilian"});op(m,"buy",{item:"water",qty:1});op(m,"sell",{item:"water",qty:1},false);op(m,"restitution");assert.equal(i(m).heat,0);op(m,"sell",{item:"water",qty:1});
});
