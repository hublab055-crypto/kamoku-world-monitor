import test from "node:test";
import assert from "node:assert/strict";
import {HABITAT_ENTRY as ENTRY,HABITAT_RADIUS as R,habitatSpin,mapHabitatPoint} from "../rotating-habitat.mjs";
import {RING_IDS,RING_LENGTH,RING_END,RING_SPACING,RING_WALK_X,TRANSFER_SECONDS,ringZ,ringDeltaZ,ringSign,ringOffset,ringCanWalk,ringElevation,ringFrame,ringStop,ringAction,walkRing,beginRingTransfer,transferPose,finishRingTransfer,ringRay,ringBuildings} from "../station-rings.mjs";
import {ringStreetGeometry,ringNeighborhoodGeometry,ringShellGeometry,polarCapGeometry,ringTramGeometry,ringEVGeometry,ringTransferGeometry} from "../station-ring-geometry.mjs";
import {walkCarrier,restoreVisitor} from "../carrier-port.mjs";
const close=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+" vs "+b);
const apply=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
const person=(ring=0,z=ENTRY-15,x=0)=>({habitatRing:ring,x,z,yaw:0,pitch:0,elapsed:0,pass:{expires:9999}});
test("all five rings have a full seam-safe walking circumference",()=>{
 close(RING_LENGTH,2*Math.PI*R);assert.deepEqual(RING_IDS.map(ringSign),[1,-1,1,-1,1]);
 for(const id of RING_IDS){const p=person(id),d={portId:"orbital-station",berthId:"D-01",occupied:[],visitor:p};let distance=0;
 for(let i=0;i<Math.ceil(RING_LENGTH/.6);i++)distance+=walkCarrier(d,.1,{forward:1});
 assert.ok(distance>=RING_LENGTH);assert.ok(Math.abs(ringDeltaZ(p.z,ENTRY-15))<.7);assert.equal(restoreVisitor(p,d.portId).habitatRing,id);
 for(const b of ringBuildings(id))assert.ok(!ringCanWalk(id,b.x,b.z));}
});
test("ring edge walkways clear; old terraces merge into full loop",()=>{
 for(const id of RING_IDS)for(let z=ENTRY-1;z>RING_END;z-=9){assert.ok(ringCanWalk(id,RING_WALK_X,z));assert.ok(ringCanWalk(id,-RING_WALK_X,z));assert.ok(ringCanWalk(id,0,z));}
 for(const x of [-58,0,58]){close(ringElevation(0,x,-647),ringElevation(0,x,-647.000001),1e-4);close(ringElevation(0,x,RING_END),0);}
 assert.equal(restoreVisitor(person(1,ENTRY-5000),"orbital-station-pyramid"),null);
});
test("ring frame and floor ray use the correct axial strip and both sides of seam",()=>{
 for(const id of RING_IDS){const p=[23,14,-4222],local=apply(ringFrame(id,p[0],p[2]),p),expected=mapHabitatPoint(p[0]+ringOffset(id),p[1],p[2]);local.forEach((v,i)=>close(v,expected[i]));const ray=ringRay(person(id,-4000,23),[0,-1,0]);close(ray.x,23);close(ray.z,-4000);}
});
test("transfer aligns inertial position, reverses angular velocity, and return shifts longitude",()=>{
 const p=person(0,ENTRY-700,RING_WALK_X),start=130;
 assert.ok(!beginRingTransfer(person(0,ENTRY-700,0),1,start).ok);assert.ok(!beginRingTransfer(p,-1,start).ok);assert.ok(beginRingTransfer(p,1,start).ok);
 const a=transferPose(p,start),b=transferPose(p,start+TRANSFER_SECONDS),t=p.ringTransfer;
 close(a.x,RING_WALK_X);close(b.x,RING_SPACING-RING_WALK_X);assert.equal(a.progress,0);assert.equal(b.progress,1);
 close(ringDeltaZ(a.z,ringZ(t.z0-R*ringSign(0)*habitatSpin(start))),0);
 close(ringDeltaZ(b.z,ringZ(t.z1-R*ringSign(1)*habitatSpin(start+TRANSFER_SECONDS))),0);
 assert.ok(ringDeltaZ(transferPose(p,start+.1).z,a.z)<0);assert.ok(ringDeltaZ(b.z,transferPose(p,start+TRANSFER_SECONDS-.1).z)>0);
 assert.ok(!finishRingTransfer(p,start+1));assert.ok(finishRingTransfer(p,start+TRANSFER_SECONDS));assert.equal(p.habitatRing,1);
 assert.ok(beginRingTransfer(p,0,start+TRANSFER_SECONDS+3).ok);assert.ok(finishRingTransfer(p,start+2*TRANSFER_SECONDS+3));assert.equal(p.habitatRing,0);assert.ok(Math.abs(ringDeltaZ(p.z,ENTRY-700))>500);
});
test("tram boards and disembarks only at stop; EV has manual motion",()=>{
 const p=person(0,ringStop(0),3);assert.ok(ringAction(p,"ring-tram",0).ok);assert.equal(p.ringRide.kind,"tram");walkRing(p,.1,{},13);assert.ok(ringDeltaZ(p.z,ringStop(0))<0);assert.ok(!ringAction(p,"ring-disembark",13).ok);
 const oneStop=12+RING_LENGTH/12/28;walkRing(p,.1,{},oneStop+.5);assert.ok(ringAction(p,"ring-disembark",oneStop+.5).ok);assert.ok(ringAction(p,"ring-ev",oneStop+.5).ok);const z=p.z;walkRing(p,1,{forward:1},oneStop+1);close(ringDeltaZ(z,p.z),18);assert.ok(ringAction(p,"ring-disembark",oneStop+1).ok);assert.ok(ringCanWalk(0,p.x,p.z));
});
test("all new WebGL meshes have finite geometry and valid Uint16 indices",()=>{
 const list=[...polarCapGeometry(),ringTramGeometry(),ringEVGeometry(),ringTransferGeometry()];for(const id of RING_IDS)list.push(ringShellGeometry(id),...ringStreetGeometry(id),...ringNeighborhoodGeometry(id));
 for(const g of list){assert.equal(g.positions.length,g.colors.length);assert.equal(g.positions.length,g.normals.length);assert.ok(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite));assert.ok(g.indices.every(i=>i>=0&&i<65536&&i<g.positions.length/3));}
});
