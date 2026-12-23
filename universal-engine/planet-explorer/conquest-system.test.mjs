import test from "node:test";
import assert from "node:assert/strict";
import {ConquestSystem,HOLD_SOL,WAVE_AT,contribution} from "./conquest-system.mjs";
import {CarrierGuild} from "./carrier-guild.mjs?v=20261223-defense-watch";
import {restoreMarket,creditCarrierPayroll,tradeWorkshop} from "./workshop-market.mjs";
import {buyIndustrial} from "./uc-catalog.mjs";
import {BattleTest} from "./battle-test.mjs";
import {TownLife,TOWN_WARES} from "./town-life.mjs";
const make=()=>{const g=new CarrierGuild();assert.ok(g.found("新星連盟","✦",0).ok);return g;};
const frame=(g,site,delta,eligible=true)=>g.conquest.advance({body:"terra",site,member:g.data.membership,eligible,delta,day:10});
const defeatWave=g=>{for(const u of g.conquest.active.units)assert.equal(g.conquest.updateUnit(u.id,0,g.data.membership),true);};
test("10 SOL capture requires five defenses, updates only one region, and reports afterward",()=>{
 const g=make(),original=g.conquest.owner("terra","capital"),other=g.conquest.owner("terra","port");
 assert.equal(frame(g,"capital",0).kind,"started");
 for(let i=0;i<5;i++){
  frame(g,"capital",99);assert.equal(g.conquest.active.held,WAVE_AT[i+1]??HOLD_SOL);
  assert.equal(g.conquest.owner("terra","capital"),original);
  // Clock jump and repeat damage cannot complete an uncleared defense.
  assert.equal(frame(g,"capital",99),null);
  defeatWave(g);assert.equal(g.conquest.updateUnit(g.conquest.active.units[0].id,0,g.data.membership),false);
  const event=frame(g,"capital",0);assert.equal(event.kind,i===4?"captured":"wave");
 }
 assert.equal(g.conquest.owner("terra","capital"),g.current.id);
 assert.equal(g.conquest.owner("terra","port"),other);
 assert.equal(g.data.membership.conquests,1);assert.equal(g.data.membership.kills,14);
 assert.equal(g.rate,124);const proof=g.proofs().find(p=>p.kind==="conquest");
 assert.ok(g.claim(proof.id,()=>{throw Error("no extra completion reward")}).ok);
});
test("leaving, changing point or losing eligibility resets continuous occupation; save retains surviving units",()=>{
 const g=make();frame(g,"capital",0);frame(g,"capital",1);
 const id=g.conquest.active.units[0].id;g.conquest.updateUnit(id,17,g.data.membership);
 const restored=new CarrierGuild(g.snapshot());assert.equal(restored.conquest.active.held,1);assert.equal(restored.conquest.active.units[0].hp,17);
 assert.equal(frame(restored,"capital",0,false).kind,"abandoned");
 assert.equal(restored.conquest.active,null);
 frame(restored,"capital",0);assert.equal(restored.conquest.active.held,0);
 assert.equal(frame(restored,"port",0).kind,"abandoned");
});
test("actual battle enemy takes damage and attacks member; killed units remain eliminated after restoration",()=>{
 const b=new BattleTest(),g=make();frame(g,"capital",0);const u=g.conquest.active.units[0],player={x:0,z:0,yaw:0,altitudeM:2.5};
 const e=b.spawn(player,"bandit").enemy;e.conquestAssault=g.conquest.active.id;e.conquestUnit=u.id;e.x=0;e.z=2;
 for(let i=0;i<30;i++)b.advance(.1,player,null,null,{guardTargets:[{id:"guard",x:0,z:2,hp:100}]});
 assert.ok(b.playerHp<100);
 const hit=b.damage(e,200);assert.equal(hit.defeated,true);assert.ok(g.conquest.updateUnit(e.conquestUnit,e.hp,g.data.membership));
 assert.equal(new CarrierGuild(g.snapshot()).conquest.active.units[0].hp,0);
});
test("10000 UC per SOL, contribution, exact wallet high-water mark and rollback",()=>{
 const g=make(),state={market:restoreMarket(null)},credit=(key,through,rate)=>creditCarrierPayroll(state,key,through,rate,()=>{});
 assert.equal(g.payroll(.99,credit),0);assert.equal(g.payroll(1,credit),10000);assert.equal(g.payroll(1,credit),0);
 const stale=g.snapshot();g.data.membership.kills=10;g.data.membership.conquests=1;
 assert.equal(g.wage,12000);assert.equal(g.payroll(2,credit),12000);
 const restored=new CarrierGuild(stale);assert.equal(restored.payroll(2,credit),0);
 assert.equal(state.market.balance,32000);
 const fail=creditCarrierPayroll(state,g.data.membership.payId,3,12000,()=>{throw Error("disk");});assert.equal(fail.ok,false);assert.equal(state.market.balance,32000);
 assert.equal(contribution({kills:999,conquests:999}),200);
});
test("custom faction policy taxes every party, preserves fractions, and changes with ownership",()=>{
 const g=make(),c=g.conquest,owner=g.current.id;
 c.data.points["terra:capital"]={owner};assert.ok(g.setTax(25,20).ok);
 assert.equal(g.setTax(100,20).ok,false);assert.equal(c.setTax("federation",1,1).ok,false);
 const a=c.taxMining("terra","capital",{stone:3},"player"),b=c.taxMining("terra","capital",{stone:1},"player");
 assert.equal(a.net.stone,3);assert.equal(b.net.stone,0);
 assert.equal(c.taxMining("terra","capital",{stone:8},"npc-scout").net.stone,6);
 const q=c.quote("terra","capital","trade",100,"UC","player");assert.equal(q.tax,20);assert.equal(c.treasury(owner).UC,0);c.commit(q);
 assert.equal(c.treasury(owner).UC,20);assert.equal(c.treasury(owner).resources.stone,3);
 c.advanceNPC("terra",["capital"],0);c.advanceNPC("terra",["capital"],2);
 assert.ok(c.treasury(owner).npcTransactions>=2);assert.ok(c.treasury(owner).coin>0);
 assert.equal(c.owner("terra","port")===owner,false);
 const re=new CarrierGuild(g.snapshot());assert.equal(re.conquest.policy(owner).mining,25);
});
test("real town buy/sell and industrial purchases charge tax only on success",()=>{
 const g=make(),c=g.conquest,owner=g.current.id;c.data.points["terra:capital"]={owner};g.setTax(10,25);
 const quote=(gross,unit)=>c.quote("terra","capital","trade",gross,unit,"player"),commit=q=>c.commit(q);
 const town=new TownLife();town.taxQuote=gross=>quote(gross,"coin");town.taxCommit=commit;
 const actions={resources:{stone:0}},life={inventory:{}};
 assert.equal(town.exchange(TOWN_WARES.workshop,"stone","buy",actions,life).delta,-5);
 assert.equal(c.treasury(owner).coin,1);
 town.coins=0;assert.equal(town.exchange(TOWN_WARES.workshop,"stone","buy",actions,life).ok,false);assert.equal(c.treasury(owner).coin,1);
 const state={market:restoreMarket({balance:1000}),stacks:[]};
 assert.equal(buyIndustrial(state,"gasoline",1,{persist:()=>{},taxQuote:gross=>quote(gross,"UC"),taxCommit:commit}).price,212);
 assert.equal(state.market.balance,788);assert.equal(c.treasury(owner).UC,42);
 const fail=buyIndustrial(state,"gasoline",1,{persist:()=>{throw Error("disk");},taxQuote:gross=>quote(gross,"UC"),taxCommit:commit});assert.equal(fail.ok,false);assert.equal(c.treasury(owner).UC,42);
});
