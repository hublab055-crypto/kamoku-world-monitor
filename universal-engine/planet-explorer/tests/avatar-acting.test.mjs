import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {advanceExpression} from "../avatar-expression.mjs";
import {advanceEyeContact} from "../avatar-eye-contact.mjs";
import {actingSpec,attention,CREW_ACTS,mealGesture,propVisible} from "../avatar-acting.mjs";
import {avatarModelProfile} from "../avatar-model-profiles.mjs";
import {parseFrontierRig,poseFrontierRig} from "../frontier-animated.mjs";
import {ShipInterior,SHIP_CREW} from "../ship-interior.mjs";
const face=(motion,time,options={})=>advanceExpression({},{gesture:{motion,time},...options},.05,time,{smile:.12});
const ship=()=>new ShipInterior({x:-.55,z:SHIP_CREW[0].z,yaw:-Math.PI/4});
const tick=(room,n)=>{for(let j=0;j<n;j++)room.greetings.advance(room,.05,()=>false);};

test("the five reactions have different brow, cheek and mouth poses and ease away",()=>{
 const kinds=["joy","anger","sadness","delight","surprise"];
 const poses=kinds.map(key=>face(key,.9));
 assert.deepEqual(poses.map(p=>p.mood),kinds);
 assert.ok(poses[1].muscles[0]<0&&poses[2].muscles[0]>0&&poses[2].muscles[1]<0);
 assert.ok(poses[0].smile>poses[3].smile&&poses[3].lids>poses[0].lids);
 assert.ok(poses[4].round>.7&&poses[4].jaw>.6);
 for(const key of kinds)assert.equal(face(key,actingSpec(key).seconds).jaw,0);
});
test("grin, full laughter, eye contact and bows stay on their own clock",()=>{
 assert.ok(face("grin",.7).smile>face("grin",1.83).smile+.5);
 assert.equal(face("grin",.7).jaw,0);
 const laugh=face("bellyLaugh",1.10);
 assert.ok(laugh.jaw>.8&&laugh.lids>.74);
 assert.ok(laugh.jaw-face("bellyLaugh",1.34).jaw>.38);
 assert.ok(face("formalBow",1.25).lids>face("nod",.55).lids);
 const state={};
 for(let i=0;i<24;i++)advanceEyeContact(state,"navigator",.05,{direct:attention({motion:"cameraLook",time:i*.05})});
 assert.ok(state.contact>.99);
 for(let i=0;i<18;i++)advanceEyeContact(state,"navigator",.05,{direct:attention({motion:"formalBow",time:i*.05})});
 assert.ok(state.contact<.01);
 assert.equal(attention({motion:"wave",time:.5}),null);
});
test("cabin meals run once, release the hands and yield lip control to speech",()=>{
 assert.equal(mealGesture({action:"sleep",duration:Infinity,elapsed:2}),null);
 for(const action of ["eat","drink"]){
  const at=elapsed=>mealGesture({action,duration:4,elapsed});
  assert.equal(propVisible(action,at(0)),false);
  assert.ok(propVisible(action,at(1.52)));
  assert.equal(at(4).time,actingSpec(action).seconds);
  assert.equal(propVisible(action,at(4)),false);
  assert.equal(CREW_ACTS[action],undefined);
 }
 assert.ok(face("drink",1.2).round>.55);
 assert.ok(face("eat",1.1).jaw>face("eat",1.8).jaw+.35);
 assert.ok(face("eat",1.60).jaw>face("eat",1.82).jaw+.1);
 for(const action of ["drink","eat","bellyLaugh","surprise"]){
  const speech=face(action,1.1,{viseme:[0,0,0,0]});
  assert.equal(speech.jaw,0);assert.equal(speech.round,0);
 }
});
test("solo crew reactions preserve chair, player expression, save and control state",()=>{
 for(const action of ["grin","bellyLaugh","joy","anger","sadness","delight","surprise","cameraLook","nod","formalBow","wave"]){
  const room=ship(),g=room.greetings;
  assert.equal(g.start(room,"navigator",action).ok,true);
  tick(room,10);
  const [player,crew]=g.actors(room);
  assert.equal(crew.motion,action);assert.equal(crew.seated,true);
  assert.equal(player.motion,["nod","formalBow","wave"].includes(action)?action:"idle");
  assert.equal(ShipInterior.fromSnapshot(room.snapshot()).greetings.pair,null);
  tick(room,80);assert.equal(g.pair,null);
  assert.equal(g.actors(room)[1].motion,"Seated");
 }
 const room=ship(),g=room.greetings;
 assert.equal(g.start(room,"navigator","eat").ok,false);
 assert.equal(g.start(room,"navigator","joy").ok,true);
 g.advance(room,.05,()=>true,{status:"entry"});
 assert.equal(g.pair,null);
 assert.equal(g.start(room,"navigator","wave").ok,false);
});
test("social feedback is transient, limited to successful interactions and yields to alerts",()=>{
 const room=ship(),m=room.crew[0];
 assert.equal(room.socialAction(m.id,"gift").ok,false);
 assert.equal(m.reaction,undefined);
 assert.ok(room.socialAction(m.id,"gift",{hasGift:true}).ok);
 assert.equal(m.reaction.motion,"joy");
 assert.equal(face("idle",1,{reaction:m.reaction,alert:true}).mood,"concern");
 assert.equal(room.snapshot().crew[0].reaction,undefined);
 tick(room,60);assert.equal(m.reaction,undefined);
});
test("the two new profiles of different heights reach one world-space handshake point",()=>{
 for(const model of ["type34","type37"]){
  const {scale,base}=avatarModelProfile(model);
  const rig=parseFrontierRig(gunzipSync(readFileSync(new URL("../../original-assets/avatar-v10/"+base+".glb.gz",import.meta.url))));
  const x=model==="type34"?-.42:.42,yaw=-Math.sign(x)*Math.PI/2;
  const gesture={motion:"handshake",time:1,x,z:0,yaw,grip:[0,1.11,0],actorScale:scale};
  const pose=poseFrontierRig(rig,"idle",1,"faceIdle",1,{gesture,humanMotion:true});
  const hand=pose.world[rig.jointsByName.get("Review_grip_R")];
  const [u,v,w]=rig.center.map((c,i)=>(hand[12+i]-c)*rig.scale*scale);
  const error=Math.hypot(Math.sin(yaw)*w+x,v-1.11,u);
  assert.ok(error<.015,model+" grip error "+error);
 }
});
