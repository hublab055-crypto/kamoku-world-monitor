import test from "node:test";
import assert from "node:assert/strict";
import {ShipModelingBench,ASSEMBLY_BENCH} from "../ship-modeling-bench.mjs";
import {boltCandidates,boltGhostAxis,disassemblyTargets,verticalSwipe,zoomFactor,iconButton} from "../assembly-palette.mjs";
import {pickBoltGhost} from "../assembly-spatial-ui.mjs";
const p={id:1,shape:"cube",x:0,y:.1,z:0,width:.08,height:.06,depth:.08,rotation:0,workpiece:{kind:"mill",threadedHole:{name:"M6",depth:12}}};
test("bolt ghost candidates respect thread size and exclude fastened parts",()=>{
 assert.deepEqual(boltCandidates([p],[],"base",6),[p]);
 assert.deepEqual(boltCandidates([p],[],"base",8),[]);
 assert.deepEqual(boltCandidates([p],[{a:1,b:2,fastenerId:3}],"base",6),[]);
 assert.deepEqual(boltCandidates([p],[],"base",6,1),[]);
 assert.deepEqual(boltCandidates([p],[],"moving",6),[]);
});
test("bolt ghost axis extends beyond the hole and can be picked along the axis",()=>{
 const s={x:0,z:0,top:0},g=boltGhostAxis(s,p,"base");
 assert.ok(g.line[0][1]<g.point[1]&&g.line[1][1]>g.point[1]);
 assert.equal(g.line[0][0],g.line[1][0]);assert.equal(g.line[0][2],g.line[1][2]);
 const proj=([x,y,z])=>({u:.5+x,v:.5-y,depth:1,onScreen:true});
 const q=proj(g.line[1]);assert.equal(pickBoltGhost(s,[p],proj,q.u,q.v,"base",[400,400]).id,1);
 assert.equal(pickBoltGhost(s,[p],proj,.9,.9,"base",[400,400]),null);
});
test("disassembly only releases the explicitly selected generated bolt",()=>{
 const m=new ShipModelingBench(undefined,ASSEMBLY_BENCH);m.parts=[{...p},{...p,id:2},{...p,id:3,fastener:{name:"M6"}},{...p,id:4},{...p,id:5,fastener:{name:"M6"}}];m.joints=[{a:1,b:2,fastenerId:3},{a:2,b:4,fastenerId:5}];
 assert.deepEqual(disassemblyTargets(m.parts,m.joints).map(p=>p.id),[3,5]);assert.equal(m.disassembleBolt(1).ok,false);assert.equal(m.disassembleBolt(3).ok,true);
 assert.deepEqual(m.parts.map(p=>p.id),[1,2,4,5]);assert.equal(m.joints[0].fastenerId,5);assert.equal(m.selected,2);
});
test("vertical swipe changes height only and zoom is bounded",()=>{
 assert.ok(Math.abs(verticalSwipe(-100,450).y-.1)<1e-12);assert.ok(Math.abs(verticalSwipe(100,450).y+.1)<1e-12);assert.equal(verticalSwipe(5,0),null);
 assert.equal(zoomFactor(0),1);assert.equal(zoomFactor(8),4);assert.equal(zoomFactor(2.5),2.5);
 assert.match(iconButton('data-mode="xy"',"xy","XY平面移動"),/aria-label="XY平面移動"/);
});
