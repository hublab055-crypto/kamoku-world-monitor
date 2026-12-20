import test from "node:test";
import assert from "node:assert/strict";
import {MINING_REACH_M,selectMiningTarget,miningYaw} from "../surface-mining.mjs";
import {ResourceHarvest} from "../resource-harvest.mjs";
import {Actions} from "../actions.mjs";
import {poseFrontierRig} from "../frontier-animated.mjs";
const player={x:0,z:0,yaw:0,altitudeM:12,jumpY:0};
const rock={id:"a",kind:"stone",type:"boulder",x:1,z:1};
const ore={id:"b",kind:"stone",type:"iron-deposit",x:0,z:2.5};
test("nearby resource selection honors selected rock and excludes trees and distant deposits",()=>{
 const nodes=[{id:"tree",kind:"wood",x:0,z:0},ore,rock,{...ore,id:"far",z:MINING_REACH_M+.01}];
 assert.equal(selectMiningTarget(nodes,player).id,"a");
 assert.equal(selectMiningTarget(nodes,player,"b").id,"b");
 assert.equal(selectMiningTarget(nodes,player,"far").id,"a");
 assert.equal(selectMiningTarget([nodes[0],nodes[3]],player),null);
 assert.equal(miningYaw(player,{x:1,z:0}),Math.PI/2);
});
test("equipped mining does not mint demo items; ore is awarded once through persistent harvest",()=>{
 const action=new Actions();action.worldHarvestEnabled=true;
 const bag={...action.resources};assert(action.start("mine",player,()=>({})));
 action.active.hand="left";assert.equal(action.getAnimation().hand,"left");
 for(let i=0;i<7;i++)action.advance(.25);
 assert.deepEqual(action.resources,bag);
 const h=new ResourceHarvest();
 for(let i=0;i<9;i++)assert.equal(h.hit(h.visual(ore),"mine").stage,i===8?"broken":"damaged");
 const saved=new ResourceHarvest(h.snapshot());
 const result=saved.hit(saved.visual(ore),"mine");
 assert.equal(result.drops.ironOre,50);
 assert.equal(saved.visual(ore),null);
 assert.equal(saved.hit(ore,"mine").ok,false);
});
function skeleton(){
 const names=["Hips","Chest","Head","UpperArm_R","LowerArm_R","Hand_R","UpperArm_L","LowerArm_L","Hand_L"];
 const translations=[[0,.9,0],[0,.43,0],[0,.3,0],[-.2,.13,0],[0,-.3,0],[0,-.28,0],[.2,.13,0],[0,-.3,0],[0,-.28,0]];
 return {isV10:true,scale:1,center:[0,0,0],nodes:names.map((name,i)=>({name,translation:translations[i],rotation:[0,0,0,1],scale:[1,1,1]})),
 parents:[-1,0,1,1,3,4,1,6,7],jointsByName:new Map(names.map((n,i)=>[n,i])),clips:[],primitives:[]};
}
test("V10 authored hand bones animate in both mining hands without replacing the skeleton",()=>{
 for(const [hand,index] of [["right",5],["left",8]]){
  const rig=skeleton();
  const initial=poseFrontierRig(rig,"mine",0,"faceIdle",0,{motionProgress:0,hand});
  const raised=poseFrontierRig(rig,"mine",.46,"faceIdle",.46,{motionProgress:.28,hand});
  const impact=poseFrontierRig(rig,"mine",1.12,"faceIdle",1.12,{motionProgress:.68,hand});
  assert(raised.world[index][13]>initial.world[index][13]+.1);
  assert(raised.world[index][13]>impact.world[index][13]+.35);
  assert(impact.world[index][14]>raised.world[index][14]+.12);
  for(const m of [...raised.world,...impact.world])assert(m.every(Number.isFinite));
  assert.deepEqual(rig.nodes[index].rotation,[0,0,0,1]);
 }
});

