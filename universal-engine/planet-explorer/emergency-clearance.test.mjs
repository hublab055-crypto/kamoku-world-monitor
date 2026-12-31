import {test} from "node:test";
import assert from "node:assert/strict";
import {createCelestialPlanet} from "./solar-system.mjs";
import {Terrain} from "../planet/terrain-engine.mjs";
import {ExplorerController} from "./controller.mjs";
import {findLand} from "./geo.mjs";
import {findStarshipPad} from "./surface-starship-landing.mjs";
import {buildEmergencyClearance,clearanceAt,approachPoseAt,hullTerrainHeight,approachDuration} from "./emergency-clearance.mjs";
import {preEntryPose,entryPose,entryRate,glidePose} from "./monitor-opening.mjs";
import {landscapePhase,openingLandscapePhase} from "./ship-entry-landscape.mjs";
import {FaunaWorld,WILD_SPECIES} from "./fauna.mjs";
import {faunaGeometry} from "./fauna-geometry.mjs";

test("recovery crossfade reaches the exact entry tangent position and atmospheric color",()=>{
 const prev=preEntryPose({phase:"recovery",time:5.999}),first=entryPose(0);
 assert.ok(Math.abs(prev.airAltitude-first.airAltitude)<.2);
 assert.ok(Math.abs(prev.airNorth-first.airNorth)<2);
 const phase=landscapePhase({status:"orbit"});
 let last=0;
 for(let i=0;i<=100;i++){
  const opening={phase:"recovery",time:2+i*.04},p=openingLandscapePhase(phase,opening,preEntryPose(opening));
  assert.ok(p.groundBlend>=last);last=p.groundBlend;
 }
 const opening={phase:"recovery",time:6};
 const fade=openingLandscapePhase(phase,opening,preEntryPose(opening));
 const entry=landscapePhase({status:"entry",monitorBelly:true,airAltitude:first.airAltitude});
 assert.equal(fade.groundBlend,1);assert.equal(fade.showGlobe,false);
 assert.equal(fade.lift,entry.lift);assert.equal(fade.sky,entry.sky);
 assert.equal(landscapePhase({status:"entry",monitorBelly:true,airAltitude:700,stageProgress:1}).sky,landscapePhase({status:"atmosphere",airAltitude:700}).sky);
});

test("actual default Terra route clears a ridge that the original glide penetrated",()=>{
 const terrain=new Terrain(createCelestialPlanet("terra",.24));terrain.landscapeAnchor=findLand(terrain);
 const ctl=new ExplorerController(terrain),site=findStarshipPad(terrain,ctl,{yaw:0,distanceM:43});
 assert.ok(site?.safe);
 const profile=buildEmergencyClearance(terrain,site);
 let oldMin=Infinity,newMin=Infinity;
 for(let t=0;t<=approachDuration;t+=.04){
  const p=approachPoseAt(t),ground=hullTerrainHeight(terrain,site,p);
  const old=site.padElevationM+p.airAltitude-ground;
  oldMin=Math.min(oldMin,old);newMin=Math.min(newMin,old+clearanceAt(profile,t));
 }
 assert.ok(oldMin<-5,"original trajectory penetrates terrain");
 assert.ok(newMin>=0,"new flight stays above the terrain");
 assert.equal(clearanceAt(profile,approachDuration),0);
 assert.equal(entryPose(1).airAltitude,glidePose(0).airAltitude);
 assert.ok(Math.abs(clearanceAt(profile,1/entryRate-.001)-clearanceAt(profile,1/entryRate))<.1);
});

test("vehicle disturbance stops grazing, flees around blocked terrain, then settles; tame animals unaffected",()=>{
 const f=new FaunaWorld(),a=f.animals[0],tame=f.animals[1],player={x:a.x,z:a.z,moving:false};
 tame.tame=true;tame.following=false;tame.x=a.x+1;tame.z=a.z;
 const car={x:a.x-4,z:a.z,speed:15},x=a.x,z=a.z;
 for(let i=0;i<12;i++)f.advance(.08,player,()=>true,car);
 assert.ok(a.fleeing&&a.moving&&!a.grazing);
 assert.ok(a.x>x+3);assert.equal(tame.fleeing,false);assert.equal(tame.x,x+1);
 const bx=a.x,bz=a.z;
 f.advance(.1,player,(fx,fz,tx,tz)=>tz>fz+.001,car);
 assert.ok(a.z>bz&&a.x>=bx);
 for(let i=0;i<60;i++)f.advance(.1,player,()=>true,null);
 assert.equal(a.fleeing,false);
 const copy=new FaunaWorld(f.snapshot());assert.equal(copy.get(a.id).x,a.x);
});

test("all seven animals have rounded, animated, valid-index anatomical meshes",()=>{
 for(const kind of Object.keys(WILD_SPECIES)){
  const a=faunaGeometry(kind,{},{}),b=faunaGeometry(kind,{}, {moving:true,gait:"gallop",phase:1.2});
  assert.ok(a.positions.length>1000,kind);
  assert.ok(a.positions.every(Number.isFinite)&&a.normals.every(Number.isFinite),kind);
  assert.ok(a.indices.every(i=>i>=0&&i<a.positions.length/3&&i<65536),kind);
  assert.notDeepEqual(a.positions,b.positions,kind);
 }
});
