import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {driveSpec,validateBuggySpec} from "../buggy-spec.mjs";
import {stepDrive,drivePose} from "../buggy-drive.mjs";
import {exchangeBuggyPlate} from "../buggy-workpiece.mjs";
import {WorkshopParts} from "../workshop-parts.mjs";
function detach(m,id){while(m.parts[id].bolts)assert.ok(m.bolt(id,-1));assert.ok(m.detach(id));}
test("spec changes require relevant disassembly, preserve identity and persist",()=>{
 const m=new HangarBuggy();assert.equal(m.configure({driveTeeth:20}).ok,false);assert.ok(m.moveTo("service"));
 assert.equal(m.configure({driveTeeth:20}).ok,false);detach(m,"chain");assert.equal(m.configure({driveTeeth:20}).ok,false);detach(m,"driveSprocket");detach(m,"drivenSprocket");
 assert.equal(m.configure({driveTeeth:20,drivenTeeth:50}).ok,true);
 assert.equal(driveSpec(m.spec).ratio,7.5);
 assert.equal(m.configure({driveTeeth:100}).ok,false);
 const n=new HangarBuggy(m.snapshot());assert.equal(n.spec.driveTeeth,20);assert.ok(n.parts.chain.detached);
 assert.equal(n.configure({wheelDiameter:.7}).ok,false);
 for(const id of ["wheel00","wheel01","wheel10","wheel11"])detach(n,id);
 assert.ok(n.configure({wheelDiameter:.7}).ok);assert.equal(n.visualParts().find(p=>p.id==="wheel00").w,.7);
});
test("torque and wheel diameter affect vehicle acceleration and gearing",()=>{
 const a=driveSpec({torque:10,driveTeeth:15,drivenTeeth:45}),b=driveSpec({torque:30,driveTeeth:15,drivenTeeth:45});
 const p={...drivePose("parking"),x:0,z:0,engine:true};
 const input={throttle:1,brake:0,steer:0};const w={hatch:false};
 assert.ok(stepDrive({...p,spec:b},input,.05,w).speed>stepDrive({...p,spec:a},input,.05,w).speed);
 assert.throws(()=>validateBuggySpec({wheelDiameter:2}));
 assert.equal(stepDrive({...p,spec:b}, {...input,brake:1},.05,w).speed,0);
});
test("machined plate exchange moves original item, returns it, and rolls back save failure",()=>{
 const m=new HangarBuggy();assert.ok(m.moveTo("service"));detach(m,"mountPlate");
 const inv=new WorkshopParts();const item=inv.add({version:1,kind:"mill",individualId:"plate-1"},"試作プレート");
 let saved=null,fail=false;const ledger={inventory:inv,save:s=>{if(fail)throw Error("save");saved=s;}};
 const preview=()=>({w:.1,h:.02,d:.1,cadMesh:"sample"});
 fail=true;assert.equal(exchangeBuggyPlate(m,ledger,item.id,preview).ok,false);assert.equal(inv.items.length,1);assert.equal(m.customPlate,null);
 fail=false;assert.ok(exchangeBuggyPlate(m,ledger,item.id,preview).ok);assert.equal(inv.items.length,0);assert.equal(saved.customPlate.stock.individualId,item.id);
 assert.ok(exchangeBuggyPlate(m,ledger,null,preview).ok);assert.equal(inv.items[0].id,item.id);assert.equal(saved.customPlate,null);
});
