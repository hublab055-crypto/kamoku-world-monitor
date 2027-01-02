import test from "node:test";
import assert from "node:assert/strict";
import {meshBounds,outsideView,floorHidesHangar,aboveForwardWorkshop,enclosedLowerView} from "../ship-visibility.mjs";
import {ExplorerRenderer,lookAt,perspective,multiply4} from "../render.mjs";

const camera=(eye,target,aspect=1.5)=>multiply4(perspective(Math.PI/2,aspect,.12,42000),lookAt(eye,target));
const box=meshBounds(new Float32Array([-1,-1,-1,1,1,1,0,.2,.5]));
test("clip planes preserve large, partial, reflected and eye-crossing meshes",()=>{
 assert.deepEqual(box,[0,0,0,1,1,1]);
 const vp=camera([0,0,0],[0,0,-1],1);
 assert.equal(outsideView(vp,null),false);
 assert.equal(outsideView(vp,box),false);
 assert.equal(outsideView(vp,[0,0,5,1,1,1]),true);
 assert.equal(outsideView(vp,[0,12,-5,1,1,1]),true);
 assert.equal(outsideView(vp,[0,0,-6,100,100,.1]),false);
 for(const sign of [-1,1]){
  const model=[sign*3,0,0,0,0,-.8,0,0,0,0,1,0,sign*8,0,-5,1];
  assert.equal(outsideView(multiply4(vp,model),box),false);
  model[12]=sign*11;
  assert.equal(outsideView(multiply4(vp,model),box),true);
 }
});
test("matrix products agree with column-major reference, including skew projections",()=>{
 const a=Array.from({length:16},(_,i)=>Math.sin(i)),b=Array.from({length:16},(_,i)=>Math.cos(i));
 const out=new Array(16).fill(0);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];
 assert.deepEqual(multiply4(a,b),out);
});
test("stair opening, vehicle and outside cameras keep the hangar visible",()=>{
 const p={deck:"upper"},eye=[0,7,-9];
 for(const aspect of [.46,1.8]){
  const front=camera(eye,[0,7,-15],aspect);
  assert.ok(floorHidesHangar(front,eye,p));
  assert.ok(!floorHidesHangar(camera(eye,[0,5.6,6],aspect),eye,p));
  assert.ok(!floorHidesHangar(front,eye,{...p,buggyMounted:true}));
  assert.ok(!floorHidesHangar(front,[0,7,-22],p));
  assert.ok(!floorHidesHangar(front,eye,{deck:"ramp"}));
 }
 assert.ok(aboveForwardWorkshop(eye,p));
 assert.ok(!aboveForwardWorkshop([0,7,6],p));
});
test("exterior stays available from open stern, EVA and sightlines up the stairs",()=>{
 const eye=[0,1.6,3],v={interior:{deck:"lower"}},vp=camera(eye,[0,1.6,-8]);
 assert.ok(enclosedLowerView(vp,eye,v));
 assert.ok(!enclosedLowerView(camera(eye,[0,5.6,6]),eye,v));
 assert.ok(!enclosedLowerView(vp,eye,{...v,hatchOpen:true}));
 assert.ok(!enclosedLowerView(vp,eye,{interior:{deck:"lower",mechEVA:true}}));
});
test("ship clip state is scoped and restored even when a frame fails",()=>{
 const r=Object.create(ExplorerRenderer.prototype);
 r.renderShipView=()=>r.clipShipMeshes;
 assert.equal(r.renderUnifiedShip(1),true);
 assert.equal(r.clipShipMeshes,undefined);
 r.shipVoyage={carrierDocking:{visitor:true}};
 assert.equal(r.renderUnifiedShip(1),false);
 r.renderShipView=()=>{throw Error("frame")};
 assert.throws(()=>r.renderUnifiedShip(1),/frame/);
 assert.equal(r.clipShipMeshes,undefined);
});
test("off-screen spindle still advances and preserves the stock phase",()=>{
 const r=Object.create(ExplorerRenderer.prototype),states=new Map();
 const machine={kind:"lathe",tool:"turn",running:true,clamped:true,rpm:60};
 r.advanceSpindle(states,"lathe",machine,0);
 r.advanceSpindle(states,"lathe",machine,50);
 assert.ok(Math.abs(machine.visualStockPhase-Math.PI/10)<1e-6);
});
