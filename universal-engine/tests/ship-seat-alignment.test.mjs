import test from "node:test";
import assert from "node:assert/strict";
import {CREW_CUSHION,PILOT_CUSHION,cushionTop,crewSeatYaw,shipSeatOffset} from "../planet-explorer/ship-seat-alignment.mjs";
test("seat top is the actual top of the cushion",()=>{
 assert.equal(cushionTop(CREW_CUSHION),.62);
 assert.equal(cushionTop(PILOT_CUSHION),.66);
});
test("seated pelvis follows seat height and animated model scale",()=>{
 const rig={nodes:[{name:"Pelvis"}],center:[.1,1,.2],scale:2};
 const m=Array(16).fill(0);m[12]=.2;m[13]=1.2;m[14]=.3;
 const [x,y,z]=shipSeatOffset(rig,{world:[m]},.62);
 assert.ok(Math.abs(x+.2)<1e-9);
 assert.ok(Math.abs(y+.4-.74)<1e-9);
 assert.ok(Math.abs(z+.2)<1e-9);
});
test("crew face their chair direction and navigator faces forward",()=>{
 assert.equal(crewSeatYaw({id:"navigator",yaw:0}),Math.PI);
 assert.equal(crewSeatYaw({id:"engineer",yaw:-Math.PI/2}),-Math.PI/2);
});
test("missing pelvis uses finite nominal fallback",()=>{
 assert.ok(shipSeatOffset({nodes:[],center:[0,0,0],scale:1},{world:[]},.62).every(Number.isFinite));
});
