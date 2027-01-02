import test from "node:test";
import assert from "node:assert/strict";
import {installPlayerAnimals,animals,playerLook} from "../player-animal.mjs";
import {ExplorerRenderer} from "../render.mjs";

test("solo selection works before init, follows a new renderer and restores human appearance",t=>{
 const node=()=>({children:[],dataset:{},style:{},append(child){this.children.push(child);},
  addEventListener(){},setAttribute(){},close(){this.open=false;}});
 const nodes={"avatar-style":node(),"animal-options":node(),"player-animals":node()};
 globalThis.document={getElementById:id=>nodes[id],querySelectorAll:()=>[],createElement:node};
 globalThis.Option=class{constructor(text,value){Object.assign(this,{text,value});}};
 t.after(()=>{delete globalThis.document;delete globalThis.Option;});
 let renderer;
 const picker=installPlayerAnimals(()=>renderer,()=>"scout");
 assert.equal(nodes["avatar-style"].children[0].children.length,6);
 const create=()=>Object.assign(Object.create(ExplorerRenderer.prototype),{
  avatarV10:{player:{model:"ren",outfit:"work"}},drawPocketCrew:(id,vp,m,l,o)=>o.animalIndex
 });
 renderer=create();
 picker.sync();
 for(const [index,[id]] of animals.entries()){
  nodes["animal-options"].children[index].onclick();
  assert.equal(nodes["avatar-style"].value,id);
  assert.equal(renderer.drawAvatarV10("player"),index);
 }
 const old=renderer;
 renderer=create();
 picker.sync();
 assert.equal(renderer.playerAnimal,"animal:ginger");
 picker.select("animal:cat");
 assert.equal(renderer.drawAvatarV10("player"),2);
 assert.equal(old.playerAnimal,"animal:ginger");
 picker.select("");
 assert.equal(nodes["avatar-style"].value,"scout");
 assert.deepEqual(playerLook(renderer),{model:"ren",outfit:"work"});
});
