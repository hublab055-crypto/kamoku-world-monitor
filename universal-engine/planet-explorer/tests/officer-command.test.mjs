import test from "node:test";
import assert from "node:assert/strict";
import {canOpenOfficerCommand,assignOfficerCompanion,officerCargoGateAvailable} from "../officer-command-ui.mjs";
import {ShipJourney} from "../ship-journey.mjs";
function setup(){
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:false,interior:{deck:"upper",x:-1.9,z:-9.65,mode:"interior"}});
 const i=v.interior,m=i.crew.find(c=>c.id==="companion");
 assert.ok(i.nearCrew().some(c=>c.id==="navigator"));
 return {v,i,m};
}
test("officer briefing requires reachable real navigator and a standing captain",()=>{
 const {v,i}=setup();assert.equal(canOpenOfficerCommand(v),true);
 i.x=0;i.z=2;assert.equal(canOpenOfficerCommand(v),false);
 i.x=-1.9;i.z=-9.65;i.seated=true;assert.equal(canOpenOfficerCommand(v),false);
 i.seated=false;v.isCrewTest=true;assert.equal(canOpenOfficerCommand(v),false);
 v.isCrewTest=false;v.carrierDocking={visitor:true};assert.equal(canOpenOfficerCommand(v),false);
});
test("officer companion orders assign the existing actor and exclude incompatible duties",()=>{
 const {v,i,m}=setup(),before={x:m.x,z:m.z};
 assert.ok(assignOfficerCompanion(v,"follow").ok);
 assert.equal(m.following,true);assert.equal(m.seated,false);assert.equal(i.duties.fire,false);
 assert.deepEqual({x:m.x,z:m.z},before);
 assert.ok(assignOfficerCompanion(v,"fire").ok);
 assert.equal(m.following,false);assert.equal(m.returning,true);assert.equal(i.duties.fire,true);
 assert.ok(assignOfficerCompanion(v,"standby").ok);
 assert.equal(i.duties.fire,false);assert.equal(m.seatLocked,true);
 const saved=i.snapshot();assert.equal(saved.duties.fire,false);assert.equal(saved.crew.find(c=>c.id==="companion").following,false);
});
test("officer cannot change companion assignment while inaccessible or paired",()=>{
 const {v,i,m}=setup();i.x=0;i.z=2;assert.equal(assignOfficerCompanion(v,"follow").ok,false);
 i.x=-1.9;i.z=-9.65;i.greetings.pair={member:m};assert.equal(assignOfficerCompanion(v,"follow").ok,false);
 assert.equal(m.following,false);assert.equal(i.duties.fire,true);
});
test("officer cargo orders are unavailable while vehicle or security conflicts exist",()=>{
 const {v,i}=setup(),guard=i.crew.find(c=>c.id==="security");
 assert.equal(officerCargoGateAvailable(v),true);
 assert.equal(officerCargoGateAvailable(v,{reserved:true}),false);
 assert.equal(officerCargoGateAvailable(v,{manual:true}),false);
 guard.securityManaged=true;assert.equal(officerCargoGateAvailable(v),false);
 guard.securityManaged=false;v.powerOn=false;assert.equal(officerCargoGateAvailable(v),false);
 v.powerOn=true;v.status="cruise";assert.equal(officerCargoGateAvailable(v),false);
});
test("delegated cargo hatch still uses actual security duty and mutual exclusion",()=>{
 const {v,i}=setup(),guard=i.crew.find(c=>c.id==="security");
 guard.duty="panel";
 if(v.airlock.inner)assert.ok(v.crewCargoGate("inner",false).ok);
 assert.ok(v.crewCargoGate("outer",true).ok);
 assert.equal(v.airlock.inner,false);
 assert.equal(v.crewCargoGate("inner",true).ok,false);
 assert.ok(v.crewCargoGate("outer",false).ok);
 assert.ok(v.crewCargoGate("inner",true).ok);
 guard.duty=null;assert.equal(v.crewCargoGate("inner",false).ok,false);
});
import {installOfficerCommandDialog} from "../officer-command-ui.mjs";
import {readFileSync} from "node:fs";
// Minimal DOM doubles exercise panel identity and lifecycle, not CSS layout.
class NodeDouble{
 constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.listeners=new Map();this.points=new Map();this.open=false;this.parentElement=null;this.textContent="";const classes=new Set();this.classList={add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)};}
 setAttribute(){}
 set innerHTML(s){this.markup=s;for(const k of ["[data-feedback]","[data-controls]","[data-close]"])this.points.set(k,new NodeDouble(k,this.ownerDocument));}
 querySelector(k){return this.points.get(k);}
 append(n){n.parentElement&&(n.parentElement.children=n.parentElement.children.filter(c=>c!==n));n.parentElement=this;this.children.push(n);}
 addEventListener(k,fn){this.listeners.set(k,fn);}
 fire(k){this.listeners.get(k)?.({preventDefault(){},stopPropagation(){}});}
 showModal(){this.open=true;}
 close(){this.open=false;this.fire("close");}
}
test("briefing moves one live command panel and restores it across close, range loss and voyage replacement",()=>{
 const doc={createElement:tag=>new NodeDouble(tag,doc)};doc.head=doc.createElement("head");
 const host=doc.createElement("main"),controls=doc.createElement("details");host.append(controls);
 let current=setup().v,opens=0,closes=0;
 const api=installOfficerCommandDialog({host,controls,getVoyage:()=>current,onOpen:()=>opens++,onClose:()=>closes++});
 const dialog=host.children.find(n=>n.tagName==="dialog"),target=dialog.querySelector("[data-controls]");
 assert.equal(api.open(current),true);assert.equal(controls.parentElement,target);assert.equal(controls.open,true);
 assert.equal(api.open(current),true);assert.equal(opens,1);
 api.feedback("任務を指示しました");assert.equal(dialog.querySelector("[data-feedback]").textContent,"任務を指示しました");
 dialog.querySelector("[data-close]").fire("click");assert.equal(api.isOpen,false);
 assert.equal(controls.parentElement,host);assert.equal(controls.open,false);assert.equal(closes,1);
 assert.equal(api.open(current),true);current.interior.x=0;current.interior.z=3;api.update();
 assert.equal(api.isOpen,false);assert.equal(api.open(current),false);
 current=setup().v;assert.equal(api.open(current),true);current=setup().v;api.update();
 assert.equal(api.isOpen,false);assert.equal(controls.parentElement,host);
});
test("both navigator conversation paths share the single crew duty panel and actual orders",()=>{
 const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8"),ui=readFileSync(new URL("../space-flight-ui.mjs",import.meta.url),"utf8");
 assert.match(ui,/id==="navigator"[^\n]*\{[\s\S]*?interior\.talk\(id,current\)[\s\S]*?onOfficerCommand\(current\)/);
 assert.match(ui,/person\.id==="navigator"[^\n]*onOfficerCommand\(current\)/);
 assert.match(app,/onOfficerCommand:v=>crewPanel\?\.openOfficer\(v\)/);
 assert.match(app,/controls:root,getVoyage:\(\)=>voyage/);
 assert.match(app,/crewSortie\.begin\(item,fleet\)/);
 assert.match(app,/d\.requestAirlock\([\s\S]*?v\.crewCargoGate\(which,open\)/);
});
