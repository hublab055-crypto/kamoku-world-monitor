import test from "node:test";
import assert from "node:assert/strict";
import {ShipModelingBench,ASSEMBLY_BENCH} from "../ship-modeling-bench.mjs";
import {partCenter,partBounds,partQuat,rotateVec,rotatePartSwipe,faceFrame3d,alignFace3d,axisQuat,withOrientation} from "../assembly-pose.mjs";
import {pickAssemblyFeature} from "../assembly-spatial-ui.mjs";
import {jointPose} from "../workshop-joints.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" != "+b);
const box={shape:"cube",width:.12,height:.06,depth:.08,x:0,y:.35,z:0,rotation:0,id:1};
test("swipe rotates around centre in three dimensions, preserves dimensions and saves orientation",()=>{
 const b=new ShipModelingBench({version:1,parts:[box],joints:[]},ASSEMBLY_BENCH);
 const before=partCenter(b.parts[0]);assert.ok(b.rotateSpatial(1,35,60).ok);
 const p=b.parts[0];partCenter(p).forEach((v,i)=>near(v,before[i]));assert.ok(Math.abs(rotateVec(partQuat(p),[0,1,0])[1])<.9);
 assert.equal(p.width,box.width);assert.equal(p.height,box.height);
 assert.deepEqual(new ShipModelingBench(b.snapshot(),ASSEMBLY_BENCH).parts[0].orientation,p.orientation);
});
test("rotating a resting part lifts only enough to clear the worktable",()=>{
 const b=new ShipModelingBench({version:1,parts:[{...box,y:0}],joints:[]},ASSEMBLY_BENCH);assert.ok(b.rotateSpatial(1,0,90).ok);
 near(partBounds(b.parts[0]).lo[1],0);near(b.parts[0].x,0);
});
test("top-to-side and tilted face mates align centres and opposite normals and survive save",()=>{
 const a=withOrientation(box,axisQuat([0,0,1],.4)),b={...box,id:2,x:.35};
 const m=new ShipModelingBench({version:1,parts:[a,b],joints:[]},ASSEMBLY_BENCH);
 const before=JSON.stringify(m.parts[0]);assert.ok(m.fixFaces(1,2,"x",1,"y",true).ok);
 const A=faceFrame3d(m.parts[0],"x"),B=faceFrame3d(m.parts[1],"y");A.normal.forEach((v,i)=>near(v,-B.normal[i]));A.point.forEach((v,i)=>near(v+.001*A.normal[i],B.point[i]));
 assert.equal(JSON.stringify(m.parts[0]),before);assert.equal(new ShipModelingBench(m.snapshot(),ASSEMBLY_BENCH).joints.length,1);
});
test("direct pick selects nearest actual face, excludes first part from second pick",()=>{
 const station={x:0,z:0,top:-.005},a={...box,y:.1},b={...box,id:2,y:.2};
 const project=([x,y,z])=>({u:.5+x,v:.5+z,depth:2-y,onScreen:true});
 assert.equal(pickAssemblyFeature(station,[a,b],project,.5,.5).id,2);
 assert.equal(pickAssemblyFeature(station,[a,b],project,.5,.5).axis,"y");
 assert.equal(pickAssemblyFeature(station,[a,b],project,.5,.5,"face","moving",2).id,1);
 assert.equal(pickAssemblyFeature(station,[a,b],project,.9,.9),null);
});
test("shaft insertion and rotation track a tilted reference axis",()=>{
 const a=withOrientation(box,axisQuat([0,0,1],.6)),b={...box,id:2};
 const [fixed,p]=jointPose({type:"revolute",depth:5,pose3d:true},a,b,.8),A=faceFrame3d(a,"y"),B=faceFrame3d(p,"-y");
 assert.equal(fixed,a);A.normal.forEach((v,i)=>near(v,-B.normal[i]));A.point.forEach((v,i)=>near(v-A.normal[i]*.005,B.point[i]));
});
