import test from "node:test";
import assert from "node:assert/strict";
import {initChain,chainSwap,reverseStockRows,GRIPPER,shelfSlot} from "../workshop-cell.mjs";
import {planeDrag} from "../assembly-spatial-ui.mjs";
import {FiveAxisMachine,FIVE_AXIS_HOLDERS} from "../manual-machining.mjs";
test("magazine returns previous tool to the selected vacated pocket",()=>{
 let c=initChain(["a","b","c"],"a");const i=c.pockets.indexOf("c");c=chainSwap(c,"a","c");assert.equal(c.pockets[i],"a");assert.ok(!c.pockets.includes("c"));assert.equal(c.index,i);
 c=chainSwap(c,"c",GRIPPER);assert.ok(!c.pockets.includes(GRIPPER));c=chainSwap(c,GRIPPER,"c");assert.ok(c.pockets.includes(GRIPPER));assert.equal(c.pockets.filter(v=>v===null).length,1);
});
test("chain standard ATC and manual gripper prevent spindle starts",()=>{
 const m=new FiveAxisMachine();assert.equal(m.chainRack,true);assert.ok(m.beginATC("live-mill"));assert.equal(m.automation.duration,2.4);const slot=m.automation.chainTo;
 for(let i=0;i<30;i++)m.advanceAutomation(.1);
 assert.equal(m.tool,"live-mill");assert.equal(m.chain.pockets[slot],"turn");assert.ok(m.toggleManualGripper());assert.equal(m.manualGripper,true);assert.equal(m.canStartSpindle("mill"),false);assert.equal(m.beginATC("probe"),false);assert.ok(m.toggleGripperJaws());assert.ok(m.toggleManualGripper());assert.equal(m.manualGripper,false);assert.equal(m.chain.pockets.filter(v=>v===GRIPPER).length,1);
});
test("reverse rows preserves asymmetric geometry and applying twice restores it",()=>{
 const rows=Array.from({length:16},()=>[]);rows[0]=[0,1,2,4];rows[5]=[0,2];const next=reverseStockRows(rows,4,"lathe");assert.deepEqual(next[3],[0,2,3,4]);assert.deepEqual(next[6],[2,4]);assert.deepEqual(reverseStockRows(next,4,"lathe"),rows);
});
test("second operation preserves workpiece ID and volume, discards old datum",()=>{
 const m=new FiveAxisMachine();m.clampStock();const id=m.individualId,vol=m.volume();m.workDatum={individualId:id,topMeasured:true};assert.ok(m.flipWorkpiece());assert.equal(m.individualId,id);assert.equal(m.volume(),vol);assert.equal(m.workDatum,null);assert.equal(m.clamped,true);assert.equal(m.position[2],300);
});
test("spatial drag maps screen displacement to bench plane and shelf slots are unique",()=>{
 const project=([x,y,z])=>({u:x*2+z*.3,v:x*.5+z*3-y});const v=planeDrag(project,0,1,0,.23,.35);assert.ok(Math.abs(v.x-.1)<1e-9);assert.ok(Math.abs(v.z-.1)<1e-9);assert.equal(new Set(Array.from({length:15},(_,i)=>shelfSlot(i).join(","))).size,15);
});
