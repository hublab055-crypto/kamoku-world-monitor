import test from "node:test";
import assert from "node:assert/strict";
import {facilityParts,facilitySiteClear,facilityDistance,groundFacilities,solarFacilities} from "../starway-facility-scene.mjs";
test("field scenes derive from the persisted industry ledger, build stages and readiness",()=>{
 const anchor={lat:1,lon:2,yaw:.4};
 const f={type:"mine",site:"terra",id:"FAC-1",anchor,phase:"building",remaining:20};
 assert.ok(facilityParts(f).length>0);assert.ok(facilityParts({...f,remaining:8}).length>facilityParts(f).length);
 const done={...f,phase:"idle"};assert.ok(facilityParts(done).length>facilityParts({...f,remaining:8}).length);
 for(const type of ["mine","farm","refinery","factory","solar"]){
  const parts=facilityParts({...done,type,phase:"working"},3);
  assert.ok(parts.length>10);assert.ok(parts.every(p=>[p.x,p.y,p.z,p.w,p.h,p.d,p.yaw,...p.color].every(Number.isFinite)&&p.w>0&&p.h>0&&p.d>0));
 }
 assert.equal(groundFacilities({facilities:[done]},"nix").length,0);
 assert.equal(groundFacilities({facilities:[done]},"terra").length,1);
 assert.equal(facilitySiteClear([done],"terra",anchor,6371000),false);
 assert.equal(facilitySiteClear([done],"nix",anchor,6371000),true);
 assert.ok(facilityDistance(anchor,{...anchor,lon:2.001})>100);
});
test("solar facility orbital map follows selected star and distance, advances orbital angle",()=>{
 const a={type:"solar",site:"helios",id:"FAC-2",au:.2,phase:"idle"};
 const b={...a,id:"FAC-3",site:"aster",au:.5};
 assert.equal(solarFacilities({facilities:[a,b]},"helios",0).length,1);
 const angle=solarFacilities({facilities:[a,b]},"helios",0)[0].angle;
 assert.notEqual(solarFacilities({facilities:[a,b]},"helios",1)[0].angle,angle);
});
