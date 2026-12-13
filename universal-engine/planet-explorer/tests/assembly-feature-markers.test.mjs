import test from "node:test";
import assert from "node:assert/strict";
import {assemblyFeatureMarker,assemblyHandleLabel,oppositeAssemblyAxis} from "../assembly-spatial-ui.mjs";

const station={x:0,z:0,top:0};
const p={id:2,x:0,y:0,z:0,width:.1,height:.2,depth:.3,rotation:0};
const close=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-10));
test("name visibility is opt-in for desk and shelf",()=>{
 assert.equal(assemblyHandleLabel(p,0,"加工品A"),"#2");
 assert.equal(assemblyHandleLabel(null,1,"加工品A"),"棚2");
 assert.equal(assemblyHandleLabel(p,0,"加工品A",true),"#2 加工品A");
 assert.equal(assemblyHandleLabel(null,1,"加工品A",true),"棚2 加工品A");
});
test("opposite face markers match all six envelope directions",()=>{
 const center=[0,.105,0];
 for(const [axis,k,h] of [["x",0,.05],["y",1,.1],["z",2,.15]]){
  const a=assemblyFeatureMarker(station,p,"face",axis,"base"),b=assemblyFeatureMarker(station,p,"face",oppositeAssemblyAxis(axis),"moving");
  const expected=[...center];expected[k]+=h;close(a.point,expected);expected[k]-=2*h;close(b.point,expected);
  assert.equal(oppositeAssemblyAxis(oppositeAssemblyAxis(axis)),axis);
 }
 const rotated=assemblyFeatureMarker(station,{...p,rotation:Math.PI/2},"face","x","base");
 close(rotated.point,[.15,.105,0]);
});
test("bore and moving shaft markers follow their current orientation",()=>{
 const hole=assemblyFeatureMarker(station,p,"bore","y","base");close(hole.point,[0,.205,0]);close(hole.line[0],[0,.005,0]);
 const shaft={...p,workpiece:{kind:"lathe"},rotation:Math.PI/2};
 const before=assemblyFeatureMarker(station,shaft,"revolute","-y","moving");
 assert.equal(before.label,"軸中心");close(before.point,[0,.105,.05]);
 const after=assemblyFeatureMarker(station,{...shaft,shaftUpright:true},"slider","-y","moving");close(after.point,[0,.005,0]);
});
