import test from "node:test";
import assert from "node:assert/strict";
import {stockGrid} from "../manual-machining.mjs";
import {machinedPivots,measuredLoopSpec} from "../assembly-machined-pivots.mjs";
import {ShipModelingBench,ASSEMBLY_BENCH} from "../ship-modeling-bench.mjs";
const g=stockGrid(.5),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+" != "+b);
function stock(holes,{cx=0,cy=0,slot=false,blind=false,open=false}={}){
 const dict=[[],[g.low(-5),g.high(5)],[g.low(-5),g.high(0)]],runs=[];
 for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++){
  const u=g.center(x)-cx,v=g.center(y)-cy;
  let id=Math.abs(u)<50&&Math.abs(v)<20?1:0;
  if(id&&holes.some(([a,b])=>Math.hypot(u-a,v-b)<4))id=blind?2:0;
  if(id&&slot&&Math.abs(u)<9&&Math.abs(v)<2)id=0;
  if(id&&open&&Math.hypot(u-49,v)<4)id=0;
  if(runs.at(-2)===id)runs[runs.length-1]++;else runs.push(id,1);
 }
 return {version:1,kind:"mill",mode:"0.5",initialVolume:40000,dict,runs};
}
test("detect two eccentric through holes in mesh-local XZ coordinates",()=>{
 const s=stock([[-23,7],[18,-9]],{cx:4,cy:3}),h=machinedPivots(s);
 assert.equal(h.length,2);near(h[0].x,-23);near(h[0].z,-7);near(h[1].x,18);near(h[1].z,9);
 assert.ok(h.every(p=>p.clearanceDiameter>6&&p.clearanceDiameter<=p.diameter));
 assert.equal(machinedPivots(s),h);
});
test("reject blind pockets, open edges and elongated slots",()=>{
 assert.equal(machinedPivots(stock([[20,0]],{blind:true})).length,0);
 assert.equal(machinedPivots(stock([],{open:true,slot:true})).length,0);
 assert.deepEqual(machinedPivots({kind:"mill",mode:"micron"}),[]);
});
const part=(id,x,y,holes)=>({id,shape:"cube",x,y,z:0,width:.1,height:.01,depth:.04,rotation:id===1?.37:0,workpiece:stock(holes)});
function model(){return new ShipModelingBench({version:1,parts:[part(1,0,.1,[[-35,2],[35,-4]]),part(2,-.2,.13,[[-14,-6],[9,4]]),part(3,-.35,.16,[[-28,2],[28,-3]]),part(4,.3,.19,[[-20,3],[20,-5]])],joints:[]},ASSEMBLY_BENCH);}
const ids={baseA:1,baseD:2,crankA:1,crankB:2,rodB:1,rodC:2,outputD:1,outputC:2};
const spec={kind:"fourbar",branch:1,pivotIds:ids};
function world(p,n){const h=machinedPivots(p.workpiece)[n-1],c=Math.cos(p.rotation),s=Math.sin(p.rotation);return [p.x+(c*h.x+s*h.z)/1000,p.z+(-s*h.x+c*h.z)/1000];}
function coincide(a,b){near(a[0],b[0]);near(a[1],b[1]);}
function check(m){const [a,b,c,d]=m.parts;coincide(world(a,1),world(b,1));coincide(world(b,2),world(c,1));coincide(world(c,2),world(d,2));coincide(world(d,1),world(a,2));}
test("four-bar derives actual spans and keeps all selected offset hole axes aligned",()=>{
 const m=model(),initial=JSON.stringify(m.parts[0]),r=m.createClosedLoop(1,2,3,4,spec,0);assert.ok(r.ok,r.message);check(m);
 const measured=measuredLoopSpec(m.parts,r.joint,spec);near(measured.crank,Math.hypot(23,10));near(measured.ground,Math.hypot(70,6));
 for(const angle of [.5,1,2,3,4,5,6]){const r=m.driveJoint(2,angle);assert.ok(r.ok,r.message);check(m);}
 assert.equal(JSON.stringify(m.parts[0]),initial);
 const restored=new ShipModelingBench(m.snapshot(),ASSEMBLY_BENCH);assert.equal(restored.joints.length,3);check(restored);assert.ok(restored.driveJoint(2,1).ok);check(restored);
});
test("slider crank aligns offset hole and preserves local guide direction",()=>{
 const m=model(),r=m.createClosedLoop(1,2,3,4,{kind:"slidercrank",branch:1,pivotIds:ids,offset:5},0);assert.ok(r.ok,r.message);
 for(const t of [0,.8,2,3,5]){assert.ok(m.driveJoint(2,t).ok);const [a,b,c,d]=m.parts;coincide(world(a,1),world(b,1));coincide(world(b,2),world(c,1));coincide(world(c,2),world(d,2));const A=world(a,1),O=world(d,2);near(Math.sin(a.rotation)*(O[0]-A[0])+Math.cos(a.rotation)*(O[1]-A[1]),.005);}
});
test("duplicate or missing hole selection rejects assembly without mutation",()=>{
 const m=model(),before=JSON.stringify(m.snapshot());
 assert.equal(m.createClosedLoop(1,2,3,4,{...spec,pivotIds:{...ids,crankB:1}}).ok,false);
 assert.equal(m.createClosedLoop(1,2,3,4,{...spec,pivotIds:{...ids,rodC:9}}).ok,false);
 assert.equal(JSON.stringify(m.snapshot()),before);
});

import {pivotSteps,pivotCandidates,pivotGhostAxis,pickPivotGhost,pivotSelection} from "../assembly-pivot-picking.mjs";
test("guided pivot picking keeps each role on its original part and rejects repeated holes",()=>{
 const m=model(),kind="fourbar";
 const first=pivotCandidates(m.parts,m.joints,kind,[]);assert.equal(first.length,8);
 const next=pivotCandidates(m.parts,m.joints,kind,[{id:1,holeId:1}]);
 assert.deepEqual(next.map(c=>[c.id,c.holeId]),[[1,2]]);
 const third=pivotCandidates(m.parts,m.joints,kind,[{id:1,holeId:1},{id:1,holeId:2}]);
 assert.equal(third.length,6);assert.ok(third.every(c=>c.id!==1));
 const locked=pivotCandidates(m.parts,[{a:2,b:3}],kind,[]);assert.ok(locked.every(c=>c.id!==2&&c.id!==3));
});
test("ghost axis tracks eccentric hole in rotated part and is picked by projected axis",()=>{
 const m=model(),p=m.parts[0],hole=machinedPivots(p.workpiece)[0],s=m.station,g=pivotGhostAxis(s,p,hole);
 const [x,z]=world(p,1);near(g.point[0],s.x+x);near(g.point[2],s.z+z);near(g.point[1],s.top+.005+p.y+p.height);
 assert.ok(g.line[0][1]<g.point[1]&&g.line[1][1]>g.point[1]);
 const project=([x,y,z])=>({u:.5+(x-s.x),v:.5+(z-s.z),depth:2-y,onScreen:true});
 const q=project(g.point),c=pivotCandidates(m.parts,[],"fourbar",[]),hit=pickPivotGhost(s,c,project,q.u,q.v,[1000,1000]);
 assert.equal(hit.id,1);assert.equal(hit.holeId,1);
 assert.equal(pickPivotGhost(s,c,project,0,0,[1000,1000]),null);
});
test("validated eight-step ghost selection creates a measured four-bar",()=>{
 const m=model(),picks=[{id:1,holeId:1},{id:1,holeId:2},{id:2,holeId:1},{id:2,holeId:2},{id:3,holeId:1},{id:3,holeId:2},{id:4,holeId:1},{id:4,holeId:2}];
 assert.equal(pivotSteps("fourbar").length,8);assert.equal(pivotSteps("slidercrank").length,6);
 const sel=pivotSelection(m.parts,[],"fourbar",picks);assert.deepEqual(sel.pivotIds,ids);
 assert.throws(()=>pivotSelection(m.parts,[],"fourbar",picks.slice(0,7)));
 assert.throws(()=>pivotSelection(m.parts,[],"fourbar",picks.map((p,i)=>i===1?picks[0]:p)));
 const r=m.createClosedLoop(sel.base,sel.crank,sel.rod,sel.output,{kind:"fourbar",branch:1,pivotIds:sel.pivotIds},0);assert.ok(r.ok,r.message);check(m);
 assert.ok(m.driveJoint(2,1.7).ok);check(m);
});
test("six-step slider selection permits a single hole base and output",()=>{
 const m=model();m.parts[0].workpiece=stock([[0,0]]);m.parts[3].workpiece=stock([[0,0]]);
 const picks=[{id:1,holeId:1},{id:2,holeId:1},{id:2,holeId:2},{id:3,holeId:1},{id:3,holeId:2},{id:4,holeId:1}];
 assert.ok(pivotCandidates(m.parts,[],"slidercrank",[]).some(c=>c.id===1));
 assert.ok(!pivotCandidates(m.parts,[],"fourbar",[]).some(c=>c.id===1));
 const sel=pivotSelection(m.parts,[],"slidercrank",picks);
 assert.equal(sel.pivotIds.outputC,1);assert.equal(sel.pivotIds.baseD,undefined);
 assert.ok(m.createClosedLoop(sel.base,sel.crank,sel.rod,sel.output,{kind:"slidercrank",branch:1,offset:0,pivotIds:sel.pivotIds}).ok);
});
