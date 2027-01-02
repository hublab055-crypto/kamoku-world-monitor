import test from "node:test";
import assert from "node:assert/strict";
import {animalStyle,animals,playerLook} from "../player-animal.mjs";
import {ExplorerRenderer} from "../render.mjs";
import {safePose} from "../internet-crew.mjs";

test("all six choices survive online ship snapshots without touching human appearance",()=>{
 const fit={model:"ren",outfit:"work"};
 const renderer=Object.assign(Object.create(ExplorerRenderer.prototype),{
  avatarV10:{player:fit},shipVoyage:{active:true,interior:{deck:"upper",x:-1,z:-9}}
 });
 for(const [index,[model]] of animals.entries()){
  renderer.playerAnimal=model;
  assert.equal(animalStyle(model),index);
  assert.equal(safePose(renderer.crewNetworkPose()).model,model);
  assert.deepEqual(playerLook(renderer),{model,outfit:"crew"});
 }
 assert.equal(new Set(animals.map(a=>a[0])).size,6);
 for(const value of [null,undefined,"animal:unknown",{},0,""]){
  renderer.playerAnimal=value;
  assert.deepEqual(playerLook(renderer),{model:"ren",outfit:"work"});
 }
 assert.deepEqual(fit,{model:"ren",outfit:"work"});
});

test("player outfit is independent of NPC settings and never overrides other slots",()=>{
 const r=Object.assign(Object.create(ExplorerRenderer.prototype),{playerAnimal:"animal:hare",avatarV10:{},drawPocketCrew:(_id,_vp,_t,_l,o)=>o.animalIndex??"crew"});
 for(const enabled of [false,true]){
  r.pocketCrew=enabled;
  assert.equal(r.drawAvatarV10("player"),1);
  assert.equal(r.drawAvatarV10("guest-3"),null);
  assert.equal(r.drawAvatarV10("navigator"),enabled?"crew":null);
 }
 r.playerAnimal="";assert.equal(r.drawAvatarV10("player"),null);
});
