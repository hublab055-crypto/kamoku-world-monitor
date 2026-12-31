import {loopBuffer} from "./adaptive-audio.mjs?v=20261231-lucas";
const clamp=(n,max=1)=>Math.max(0,Math.min(max,Number(n)||0));
export const defaultSpaceMode=demo=>demo?"lucas":"realistic";
export const validSpaceMode=m=>m==="lucas"||m==="realistic";
export function soundTransmission({mode="realistic",pressure=0,onboard=false,own=false,distance=0}={}){
 const range=1/(1+Math.pow(Math.max(0,distance)/220,1.5));
 if(mode==="lucas")return {gain:range,cutoff:16000};
 const air=Math.sqrt(clamp(pressure));
 // Vacuum never transports an external sound. Own hull vibrations remain audible
 // to a listener inside the vessel, through a deliberately muffled path.
 const hull=own&&onboard?.15:0;
 return {gain:Math.max(hull,air*range),cutoff:air>.05?Math.max(500,12000*air):230};
}
export function vesselThrust(v){
 if(!v?.active||v.powerOn===false||v.engineRunning===false||v.fuel<=0||v.powerPlant?.available===false||v.carrierDocking||v.isGrounded?.()||v.inWarp)return 0;
 if(["ascent","vtol","touchdown"].includes(v.status))return Math.max(.56,clamp(Math.abs(v.throttle||0)));
 return clamp(Math.max(Math.abs(v.throttle||0),Math.abs(v.volThrottle||0)));
}
export class SpaceEffects{
 constructor(){this.ctx=null;this.samples={};this.engine=null;this.voices=new Set();this.mode=null;this.lastShot=-Infinity;}
 async unlock(ctx){
  if(!ctx||this.ctx===ctx)return;
  this.ctx=ctx;
  await Promise.allSettled([["cannon","ue-cannon-sfx.b64"],["thruster","ue-thruster-sfx.b64"]].map(async([name,file])=>{
   const r=await fetch(new URL(file+"?v=20261231-lucas",import.meta.url));
   if(!r.ok)throw Error("Effect asset unavailable");
   const data=Uint8Array.from(atob((await r.text()).trim()),ch=>ch.charCodeAt(0));
   this.samples[name]=await ctx.decodeAudioData(data.buffer);
   if(name==="thruster"){
    const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    s.buffer=loopBuffer(ctx,this.samples.thruster);s.loop=true;g.gain.value=0;f.type="lowpass";s.connect(f);f.connect(g);g.connect(ctx.destination);s.start();
    this.engine={source:s,gain:g,filter:f};
   }
  }));
 }
 tick({mode,volume=.7,pressure=0,onboard=false,own=true,distance=0,thrust=0,shots=[],active=true}={}){
  const c=this.ctx;if(!c)return;
  const time=c.currentTime;
  if(this.mode!==mode||!active||volume<=0){
   for(const s of this.voices){try{s.stop();}catch{}}
   this.voices.clear();this.mode=mode;
  }
  const transmission=soundTransmission({mode,pressure,onboard,own,distance});
  const engine=this.engine;
  if(engine){
   engine.gain.gain.setTargetAtTime(active?clamp(thrust)*clamp(volume)*transmission.gain*.32:0,time,.12);
   engine.source.playbackRate.setTargetAtTime(.72+clamp(thrust)*.48,time,.15);
   engine.filter.frequency.setTargetAtTime(transmission.cutoff,time,.1);
  }
  if(!active||!this.samples.cannon||volume<=0)return;
  for(const shot of shots){
   const t=soundTransmission({mode,pressure,onboard,own:shot.own,distance:shot.distance??distance});
   if(t.gain<.005||this.voices.size>=8||time-this.lastShot<.055)continue;
   this.lastShot=time;
   const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
   const rapid=["rapid","machinegun"].includes(shot.weapon),missile=shot.weapon?.includes("missile");
   s.buffer=this.samples.cannon;s.playbackRate.value=rapid?1.55:missile?.83:1;
   f.type="lowpass";f.frequency.value=t.cutoff;g.gain.value=clamp(volume)*t.gain*(rapid?.2:.43);
   s.connect(f);f.connect(g);g.connect(c.destination);this.voices.add(s);
   s.onended=()=>{this.voices.delete(s);s.disconnect();f.disconnect();g.disconnect();};
   s.start();
  }
 }
}
