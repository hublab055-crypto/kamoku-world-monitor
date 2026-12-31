import test from "node:test";
import assert from "node:assert/strict";
import {defaultSpaceMode,validSpaceMode,soundTransmission,vesselThrust} from "./space-effects.mjs";
test("trial defaults to Lucas; other editions realistic",()=>{assert.equal(defaultSpaceMode(true),"lucas");assert.equal(defaultSpaceMode(false),"realistic");assert.ok(!validSpaceMode("other"));});
test("vacuum exterior is silent only in realistic mode",()=>{
 assert.equal(soundTransmission({mode:"realistic",pressure:0,own:false,onboard:true}).gain,0);
 assert.equal(soundTransmission({mode:"realistic",pressure:0,own:true,onboard:false}).gain,0);
 assert.ok(soundTransmission({mode:"lucas",pressure:0,distance:200}).gain>0);
});
test("own hull vibration is muffled and atmosphere permits audio",()=>{
 const hull=soundTransmission({mode:"realistic",own:true,onboard:true,pressure:0});
 assert.ok(hull.gain>0&&hull.gain<.2&&hull.cutoff<500);
 assert.ok(soundTransmission({mode:"realistic",pressure:.008}).gain<soundTransmission({mode:"realistic",pressure:1}).gain);
});
test("distance attenuation does not amplify remote effects",()=>{assert.ok(soundTransmission({mode:"lucas",distance:500}).gain<soundTransmission({mode:"lucas",distance:20}).gain);});
test("propulsion reacts to thrust, not parked/cutoff/warp",()=>{
 const ship={active:true,throttle:.7,volThrottle:0,fuel:50,status:"orbit",powerOn:true,engineRunning:true};
 assert.equal(vesselThrust(ship),.7);assert.equal(vesselThrust({...ship,throttle:0,volThrottle:0}),0);
 for(const v of [{fuel:0},{engineRunning:false},{isGrounded:()=>true},{inWarp:true},{carrierDocking:{}}])assert.equal(vesselThrust({...ship,...v}),0);
});
