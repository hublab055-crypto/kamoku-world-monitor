import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine} from "./manual-machining.mjs";
import {canHandFinish,handStroke} from "./hand-finishing.mjs";
import {splitComponents} from "./machining-multi-part.mjs";
const saw={tool:"saw",start:[0,-12],end:[0,12],width:1,depth:12};
test("hand tools require stopped clamped grid stock; saw separates real material",()=>{
 const m=new ManualMachine("mill",.1),id=m.individualId,v=m.volume();
 assert.equal(canHandFinish(m),false);assert.throws(()=>handStroke(m,saw));
 m.clampStock();m.start();assert.throws(()=>handStroke(m,saw));m.stop();
 const a=handStroke(m,saw),b=handStroke(m,saw);assert.ok(a.volume>0&&b.volume>0&&m.volume()<v);assert.equal(m.individualId,id);
 assert.equal(handStroke(m,saw).cells,0);m.clampStock();assert.equal(splitComponents(m).length,2);
});
test("subcell finish does not round up; stroke preserves volume outside the track",()=>{
 const m=new ManualMachine("mill",.1);m.clampStock();const v=m.volume(),rev=m.revision;
 const pass={tool:"flat",start:[-1,0],end:[1,0],width:1,depth:.02};
 assert.equal(handStroke(m,pass).cells,0);assert.equal(m.volume(),v);assert.equal(m.revision,rev);
 assert.ok(handStroke(m,{...pass,depth:.2}).volume>0);assert.equal(m.revision,rev+1);
 const g=m.grid;assert.deepEqual(m.columns[g.idx(0,0)],[0,g.n]);assert.ok(m.cutEvent.removed>0);
});
test("analytical stock is excluded and invalid dimensions do not mutate stock",()=>{
 const m=new ManualMachine("mill",.1);m.clampStock();const v=m.volume();
 assert.throws(()=>handStroke(m,{...saw,width:Infinity}));assert.equal(m.volume(),v);
 assert.equal(canHandFinish(new ManualMachine("mill","micron")),false);
});
