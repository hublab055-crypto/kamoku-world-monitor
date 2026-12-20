import test from "node:test";
import assert from "node:assert/strict";
import {restoreMarket,marketPrice} from "../workshop-market.mjs";
import {starterStacks} from "../workshop-starter-stock.mjs";
import {UC_CATALOG,UC_LANDS,landPrice,buyIndustrial} from "../uc-catalog.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {VEHICLE_BAYS,vehicleVisual} from "../vehicle-fleet.mjs";
import {footprint,drivingSurface} from "../buggy-drive.mjs";
const fixture=()=>{
 const state={market:restoreMarket({balance:3000000}),stacks:starterStacks()},model=new HangarBuggy();
 const buy=(id,q=1,persist=()=>{})=>{const previous=model.fleet.vehicles.slice();return buyIndustrial(state,id,q,{deliverVehicle:k=>model.fleet.purchase(k),rollbackVehicle:()=>{model.fleet.vehicles=previous;},persist});};
 return {state,model,buy};
};
test("UC catalog exact requested values and bounded land quotes",()=>{
 assert.deepEqual(Object.fromEntries(UC_CATALOG.map(p=>[p.id,p.price])),{buggy:150000,excavator:750000,engine:50000,bolt:50,gasoline:170,mill:500000,lathe:300000,multitask:1500000,furnace:1000000,habitat:100000});
 assert.equal(landPrice(0,0),50000);assert.equal(landPrice(1,1),1000000);
 assert.ok(UC_LANDS.every(p=>p.area===100&&p.miningRights));
 assert.equal(marketPrice(restoreMarket(),"bolt6",3),50);
});
test("purchase vehicle, deliver unique IDs to bays, restore both; full hangar is atomic",()=>{
 const {state,model,buy}=fixture();assert.ok(buy("excavator").ok);assert.ok(buy("buggy").ok);assert.equal(state.market.balance,2100000);
 assert.equal(model.fleet.vehicles.length,2);assert.notEqual(model.fleet.vehicles[0].id,model.fleet.vehicles[1].id);
 for(let i=0;i<3;i++)assert.ok(buy("buggy").ok);assert.ok(!buy("buggy").ok);assert.ok(!buy("excavator").ok);assert.equal(state.market.balance,1650000);
 const restored=new HangarBuggy(model.snapshot());assert.equal(restored.fleetError,undefined);assert.deepEqual(restored.fleet.snapshot(),model.fleet.snapshot());
 for(const v of restored.fleet.vehicles){assert.ok(vehicleVisual(v,VEHICLE_BAYS[v.bay]).length>=10);assert.equal(drivingSurface({...VEHICLE_BAYS[v.bay],spec:v.spec},{hatch:false}),0);}
});
test("assets, fuel, bolts, land and insufficient balance persist without duplicate mining rights",()=>{
 const {state,buy}=fixture();assert.ok(buy("gasoline",10).ok);assert.ok(buy("bolt",4).ok);assert.ok(buy("land-frontier").ok);
 assert.equal(state.market.balance,3000000-1700-200-50000);assert.equal(state.stacks.find(p=>p.id==="bolt6").count,14);
 assert.equal(restoreMarket(state.market).industrial.gasoline,10);assert.equal(restoreMarket(state.market).industrial["land-frontier"],1);
 assert.ok(!buy("land-frontier").ok);state.market.balance=0;assert.ok(!buy("engine").ok);
});
test("failed persistence returns exact credit, stock and vehicle count",()=>{
 const {state,model,buy}=fixture(),balance=state.market.balance;const failure=()=>{throw Error("Disk failure");};
 for(const item of ["buggy","gasoline","bolt","land-rich"])assert.ok(!buy(item,1,failure).ok);
 assert.equal(state.market.balance,balance);assert.equal(model.fleet.vehicles.length,0);assert.deepEqual(state.market.industrial,{});assert.equal(state.stacks.find(p=>p.id==="bolt6").count,10);
});
test("excavator has moving arm, bed and trailer; stationary interlock and saved articulation",()=>{
 const {model,buy}=fixture();assert.ok(buy("excavator").ok);const fleet=model.fleet,v=fleet.vehicles[0],p=VEHICLE_BAYS[v.bay];assert.ok(fleet.mount(v.id,p));
 assert.ok(!fleet.setArm(v.id,"slew",40));fleet.drive.engine=true;const before=vehicleVisual(v,fleet.drive);
 assert.ok(fleet.setArm(v.id,"slew",40));assert.ok(fleet.setArm(v.id,"dump",30));assert.notDeepEqual(vehicleVisual(v,fleet.drive),before);
 assert.notDeepEqual(footprint({...fleet.drive,trailerAngle:.4}),footprint(fleet.drive));assert.notDeepEqual(vehicleVisual(v,{...fleet.drive,trailerAngle:.4}),vehicleVisual(v,fleet.drive));
 assert.equal(new HangarBuggy(model.snapshot()).fleet.vehicles[0].arm.dump,30);fleet.drive.speed=.5;assert.ok(!fleet.setArm(v.id,"boom",10));
});
import {hangarShutterPlacement} from "../ship-hangar-layout.mjs";
test("shutter follows real wall switch or offers reachable offscreen fallback independently of vehicle position",()=>{
 const v={active:true,seated:false,interior:{deck:"lower"},isGrounded:()=>true,isNearHatch:()=>true,hatchOpen:false};
 assert.deepEqual(hangarShutterPlacement(v,()=>({onScreen:true,u:.03,v:.95})),{left:12,top:84,open:false,locked:false});
 assert.deepEqual(hangarShutterPlacement({...v,hatchOpen:true},()=>null),{left:50,top:25,open:true,locked:false});
 assert.equal(hangarShutterPlacement({...v,isGrounded:()=>false}),null);
 assert.equal(hangarShutterPlacement({...v,interior:{deck:"upper"}}),null);
 assert.equal(hangarShutterPlacement({...v,hatchLocked:true}).locked,true);
});
