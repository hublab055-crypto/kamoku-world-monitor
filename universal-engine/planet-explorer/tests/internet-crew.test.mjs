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
 const clients=new Set(),rooms=[];
 t.after(()=>{for(const r of rooms)r.close();delete globalThis.location;});
 function open(){
  const client={readyState:1,bufferedAmount:0,close(){clients.delete(client);},
   send(raw){
    const m=JSON.parse(raw);
    if(m.event==="phx_join"){
     client.topic=m.topic;
     queueMicrotask(()=>client.onmessage({data:JSON.stringify({...m,event:"phx_reply",payload:{status:"ok"}})}));
    }
    if(m.event==="broadcast")for(const other of clients){
     if(other!==client&&other.topic===m.topic)queueMicrotask(()=>other.onmessage({data:raw}));
    }
   }};
  clients.add(client);
  queueMicrotask(()=>client.onopen());
  return client;
 }
 function start(link){
  const [room,owner]=link?new URL(link).hash.slice(7).split("."):[];
  const state={};
  const r=onlineRoom({open,room,owner,name:"隊員",read:()=>({pose:{x:3,y:0,z:1,yaw:.5,zone:"ship:upper",motion:"walk"},signal:2}),
   show:(id,url,list)=>Object.assign(state,{id,url,list}),status:()=>{},fail:e=>state.error=e});
  rooms.push(r);
  state.close=r.close;
  return state;
 }
 const host=start(),alone=start();
 await sleep(40);
 assert.match(host.url,/planet-explorer\/#party=[a-f0-9]{32}\.[a-f0-9]{32}$/);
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
 assert.match(next.error,/閉じました/);
});
