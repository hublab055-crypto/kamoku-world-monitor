import test from "node:test";
import assert from "node:assert/strict";
import {FiveAxisMachine,compoundStockPoint,physicalBAngle,FIVE_AXIS_HOLDERS} from "./manual-machining.mjs";
import {fitCircle,fitBox,measureDatum,applyDatum,datumTarget,beginDatum,beginCurrentHeightCenter,beginZDatum,beginParallelDatum,GAUGE_LENGTH} from "./machining-datum.mjs";
import {coordinateValue} from "./machining-coordinates.mjs?v=20261207-probe-buttons";
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,a+" != "+b);
test("3 to 8 circular points fit displaced center",()=>{for(let n=3;n<=8;n++){const p=Array.from({length:n},(_,i)=>[13+5*Math.cos(i*2*Math.PI/n),-2+5*Math.sin(i*2*Math.PI/n),7]);const r=fitCircle(p);near(r.center[0],13);near(r.center[1],-2);near(r.radius,5);}});
test("rectangular touch pairs recover corner and yaw",()=>{const a=.23,c=Math.cos(a),s=Math.sin(a),f=(x,y)=>[10+x*c-y*s,20+x*s+y*c,0];const d=fitBox([[f(4,-2),f(4,2)],[f(-4,0)],[f(-3,3),f(3,3)],[f(0,-3)]]);near(d.center[0],10);near(d.center[1],20);near(d.width,8);near(d.depth,6);near(d.angle,a*180/Math.PI);});
test("probe uses remaining stock and produces work origin, not a copied nominal dimension",()=>{const m=new FiveAxisMachine(.05);m.setTool("probe");m.clampStock();assert.equal(m.start(),false);const d=measureDatum(m,{count:8});assert.equal(d.contacts.length,8);assert.ok(d.topMeasured);near(d.radius,m.stockSize/2,.2);const a=beginDatum(m,{count:8});assert.equal(m.moveFiveAxes({x:1}),false);for(let i=0;i<200&&m.automation;i++)m.advanceAutomation(.1);assert.equal(m.automation,null);assert.equal(m.workDatum.contacts.length,8);assert.deepEqual(datumTarget(m,[0,0,0]),a.origin);m.setTool("live-mill");const q=datumTarget(m,[1,2,3]);near(q[0],a.origin[0]+1);near(q[1],a.origin[1]+2);near(q[2],a.origin[2]+3);m.setBAngle(10);assert.throws(()=>datumTarget(m,[0,0,0]));assert.equal(GAUGE_LENGTH,80);assert.equal(FIVE_AXIS_HOLDERS.find(h=>h.tool==="probe").id,"T09");});
test("boring enlarges a pilot while preserving outer wall",()=>{const m=new FiveAxisMachine(.05),g=m.grid,x=g.cell(0),y=g.cell(0),z=g.cell(0),p=[0,2,0];m.setTool("bore");const before=m.volume();assert.equal(m.cutBoreSweep(p,p),0);assert.equal(m.volume(),before);for(let i=g.low(-1);i<g.high(1);i++)m.remove(x,i,g.low(-1),g.high(1));const pilot=m.volume();assert.ok(m.cutBoreSweep(p,p)>0);assert.ok(m.volume()<pilot);assert.ok(m.columns[g.idx(x,y)].every((v,i,a)=>i%2||z<v||z>=a[i+1]));const row=m.columns[g.idx(x,y)];assert.ok(row.length>=4);assert.equal(row[0],0);assert.equal(row.at(-1),g.n);});

test("current-height centering preserves all lateral touches and measures top before XY alignment",()=>{
 for(const count of [3,8,16,32]){
  const m=new FiveAxisMachine(.05);m.setTool("probe");m.clampStock();
  const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);
  m.moveFiveAxes({x:c[0]+2-m.position[0],y:3-m.position[1],z:c[2]+1-m.position[2]});
  const z=m.position[2],volume=m.volume(),id=m.individualId;
  const d=beginCurrentHeightCenter(m,{count});
  assert.equal(d.contacts.length,count+1);assert.equal(d.sideCount,count);assert.equal(d.topMeasured,true);
  for(const q of d.contacts.slice(0,count)){near(q.start[2],z);near(q.point[2],z);}
  near(d.topContact.start[2],300);near(d.origin[2],c[2]+m.stockSize/2,.001);near(d.origin[2],d.topContact.point[2]);
  assert.equal(m.moveFiveAxes({x:1}),false);
  for(let i=0;i<1000&&m.automation;i++)m.advanceAutomation(.1);
  assert.equal(m.automation,null);assert.equal(m.workDatum.centerAligned,true);assert.deepEqual(datumTarget(m,[0,0,0]),d.origin);
  near(m.position[0],d.center[0]);near(m.position[1],d.center[1]);near(m.position[2],300);
  near(d.center[0],c[0],.2);near(d.center[1],c[1],.2);
  assert.equal(m.volume(),volume);assert.equal(m.individualId,id);
 }
});
test("centering rejects an out-of-stock probe height without moving the axes",()=>{
 const m=new FiveAxisMachine(.05);m.setTool("probe");m.clampStock();const initial=[...m.position];
 assert.throws(()=>beginCurrentHeightCenter(m),/高さ/);assert.deepEqual(m.position,initial);assert.equal(m.automation,null);
});

test("upper Z datum follows shortened stock rather than original blank height",()=>{
 const m=new FiveAxisMachine(.05),g=m.grid; m.setTool("probe");m.clampStock();
 // B=0 transforms stock-local X into machine Z: remove the top 2 mm from every column.
 for(let x=g.low(g.size/2-2);x<g.n;x++)for(let y=0;y<g.n;y++)m.remove(x,y,0,g.n);
 const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);
 m.moveFiveAxes({z:c[2]-m.position[2]});
 const d=beginCurrentHeightCenter(m,{count:8});
 near(d.origin[2],c[2]+g.size/2-2,.001);
 assert.equal(d.contacts.length,9);
});

test("standalone Z touch keeps current XY and only sets the Z coordinate",()=>{
 const m=new FiveAxisMachine(.05);m.setTool("probe");m.clampStock();
 const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);
 m.moveFiveAxes({x:c[0]-m.position[0],y:-m.position[1],z:300-m.position[2]});
 const xy=m.position.slice(0,2),oldXY=[coordinateValue(m,5),coordinateValue(m,6)],q=beginZDatum(m);
 for(let i=0;i<100&&m.automation;i++)m.advanceAutomation(.1);
 assert.equal(m.automation,null);assert.deepEqual(m.position.slice(0,2),xy);
 assert.deepEqual([coordinateValue(m,5),coordinateValue(m,6)],oldXY);
 near(coordinateValue(m,7),300-q.point[2]);assert.equal(m.workDatum??null,null);
 m.setCAngle(30);near(coordinateValue(m,7),300);
});
test("standalone Z touch retains valid XY work origin and rejects misses",()=>{
 const m=new FiveAxisMachine(.05);m.setTool("probe");m.clampStock();
 const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);
 m.moveFiveAxes({z:c[2]-m.position[2]});
 const d=beginCurrentHeightCenter(m,{count:8});for(let i=0;i<1000&&m.automation;i++)m.advanceAutomation(.1);
 const old=d.origin.slice(0,2),q=beginZDatum(m);for(let i=0;i<100&&m.automation;i++)m.advanceAutomation(.1);
 assert.deepEqual(m.workDatum.origin.slice(0,2),old);near(m.workDatum.origin[2],q.point[2]);
 m.moveFiveAxes({y:100});const pos=[...m.position],datum=m.workDatum;
 assert.throws(()=>beginZDatum(m),/触針未検出/);assert.deepEqual(m.position,pos);assert.equal(m.workDatum,datum);
});

test("parallel touch aligns rotated rectangular stock via C and retains XY",()=>{
 const m=new FiveAxisMachine(.05),g=m.grid; 
 for(let x=0;x<g.n;x++)for(let y=0;y<g.n;y++){
  if(Math.abs(g.center(y))>=3.5)m.remove(x,y,0,g.n);
  else {m.remove(x,y,0,g.low(-3.5));m.remove(x,y,g.high(3.5),g.n);}
 }
 m.setTool("probe");m.clampStock();m.setCAngle(10);
 const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);
 m.moveFiveAxes({z:c[2]-m.position[2]});
 const xy=m.position.slice(0,2),volume=m.volume(),d=beginParallelDatum(m,{count:8});
 assert.equal(d.contacts.length,8);near(d.angle,10,1);near(m.cAngle,10);
 for(let i=0;i<1000&&m.automation;i++)m.advanceAutomation(.1);
 assert.equal(m.automation,null);assert.deepEqual(m.position.slice(0,2),xy);near(m.position[2],300);
 near(((m.cAngle+180)%360)-180,0,1);assert.equal(m.volume(),volume);assert.equal(m.workDatum??null,null);
 assert.equal(m.probeParallelResult,d);
});

test("parallel touch rejects round material instead of applying a false face angle",()=>{
 const m=new FiveAxisMachine(.05);m.setTool("probe");m.clampStock();const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);m.moveFiveAxes({z:c[2]-m.position[2]});
 assert.throws(()=>beginParallelDatum(m,{count:8}),/平面/);assert.equal(m.automation,null);assert.equal(m.cAngle,0);
});
