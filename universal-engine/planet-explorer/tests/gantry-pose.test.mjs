import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {HangarHandling,handlingAction} from "../hangar-handling.mjs";
import {ManualMachine,stockGrid} from "../manual-machining.mjs";
import {WorkshopParts,encodeStock,decodeStock} from "../workshop-parts.mjs";
import {axisQuat,partBounds,rotateVec} from "../assembly-pose.mjs";
import {checkedOrientation,rotateGantry,gantryAngles,gantryExtents,findGantryBenchSlot,stockForGantryPose} from "../gantry-pose.mjs";
import {pickCargo,placeCargo} from "../gantry-cargo.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function asymmetric(){
 const mode="0.5",g=stockGrid(mode),columns=Array(g.n*g.n).fill([]);
 for(let y=30;y<36;y++)for(let x=20;x<30;x++)columns[g.idx(x,y)]=[40,48];
 return encodeStock({count:()=>480,kind:"mill",stockMode:mode,individualId:"asymmetric-gantry-test",initialVolume:60,columns});
}
test("6-axis wrist uses orthonormal rigid rotations and canonical readout",()=>{
 const q=rotateGantry(checkedOrientation(),"a",Math.PI/2);
 const up=rotateVec(q,[0,1,0]);near(up[2],1);near(up[1],0);
 assert.deepEqual(gantryAngles(q),[90,0,0]);
 const b=rotateGantry(checkedOrientation(),"b",Math.PI/2);
 near(rotateVec(b,[0,1,0])[0],-1);
 const c=rotateGantry(checkedOrientation(),"c",Math.PI/2);
 near(rotateVec(c,[0,0,1])[0],1);
 assert.deepEqual(gantryAngles(c),[0,0,90]);
 const combo=rotateGantry(q,"b",Math.PI/3);
 near(Math.hypot(...combo),1);
});
test("180-degree B inversion preserves voxel volume, identity and geometry",()=>{
 const stock=asymmetric(),g=stockGrid(stock.mode),q=rotateGantry(checkedOrientation(),"b",Math.PI);
 const flipped=stockForGantryPose(stock,q),decoded=decodeStock(flipped,g,stock.kind);
 assert.equal(flipped.individualId,stock.individualId);assert.equal(flipped.initialVolume,stock.initialVolume);
 assert.deepEqual(decoded.columns[g.idx(g.n-1-20,30)],[g.n-48,g.n-40]);
 assert.equal(decoded.columns.filter(r=>r.length).length,60);
 const twice=stockForGantryPose(flipped,q);
 assert.deepEqual(decodeStock(twice,g,stock.kind).columns,decodeStock(stock,g,stock.kind).columns);
});
test("180-degree A inversion and horizontal quarter turn preserve material; unsupported tilt rejected",()=>{
 const stock=asymmetric(),g=stockGrid(stock.mode);
 const a=stockForGantryPose(stock,axisQuat([1,0,0],Math.PI)),aa=decodeStock(a,g,stock.kind);
 assert.deepEqual(aa.columns[g.idx(20,g.n-1-30)],[g.n-48,g.n-40]);
 const c=stockForGantryPose(stock,axisQuat([0,1,0],Math.PI/2)),cc=decodeStock(c,g,stock.kind);
 assert.deepEqual(cc.columns[g.idx(g.n-1-30,20)],[40,48]);
 assert.throws(()=>stockForGantryPose(stock,axisQuat([1,0,0],Math.PI/2)),/180°反転/);
 assert.throws(()=>stockForGantryPose({...stock,threadedHole:{diameter:5}},axisQuat([1,0,0],Math.PI)),/ねじ穴/);
});
test("tilted assembly placement is above the bench and avoids occupied slots",()=>{
 const q=axisQuat([1,0,0],Math.PI/2),part={shape:"cube",width:.10,height:.06,depth:.14,rotation:0};
 const s={width:1.4,depth:1.5},p=findGantryBenchSlot([],part,q,s);
 near(partBounds(p).lo[1],0);near(partBounds(p).hi[1],.14);
 assert.deepEqual(p.orientation,q);
 const next=findGantryBenchSlot([p],part,q,s);assert.ok(next.x!==p.x||next.z!==p.z);
});
test("robot hand, jaws and carried part rotate together and restore after save; floor tilt blocked",()=>{
 const m=new HangarBuggy(),h=m.handling;h.selectHand("jaw3");
 const item={id:"test",name:"workpiece",stock:{individualId:"test",kind:"mill"}};
 h.cargo=item;h.cargoGeometry={w:.1,h:.06,d:.14};
 const before=h.visuals(m.floor).find(p=>p.id==="gantry-cargo");
 h.jog(m.floor,"a",Math.PI/2);
 const after=h.visuals(m.floor).find(p=>p.id==="gantry-cargo");
 assert.notDeepEqual(after.orientation,before.orientation);
 assert.equal(h.visuals(m.floor).filter(p=>p.id.startsWith("crane-jaw")).length,3);
 assert.ok(h.visuals(m.floor).filter(p=>p.id.startsWith("crane-jaw")).every(p=>p.orientation.every((v,i)=>Math.abs(v-h.orientation[i])<1e-7)));
 const restored=new HangarHandling({...h.snapshot(),cargo:null});
 assert.deepEqual(restored.orientation,h.orientation);
 h.cargo=null;h.cargoGeometry=null;
 const id=m.floor.create("large","cube",.3,.1,.3);h.grab(m.floor,id);
 assert.throws(()=>h.jog(m.floor,"a",Math.PI),/C軸/);
});
test("failed rotation save rolls orientation back; opposing source pose is retained at assembly",()=>{
 const m=new HangarBuggy(),h=m.handling;h.selectHand("jaw2");
 const inventory=new WorkshopParts(),item=inventory.add(asymmetric(),"test"),items=[];
 let failed=false,saved;
 const ledger={inventory,save(data){if(failed)throw Error("save failed");saved=structuredClone(data);},gantry:{
  items(k){return k==="assembly"?items:[]},ownedIds(){return items.map(p=>p.id)},take(k,id){items.splice(items.findIndex(p=>p.id===id),1)},put(k,p){items.push(p)},capture(){return items.slice()},restore(v){items.splice(0,items.length,...v)},save(data){ledger.save(data)}
 }};
 assert.ok(pickCargo(m,ledger,"shelf",item.id).ok);
 const original=h.orientation.slice();failed=true;
 assert.equal(handlingAction(m,ledger,(h,f)=>h.jog(f,"b",Math.PI/2)).ok,false);assert.deepEqual(h.orientation,original);
 failed=false;assert.ok(handlingAction(m,ledger,(h,f)=>h.jog(f,"b",Math.PI/2)).ok);
 assert.deepEqual(new HangarHandling(saved.handling).orientation,h.orientation);
 h.gotoStation("assembly");while(h.transit)h.tick(.2);
 const orientation=h.orientation.slice();
 assert.ok(placeCargo(m,ledger,"assembly").ok);assert.deepEqual(items[0].orientation,orientation);
 assert.ok(pickCargo(m,ledger,"assembly",item.id).ok);assert.deepEqual(h.orientation,orientation);
});
test("machine handoff rejects a vertical quarter turn without releasing cargo, then accepts exact reversal",()=>{
 const m=new HangarBuggy(),h=m.handling;h.selectHand("jaw2");
 const inventory=new WorkshopParts(),stock=asymmetric(),item=inventory.add(stock,"test"),placed=[];
 const ledger={inventory,gantry:{items(){return []},ownedIds(){return placed.map(p=>p.id)},put(k,p){assert.equal(k,"machine");placed.push(p)},capture(){return placed.slice()},restore(v){placed.splice(0,placed.length,...v)},save(){}}};
 assert.ok(pickCargo(m,ledger,"shelf",item.id).ok);
 h.jog(m.floor,"b",Math.PI/2);h.gotoStation("machine");while(h.transit)h.tick(.2);
 assert.equal(placeCargo(m,ledger,"machine").ok,false);assert.equal(h.cargo.id,item.id);assert.equal(placed.length,0);
 h.jog(m.floor,"b",Math.PI/2);
 assert.equal(new HangarHandling(h.snapshot()).axes[1],Math.PI);
 assert.ok(placeCargo(m,ledger,"machine").ok);assert.equal(h.cargo,null);
 assert.equal(placed[0].id,item.id);
 const g=stockGrid(stock.mode);
 assert.deepEqual(decodeStock(placed[0].stock,g,stock.kind).columns,decodeStock(stockForGantryPose(stock,axisQuat([0,0,1],Math.PI)),g,stock.kind).columns);
});
