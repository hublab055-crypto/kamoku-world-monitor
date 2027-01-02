import {EventEmitter} from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
import {setTimeout as sleep} from "node:timers/promises";
import {onlineRoom,safePose} from "../internet-crew.mjs";

test("reject invalid internet avatar data",()=>{
 for(const x of [null,[],{},Infinity,{zone:"ship:upper",motion:"walk",x:NaN,y:0,z:1,yaw:0}])
  assert.equal(safePose(x),null);
});
test("invite, slots, movement, signals, capacity, room isolation and host exit",async t=>{
 globalThis.location=new URL("https://game.invalid/planet-explorer/?start=new");
 const rooms=[];
 t.after(()=>{for(const r of rooms)r.close();delete globalThis.location;});
 const registered=new Map();
 class Channel extends EventEmitter{
  open=true;
  send(raw){queueMicrotask(()=>this.other.emit("data",raw));}
  close(){
   if(!this.open)return;
   this.open=false;
   this.emit("close");
   this.other.close();
  }
 }
 class Peer extends EventEmitter{
  channels=[];
  constructor(key){
   super();this.key=key;registered.set(key,this);
   queueMicrotask(()=>this.emit("open",key));
  }
  connect(key){
   const host=registered.get(key);
   const a=new Channel(),b=new Channel();
   this.channels.push(a);host.channels.push(b);
   a.other=b;b.other=a;
   queueMicrotask(()=>{
    host.emit("connection",b);
    b.emit("open");a.emit("open");
   });
   return a;
  }
  destroy(){
   registered.delete(this.key);
   this.channels.forEach(c=>c.close());
  }
 }
 function start(link){
  const [room,owner]=link?new URL(link).hash.slice(7).split("."):[];
  const state={};
  const r=onlineRoom({Peer,backup:null,room,owner,name:"隊員",read:()=>({pose:{x:3,y:0,z:1,yaw:.5,zone:"ship:upper",motion:"walk"},signal:2}),
   show:(id,url,list)=>Object.assign(state,{id,url,list}),status:()=>{},fail:e=>state.error=e});
  rooms.push(r);
  state.close=r.close;
  return state;
 }
 const host=start(),alone=start();
 await sleep(40);
 assert.match(host.url,/planet-explorer\/\?v=crew4#party=[a-f0-9]{32}\.[a-f0-9]{32}$/);
 const guests=Array.from({length:8},()=>start(host.url));
 await sleep(1250);
 assert.equal(host.list.length,8);
 assert.deepEqual(guests.slice(0,7).map(g=>g.id),[2,3,4,5,6,7,8]);
 assert.match(guests[7].error,/満員/);
 assert.equal(guests[0].list[1].signal,2);
 assert.equal(guests[0].list[0].pose.x,3);
 assert.equal(host.list[2].pose.x,3);
 assert.equal(alone.list.length,1);
 guests[0].close();
 await sleep(30);
 const next=start(host.url);
 await sleep(200);
 assert.equal(next.id,2);
 host.close();
 await sleep(40);
 assert.match(next.error,/終了/);
});
