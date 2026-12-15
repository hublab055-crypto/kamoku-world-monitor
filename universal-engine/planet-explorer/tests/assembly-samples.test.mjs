import test from "node:test";
import assert from "node:assert/strict";
import {buildAssemblySample,loadAssemblySample} from "../assembly-samples.mjs";
import {ShipModelingBench,ASSEMBLY_BENCH} from "../ship-modeling-bench.mjs";
import {cadMeshGeometry} from "../cad-mesh-geometry.mjs";
import {assemblyStock} from "../workshop-assembly-stock.mjs";
test("engine has separate named parts and 50mm piston stroke",()=>{
 const m=buildAssemblySample("engine");assert.equal(m.parts.length,7);assert.equal(m.joints.length,3);
 assert.ok(m.parts.every(p=>p.displayName));const piston=m.parts.find(p=>p.id===4);
 const x=piston.x;assert.ok(m.driveJoint(2,Math.PI).ok);assert.ok(Math.abs(x-piston.x-.05)<1e-9);
 for(let i=0;i<=360;i+=5)assert.ok(m.driveJoint(2,i*Math.PI/180).ok);
 assert.equal(new ShipModelingBench(assemblyStock(m).snapshot,ASSEMBLY_BENCH).joints.length,3);
 assert.ok(m.releaseJoint(4).ok);assert.equal(m.joints.length,0);
});
test("planetary has separate motor, sun, ring, carrier, three planets and pins",()=>{
 const m=buildAssemblySample("planetary");assert.equal(m.parts.length,11);assert.equal(m.joints.length,0);
 for(const p of m.parts.filter(p=>p.cadMesh))assert.ok(cadMeshGeometry(p.cadMesh).indices.length>0);
 assert.equal(new ShipModelingBench(assemblyStock(m).snapshot,ASSEMBLY_BENCH).parts.length,11);
 assert.notEqual(m.assemblyIndividualId,buildAssemblySample("planetary").assemblyIndividualId);
});
test("sample load refuses occupied bench and restores state on failed save",()=>{
 const m=new ShipModelingBench(undefined,ASSEMBLY_BENCH),before=m.snapshot();
 assert.equal(loadAssemblySample(m,"engine",()=>false).ok,false);assert.deepEqual(m.snapshot(),before);
 assert.ok(loadAssemblySample(m,"engine",()=>true).ok);const occupied=m.snapshot();
 assert.equal(loadAssemblySample(m,"planetary",()=>true).ok,false);assert.deepEqual(m.snapshot(),occupied);
});
