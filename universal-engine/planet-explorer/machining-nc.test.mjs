import test from "node:test";
import assert from "node:assert/strict";
import {FiveAxisMachine,compoundStockPoint,physicalBAngle} from "./manual-machining.mjs";
import {applyDatum} from "./machining-datum.mjs";
import {planNC,prepareNC,beginNC,stopNC} from "./machining-nc.mjs";
import {machineButtonPoints} from "./workshop-view-hud.mjs";
import {canLocalAction} from "./workshop-local-controls.mjs";
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,a+" != "+b);
const base={kind:"arc",radius:20,start:0,end:360,depth:2,step:1,feed:300,comp:"center"};
test("NC circle and clockwise arc have requested angles and exact compensated radii",()=>{
 for(const [comp,r] of [["center",20],["inside",15],["outside",25]]){
  const p=planNC({...base,comp},10);p.path.forEach(q=>near(Math.hypot(...q),r));near(p.path[0][0],r);near(p.path.at(-1)[0],r);assert.ok(p.path[1][1]<0);
 }
 const p=planNC({...base,start:90,end:0},10);near(p.path[0][1],20);near(p.path.at(-1)[0],20);near(p.length,Math.PI*10,.02);
 const q=planNC({...base,start:0,end:90,ccw:true},10);assert.ok(q.path[1][1]>0);near(q.path.at(-1)[1],20);assert.throws(()=>planNC({...base,radius:4,comp:"inside"},10),/工具半径/);
});
test("NC rectangles center and corner accept signed corner extents, preserve dimensions and compensate",()=>{
 const c=planNC({...base,kind:"rectCenter",width:40,height:20,comp:"inside"},10);
 assert.deepEqual(c.path,[[-15,-5],[-15,5],[15,5],[15,-5],[-15,-5]]);
 const p=planNC({...base,kind:"rectCorner",width:-40,height:20,comp:"outside"},10);
 assert.deepEqual(p.nominal[0],[0,0]);assert.deepEqual(p.path[0],[5,-5]);near(Math.min(...p.path.map(v=>v[0])),-45);
 assert.throws(()=>planNC({...base,kind:"rectCenter",width:10,height:20,comp:"inside"},10),/工具径/);
});
test("NC line uses signed X or Y endpoint and correct left/right cutter offset",()=>{
 for(const [axis,length,comp,start,end] of [["x",20,"left",[0,5],[20,5]],["x",-20,"left",[0,-5],[-20,-5]],["y",20,"right",[5,0],[5,20]],["y",-20,"center",[0,0],[0,-20]]]){
  const p=planNC({...base,kind:"line",axis,length,comp},10);assert.deepEqual(p.path,[start,end]);
 }
 assert.deepEqual(planNC({...base,depth:2.5,step:1},10).depths,[1,2,2.5]);assert.throws(()=>planNC({...base,step:0},10));
});
function ready(){const m=new FiveAxisMachine(.05);m.setTool("live-mill");m.diameter=2;m.clampStock();const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);const d={origin:[c[0],c[1],c[2]+m.stockSize/2],center:c.slice(0,2),corner:c.slice(0,2),opposite:c.slice(0,2),angle:0,b:0,c:0,individualId:m.individualId,topMeasured:true,contacts:[]};applyDatum(m,d);return m;}
const finish=m=>{for(let i=0;i<10000&&m.automation;i++)m.advanceAutomation(.1);assert.equal(m.automation,null);};
test("NC line actually removes material through the existing cutter, finishes at safe Z and stops spindle",()=>{
 const m=ready(),before=m.volume(),id=m.individualId;
 const o={...base,kind:"line",axis:"x",length:3,feed:1200,depth:1,step:.5};
 const p=beginNC(m,o);assert.equal(m.running,true);assert.ok(p.segments.some(s=>s.kind==="cut"));assert.equal(m.moveFiveAxes({x:1}),false);
 finish(m);assert.equal(m.ncResult.ok,true);assert.ok(m.volume()<before);assert.equal(m.individualId,id);near(m.position[2],300);assert.equal(m.running,false);
 near(m.position[0],p.origin[0]+3);
});
test("NC controls lock other motion, stop immediately and reject invalid conditions before movement",()=>{
 const m=ready(),o={...base,kind:"line",axis:"y",length:3,depth:1,step:1,feed:1200};
 const ids=()=>machineButtonPoints("lathe",m).map(p=>p.id);assert.ok(ids().includes("nc-menu"));assert.ok(ids().includes("mill-start"));
 const old=[...m.position];assert.throws(()=>prepareNC(m,{...o,length:600}),/ストローク/);assert.deepEqual(m.position,old);
 beginNC(m,o);assert.ok(ids().includes("nc-stop"));assert.equal(canLocalAction(m,"nc-stop"),true);
 m.advanceAutomation(.1);const pos=[...m.position];assert.equal(stopNC(m),true);assert.equal(m.running,false);assert.equal(m.automation,null);m.advanceAutomation(1);assert.deepEqual(m.position,pos);
 m.setTool("probe");assert.throws(()=>beginNC(m,o),/エンドミル/);
});
