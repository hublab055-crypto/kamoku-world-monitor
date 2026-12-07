import test from "node:test";
import assert from "node:assert/strict";
import {canLocalAction} from "./workshop-local-controls.mjs";
import {MACHINES,FiveAxisMachine} from "./manual-machining.mjs";
import {hudControlPoints,machineButtonPoints,visibleWorkshopControls,layoutControls} from "./workshop-view-hud.mjs";
test("each visible axis and button is independently selected",()=>{const allowed=k=>k==="lathe",eye=[1.5,1.62,MACHINES.lathe.z],points=hudControlPoints("lathe");const a=visibleWorkshopControls(eye,p=>({u:.5,v:.5,onScreen:p[1]>.90&&p[1]<1.0&&p[2]<MACHINES.lathe.z+.1}),allowed);assert.deepEqual(a.map(p=>p.id),["LX","LZ","MX"]);const b=visibleWorkshopControls(eye,()=>({u:.5,v:.5,onScreen:true}),allowed);assert.deepEqual(b.map(p=>p.id),["LX","LZ","MX","MY","MZ","C","RPM","B","clamp","unclamp","lathe-start","mill-start","c-start","lathe-stop","mill-stop","c-stop","tool","store","inv-next","mount","preview","zoom"]);assert.equal(points.length,22);});
test("off-screen, rear, distant and inactive controls are hidden",()=>{const p=()=>({u:.5,v:.5,onScreen:true});assert.equal(visibleWorkshopControls([3,1.62,-1.35],p,()=>true).length,0);assert.equal(visibleWorkshopControls([0,1.62,-10],p,()=>true).length,0);assert.equal(visibleWorkshopControls([1.5,1.62,-1.35],()=>({onScreen:false}),()=>true).length,0);assert.equal(visibleWorkshopControls([1.5,1.62,-1.35],p,()=>false).length,0);});
test("separate lock and unlock physical controls",()=>{const b=machineButtonPoints("mill");assert.equal(b.length,12);assert.notDeepEqual(b.find(x=>x.id==="clamp"),b.find(x=>x.id==="unclamp"));assert.ok(Math.hypot(b.find(x=>x.id==="clamp").y-b.find(x=>x.id==="unclamp").y,b.find(x=>x.id==="clamp").z-b.find(x=>x.id==="unclamp").z)>.1);});
test("compact HUD cards stay on screen and avoid overlap",()=>{const items=hudControlPoints("lathe").map(p=>({...p,kind:"lathe",u:.5,v:.5})),boxes=layoutControls(items,375,667);assert.equal(boxes.length,22);for(const b of boxes){assert.ok(b.left>=0&&b.top>=0&&b.left+b.w<=375&&b.top+b.h<=667);for(const a of boxes){if(a===b)continue;assert.ok(a.left+a.w<=b.left||b.left+b.w<=a.left||a.top+a.h<=b.top||b.top+b.h<=a.top);}}});

test("operator controls are colocated and do not overlap at phone landscape size",()=>{const points=hudControlPoints("lathe");assert.deepEqual(points.filter(p=>p.axis!==undefined).map(p=>p.axis),[1,0,5,6,7,3,4,8]);assert.ok(points.every(p=>Math.abs(p.x-(MACHINES.lathe.x-.78))<1e-8));const boxes=layoutControls(points.map(p=>({...p,kind:"lathe",u:.5,v:.5})),812,375);assert.equal(boxes.length,points.length);for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1))assert.ok(a.left+a.w<=b.left||b.left+b.w<=a.left||a.top+a.h<=b.top||b.top+b.h<=a.top);});

test("compact controls leave central machining area unobstructed",()=>{const points=hudControlPoints("lathe").map(p=>({...p,kind:"lathe",u:.5,v:.5}));for(const [w,h] of [[375,667],[812,375]]){const a=layoutControls(points,w,h);assert.equal(a.length,22);assert.ok(a.every(p=>p.w<=48&&p.top>=h*.65));}});

test("compound machine offers separate spindle start and stop controls",()=>{const ids=machineButtonPoints("lathe").map(p=>p.id);for(const id of ["lathe-start","lathe-stop","mill-start","mill-stop","c-start","c-stop"])assert.ok(ids.includes(id));assert.equal(ids.length,16);});

test("probe selection adds an independent measurement menu and retains spindle controls",()=>{
 const m=new FiveAxisMachine(.05);const ids=()=>machineButtonPoints("lathe",m).map(p=>p.id);
 assert.ok(!ids().includes("probe-menu"));assert.ok(ids().includes("lathe-start"));
 m.clampStock();m.beginATC("probe");assert.ok(ids().includes("probe-menu"));assert.equal(canLocalAction(m,"probe-menu"),false);
 for(let i=0;i<100&&m.automation;i++)m.advanceAutomation(.1);
 assert.equal(canLocalAction(m,"probe-menu"),true);assert.ok(!ids().includes("probe-center"));assert.ok(ids().includes("lathe-start"));assert.ok(ids().includes("mill-start"));assert.equal(ids().length,17);
 m.probeMenuOpen=true;
 for(const id of ["probe-center","probe-z","probe-parallel"]){assert.ok(ids().includes(id));assert.equal(canLocalAction(m,id),true);}
 assert.equal(ids().length,20);assert.equal(hudControlPoints("lathe",m).length,26);
 for(const [w,h] of [[375,667],[812,375]])assert.equal(layoutControls(hudControlPoints("lathe",m),w,h).length,26);
 m.setTool("live-mill");assert.ok(!ids().includes("probe-menu"));assert.ok(!ids().includes("probe-z"));assert.ok(ids().includes("mill-start"));assert.equal(canLocalAction(m,"probe-z"),false);
});
