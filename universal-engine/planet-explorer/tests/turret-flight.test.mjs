import test from "node:test";
import assert from "node:assert/strict";
import {TurretFlights,flightPoint,groundFlightEnd,turretMuzzle,aimedContact} from "../turret-flight.mjs";
test("ground shot hits terrain along a missed aim, not the endpoint beyond ground",()=>{
 const p=groundFlightEnd([0,10,0],[0,-10,-40],()=>0);
 assert.equal(p.ground,true);assert.ok(Math.abs(p.end[1])<.03);assert.ok(Math.abs(p.end[2]+20)<.1);
 const air=groundFlightEnd([0,10,0],[0,20,30],()=>0);assert.equal(air.ground,false);
});
test("ground impact is delayed until visible flight completes, with independent successive rounds and finite effects",()=>{
 const f=new TurretFlights();f.track=true;
 const a=f.launch({scene:"ground",origin:[0,8,0],end:[0,1,-90],targetId:"a",manual:true});
 const b=f.launch({scene:"ground",origin:[0,8,0],end:[0,0,-30],ground:true,manual:true});
 const hits=[];
 f.advance("ground",.1,s=>hits.push(s.targetId));assert.equal(hits.length,0);
 assert.notDeepEqual(flightPoint(a),a.origin);assert.equal(f.tracked("ground").impact,false);
 for(let k=0;k<3;k++)f.advance("ground",.1,s=>hits.push(s.targetId));
 assert.equal(f.impacts[0].kind,"ground");assert.equal(f.tracked("ground").impact,true);assert.equal(hits.length,0);
 for(let k=0;k<4;k++)f.advance("ground",.1,s=>hits.push(s.targetId));
 assert.deepEqual(hits,["a"]);assert.equal(f.impacts.find(e=>e.id===a.id).kind,"hit");
 for(let k=0;k<9;k++)f.advance("ground",.1,()=>assert.fail("duplicate hit"));
 assert.equal(f.impacts.length,0);assert.equal(f.tracked("ground"),null);assert.equal(f.shots.length,0);
});
test("lost target receives no hit; disabled tracking never forces a view",()=>{
 const f=new TurretFlights();const a=f.launch({scene:"space",origin:[0,0,0],end:[0,0,10],targetId:"moved",manual:true});
 assert.equal(f.tracked("space"),null);for(let k=0;k<4;k++)f.advance("space",.1,()=>false);
 assert.equal(f.impacts.find(e=>e.id===a.id).kind,"range");
});
test("turret muzzle tracks both axes and a near matching game target",()=>{
 const m={x:3,y:8,z:4,weapon:"pulse"},a=turretMuzzle(m,Math.PI/2,Math.PI/6);
 assert.ok(a.origin[0]<m.x&&a.origin[1]>m.y&&Math.abs(a.direction[2])<.00001);
 const target={id:"a",hp:1,local:a.origin.map((n,k)=>n+a.direction[k]*50)};
 assert.equal(aimedContact(a.origin,a.direction,[target],180),target);
});
