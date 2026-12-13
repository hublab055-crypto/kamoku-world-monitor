import test from "node:test";
import assert from "node:assert/strict";
import {ShipModelingBench,ASSEMBLY_BENCH,localFaceFrame,localFacePose} from "../ship-modeling-bench.mjs";
import {assemblyFaceFacets,assemblyFacePolygons} from "../assembly-spatial-ui.mjs";
import {packCadMesh} from "../cad-mesh-geometry.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+" != "+b);
const box={shape:"cube",width:.1,height:.04,depth:.06,x:0,y:.1,z:0,rotation:.6};
test("independent side faces rotate and translate relative to unchanged reference",()=>{
 const a={...box,id:1},b={...box,id:2,x:.3,rotation:-1.1};
 const m=new ShipModelingBench({version:1,parts:[a,b],joints:[]},ASSEMBLY_BENCH);
 const before={...m.parts[0]};
 assert.ok(m.fixFaces(1,2,"x",2,"z").ok);
 const A=localFaceFrame(m.parts[0],"x"),B=localFaceFrame(m.parts[1],"z");
 A.normal.forEach((v,i)=>near(v,-B.normal[i]));
 A.point.forEach((v,i)=>near(v+.002*A.normal[i],B.point[i]));
 assert.deepEqual(m.parts[0],before);
 assert.equal(new ShipModelingBench(m.snapshot(),ASSEMBLY_BENCH).joints.length,1);
});
test("top face uses reference yaw and rejects unsupported tilt or flipping",()=>{
 const a={...box},b={...box,rotation:-.8},p=localFacePose(a,b,"y","-y",0);
 near(p.rotation,a.rotation);near(p.y,a.y+a.height);
 assert.throws(()=>localFacePose(a,b,"y","x"));
 assert.throws(()=>localFacePose(a,b,"y","y"));
});
test("only selected planar face is projected; other geometry stays unmarked",()=>{
 const a={...box},f=assemblyFaceFacets(a,"x");assert.equal(f.length,1);
 assert.ok(f[0].every(v=>v[0]===1));
 const poly=assemblyFacePolygons({x:0,z:0,top:0},a,"x")[0];
 const frame=localFaceFrame(a,"x");
 poly.forEach(v=>near(frame.normal.reduce((s,n,i)=>s+n*(v[i]-frame.point[i]),0),0));
 assert.equal(assemblyFaceFacets({...a,shape:"sphere"},"y").length,0);
 const mesh=packCadMesh([{vertices:[[0,0,0],[10,0,0],[10,10,0],[0,10,0]]},{vertices:[[0,0,10],[10,0,10],[10,10,10],[0,10,10]]}]);
 assert.equal(assemblyFaceFacets({...a,cadMesh:mesh.mesh},"y").length,1);
 assert.equal(assemblyFaceFacets({...a,cadMesh:mesh.mesh},"x").length,0);
});
