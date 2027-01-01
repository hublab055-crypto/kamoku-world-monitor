import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine,FiveAxisMachine} from "../manual-machining.mjs";
import {prepareStoryTurning,storyTurningStep,STORY_BAR_ID} from "../monitor-story.mjs";
import {finishPass,repairPose,order} from "../generator-core.mjs";
test("iron bar to exportable core",()=>{
 const blank=new ManualMachine("lathe",.5),m=new FiveAxisMachine(.5);
 blank.individualId=STORY_BAR_ID;m.clearStock();assert.ok(m.mountStock(blank.exportStock()).ok);
 assert.ok(prepareStoryTurning(m));assert.equal(finishPass(m,0),false);
 for(let i=0;i<10;i++)assert.ok(storyTurningStep(m,i));
 assert.ok(m.clampStock());
 for(let i=0;i<18;i++){
  const before=m.volume();assert.ok(finishPass(m,i));assert.ok(m.volume()<before,"pass "+i);
 }
 assert.ok(m.clampStock());assert.ok(m.faces().length);assert.equal(m.exportStock().individualId,STORY_BAR_ID);
 const {idx,cell}=m.grid;
 const solid=(x,y,z)=>m.columns[idx(cell(x),cell(y))].some((v,i,a)=>i%2===0&&v<=cell(z)&&cell(z)<a[i+1]);
 for(const id of order){
  const a=id*Math.PI/4;
  assert.ok(!solid(51,47*Math.cos(a),47*Math.sin(a)));
  assert.ok(!solid(0,36*Math.cos(a),36*Math.sin(a)));
 }
 assert.ok(!solid(0,0,0));assert.ok(solid(0,20,0));
});
test("cross pattern before restart",()=>{
 for(let i=0;i<8;i++){
  const p=repairPose(7.3+i*.9);assert.equal(p.power,0);
  assert.equal(p.bolts.find(b=>b.active).id,order[i]);
 }
 assert.ok(repairPose(15).bolts.every(b=>b.depth===1));assert.equal(repairPose(16).power,1);
});
