import {EventEmitter} from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
import {voiceChat,voiceInfo} from "../crew-voice.mjs";

test("listen only, opt-in capture, stop and leave during pending permission",async t=>{
 let peer,requests=0,stops=0,grant,calls=0;
 class Peer extends EventEmitter{
  constructor(id){super();this.id=id;peer=this;}
  call(){calls++;return Object.assign(new EventEmitter(),{peer:remote,close(){},peerConnection:new EventTarget()});}
  destroy(){this.open=false;}
 }
 const remote="uev-"+"a".repeat(32);
 assert.equal(voiceInfo({id:"bad"}),null);
 assert.deepEqual(voiceInfo({id:remote,mic:1}),{id:remote,mic:false});
 const ui=Object.fromEntries(["join","mic","mute","stop","resume","state"].map(k=>[k,{}]));
 const track={stop(){stops++;}};
 const media={getAudioTracks:()=>[track],getTracks:()=>[track]};
 Object.defineProperty(navigator,"mediaDevices",{configurable:true,value:{getUserMedia:opts=>{
  requests++;assert.equal(opts.video,false);return new Promise(resolve=>grant=()=>resolve(media));
 }}});
 const chat=voiceChat(Peer,ui);
 t.after(()=>{chat.destroy();delete navigator.mediaDevices;});
 ui.join.onclick();peer.open=true;peer.emit("open",peer.id);
 assert.equal(requests,0);
 assert.equal(chat.info().mic,false);
 let rejected=false;
 peer.emit("call",{peer:remote,close(){rejected=true;}});
 assert.ok(rejected);
 const first=ui.mic.onclick();grant();await first;
 assert.equal(chat.info().mic,true);
 chat.sync([{voice:chat.info()},{voice:{id:remote,mic:false}}]);
 assert.equal(calls,1);
 ui.stop.onclick();
 assert.equal(stops,1);assert.equal(chat.info().mic,false);
 const second=ui.mic.onclick();ui.join.onclick();grant();await second;
 assert.equal(stops,2);assert.equal(chat.info(),null);
});
