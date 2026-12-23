import test from "node:test";
import assert from "node:assert/strict";
import {CrewDuties,crewFireReady,crewGroundFireReady,CrewMining,advanceGroundCrew} from "./crew-duty.mjs?v=20261223-defense-watch";
import {ShipJourney} from "./ship-journey.mjs?v=20261223-defense-watch";
import {SHIP_CREW} from "./ship-interior.mjs?v=20261223-defense-watch";
import {SpaceCombat} from "./space-combat.mjs?v=20261223-defense-watch";
import {ResourceHarvest} from "./resource-harvest.mjs";
const tick=(v,c,seconds=1)=>{for(let t=0;t<seconds;t+=.1)v.interior.advanceCrew(.1,{status:v.status,voyage:v,combat:c});};
test("engineer performs real finite supply and repair transactions only on duty",()=>{
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:false,fuel:10});
 const c=new SpaceCombat();c.parts.engine=30;
 tick(v,c);
 assert.equal(v.fuel,45);assert.equal(c.supplies.fuel,2);
 assert.equal(v.interior.crew.find(m=>m.id==="engineer").duty,"engine");
 tick(v,c,13);assert.equal(c.parts.engine,65);assert.equal(c.supplies.kits,11);
 v.interior.duties.engineer=false;v.fuel=10;tick(v,c,13);assert.equal(v.fuel,10);
});
test("security operates existing airlock after an animation delay; occupied hatch still rejects",()=>{
 const v=new ShipJourney({originId:"terra",status:"docked",hatchOpen:false});
 v.airlock.inner=true;
 const d=v.interior.duties;
 assert.ok(d.requestAirlock("内ハッチ",()=>v.airlock.toggleInner({outer:false,ground:true,occupied:true})).ok);
 tick(v,null,.4);assert.equal(v.airlock.inner,true);assert.ok(d.airlock);
 tick(v,null,.6);assert.equal(v.airlock.inner,true);assert.equal(d.airlock,null);
 assert.ok(d.requestAirlock("内ハッチ",()=>v.airlock.toggleInner({outer:false,ground:true})).ok);
 tick(v,null,1);assert.equal(v.airlock.inner,false);
});
test("reactor command invokes existing guarded power action and work state",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",hatchOpen:false});
 const d=v.interior.duties;
 assert.ok(v.powerOn);
 d.requestEngine("主電源停止",()=>v.setPower(false));tick(v,null,.4);assert.equal(v.powerOn,true);
 tick(v,null,.6);assert.equal(v.powerOn,false);assert.equal(v.engineRunning,false);
});
test("crew fire control covers unseated pilot, respects orders, warp and ceasefire",()=>{
 const v=new ShipJourney({originId:"terra",status:"origin-orbit",hatchOpen:false,seated:false});
 const c=new SpaceCombat();
 tick(v,c,.2);
 assert.equal(crewFireReady(v),true);
 c.syncVisibility([], .1,{eligible:false,voyage:v});
 assert.ok(c.locked.length>0);assert.ok(c.locked.every(id=>c.combatTargets.some(t=>t.id===id)));
 v.interior.duties.fire=false;tick(v,c,.2);assert.equal(crewFireReady(v),false);
 v.interior.duties.fire=true;tick(v,c,.2);c.ceasefireUntil=c.elapsed+20;
 for(let i=0;i<10;i++)c.syncVisibility([], .1,{eligible:false,voyage:v});
 assert.equal(c.projectiles.filter(p=>!p.enemy).length,0);
 v.interior.crew.find(m=>m.id==="companion").following=true;assert.equal(crewFireReady(v),false);
});
test("crew duty choices persist through interior snapshot without storing pending callbacks",()=>{
 const v=new ShipJourney({originId:"terra",status:"docked"});
 v.interior.duties.fire=false;v.interior.duties.requestAirlock("test",()=>{});
 const restored=ShipJourney.fromSnapshot(v.snapshot());
 assert.equal(restored.interior.duties.fire,false);assert.equal(restored.interior.duties.airlock,null);
});
test("ground crew moves then starts the real equipped action only when in range",()=>{
 const leader={nearGround:true,x:0,z:0};
 const make=(id,x)=>({id,hp:100,cooldown:0,control:{nearGround:true,x,z:0,setMoveTarget(x,z){this.moveTarget={x,z};}}});
 const a=make("crew-security",0),b=make("crew-companion",-1);let actions=[];
 const squad={get:id=>id==="player"?{control:leader}:id===a.id?a:b,performEquippedAction:(...args)=>actions.push(args)};
 const enemy={id:1,x:8,z:0,hp:100,conquestAssault:"x"};
 advanceGroundCrew(squad,{enemies:[enemy]},{enabled:true,conquest:true});
 assert.ok(a.control.moveTarget);assert.equal(actions.length,0);
 a.control.x=6;advanceGroundCrew(squad,{enemies:[enemy]},{enabled:true,conquest:true});
 assert.equal(actions[0][1],"sword");
 assert.equal(actions[0][0],"crew-security");
});
test("excavator applies real resource damage on scoop, not on redraw; yields only once",()=>{
 const mining=new CrewMining();mining.enabled=true;
 const resource=new ResourceHarvest(),node={id:"test-rock",type:"boulder",kind:"stone",x:0,z:-2.3,scale:1};
 const vehicle={id:"exc",kind:"excavator",surfacePose:{bodyId:"terra"},arm:{}},fleet={vehicles:[vehicle],surfacePosition:()=>({x:0,z:0,y:0,yaw:0,spec:{}})};
 let hits=0,collected=0;
 const ctx={bodyId:"terra",controller:{x:10,z:10,origin:{lat:0,lon:0}},canDrive:true};
 const args={fleet,ctx,nodes:[node],visual:n=>resource.visual(n),hit:n=>{hits++;const r=resource.hit(n,"mine");if(r.stage==="collected")collected++;return r;},snapshot:()=>({bodyId:"terra"}),stepDrive:p=>p};
 mining.tick(.1,args);assert.equal(hits,0);
 for(let i=0;i<180;i++)mining.tick(.1,args);
 assert.equal(collected,1);assert.equal(resource.visual(node),null);assert.equal(hits,5);
 fleet.activeId="exc";mining.tick(.1,args);assert.equal(mining.enabled,false);
});

test("landed fire control requires the real crew member at the station",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed"}),c=new SpaceCombat();
 v.interior.advanceCrew(.1,{status:v.status,voyage:v,combat:c,conquest:true});
 assert.equal(crewGroundFireReady(v),true);
 v.interior.crew.find(m=>m.id==="companion").following=true;
 assert.equal(crewGroundFireReady(v),false);
});
