import test from "node:test";
import assert from "node:assert/strict";
import {PORT_BERTHS,PORT_ACCESS_Z,enterCarrierDeck,leaveCarrierDeck,issueVisitPass,officerFor,portNearby,walkCarrier,rampFor,validPass} from "./carrier-port.mjs";
import {CarrierGuild,QUEST_GUARDS} from "./carrier-guild.mjs";
import {CARRIER_ID,requestCarrierDocking,departCarrier,tickCarrierDocking,carrierBerth,dockingPoint,dockingPosition,restoreCarrierDocking} from "./carrier-docking.mjs";
const ship=()=>({canTranslate:true,seated:true,inWarp:false,fuel:100,engineRunning:true,powerOn:true,radioEnabled:true,hatchOpen:false,status:"orbit",crossTrack:0,routeVertical:0,routeAlong:0,routeVelocity:{along:0,cross:0},verticalVelocity:0,elapsedSeconds:0,attitudeYawDeg:0,pitchDeg:0,rollDeg:0,gearMode:"auto",autopilot:false,throttle:0,interior:{x:0,z:29,yaw:Math.PI}});
const carrier={id:CARRIER_ID,faction:"friendly",position:[-800,180,760]};
test("six exclusive berths, full carrier rejection, all berth routes and deck heights",()=>{
 assert.equal(PORT_BERTHS.length,6);
 const all=PORT_BERTHS.map(b=>b.id);
 assert.equal(requestCarrierDocking(ship(),{...carrier,occupiedBerths:all}).ok,false);
 for(const id of all){
  const v=ship();assert.ok(requestCarrierDocking(v,{...carrier,occupiedBerths:all.filter(n=>n!==id)}).ok);
  for(let i=0;i<4000&&v.carrierDocking.stage!=="docked";i++)tickCarrierDocking(v,.1);
  assert.equal(v.carrierDocking.stage,"docked");assert.equal(v.carrierDocking.berthId,id);
  assert.ok(Math.hypot(...dockingPoint(v.carrierDocking,carrierBerth(v.carrierDocking)).map((n,i)=>n-dockingPosition(v)[i]))<1e-5);
  v.seated=false;v.hatchOpen=true;assert.ok(enterCarrierDeck(v,29).ok);assert.equal(departCarrier(v).ok,false);
  assert.ok(leaveCarrierDeck(v,29).ok);v.seated=true;v.hatchOpen=false;assert.ok(departCarrier(v).ok);
  for(let i=0;i<4000&&v.carrierDocking;i++)tickCarrierDocking(v,.1);
  assert.equal(v.carrierDocking,null);
 }
});
test("visitor ramp, physical access control and pass expiry survive restore",()=>{
 const v=ship();v.carrierDocking={stage:"docked",carrier:[0,0,0],berthId:"D-01",occupied:[]};v.seated=false;v.hatchOpen=true;
 assert.ok(enterCarrierDeck(v,29).ok);const d=v.carrierDocking,p=d.visitor;
 assert.equal(issueVisitPass(d).ok,false);
 Object.assign(p,officerFor(d));assert.ok(issueVisitPass(d).ok);assert.ok(validPass(p));
 p.x=0;p.z=PORT_ACCESS_Z+1;p.yaw=0;for(let i=0;i<10;i++)walkCarrier(d,.1,{forward:1});assert.ok(p.z<PORT_ACCESS_Z);
 p.elapsed=p.pass.expires+1;assert.equal(validPass(p),false);assert.ok(portNearby(d,29).filter(n=>n.id==="market"||n.id==="guild").every(n=>!n.available));
 p.x=0;p.z=PORT_ACCESS_Z+1;for(let i=0;i<10;i++)walkCarrier(d,.1,{forward:1});assert.ok(p.z>=PORT_ACCESS_Z);
 assert.equal(leaveCarrierDeck(v,29).ok,false);
 const restored=restoreCarrierDocking(JSON.parse(JSON.stringify(d)));assert.equal(restored.visitor.z,p.z);assert.equal(validPass(restored.visitor),false);
 Object.assign(d.visitor,rampFor(d,29));assert.ok(leaveCarrierDeck(v,29).ok);
});
test("explore/mining/bounty proofs and idempotent reward bookkeeping",()=>{
 const g=new CarrierGuild();g.discover("nix",1);g.survey("nix",10);g.mine("nix",5);assert.equal(g.proofs().length,0);
 g.land("nix");for(let n=0;n<10;n++)g.survey("nix",10);g.mine("nix",5);g.defeat("nix","pirate-alpha");
 assert.deepEqual(g.proofs().map(p=>p.kind),["explore","mine","bounty"]);
 let amount=0;const credit=(n)=>{amount+=n;return {ok:true};};const proof=g.proofs()[0];assert.ok(g.claim(proof.id,credit).ok);
 const reload=new CarrierGuild(g.snapshot());assert.equal(reload.claim(proof.id,credit).ok,false);assert.equal(amount,45000);
});
test("delivery and convoy require prior application, physical arrival and escort closeness",()=>{
 const g=new CarrierGuild();assert.equal(g.deliver("nix","port",1).ok,false);assert.ok(g.accept("delivery","nix","port").ok);
 assert.equal(g.deliver("nix","port",26).ok,false);assert.equal(g.deliver("nix","capital",1).ok,false);assert.ok(g.deliver("nix","port",20).ok);
 assert.ok(g.accept("escort","nix").ok);const contacts=[{id:"trade-caravan",position:[0,0,0]},{id:"trade-wing-1",position:[0,0,0]},{id:"trade-wing-2",position:[0,0,0]}];
 g.escortTick("nix",.1,[500,0,0],contacts);assert.equal(g.activeEscort.progress,0);
 for(let n=0;n<700;n++){const z=g.activeEscort?.progress||0;g.escortTick("nix",.1,[0,0,z],contacts);}
 assert.equal(g.activeEscort,undefined);assert.ok(g.proofs().some(p=>p.kind==="escort"));
});
test("conquest requires faction, defender elimination, surface occupation, and resume screening",()=>{
 const g=new CarrierGuild();const body="nix",owner=g.owner(body),other=["federation","union","coalition"].find(id=>id!==owner);
 assert.equal(g.startConquest(body).ok,false);assert.ok(g.join(other,5).ok);
 for(const id of QUEST_GUARDS)g.defeat(body,id,true);
 assert.equal(g.canCapture(body),false);g.occupy(body);assert.ok(g.canCapture(body));const proof=g.proofs().find(p=>p.kind==="conquest");
 assert.ok(g.claim(proof.id,()=>({ok:true})).ok);assert.equal(g.owner(body),other);
 assert.ok(g.resign(10).ok);assert.equal(g.data.history[0].kills,3);assert.equal(g.join(owner,11).ok,false);assert.ok(g.join(owner,376).ok);
});
