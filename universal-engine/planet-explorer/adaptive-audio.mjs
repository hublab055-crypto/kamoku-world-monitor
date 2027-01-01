// Original soundtrack mixer. All levels are linear gain, not unbounded volume.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const approach=(value,target,dt,seconds)=>value+(target-value)*(1-Math.exp(-dt/seconds));
export const isAccidentStage=stage=>["opening","reentry","crash"].includes(stage);
export const audioProfile=family=>family?{music:.68,effects:.38,alarm:.45,rise:5.2}:{music:1,effects:1,alarm:1,rise:2.8};
export const alarmCue=family=>family?{type:"sine",frequencies:[523.25,659.25],interval:.38,attack:.08,release:.30}:{type:"triangle",frequencies:[720,580,720],interval:.28,attack:.025,release:.20};
export function advanceMusic(state,dt,{threat=0,duck=false,active=true,volume=.7,family=false,silent=false}={}){
 if(silent)return {hold:0,intensity:0,master:0,calm:0,combat:0};
 const profile=audioProfile(family);
 dt=clamp(Number(dt)||0,0,.25);threat=active?clamp(threat):0;
 const hold=threat>.01?7:Math.max(0,state.hold-dt);
 const target=threat>0?threat:hold>0?Math.max(.2,state.intensity):0;
 const intensity=approach(state.intensity,target,dt,target>state.intensity?profile.rise:3.5);
 const blend=clamp(intensity*1.25);
 const master=approach(state.master,active?clamp(volume)*profile.music*(duck?.26:1):0,dt,duck?.15:.65);
 return {hold,intensity,master,calm:Math.cos(blend*Math.PI/2)*master*.52,
  combat:Math.sin(blend*Math.PI/2)*master*(.32+.68*intensity)};
}
export function assessThreat({groundEnemies=[],guards=[],radar=[],wave=false,spaceEnemies=[],shots=false,damaged=false}={}){
 const count=groundEnemies.length+guards.length+spaceEnemies.length;
 let t=radar.length?.23:0;
 if(wave)t=Math.max(t,.55);
 if(count)t=Math.max(t,.48+Math.min(.35,count*.08));
 if(shots)t=Math.max(t,.83);
 if(damaged)t=Math.max(t,.95);
 return clamp(t);
}
// Crossfade the last 0.45 s into the first 0.45 s to avoid clicks as music loops.
export function loopBuffer(ctx,buffer){
 const fade=Math.min(Math.round(buffer.sampleRate*.45),Math.floor(buffer.length/4));
 if(fade<2)return buffer;
 const length=buffer.length-fade;
 const out=ctx.createBuffer(buffer.numberOfChannels,length,buffer.sampleRate);
 for(let ch=0;ch<buffer.numberOfChannels;ch++){
  const input=buffer.getChannelData(ch),data=out.getChannelData(ch);
  data.set(input.subarray(fade,buffer.length-fade));
  for(let i=0;i<fade;i++){
   const x=i/(fade-1);
   data[length-fade+i]=input[buffer.length-fade+i]*(1-x)+input[i]*x;
  }
 }
 return out;
}
export class AdaptiveAudio{
 constructor({storage=globalThis.localStorage,doc=globalThis.document,defaultMode="realistic",defaultFamily=false}={}){
  this.storage=storage;this.doc=doc;this.enabled=true;this.volume=.7;this.alarmVolume=.8;this.spaceMode=defaultMode==="lucas"?"lucas":"realistic";this.effectsVolume=.75;this.family=Boolean(defaultFamily);
  this.mix={hold:0,intensity:0,master:0};this.tracks={};this.loading=false;this.ctx=null;this.duckUntil=0;
  try{const s=JSON.parse(storage?.getItem("ue-adaptive-audio-v1")||"null");
   if(s){this.enabled=s.enabled!==false;this.volume=clamp(Number.isFinite(s.volume)?s.volume:.7);this.alarmVolume=clamp(Number.isFinite(s.alarmVolume)?s.alarmVolume:.8);if(["lucas","realistic"].includes(s.spaceMode))this.spaceMode=s.spaceMode;this.effectsVolume=clamp(Number.isFinite(s.effectsVolume)?s.effectsVolume:.75);if(typeof s.family==="boolean")this.family=s.family;}
  }catch{}
 }
 save(){try{this.storage?.setItem("ue-adaptive-audio-v1",JSON.stringify({enabled:this.enabled,volume:this.volume,alarmVolume:this.alarmVolume,spaceMode:this.spaceMode,effectsVolume:this.effectsVolume,family:this.family}));}catch{}}
 unlock(ctx){
  if(!ctx||this.loading||this.ctx===ctx)return;
  this.ctx=ctx;this.loading=true;
  Promise.allSettled([["calm","ue-bright-explore.b64"],["combat","ue-combat-music.b64"],["familyCombat","ue-family-action.b64"]].map(async([key,file])=>{
   const response=await fetch(new URL(file+"?v=20270101-family",import.meta.url));
   if(!response.ok)throw Error("Music asset unavailable");
   const raw=atob((await response.text()).trim());
   const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
   const buffer=loopBuffer(ctx,await ctx.decodeAudioData(bytes.buffer));
   const gain=ctx.createGain(),source=ctx.createBufferSource();
   gain.gain.value=0;source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(ctx.destination);source.start();
   this.tracks[key]={source,gain};
  })).finally(()=>{this.loading=false;});
 }
 duck(seconds=1.4){this.duckUntil=Math.max(this.duckUntil,(this.ctx?.currentTime||0)+seconds);}
 tick(dt,{threat=0,speaking=false,active=true,silent=false}={}){
  if(!this.ctx)return;
  const canPlay=active&&!this.doc?.hidden;
  this.mix=advanceMusic(this.mix,dt,{threat,duck:speaking||this.ctx.currentTime<this.duckUntil,active:canPlay&&this.enabled,volume:this.volume,family:this.family,silent});
  const targets={calm:this.mix.calm,combat:this.family?0:this.mix.combat,familyCombat:this.family?this.mix.combat:0};
  for(const [key,target] of Object.entries(targets)){const gain=this.tracks[key]?.gain.gain;if(!gain)continue;if(silent){gain.cancelScheduledValues(this.ctx.currentTime);gain.setValueAtTime(0,this.ctx.currentTime);}else gain.setTargetAtTime(target,this.ctx.currentTime,.13);}
 }
 installControls(){
  const toolbar=this.doc?.getElementById("viewport-toolbar");if(!toolbar)return;
  const el=this.doc.createElement("details");el.className="ue-audio-settings";
  el.innerHTML='<summary>🔊 音響設定</summary><button type="button" data-toggle></button><label><input data-family type="checkbox"> ファミリー音響</label><label>BGM <input data-music type="range" min="0" max="100" step="5" aria-label="BGM音量"></label><label>警報 <input data-alarm type="range" min="0" max="100" step="5" aria-label="警報音量"></label><label>音響モード <select data-mode aria-label="宇宙音響モード"><option value="lucas">ルーカスモード</option><option value="realistic">リアルモード</option></select></label><label>効果音 <input data-effects type="range" min="0" max="100" step="5" aria-label="効果音量"></label>';
  el.style.cssText="padding:5px;min-width:130px;color:inherit";
  const btn=el.querySelector("[data-toggle]"),music=el.querySelector("[data-music]"),alarm=el.querySelector("[data-alarm]"),mode=el.querySelector("[data-mode]"),effects=el.querySelector("[data-effects]"),family=el.querySelector("[data-family]");
  const sync=()=>{btn.textContent=this.enabled?"BGM ON":"BGM OFF";btn.setAttribute("aria-pressed",String(this.enabled));music.value=Math.round(this.volume*100);alarm.value=Math.round(this.alarmVolume*100);mode.value=this.spaceMode;effects.value=Math.round(this.effectsVolume*100);family.checked=this.family;};
  btn.onclick=()=>{this.enabled=!this.enabled;this.save();sync();};
  music.oninput=()=>{this.volume=Number(music.value)/100;this.save();};
  alarm.oninput=()=>{this.alarmVolume=Number(alarm.value)/100;this.save();};
  mode.onchange=()=>{this.spaceMode=mode.value;this.save();};effects.oninput=()=>{this.effectsVolume=Number(effects.value)/100;this.save();};
  family.onchange=()=>{this.family=family.checked;this.save();};
  sync();toolbar.append(el);
 }
}
