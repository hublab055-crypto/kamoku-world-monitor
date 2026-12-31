import test from "node:test";
import assert from "node:assert/strict";
import {ShipFirstOfficer,inspectShip,shipStatusText} from "../ship-first-officer.mjs";
import {CrewDuties} from "../crew-duty.mjs";
import {CarrierGuild} from "../carrier-guild.mjs";
const v=()=>({active:true,powerOn:true,engineRunning:true,fuel:18,status:"docked",originId:"terra",flightBodyId:"terra",airlock:{pressure:1}});
const combat=()=>({player:{hp:75,shield:60},supplies:{fuel:1,kits:2},parts:{engine:42,hull:90,weapons:100},ciwsAmmo:29,flareAmmo:1,missiles:0,deckOps:{modules:{port:{integrity:30,installed:true}},turrets:{port:{ammo:4}}}});
const ctx=(extra={})=>({day:15.1,body:"terra",faction:{id:"union",name:"外縁同盟"},membership:{payId:"member-1",kills:3,conquests:1},...extra});
test("inspection reflects actual consumables and damage without changing systems",()=>{
 const c=combat(),before=JSON.stringify(c),s=inspectShip(v(),c);
 assert.equal(s.fuel,18);assert.equal(s.supplies.ciws,29);
 assert.ok(s.faults.includes("機関 42%"));assert.ok(s.warnings.includes("左舷前部砲塔残弾少"));
 assert.match(shipStatusText(s),/ミサイル 0/);assert.equal(JSON.stringify(c),before);
});
test("missing systems are not fabricated",()=>{
 const s=inspectShip(v(),null);assert.equal(s.hp,null);assert.deepEqual(s.faults,[]);assert.match(shipStatusText(s),/損傷箇所：未確認/);
});
test("navigation, alerts and periodic faction reports persist without duplicate on reload",()=>{
 const o=new ShipFirstOfficer(),ship=v(),c=combat();
 o.tick(.1,ship,c,ctx());assert.equal(o.data.reports.length,1);
 assert.ok(o.data.logs.some(r=>r.kind==="inspection"));
 const restored=new ShipFirstOfficer(o.snapshot());
 restored.tick(.1,ship,c,ctx());assert.equal(restored.data.logs.length,o.data.logs.length);
 ship.status="orbit";restored.tick(3,ship,c,ctx());assert.equal(restored.data.logs.at(-1).kind,"navigation");
 restored.tick(3,ship,c,ctx({day:16}));assert.equal(restored.data.reports.length,2);
});
test("campaign events record once, stay queued until correct member returns",()=>{
 const o=new ShipFirstOfficer(),a={id:"assault-1",body:"terra",site:"s1",attacker:"union",held:10,wave:4};
 const event={kind:"captured",message:"攻略達成"};
 o.queueConquest(event,a,ctx());o.queueConquest(event,a,ctx());assert.equal(o.data.pending.length,1);
 o.tick(.1,v(),combat(),ctx({faction:{id:"federation",name:"連邦"},membership:{payId:"other"}}));
 assert.equal(o.data.pending.length,1);
 o.tick(3,v(),combat(),ctx());assert.equal(o.data.pending.length,0);
 assert.equal(o.data.reports.filter(r=>r.kind==="conquest").length,1);
 o.queueConquest(event,a,ctx());assert.equal(o.data.pending.length,0);
});
test("manual report does not generate rewards; no faction means no report",()=>{
 const o=new ShipFirstOfficer();o.request();o.tick(.1,v(),combat(),ctx({faction:null}));assert.equal(o.data.reports.length,0);
 o.tick(3,v(),combat(),ctx());o.request();o.tick(.1,v(),combat(),ctx());assert.equal(o.data.reports.length,2);
});
test("takeoff announcement reflects launch result, not permission to fly",()=>{
 const o=new ShipFirstOfficer(),ship=v(),messages=[];
 o.launchNotice(ship,combat(),ctx({announce:t=>messages.push(t)}),{ok:false,message:"ハッチ開"});
 assert.match(messages[0],/見合わせ/);
 o.launchNotice(ship,combat(),ctx({announce:t=>messages.push(t)}),{ok:false,pending:true,started:true,message:"全乗員へ。準備完了を報告してください。"});
 assert.match(messages[1],/準備完了を報告/);assert.doesNotMatch(messages[1],/離陸します/);
 o.launchNotice(ship,combat(),ctx({announce:t=>messages.push(t)}),{ok:true});
 assert.match(messages[2],/離陸します/);assert.equal(ship.status,"docked");
});
test("actual navigator presence and power gate reporting and work animation",()=>{
 const member={id:"navigator",x:1,z:2,seated:true},home={...member,yaw:0};
 const d=new CrewDuties(),ship=v(),o=new ShipFirstOfficer(),i={crew:[member],greetings:{},routine:{endIfParticipant(){}}};
 d.prepare(i,.1,{voyage:ship,firstOfficer:o,officerContext:ctx()},[home]);assert.equal(member.duty,"navigator");assert.equal(o.data.reports.length,1);
 member.following=true;o.request();d.prepare(i,.1,{voyage:ship,firstOfficer:o,officerContext:ctx()},[home]);assert.equal(o.data.reports.length,1);
 member.following=false;ship.powerOn=false;d.prepare(i,.1,{voyage:ship,firstOfficer:o,officerContext:ctx()},[home]);assert.equal(o.data.reports.length,1);
 ship.powerOn=true;d.prepare(i,.1,{voyage:ship,firstOfficer:o,officerContext:ctx()},[home]);assert.equal(o.data.reports.length,2);
 assert.equal(new CrewDuties({navigator:false}).snapshot().navigator,false);
});
test("campaign saves preserve first officer records across boarding and planet changes",()=>{
 const g=new CarrierGuild();g.firstOfficer.tick(.1,v(),combat(),ctx());const restored=new CarrierGuild(g.snapshot());
 assert.equal(restored.firstOfficer.data.reports.length,1);assert.deepEqual(restored.firstOfficer.snapshot(),g.firstOfficer.snapshot());
});
test("real ShipJourney and SpaceCombat feed deputy inspection and navigator gesture",async()=>{
 const {ShipJourney}=await import("../ship-journey.mjs");
 const {SpaceCombat}=await import("../space-combat.mjs");
 const ship=new ShipJourney({originId:"terra",status:"docked",fuel:45,hatchOpen:false}),c=new SpaceCombat(),o=new ShipFirstOfficer();
 c.parts.weapons=41;c.ciwsAmmo=17;c.deckOps.damage("radar",100);c.deckOps.damage("optical",75);
 ship.interior.advanceCrew(.1,{voyage:ship,combat:c,firstOfficer:o,officerContext:ctx()});
 assert.equal(ship.interior.crew.find(m=>m.id==="navigator").duty,"navigator");
 assert.equal(o.status.fuel,45);assert.equal(o.status.supplies.ciws,17);assert.ok(o.status.faults.includes("兵装 41%"));assert.ok(o.status.faults.includes("レーダー 0%"));assert.ok(o.status.faults.includes("光学照準器 25%"));
 const restored=ShipJourney.fromSnapshot(ship.snapshot());assert.equal(restored.interior.duties.navigator,true);
});
