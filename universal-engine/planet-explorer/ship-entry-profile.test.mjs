import {test} from "node:test";
import assert from "node:assert/strict";
import {entryProfile,entryPlasmaGeometry,entryGlobeGeometry,assistedAirStep,ENTRY_EXIT_M,ENTRY_EXIT_SPEED,ENTRY_START_M} from "./ship-entry-profile.mjs";
test("continuous altitude and deceleration with a pressure-dependent heat pulse",()=>{
 let lastAltitude=Infinity,lastSpeed=Infinity;
 for(let i=0;i<=200;i++){
  const p=i/200,a=entryProfile(p,1),thin=entryProfile(p,.008),vac=entryProfile(p,0);
  assert.ok(a.altitudeM<=lastAltitude&&a.speedMps<=lastSpeed);
  assert.ok(a.heat>=0&&a.heat<=1&&thin.heat<=a.heat);
  assert.equal(vac.heat,0);assert.equal(vac.sky,0);assert.equal(vac.cloud,0);
  lastAltitude=a.altitudeM;lastSpeed=a.speedMps;
 }
 assert.ok(Math.abs(entryProfile(0).altitudeM-ENTRY_START_M)<1e-6);
 assert.equal(entryProfile(0).heat,0);
 assert.ok(entryProfile(.43).heat>.8);
 assert.equal(entryProfile(1).heat,0);
 assert.equal(lastAltitude,ENTRY_EXIT_M);assert.equal(lastSpeed,ENTRY_EXIT_SPEED);
});
test("aerodynamic drag, lift, VTOL assist and reverse remain finite",()=>{
 const params={speed:125,vertical:0,altitude:700,throttle:0,pressure:1,gravity:9.81,engine:1};
 const air=assistedAirStep(params,.1),vac=assistedAirStep({...params,pressure:0},.1);
 assert.ok(air.speed<vac.speed);assert.ok(air.liftFraction>.8);
 assert.equal(vac.liftFraction,0);assert.ok(Math.abs(air.vertical)<1e-10);
 assert.equal(vac.vertical,0);
 assert.ok(assistedAirStep({...params,throttle:-1},.1).speed<air.speed);
 assert.ok(assistedAirStep({...params,pitchDeg:-20},.1).climbMps<0);
 assert.ok(assistedAirStep({...params,pitchDeg:20},.1).climbMps>0);
 assert.ok(assistedAirStep({...params,engine:0,pressure:0},.1).vertical<0);
});
test("compact WebGL meshes use indexed finite vertices",()=>{
 const sample=(lat,lon)=>({elevationM:Math.abs(lat)*35,water:lon<0});
 for(const mesh of [entryPlasmaGeometry(),entryGlobeGeometry({sample},{id:"terra",radiusM:6371000})]){
  assert.ok(mesh.positions.length>0);
  assert.equal(mesh.positions.length,mesh.normals.length);
  assert.equal(mesh.positions.length,mesh.colors.length);
  assert.ok(mesh.positions.every(Number.isFinite));
  assert.ok(mesh.indices.every(n=>Number.isInteger(n)&&n>=0&&n<mesh.positions.length/3&&n<65536));
 }
});
