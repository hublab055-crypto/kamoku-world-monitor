import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {exchangeBuggyDrivePart,drivePartPreview} from "../buggy-workpiece.mjs";
import {WorkshopParts} from "../workshop-parts.mjs";
import {ManualMachine} from "../manual-machining.mjs";
function detach(m,id){while(m.parts[id].bolts)assert.ok(m.bolt(id,-1));assert.ok(m.detach(id));}
test("separate sprocket and coupling slots require disassembly; workpiece transfer is atomic",()=>{
 const m=new HangarBuggy(),inv=new WorkshopParts();assert.ok(m.moveTo("service"));
 const first=inv.add({version:1,kind:"mill",individualId:"drive-1"},"drive"),second=inv.add({version:1,kind:"mill",individualId:"driven-1"},"driven");
 let fail=false,saved=null;const ledger={inventory:inv,save:s=>{if(fail)throw Error("save failed");saved=s;}};
 const preview=(slot,stock)=>({w:.06,h:.012,d:.06,cadMesh:stock.individualId,cadAxis:"y"});
 assert.equal(exchangeBuggyDrivePart(m,ledger,"driveSprocket",first.id,preview).ok,false);
 detach(m,"driveSprocket");detach(m,"drivenSprocket");
 assert.ok(exchangeBuggyDrivePart(m,ledger,"driveSprocket",first.id,preview).ok);
 assert.ok(exchangeBuggyDrivePart(m,ledger,"drivenSprocket",second.id,preview).ok);
 assert.equal(inv.items.length,0);assert.equal(saved.customDriveParts.driveSprocket.stock.individualId,first.id);
 assert.equal(saved.customDriveParts.drivenSprocket.stock.individualId,second.id);
 assert.equal(m.visualParts().find(p=>p.id==="driveSprocket").cadMesh,first.id);
 assert.equal(m.visualParts().find(p=>p.id==="drivenSprocket").cadMesh,second.id);
 fail=true;assert.equal(exchangeBuggyDrivePart(m,ledger,"driveSprocket",null,preview).ok,false);
 assert.equal(inv.items.length,0);assert.ok(m.customDriveParts.driveSprocket);
 fail=false;assert.ok(exchangeBuggyDrivePart(m,ledger,"driveSprocket",null,preview).ok);
 assert.equal(inv.items[0].id,first.id);assert.equal(m.customDriveParts.driveSprocket,undefined);
});
test("actual small lathe stock is restored as an axial coupling without resizing",()=>{
 const machine=new ManualMachine("lathe","0.1"),stock=machine.exportStock();
 const q=drivePartPreview("shaftCoupling",stock);
 assert.equal(q.cadAxis,"x");assert.ok(q.w>=.015&&q.w<=.03);assert.ok(q.h>=.015&&q.h<=.03);assert.ok(q.cadMesh);
 assert.throws(()=>drivePartPreview("driveSprocket",stock));
 const m=new HangarBuggy();assert.ok(m.moveTo("service"));detach(m,"shaftCoupling");const inv=new WorkshopParts();
 const item=inv.add(stock,"coupling");assert.ok(exchangeBuggyDrivePart(m,{inventory:inv,save(){}}, "shaftCoupling",item.id).ok);
 const restored=new HangarBuggy(m.snapshot());assert.equal(restored.customDriveParts.shaftCoupling.stock.individualId,item.id);
 assert.equal(restored.drivePartMeshes.shaftCoupling.cadMesh,q.cadMesh);assert.equal(restored.parts.shaftCoupling.detached,true);
});
test("legacy buggy save gains standard drive parts without losing installed plate",()=>{
 const m=new HangarBuggy({version:2,parts:{engine:{bolts:0,detached:true}},spec:{name:"旧車両"}});
 assert.equal(m.spec.name,"旧車両");assert.equal(m.parts.driveSprocket.bolts,2);
 assert.equal(m.parts.drivenSprocket.bolts,4);assert.equal(m.parts.shaftCoupling.bolts,2);
 assert.equal(m.parts.engine.detached,true);assert.deepEqual(m.customDriveParts,{});
});
