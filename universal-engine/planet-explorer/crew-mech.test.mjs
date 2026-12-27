import {test} from "node:test";
import assert from "node:assert/strict";
import {MECH_SPEC,restoreMechGear,MECH_GEAR,stepMech,mechTarget,mechCanUse,mechVisual} from "./crew-mech.mjs";
const pose=()=>({x:0,y:0,z:0,yaw:0,speed:0,engine:true,spec:{...MECH_SPEC},charge:100,lift:0,mechStance:0});
const surface={surface:true,ground:()=>0},hangar={surface:false,ground:()=>0};
test("folded walking fits hangar and only surface supports jump",()=>{
 const p=stepMech(pose(),{forward:1,up:true},.05,hangar);
 assert.ok(p.z<0);assert.equal(p.lift,0);assert.equal(p.spec.eyeHeight,2.18);
 const shipParts=mechVisual({id:"m",gear:restoreMechGear()},p);
 assert.ok(shipParts.every(part=>part.details.every(d=>d.y+d.h/2<2.90)));
});
test("forward, strafe, reverse and positive turn are independent",()=>{
 let p=stepMech(pose(),{side:1},.05,hangar);assert.ok(p.x>0);assert.equal(p.z,0);
 p=stepMech(pose(),{forward:-1},.05,hangar);assert.ok(p.z>0);assert.ok(p.speed<0);
 p=stepMech(pose(),{turn:1},.05,hangar);assert.ok(p.yaw>0);assert.equal(p.speed,0);
});
test("bounded thrust consumes charge and gravity lands safely",()=>{
 let p=pose();for(let i=0;i<170;i++)p=stepMech(p,{up:true},.05,surface);
 assert.ok(p.lift>0&&p.lift<=24);assert.ok(p.charge<100);assert.equal(mechCanUse(p,true),false);
 for(let i=0;i<180;i++)p=stepMech(p,{},.05,surface);assert.equal(p.lift,0);assert.ok(p.charge>25);assert.equal(mechCanUse(p,true),true);
});
test("drive cannot pass blocked geometry or missing land",()=>{
 let p=stepMech(pose(),{forward:1},.05,{...surface,blocked:()=>true});assert.equal(p.z,0);assert.equal(p.speed,0);
 p=stepMech(pose(),{forward:1},.05,{...surface,ground:(x,z)=>z<0?null:0});assert.equal(p.z,0);
});
test("equipment categories, default restoration and hostile-only contact",()=>{
 assert.equal(Object.keys(MECH_GEAR).length,9);assert.deepEqual(restoreMechGear({hand:"missile",shoulder:"drill"}),{hand:"drill",shoulder:"missile"});
 assert.deepEqual(restoreMechGear({hand:"hammer",shoulder:"cannon"}),{hand:"hammer",shoulder:"cannon"});
 const enemy={faction:"hostile",hp:10,x:.1,z:-3},ally={faction:"friendly",hp:10,x:0,z:-1};
 assert.equal(mechTarget(pose(),[ally,enemy],5),enemy);
 assert.equal(mechTarget(pose(),[enemy],2),null);
 assert.equal(mechTarget(pose(),[{...enemy,z:3}],5),null);
});
test("boarding hatch differs from closed and upright carries equipped modules",()=>{
 const v={id:"m",gear:{hand:"sword",shoulder:"cannon"}};
 const shut=mechVisual(v,pose()),open=mechVisual({...v,boarding:true},pose());
 assert.notDeepEqual(shut.find(x=>x.id.endsWith("hatch")),open.find(x=>x.id.endsWith("hatch")));
 const stand=mechVisual(v,{...pose(),mechStance:1,thrust:true});
 assert.ok(stand.some(x=>x.id.endsWith("handGear")));assert.ok(stand.some(x=>x.id.endsWith("shoulderGear")));
});
import {HangarBuggy} from "./hangar-buggy.mjs";
import {ensureMech,ensureMiningVehicle,ensureMotorcycle} from "./vehicle-fleet.mjs";
import {beginParking,advanceParking,autoEntryReady} from "./hangar-parking.mjs";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs";
import {salvageCandidates,recoverVehicle} from "./vehicle-salvage.mjs";
test("free starter uses one vacant carousel pad and persists equipment without duplication",()=>{
 const m=new HangarBuggy();
 assert.equal(ensureMiningVehicle(m,()=>{}).status,"created");
 assert.equal(ensureMotorcycle(m,()=>{}).status,"created");
 const created=ensureMech(m,()=>{});assert.equal(created.status,"created");
 assert.equal(ensureMech(m,()=>{}).status,"exists");
 const v=m.fleet.get(created.id);v.gear={hand:"hammer",shoulder:"cannon"};
 const restored=new HangarBuggy(m.snapshot());
 assert.deepEqual(restored.fleet.get(v.id).gear,v.gear);
 assert.equal(restored.fleet.vehicles.filter(x=>x.kind==="mech").length,1);
 const i={...restored.fleet.bayPose(v.bay),deck:"lower"};
 assert.ok(restored.fleet.mount(v.id,i));
 assert.equal(restored.fleet.drive.spec.mech,true);
});
test("existing automatic return parks the crouched mech in its assigned slot",()=>{
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech"));
 assert.ok(f.mount(item.id,{deck:"lower",...f.bayPose(item.bay)}));
 Object.assign(f.drive,{x:0,z:EXIT_RAMP.end+2,yaw:0,y:-2,speed:1.5,mechStance:0});
 const v={active:true,isGrounded:()=>true,hatchOpen:true};
 assert.ok(autoEntryReady(m,v));
 const job=beginParking(m,v,true);assert.ok(job);
 let result;for(let n=0;n<600&&f.drive;n++)result=advanceParking(job,m,v,.05,()=>-2,()=>{});
 assert.equal(result,"駐機完了");assert.equal(f.drive,null);
});
test("salvage fee is defined and recovers the same robot to its vacant pad",()=>{
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech"));
 item.surfacePose={bodyId:"terra",lat:0,lon:0,yaw:0};
 assert.equal(salvageCandidates(m,"terra").find(x=>x.id===item.id).fee,30000);
 const market={balance:40000};
 assert.ok(recoverVehicle(m,market,item.id,"terra",()=>{}).ok);
 assert.equal(market.balance,10000);assert.equal(item.surfacePose,null);
});
test("single tap supplies a useful jump impulse and releasing lands",()=>{
 let p=stepMech(pose(),{up:true},.05,surface),highest=p.lift;
 for(let i=0;i<100;i++){p=stepMech(p,{},.05,surface);highest=Math.max(highest,p.lift);}
 assert.ok(highest>1);assert.equal(p.lift,0);
});
import {installVehicleFleet} from "./vehicle-fleet-ui.mjs";
test("actual approach UI opens hatch before setting mounted and uses normal stick movement",t=>{
 class El {
  style={};children=[];selectors=new Map();dataset={};value="";open=false;
  append(...items){for(const i of items)if(typeof i==="object")i.parentNode=this;this.children.push(...items);}
  replaceChildren(...items){this.children=[];this.append(...items);}
  addEventListener(k,f){this[k]=f;}
  querySelectorAll(){return [];}
  querySelector(k){if(!this.selectors.has(k))this.selectors.set(k,new El());return this.selectors.get(k);}
 }
 globalThis.document={createElement:()=>new El(),hidden:false};
 globalThis.Option=class{constructor(name,value){this.value=value;}};
 t.after(()=>{delete globalThis.document;delete globalThis.Option;});
 const m=new HangarBuggy(),f=m.fleet,item=f.get(f.purchase("mech")),i={deck:"lower",...f.bayPose(item.bay)};
 const v={active:true,interior:i,isGrounded:()=>true,hatchOpen:true};
 const panel=new El(),container=new El();let movement={};
 const ui=installVehicleFleet(panel,m,{save(){}},()=>v,()=>0,()=>{},null,{container,halt(){},getMechMove:()=>movement,getSteer:()=>0,readPedals:()=>({})});
 ui.update(.01);
 const popup=container.children.find(e=>e.id==="fleet-approach");
 popup.click({stopPropagation(){},target:{closest:()=>popup.querySelector("[data-mount]")}});
 assert.equal(item.boarding,true);assert.equal(f.drive,null);
 for(let n=0;n<25;n++)ui.update(.05);
 assert.equal(item.boarding,false);assert.ok(f.drive?.engine);assert.ok(i.buggyMounted);
 movement={forward:1};const old=f.drive.z;ui.update(.05);
 assert.ok(Math.abs(f.drive.z-old)>0.001);
 movement={};ui.update(.05);assert.equal(f.drive.speed,0);
});
