import test from "node:test";
import assert from "node:assert/strict";
import {mechLockCandidates,projectMechCandidates,installMechTargetButtons,mechActionLabel} from "./mech-lock-ui.mjs";
import {MECH_GEAR} from "./crew-mech.mjs";
const p={x:0,y:0,z:0,spec:{eyeHeight:4.42}};
const contact=(id,d,other={})=>({id,name:id,x:0,y:4.42,z:-d,hp:20,faction:"hostile",...other});
test("candidate range follows active weapons, not mining, friendly or destroyed units",()=>{
 const contacts=[contact("near",12),contact("far",120),contact("too-far",141),contact("friend",3,{faction:"friendly"}),contact("dead",3,{hp:0}),contact("surrendered",4,{surrendered:true})];
 const r=mechLockCandidates(p,contacts,{hand:MECH_GEAR.autocannon,left:MECH_GEAR.drill,shoulder:MECH_GEAR.missile});
 assert.deepEqual(r.map(t=>[t.id,t.slots]),[["near",["hand","shoulder"]],["far",["shoulder"]]]);
 assert.deepEqual(mechLockCandidates(p,contacts,{hand:MECH_GEAR.drill,left:MECH_GEAR.axe}),[]);
});
test("projection prefers locked contact in overlap, excludes behind/offscreen",()=>{
 const targets=mechLockCandidates(p,[contact("near",15),contact("chosen",35),contact("visible",90),contact("behind",100)],{shoulder:MECH_GEAR.missile});
 const r=projectMechCandidates(targets,t=>t.id==="behind"?null:{onScreen:true,u:t.id==="visible"?.8:.5,v:.5},"chosen");
 assert.deepEqual(r.map(t=>t.id),["chosen","visible"]);
 assert.equal(projectMechCandidates(targets,()=>({onScreen:false,u:.5,v:.5}),null).length,0);
});
test("projected buttons keep identity during camera motion and select the exact game ID",t=>{
 class Node{style={};dataset={};children=[];events={};addEventListener(k,fn){this.events[k]=fn;}replaceChildren(...nodes){this.children=nodes;}}
 globalThis.document={createElement:()=>new Node()};t.after(()=>delete globalThis.document);
 const layer=new Node(),list=new Node(),selected=[];const ui=installMechTargetButtons(layer,list,id=>selected.push(id));
 const targets=mechLockCandidates(p,[contact("first",12),contact("second",80)],{shoulder:MECH_GEAR.missile});
 const proj=t=>({onScreen:true,u:t.id==="first"?.2:.8,v:.4});
 ui.markers(targets,proj,null);const second=layer.children[1];
 ui.markers(targets,t=>({...proj(t),v:.45}),"second");assert.equal(layer.children[1],second);
 second.events.click({stopPropagation(){}});assert.deepEqual(selected,["second"]);assert.equal(second.textContent,"◆");
 ui.list(targets,"second");assert.equal(list.children.length,2);list.children[0].events.click({stopPropagation(){}});assert.equal(selected[1],"first");
 ui.markers(targets.slice(0,1),proj,null);assert.equal(layer.children.length,1);
});
test("action labels follow each slot and tool, including carried cargo",()=>{
 const state={loaded:53,reserve:500,heat:8};
 assert.match(mechActionLabel("hand",MECH_GEAR.autocannon,state,100,"射撃可能").text,/右 機関砲\n53\/100/);
 assert.equal(mechActionLabel("left",MECH_GEAR.axe,state,0,"射撃可能",{mining:true}).text,"左 採掘");
 assert.equal(mechActionLabel("left",MECH_GEAR.grapple,state,0,"射撃可能",{carrying:true}).text,"左 荷下ろし");
 assert.match(mechActionLabel("shoulder",MECH_GEAR.missile,state,8,"射撃可能").text,/肩 ミサイル/);
});
