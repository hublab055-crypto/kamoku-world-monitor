import test from "node:test";
import assert from "node:assert/strict";
import {FloorFabrication} from "../floor-fabrication.mjs";
import {VehicleFleet,vehicleDefinition,vehicleVisual,collides,VEHICLE_BAYS,transactFleet} from "../vehicle-fleet.mjs";
import {HangarBuggy} from "../hangar-buggy.mjs";
import {ManualMachine} from "../manual-machining.mjs";
import {boreFeature} from "../workshop-joints.mjs";
const values=n=>({name:"試作車",axleZ:n===6?[-.9,0,.9]:[-.75,.75],engineZ:.2,driveMode:"chain",driveAxle:n===6?2:1,ratio:5,mass:250});
function structure(f,n){
 const frame=[f.create("frame","cube",n===2?.25:.65,.1,1.8)],wheels=Array.from({length:n},()=>f.create("wheel","cylinder",.45,.12,.45)),axles=Array.from({length:n===6?3:2},()=>f.create("axle","cylinder",.06,n===2?.25:.95,.06));
 return {frame,wheels,axles,...Object.fromEntries(["drive","seat","steering","brake","throttle"].map(k=>[k,f.create(k,"cube",.10,.08,.10)]))};
}
const dummyEngine={id:"test-engine",location:"floor",spec:{displacement:133,torque:18,maxRPM:6000},values:{bore:65,stroke:40,rodLength:75},parts:[]};
test("independent vehicle definitions support 2/4/6 wheels and enforce roles, spacing, direct ratio",()=>{
 for(const n of [2,4,6]){const f=new FloorFabrication(),r=structure(f,n),v=vehicleDefinition(f.parts,r,dummyEngine,values(n));assert.equal(v.n,n);assert.equal(v.spec.wheelbase,n===6?1.8:1.5);assert.equal(v.spec.ratio,5);assert.throws(()=>vehicleDefinition(f.parts,{...r,brake:r.seat},dummyEngine,values(n)));assert.throws(()=>vehicleDefinition(f.parts,r,dummyEngine,{...values(n),axleZ:[0,0]}));assert.throws(()=>vehicleDefinition(f.parts,r,dummyEngine,{...values(n),driveMode:"direct"}));}
});
test("fleet consumes distinct components, derives wheel positions and keeps parked vehicle independent",()=>{
 const f=new FloorFabrication(),r=structure(f,6),fleet=new VehicleFleet();f.engine=dummyEngine;const id=fleet.build(f,r,values(6));assert.equal(f.parts.length,0);assert.equal(f.engine,null);const v=fleet.get(id),p=VEHICLE_BAYS[v.bay];assert.equal(vehicleVisual(v,p).filter(q=>r.wheels.includes(q.id)).length,6);assert.ok(fleet.mount(id,p));fleet.drive.engine=true;fleet.tick({throttle:1},.05,{hatch:false});assert.ok(fleet.drive.speed>0);assert.ok(fleet.park());assert.equal(fleet.drive,null);
 assert.equal(collides({...p,spec:v.spec},[{...p,spec:v.spec}]),true);assert.equal(collides({...p,spec:v.spec},[{...p,x:p.x+10,spec:v.spec}]),false);
});
function makeEngine(f){
 const stocks=Array.from({length:6},()=>new ManualMachine("mill","0.5").exportStock());
 const piston=new ManualMachine("lathe","micron").exportStock();piston.precision={segments:[{a:-60000,b:-10000,d:0},{a:-10000,b:10000,d:64000},{a:10000,b:60000,d:0}]};stocks[3]=piston;
 const cyl=new ManualMachine("mill","0.5"),g=cyl.grid;for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++)if(Math.hypot(g.center(x),g.center(y))<33)cyl.remove(x,y,0,g.n);stocks[4]=cyl.exportStock();
 const ids=stocks.map((stock,i)=>f.import({id:stock.individualId,name:"engine"+i,stock}));f.build(ids,{bore:boreFeature(stocks[4]).diameter,stroke:40,rodLength:75,torque:18,maxRPM:6000});return ids;
}
test("real workpiece engine and chassis survive save, return and failed ledger write without duplication",()=>{
 const m=new HangarBuggy(),ids=makeEngine(m.floor),r=structure(m.floor,4),before=m.snapshot(),ledger={save(){throw Error("save");}};
 assert.equal(transactFleet(m,ledger,(fleet,floor)=>fleet.build(floor,r,values(4))).ok,false);assert.deepEqual(m.snapshot(),before);
 const result=transactFleet(m,{save(){}},(fleet,floor)=>fleet.build(floor,r,values(4)));assert.equal(result.ok,true,result.message);
 const saved=m.snapshot(),restored=new HangarBuggy(saved);assert.equal(restored.fleetError,undefined);assert.deepEqual(restored.snapshot(),saved);const v=restored.fleet.vehicles[0];assert.equal(v.engine.parts.length,6);assert.equal(restored.floor.engine,null);restored.fleet.dismantle(restored.floor,v.id);assert.equal(restored.fleet.vehicles.length,0);assert.deepEqual(restored.floor.engine.parts.map(p=>p.id),ids);assert.ok(restored.floor.parts.some(p=>p.id===r.frame[0]));
});
