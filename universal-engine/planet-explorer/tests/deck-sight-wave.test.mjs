import test from "node:test";
import assert from "node:assert/strict";
import {segmentContact,deckLookAngles} from "../deck-targeting.mjs";
import {TurretFlights,deckFlightVisuals} from "../turret-flight.mjs";
import {SpaceCombat} from "../space-combat.mjs";
import {ShipJourney} from "../ship-journey.mjs";
import {SurfaceEncounter} from "../surface-security.mjs";
import {SurfaceStarship} from "../surface-starship.mjs";
test("WAVE shot intersects the current enemy, not its stale targeting point",()=>{
 const w=new SurfaceEncounter();w.startWaves();const u=w.living[0];
 u.x=0;u.z=-20;
 const live=()=>w.living.map(t=>({id:t.id,hp:t.hp,faction:t.faction,local:[t.x,1,t.z],radii:[.5,1,.5]}));
 const f=new TurretFlights();
 const fire=()=>f.launch({scene:"ground",origin:[0,1,0],end:[0,1,-60],damage:12});
 const tick=()=>f.advance("ground",.08,s=>w.damage(w.living.find(t=>t.id===s.targetId),s.damage),null,(s,a,b)=>{const h=segmentContact(a,b,live());return h?{point:h.point,targetId:h.target.id}:null;});
 const hp=u.hp;fire();u.x=5;for(let n=0;n<12;n++)tick();assert.equal(u.hp,hp);
 u.x=0;fire();for(let n=0;n<12;n++)tick();assert.equal(u.hp,hp-12);
});
test("camera heading follows center and sensor failure cancels a deck radar lock",()=>{
 const v=new ShipJourney({originId:"terra",status:"landed",interior:{deck:"roof",x:-5.4,z:2.15,suitOn:true,yaw:.45,pitch:-.2}});
 const c=new SpaceCombat(),id="machinegun",t=c.deckOps.turrets[id];c.deckOps.manual(id,"mode","manual");
 c.setDeckSight(id,"camera",true);c.updateDeckSight(id,v,[]);assert.ok(Math.abs(t.yaw+.45)<1e-9);assert.equal(t.pitch,-.2);
 const target={id:"wave",name:"WAVE",hp:20,local:[-5,2,-30],faction:"hostile"};
 c.groundRadarContacts=[{...target,relative:target.local}];
 assert.equal(c.setDeckLock(id,target.id,v,[target]),true);c.updateDeckSight(id,v,[target]);assert.ok(Math.abs(t.yaw)<.1);
 c.deckOps.damage("radar",100);c.updateDeckSight(id,v,[target]);assert.equal(c.deckSight.lockId,null);assert.ok(Math.abs(t.yaw+.45)<1e-9);
});
test("missile engine plume remains behind its moving flight and scars survive a same-site reload",()=>{
 const f=new TurretFlights(),s=f.launch({scene:"ground",origin:[0,8,0],end:[0,3,-95],weapon:"missile"});
 for(let n=0;n<3;n++)f.advance("ground",.1);
 const dots=deckFlightVisuals(s),head=dots.find(d=>d.kind==="shell");
 assert.ok(dots.some(d=>d.kind==="exhaust"&&d.position[2]>head.position[2]));
 const site=new SurfaceStarship();site.place("terra",35,139);site.addImpactScar([0,2,-20],"missile");
 const copy=SurfaceStarship.fromSnapshot(site.snapshot());assert.deepEqual(copy.impactScars,site.impactScars);
 copy.place("terra",36,139);assert.equal(copy.impactScars.length,0);
});
