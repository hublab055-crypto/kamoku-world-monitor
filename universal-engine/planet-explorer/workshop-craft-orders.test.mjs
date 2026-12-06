import test from "node:test";
import assert from "node:assert/strict";
import {WorkshopParts} from "./workshop-parts.mjs";
import {ShipModelingBench,ASSEMBLY_BENCH} from "./ship-modeling-bench.mjs";
import {changeAssembly} from "./workshop-assembly-stock.mjs";
import {restoreCraft,craftAction,craftRank,RANKS} from "./workshop-craft-orders.mjs";
import {restoreMarket,tradeWorkshop} from "./workshop-market.mjs";
import {cubeStock100} from "./workshop-starter-stock.mjs";
const H=3600000,T=1800000000000,noop=()=>{};
function fixture(){const state={market:restoreMarket(),craft:restoreCraft(),stacks:[]},inv=new WorkshopParts();const act=(actor,action,args={},now=T,persist=noop)=>craftAction(state,inv,actor,action,args,persist,now);return {state,inv,act};}
const request={title:"製品 A",spec:"φ20 ±0.01",budget:500,minRank:0,maxHours:24,bidHours:1};
test("rank, budget, deadline and self-bidding are enforced; fastest valid delivery wins",()=>{
 const {state,act}=fixture();assert.ok(act("player","post",{...request,minRank:1}).ok);const id=state.craft.orders[0].id;
 assert.equal(act("demo-maker","bid",{id,price:300,hours:4}).ok,false);
 state.craft.profiles["demo-maker"].points=20;state.craft.profiles["demo-client"].points=20;
 assert.equal(act("player","bid",{id,price:100,hours:1}).ok,false);
 assert.equal(act("demo-maker","bid",{id,price:501,hours:4}).ok,false);
 assert.equal(act("demo-maker","bid",{id,price:300,hours:25}).ok,false);
 assert.ok(act("demo-maker","bid",{id,price:450,hours:4}).ok);
 assert.ok(act("demo-client","bid",{id,price:200,hours:6}).ok);
 assert.equal(state.market.balance,9500);
 assert.equal(act("player","tick",{},T+H-1).changed,0);
 assert.equal(act("player","tick",{},T+H).changed,1);
 const o=state.craft.orders[0];assert.equal(o.worker,"demo-maker");assert.equal(o.escrow,450);assert.equal(o.dueAt,T+5*H);assert.equal(state.market.balance,9550);
});
test("delivery moves real stock into escrow; only buyer rates once and payment and rank follow",()=>{
 const {state,inv,act}=fixture();state.craft.profiles.player.points=17;inv.add(cubeStock100(),"実製品");
 assert.ok(act("demo-client","post",request).ok);const id=state.craft.orders[0].id;
 assert.ok(act("player","bid",{id,price:400,hours:2}).ok);act("player","tick",{},T+H);
 const item=inv.items[0];assert.equal(act("demo-maker","deliver",{id,itemId:item.id},T+2*H).ok,false);
 assert.ok(act("player","deliver",{id,itemId:item.id},T+2*H).ok);assert.equal(inv.items.length,0);assert.equal(state.market.balance,10000);
 assert.equal(act("player","rate",{id,stars:5},T+2*H).ok,false);
 assert.equal(act("demo-client","rate",{id,stars:2},T+2*H).ok,false);
 assert.ok(act("demo-client","rate",{id,stars:3},T+2*H).ok);
 assert.equal(state.market.balance,10400);assert.equal(state.craft.profiles.player.points,20);assert.equal(craftRank(20),1);
 assert.deepEqual(state.craft.profiles["demo-client"].items.at(-1).stock,item.stock);
 assert.equal(act("demo-client","rate",{id,stars:5},T+2*H).ok,false);assert.equal(state.craft.profiles.player.points,20);
});
test("equal delivery promises favor cheaper bid, then earlier bid; unfilled auctions refund",()=>{
 const {state,act}=fixture();act("player","post",request);const id=state.craft.orders[0].id;
 act("demo-maker","bid",{id,price:350,hours:5},T+1);act("demo-client","bid",{id,price:300,hours:5},T+2);act("player","tick",{},T+H);assert.equal(state.craft.orders[0].worker,"demo-client");
 act("player","post",request,T+H);const before=state.market.balance;act("player","tick",{},T+2*H);assert.equal(state.craft.orders[1].status,"expired");assert.equal(state.market.balance,before+500);
});
test("failed saves roll back escrow, asset and points; overdue cancellation refunds once",()=>{
 const {state,inv,act}=fixture();const fail=()=>{throw Error("quota");};let before=JSON.stringify(state);assert.equal(act("player","post",request,T,fail).ok,false);assert.equal(JSON.stringify(state),before);
 inv.add(cubeStock100(),"製品");act("demo-client","post",request);const id=state.craft.orders[0].id;act("player","bid",{id,price:300,hours:1});act("player","tick",{},T+H);before=JSON.stringify({state,items:inv.items});assert.equal(act("player","deliver",{id,itemId:inv.items[0].id},T+H,fail).ok,false);assert.equal(JSON.stringify({state,items:inv.items}),before);assert.ok(act("demo-client","expire",{id},T+2*H+1).ok);assert.equal(state.craft.profiles["demo-client"].balance,10000);assert.equal(act("demo-client","expire",{id},T+2*H+2).ok,false);
});
test("assembly preserves gear train, moves through market and restores to empty bench",()=>{
 const {state,inv}=fixture(),bench=new ShipModelingBench(undefined,ASSEMBLY_BENCH);
 for(const [x,d] of [[0,.022],[.2,.042]])assert.ok(bench.add({shape:"cylinder",width:d,depth:d,height:.01,x,y:0,z:0,rotation:0}).ok);
 assert.ok(bench.createJoint(1,2,"gear",{teethA:20,teethB:40,module:1}).ok);
 assert.ok(changeAssembly(bench,inv,"store","減速機",noop).ok);assert.equal(bench.parts.length,0);assert.equal(inv.items[0].stock.snapshot.joints.length,1);
 const item=inv.items[0];assert.ok(tradeWorkshop(state,inv,"sell-part",item.id,noop).ok);assert.ok(tradeWorkshop(state,inv,"buy-part",item.id,noop).ok);
 assert.ok(changeAssembly(bench,inv,"restore",inv.items[0].id,noop).ok);assert.equal(inv.items.length,0);assert.equal(bench.joints.length,1);assert.ok(bench.driveJoint(2,Math.PI).ok);assert.equal(bench.parts[1].rotation,-Math.PI/2);
});
test("assembly save failure does not duplicate or lose products",()=>{
 const {inv}=fixture(),bench=new ShipModelingBench(undefined,ASSEMBLY_BENCH);bench.add({shape:"cube",x:0,y:.2,z:0,width:.1,height:.1,depth:.1,rotation:0});const before=bench.snapshot();
 assert.equal(changeAssembly(bench,inv,"store","製品",()=>{throw Error("quota");}).ok,false);assert.deepEqual(bench.snapshot(),before);assert.equal(inv.items.length,0);
 assert.ok(changeAssembly(bench,inv,"store","製品",noop).ok);assert.equal(changeAssembly(bench,inv,"restore",inv.items[0].id,()=>{throw Error("quota");}).ok,false);assert.equal(bench.parts.length,0);assert.equal(inv.items.length,1);
});
