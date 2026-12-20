import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {transportTargets,resolveTarget} from "../gantry-targets.mjs";
const item=id=>({id,name:"同名",stock:{kind:"mill",individualId:id}});
test("same-name shelf targets follow identity across reorder and expire on removal",()=>{
 const m=new HangarBuggy(),items=[item("one"),item("two")],ledger={inventory:{items}};
 const t=transportTargets(m,ledger).find(x=>x.id==="two");
 items.reverse();assert.equal(resolveTarget(m,ledger,t.key).id,"two");
 items.shift();assert.equal(resolveTarget(m,ledger,t.key),null);
 assert.equal(m.handling.cargo,null);
});
test("bolted members yield one hook target, invalidated by group changes",()=>{
 const m=new HangarBuggy(),f=m.floor;
 const a=f.create("a","cube",.1,.1,.1),b=f.create("b","cube",.1,.1,.1);
 f.bolts.push({a,b});
 const group=transportTargets(m,null).filter(t=>[a,b].includes(t.id));
 assert.equal(group.length,1);assert.ok(group[0].hookOnly);assert.match(group[0].label,/締結 2点/);
 f.bolts.pop();assert.equal(resolveTarget(m,null,group[0].key),null);
});
test("all five areas produce projectable markers and machine readiness is rechecked",()=>{
 const m=new HangarBuggy();m.floor.create("test","cube",.1,.1,.1);
 m.handling.serviceStock=item("service");
 let ready=true;
 const ledger={inventory:{items:[item("shelf")]},gantry:{items(k){return k==="machine"&&!ready?[]:[{...item(k),x:1,y:1,z:1}]}}};
 const targets=transportTargets(m,ledger);
 assert.deepEqual(new Set(targets.map(t=>t.station)),new Set(["floor","service","assembly","machine","shelf"]));
 assert.ok(targets.every(t=>t.point.every(Number.isFinite)));
 ready=false;assert.equal(resolveTarget(m,ledger,targets.find(t=>t.station==="machine").key),null);
});
