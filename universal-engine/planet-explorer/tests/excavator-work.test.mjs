import test from "node:test";
import assert from "node:assert/strict";
import {ExcavationLedger,stepExcavatorArm,bucketWorldPoint,bucketOverBed,cargoMass,reachableNode} from "../excavator-work.mjs";
import {ResourceHarvest} from "../resource-harvest.mjs";
import {purchasedVehicleVisual,DEFAULT_ARM} from "../purchased-vehicle.mjs";
const pose={x:10,y:3,z:20,yaw:Math.PI/3,trailerAngle:0};
const dig={slew:0,boom:0,stick:-65,bucket:-45,dump:0};
const load={slew:180,boom:36,stick:-45,bucket:30,dump:0};
const node=(id,type="iron-deposit")=>({...bucketWorldPoint(pose,dig),id,type,kind:"stone",scale:1});
const no=()=>{},bad=()=>{throw Error("quota");},ground=()=>3;
function scoop(ledger,h,nodes,persist=no,arm=dig){return ledger.scoop({id:"ex",pose,arm,nodes,harvest:h,ground,persist});}
test("independent spring-centered hydraulic rates clamp to component ranges",()=>{
 const initial={...DEFAULT_ARM};
 const next=stepExcavatorArm(initial,{boom:-1,slew:1},.1);
 assert.equal(next.boom,19.6);assert.equal(next.slew,7.5);assert.equal(next.stick,initial.stick);
 assert.deepEqual(stepExcavatorArm(next,{},.1),next);
 assert.equal(stepExcavatorArm({...initial,dump:47},{dump:1},.15).dump,48);
});
test("bucket must actually reach rock, not wood, air, or remote resources",()=>{
 const h=new ResourceHarvest(),n=node("x");
 assert.equal(reachableNode(pose,dig,[n],h,ground).id,"x");
 assert.equal(reachableNode(pose,dig,[{...n,x:n.x+2},{...n,kind:"wood"}],h,ground),null);
 assert.equal(reachableNode(pose,load,[n],h,ground),null);
 assert.equal(reachableNode(pose,dig,[n],h,()=>null),null);
});
test("real deposit is damaged, crushed, collected once, capacity guarded and rollback atomic",()=>{
 const h=new ResourceHarvest(),l=new ExcavationLedger(),n=node("ore");
 assert.equal(scoop(l,h,[n],bad).ok,false);assert.equal(h.states.has(n.id),false);
 for(let i=0;i<3;i++)assert.equal(scoop(l,h,[n]).result.stage,i<2?"damaged":"broken");
 assert.equal(scoop(l,h,[n],bad).ok,false);assert.equal(h.visual(n).state,"rubble");assert.equal(cargoMass(l.cargo("ex").bucket),0);
 assert.equal(scoop(l,h,[n]).result.drops.ironOre,50);
 assert.equal(h.visual(n),null);assert.equal(scoop(l,h,[n]).ok,false);
 const restored=new ExcavationLedger(l.snapshot()),r=new ResourceHarvest(h.snapshot());
 const n2=node("second"),n3=node("third");
 for(let i=0;i<4;i++)assert.equal(scoop(restored,r,[n2]).ok,true);
 assert.equal(cargoMass(restored.cargo("ex").bucket),100);
 assert.equal(scoop(restored,r,[n3]).ok,false);assert.equal(r.states.has(n3.id),false);
});
test("physical transfer over articulated trailer, dump and exactly-once inventory claim",()=>{
 const l=new ExcavationLedger({vehicles:{ex:{bucket:{stone:40,ironOre:30},bed:{}}}});
 assert(!bucketOverBed(pose,dig));assert(bucketOverBed(pose,load));
 assert(!bucketOverBed({...pose,trailerAngle:Math.PI/2},load));
 assert(!l.load("ex",pose,dig,no).ok);assert(!l.load("ex",pose,load,bad).ok);
 assert(l.load("ex",pose,load,no).ok);assert.equal(cargoMass(l.cargo("ex").bed),50);assert.equal(cargoMass(l.cargo("ex").bucket),0);
 assert(!l.unload("ex",{dump:29},no).ok);assert(!l.unload("ex",{dump:40},bad).ok);assert.equal(cargoMass(l.cargo("ex").bed),50);
 assert(l.unload("ex",{dump:40},no).ok);assert.equal(cargoMass(l.cargo("ex").bed),0);
 const reload=new ExcavationLedger(l.snapshot()),bag={stone:7,ironOre:2},marks={};
 assert(!reload.claim(bag,marks,bad).ok);assert.deepEqual(bag,{stone:7,ironOre:2});assert.deepEqual(marks,{});
 assert(reload.claim(bag,marks,no).ok);assert.deepEqual(bag,{stone:47,ironOre:32});
 assert(reload.claim(bag,marks,no).ok);assert.deepEqual(bag,{stone:47,ironOre:32});
});
test("full dump does not destroy or transfer bucket; raised dump cannot accept cargo",()=>{
 const l=new ExcavationLedger({vehicles:{ex:{bucket:{stone:100},bed:{ironOre:480}}}});
 assert(!l.load("ex",pose,load,no).ok);assert.deepEqual(l.cargo("ex"),{bucket:{stone:100},bed:{ironOre:480}});
 assert(!bucketOverBed(pose,{...load,dump:5}));
});
test("taxed resource quantities, visible physical bucket and bed",()=>{
 const l=new ExcavationLedger(),h=new ResourceHarvest(),n=node("pebble","pebble");
 const args={id:"ex",pose,arm:dig,nodes:[n],harvest:h,ground,persist:no,adjustDrops:()=>({})};
 assert(l.scoop(args).ok);assert(l.scoop(args).ok);assert.equal(h.visual(n),null);assert.equal(cargoMass(l.cargo("ex").bucket),0);
 const v={id:"ex",kind:"excavator",arm:dig},empty=purchasedVehicleVisual(v,pose);
 const full=purchasedVehicleVisual({...v,excavationCargo:{bucket:{ironOre:50},bed:{stone:100}}},pose);
 const count=parts=>parts.reduce((n,p)=>n+p.details.length,0);
 assert.equal(count(full),count(empty)+2);
});
