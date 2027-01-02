import test from "node:test";
import assert from "node:assert/strict";
import {dragOffset,projectPoints} from "../avatar-point-overlay.mjs";
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+" vs "+y);

test("front drag mirrors width and inverts screen Y, profile adjusts depth on either side",()=>{
 for(const sign of [-1,1]){
  const hit={key:"noseWing",pixels:4,sign,angle:0};
  const [x,y,z]=dragOffset(hit,sign*8,-4);
  near(x,2);near(y,1);near(z,0);
  const profile=dragOffset({...hit,angle:sign*85*Math.PI/180},-sign*4,4);
  near(profile[0],0);near(profile[1],-1);near(profile[2],Math.sin(85*Math.PI/180));
 }
});
test("oblique drags distribute the displacement and respect constrained axes",()=>{
 const hit={key:"cheekApple",sign:1,angle:Math.PI/6,pixels:3};
 const [x,y,z]=dragOffset(hit,6,3);
 near(x,Math.sqrt(3));near(y,-1);near(z,-1);
 near(dragOffset({...hit,key:"eyeUpper"},6,3)[2],0);
 near(dragOffset({...hit,key:"browArch"},6,3)[2],0);
 near(dragOffset({...hit,key:"lipSeam"},6,3)[0],0);
});
test("clip interpolation precedes the perspective divide and respects the first drawn index",()=>{
 const anchors=[{key:"eyeLowerA",sign:1,index:123,index2:124,t:.25}];
 const [p]=projectPoints(anchors,[0,0,0,1,2,-2,0,2],123,400,200,0,1,3);
 near(p.x,280);near(p.y,140);near(p.pixels,.24);
});
test("profile keeps the near and central landmarks and rejects clipped or invisible points",()=>{
 const anchors=[-1,0,1].map((sign,index)=>({key:"lipBow",sign,index}));
 const coords=[0,0,0,1,0,0,0,1,0,0,0,1];
 for(const sign of [-1,1]){
  const points=projectPoints(anchors,coords,0,400,200,sign*1.5,1,3);
  assert.deepEqual(points.map(p=>p.sign).sort(),[0,sign].sort());
 }
 assert.equal(projectPoints(anchors,[0,0,0,-1,2,0,0,1,0,0,2,1],0,400,200,0,1,3).length,0);
});
