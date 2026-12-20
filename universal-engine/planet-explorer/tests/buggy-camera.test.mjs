import test from "node:test";
import assert from "node:assert/strict";
import {buggyChaseCamera,cameraInRenderPatch} from "../buggy-camera.mjs";
const pose={x:3,y:0,z:-2,yaw:0,spec:{halfLength:1.1}};
test("third-person position is behind the actual heading at each cardinal direction",()=>{
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const p={...pose,yaw},c=buggyChaseCamera(p);
  const dot=(c.eye[0]-p.x)*Math.sin(yaw)-(c.eye[2]-p.z)*Math.cos(yaw);
  assert.ok(dot<-4);assert.deepEqual(c.target,[p.x,p.y+1,p.z]);
  assert.ok(c.eye[1]>2);
 }
});
test("orbit input changes only the camera and recenter restores heading",()=>{
 const p=Object.freeze({...pose}),front=buggyChaseCamera(p),side=buggyChaseCamera(p,{lookYaw:Math.PI/2});
 assert.notDeepEqual(front.eye,side.eye);assert.equal(p.yaw,0);
 assert.deepEqual(buggyChaseCamera(p),front);
});
test("available alternate/shortened shot stays within hangar bounds",()=>{
 const c=buggyChaseCamera({...pose,x:5.8,yaw:-Math.PI/2},{inside:true,allowed:(x,y)=>Math.abs(x)<6.7&&y<2.8});
 assert.ok(c.eye[0]<6.7);assert.ok(c.eye[1]<2.8);
 assert.ok(Math.hypot(c.eye[0]-5.8,c.eye[2]-pose.z)>1.5);
});
test("camera clears rising terrain and patch rebasing preserves view direction",()=>{
 const p={...pose,x:110,z:215,y:20},c=buggyChaseCamera(p,{ground:(x,z)=>20+(z-p.z)*.9});
 assert.ok(c.eye[1]>20+(c.eye[2]-p.z)*.9);
 const patch=cameraInRenderPatch(c,110,220);
 assert.deepEqual(patch.target,[0,21,-5]);
 assert.ok(Math.abs((patch.eye[2]-patch.target[2])-(c.eye[2]-c.target[2]))<1e-9);
});
