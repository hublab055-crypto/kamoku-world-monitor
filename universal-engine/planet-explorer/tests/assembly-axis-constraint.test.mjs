import test from "node:test";
import assert from "node:assert/strict";
import {ShipModelingBench,ASSEMBLY_BENCH} from "../ship-modeling-bench.mjs";
import {axisQuat,withOrientation,faceFrame3d,partQuat,rotateVec} from "../assembly-pose.mjs";
import {jointPose} from "../workshop-joints.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" != "+b);
const a=withOrientation({id:1,shape:"cube",x:0,y:.4,z:0,width:.08,height:.06,depth:.08,rotation:0},axisQuat([0,0,1],.45));
const b={id:2,shape:"cylinder",x:.2,y:.4,z:0,width:.02,height:.05,depth:.02,rotation:0};
const joint={id:2,a:1,b:2,type:"cylindrical",pose3d:true,depth:5,maxDepth:20,value:0,a0:0,b0:0,hole:{diameter:21,length:20},shaft:{diameter:20,length:50},fit:{clearance:1,radial:.5}};
function checkAxis(ref,moving,depth){const A=faceFrame3d(ref,"y"),B=faceFrame3d(moving,"-y");A.normal.forEach((v,i)=>near(v,-B.normal[i]));A.point.forEach((v,i)=>near(v-A.normal[i]*depth/1000,B.point[i]));}
test("cylindrical joint independently slides and rotates on a tilted reference axis",()=>{
 const m=new ShipModelingBench({version:1,parts:[a,b],joints:[]},ASSEMBLY_BENCH);
 Object.assign(m.parts[1],jointPose(joint,a,b,0)[1]);m.joints=[{...joint}];
 const initial=JSON.stringify(m.parts[0]);
 assert.ok(m.driveAxis(2,12,1.1).ok);checkAxis(m.parts[0],m.parts[1],12);
 assert.equal(m.joints[0].value,1.1);assert.equal(m.joints[0].depth,12);
 const angle=partQuat(m.parts[1]);assert.ok(m.driveAxis(2,19,1.1).ok);partQuat(m.parts[1]).forEach((v,i)=>near(v,angle[i]));
 assert.ok(m.driveAxis(2,100,2).ok);assert.equal(m.joints[0].depth,20);checkAxis(m.parts[0],m.parts[1],20);
 assert.equal(m.driveAxis(1,5,0).ok,false);assert.equal(JSON.stringify(m.parts[0]),initial);
 const restored=new ShipModelingBench(m.snapshot(),ASSEMBLY_BENCH);assert.equal(restored.joints[0].type,"cylindrical");assert.equal(restored.joints[0].depth,20);assert.ok(restored.driveAxis(2,8,.2).ok);checkAxis(restored.parts[0],restored.parts[1],8);
});
test("revolute keeps insertion fixed; fixed insertion ignores angle",()=>{
 const r={...joint,type:"revolute"},fixed={...joint,type:"bolt"};
 const p=jointPose(r,a,b,.7)[1],q=jointPose(r,a,b,1.5)[1];checkAxis(a,p,5);checkAxis(a,q,5);
 assert.ok(Math.abs(partQuat(p).reduce((s,v,i)=>s+v*partQuat(q)[i],0))<.999);
 assert.deepEqual(jointPose(fixed,a,b,0)[1],jointPose(fixed,a,b,1.5)[1]);
});

function limitedModel(type="cylindrical"){
 const m=new ShipModelingBench({version:1,parts:[a,b],joints:[]},ASSEMBLY_BENCH);
 const j={...joint,type,value:type==="slider"?5:0};
 Object.assign(m.parts[1],jointPose(j,a,b,j.value)[1]);m.joints=[j];return m;
}
test("cylindrical travel stops clamp both axes and survive restoration",()=>{
 const m=limitedModel(),initial=JSON.stringify(m.parts[0]);
 assert.equal(m.setJointLimits(1,{minDepth:3,maxDepth:12}).ok,false);
 assert.ok(m.setJointLimits(2,{minDepth:3,maxDepth:12,minAngle:-.4,maxAngle:.8}).ok);
 assert.ok(m.driveAxis(2,100,10).ok);checkAxis(m.parts[0],m.parts[1],12);
 near(m.joints[0].value,.8);
 assert.ok(m.driveAxis(2,-10,-10).ok);checkAxis(m.parts[0],m.parts[1],3);near(m.joints[0].value,-.4);
 assert.equal(JSON.stringify(m.parts[0]),initial);
 const restored=new ShipModelingBench(m.snapshot(),ASSEMBLY_BENCH);
 assert.deepEqual(restored.joints[0].limits,m.joints[0].limits);
 assert.ok(restored.driveAxis(2,19,2).ok);near(restored.joints[0].depth,12);near(restored.joints[0].value,.8);
 assert.ok(restored.setJointLimits(2,{}).ok);assert.ok(restored.driveAxis(2,19,2).ok);near(restored.joints[0].depth,19);near(restored.joints[0].value,2);
});
test("invalid travel stops do not mutate the joint or pose",()=>{
 const m=limitedModel(),before=JSON.stringify(m.snapshot());
 for(const limits of [{minDepth:6},{maxDepth:21},{minAngle:1,maxAngle:0},{maxAngle:NaN},{minDepth:10,maxDepth:3}])assert.equal(m.setJointLimits(2,limits).ok,false);
 assert.equal(JSON.stringify(m.snapshot()),before);
});
test("revolute and slider motion obey independent stops",()=>{
 const r=limitedModel("revolute");
 assert.ok(r.setJointLimits(2,{minAngle:-.5,maxAngle:.5}).ok);
 assert.ok(r.driveJoint(2,1).ok);near(r.joints[0].value,.5);checkAxis(r.parts[0],r.parts[1],5);
 assert.equal(r.driveJoint(1,0).ok,false);
 const s=limitedModel("slider");
 assert.ok(s.setJointLimits(2,{minDepth:2,maxDepth:8}).ok);
 assert.ok(s.driveJoint(2,15).ok);near(s.joints[0].value,8);checkAxis(s.parts[0],s.parts[1],8);
 assert.ok(s.driveJoint(2,-1).ok);near(s.joints[0].value,2);
});
test("cylindrical motor stops at the angular limit without changing insertion",()=>{
 const m=limitedModel();
 assert.ok(m.setJointLimits(2,{minAngle:-.2,maxAngle:.2}).ok);
 const r=m.stepMotor(2,60,.1);assert.ok(r.ok);assert.equal(r.limit,true);near(m.joints[0].value,.2);near(m.joints[0].depth,5);
 const back=m.stepMotor(2,-60,.1);assert.ok(back.ok);assert.equal(back.limit,true);near(m.joints[0].value,-.2);
});
