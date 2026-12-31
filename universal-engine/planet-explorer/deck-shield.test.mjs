import test from "node:test";
import assert from "node:assert/strict";
import {HangarBuggy} from "./hangar-buggy.mjs";
import {ensureMech,ensureSecondMech,ensureMiningVehicle,ensureMotorcycle} from "./vehicle-fleet.mjs";
import {roofShieldClosed,roofShieldGeometry,spacecraftGroundGeometry} from "./spacecraft-ground-geometry.mjs";
import {ROOF_RAMP,SECURITY_HANGAR_PADS} from "./ship-deck-operations.mjs";

test("existing starter fleet receives a second independent M01 once",()=>{
 const m=new HangarBuggy(),save=()=>{};
 for(const ensure of [ensureMiningVehicle,ensureMotorcycle,ensureMech])assert.equal(ensure(m,save).status,"created");
 const old=new HangarBuggy(m.snapshot());
 assert.equal(ensureSecondMech(old,save).status,"created");
 const loaded=new HangarBuggy(old.snapshot());
 for(const ensure of [ensureMech,ensureSecondMech])assert.equal(ensure(loaded,save).status,"exists");
 const units=loaded.fleet.vehicles.filter(v=>v.kind==="mech");
 assert.equal(new Set(units.map(v=>v.bay)).size,2);
 assert.equal(new Set(units.map(v=>v.id)).size,2);
 assert.equal(units.length+SECURITY_HANGAR_PADS.length,4);
});
test("both roof bays and ramp are covered during atmospheric passage",()=>{
 for(const status of ["ascent","entry","atmosphere","vtol","touchdown"])assert.ok(roofShieldClosed(status));
 for(const status of ["orbit","landed","docked"])assert.ok(!roofShieldClosed(status));
 const {positions:p}=roofShieldGeometry();
 function covered(x,z,h){
  for(let i=0;i<p.length;i+=9){
   const area=j=>{const a=i+j,b=i+(j+3)%9;return (p[a]-x)*(p[b+2]-z)-(p[b]-x)*(p[a+2]-z)};
   const signs=[0,3,6].map(area);
   if(Math.min(p[i+1],p[i+4],p[i+7])>=h&&(signs.every(v=>v>=0)||signs.every(v=>v<=0)))return true;
  }
  return false;
 }
 for(const k of [-1,1])for(const j of [-1,1]){
  for(const pad of SECURITY_HANGAR_PADS)assert.ok(covered(pad.x+1.7*k,pad.z+2.1*j,3.53));
  assert.ok(covered(k*ROOF_RAMP.halfWidth,j<0?ROOF_RAMP.start:ROOF_RAMP.end,.9));
 }
});
test("wide wings and four enlarged contact pads with retractable gear",()=>{
 for(const down of [true,false]){
  const p=spacecraftGroundGeometry(false,down).positions;
  for(const s of [-1,1]){
   assert.ok(p.some((v,i)=>i%3===0&&s*v>24));
   for(const z of [-9,16])assert.equal(p.some((v,i)=>i%3===0&&s*v>9.8&&p[i+1]===0&&Math.abs(p[i+2]-z)<1.6),down);
  }
 }
});
