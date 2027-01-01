import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceMusic,AdaptiveAudio,isAccidentStage,audioProfile,alarmCue} from './adaptive-audio.mjs';
const fresh=()=>({hold:0,intensity:0,master:0});
test('all initial accident phases mute all music, later exploration not muted',()=>{
 for(const s of ['opening','reentry','crash'])assert.ok(isAccidentStage(s));
 for(const s of ['inspect','board','collect','battle','done'])assert.ok(!isAccidentStage(s));
 const silent=advanceMusic({hold:7,intensity:1,master:.8},.1,{threat:1,silent:true});assert.deepEqual(silent,{hold:0,intensity:0,master:0,calm:0,combat:0});
});
test('family mode reduces loudness and slows build-up without muting the music',()=>{
 let f=fresh(),n=fresh();for(let i=0;i<30;i++){f=advanceMusic(f,.1,{threat:1,family:true});n=advanceMusic(n,.1,{threat:1});}
 assert.ok(f.combat>0&&f.combat<n.combat&&f.intensity<n.intensity);
 assert.ok(audioProfile(true).effects<audioProfile(false).effects&&audioProfile(true).alarm<audioProfile(false).alarm);
 assert.equal(alarmCue(true).type,'sine');assert.ok(alarmCue(true).attack>alarmCue(false).attack);
});
test('family defaults and user preference persist separately from space mode',()=>{
 let saved;const storage={getItem:()=>saved,setItem:(_,s)=>saved=s};
 const a=new AdaptiveAudio({storage,doc:null,defaultMode:'lucas',defaultFamily:true});assert.equal(a.family,true);assert.equal(a.spaceMode,'lucas');
 a.family=false;a.save();const b=new AdaptiveAudio({storage,doc:null,defaultMode:'lucas',defaultFamily:true});assert.equal(b.family,false);assert.equal(b.spaceMode,'lucas');
});
test('family combat track selected, and accident immediately silences all tracks',()=>{
 const a=new AdaptiveAudio({storage:null,doc:null,defaultFamily:true});a.ctx={currentTime:0};const levels={};
 for(const k of ['calm','combat','familyCombat'])a.tracks[k]={gain:{gain:{setTargetAtTime:v=>levels[k]=v,cancelScheduledValues(){},setValueAtTime:v=>levels[k]=v}}};
 for(let i=0;i<20;i++)a.tick(.1,{threat:1});assert.ok(levels.familyCombat>0);assert.equal(levels.combat,0);
 a.tick(.1,{silent:true});assert.deepEqual(levels,{calm:0,combat:0,familyCombat:0});
});
