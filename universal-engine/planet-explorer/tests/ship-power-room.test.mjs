import test from "node:test";
import assert from "node:assert/strict";
import {ShipPowerPlant,powerDemand} from "../ship-power-plant.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {ENGINE_CREW,ENGINE_ROOM,GENERATOR,ENGINE_PANEL} from "../ship-engine-room.mjs";
test("sustained overload trips generator and reserve lasts sixty simulated seconds",()=>{
 const p=new ShipPowerPlant(),v={powerOn:true,engineRunning:true,throttle:1,volThrottle:1};
 for(let j=0;j<300;j++)p.advance(.1,v);assert.equal(p.failed,false);
 for(let j=0;j<300&&!p.failed;j++){p.drawWeapon();p.advance(.1,v);}
 assert.equal(p.failed,true);assert.equal(p.reserveSeconds,60);v.throttle=v.volThrottle=0;
 p.advance(59,v);assert.equal(p.available,true);p.advance(1,v);assert.equal(p.available,false);
 const restored=new ShipPowerPlant(p.snapshot());assert.equal(restored.available,false);restored.requestRepair();restored.advance(1,v);
 assert.equal(restored.repairTick(18,true),true);assert.equal(restored.available,true);
});
test("lower engine room has collision, operable door and independent fixed staff",()=>{
 const i=new ShipInterior({deck:"lower",x:0,z:ENGINE_ROOM.wallZ+1});
 assert.equal(i.canOccupy(0,ENGINE_ROOM.wallZ),false);assert.equal(i.toggleEngineRoomDoor().ok,true);assert.equal(i.canOccupy(0,ENGINE_ROOM.wallZ),true);
 assert.equal(i.canOccupy(3,ENGINE_ROOM.wallZ),false);assert.equal(i.canOccupy(GENERATOR.x,GENERATOR.z),false);
 for(const c of ENGINE_CREW){const m=i.crew.find(a=>a.id===c.id);assert.ok(m);assert.equal(m.deck,"lower");assert.equal(m.seated,false);assert.equal(i.canOccupy(c.x,c.z,{ignoreCrew:true,deck:"lower"}),true,c.id);}
 const saved=ShipInterior.fromSnapshot(i.snapshot());assert.equal(saved.engineRoomDoorOpen,true);
});
