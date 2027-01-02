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
  const r=onlineRoom({Peer,backup:null,room,owner,name:"隊員",read:()=>({pose:{x:3,y:0,z:1,yaw:.5,zone:"ship:lower",motion:"walk"},signal:2,
    world:{angle:0,crew:[["navigator",1,2,3,"upper",false,true,false]],ship:{originId:"terra",status:"cruise",destinationId:"selene",routeAlong:.5}},
    ride:state.id===2?{x:3,z:1,yaw:.5,bay:-1}:undefined,seat:state.id===3?2:undefined}),
   show:(id,url,list)=>Object.assign(state,{id,url,list}),status:()=>{},fail:e=>state.error=e});
  rooms.push(r);
  state.close=r.close;
  return state;
 }
 const host=start(),alone=start();
 await sleep(40);
 assert.match(host.url,/planet-explorer\/\?v=flight11#party=[a-f0-9]{32}\.[a-f0-9]{32}$/);
 const guests=Array.from({length:8},()=>start(host.url));
 await sleep(1250);
 assert.equal(host.list.length,8);
 assert.deepEqual(guests.slice(0,7).map(g=>g.id),[2,3,4,5,6,7,8]);
 assert.match(guests[7].error,/満員/);
 assert.equal(guests[0].list[1].signal,2);
 assert.equal(guests[0].list[0].pose.x,3);
 assert.equal(host.list[2].pose.x,3);
 assert.equal(alone.list.length,1);
 const wire=guests[4].list;
 assert.equal(wire[0].world.ship.routeAlong,.5);
 assert.equal(wire[0].world.crew[0][0],"navigator");
 assert.equal(wire[1].world,undefined);
 assert.equal(wire[1].ride.bay,-1);
 assert.equal(wire[2].seat,2);
 guests[0].close();
 await sleep(30);
 const next=start(host.url);
 await sleep(200);
 assert.equal(next.id,2);
 host.close();
 await sleep(40);
 assert.match(next.error,/終了/);
});

test("guests face the host without overlapping crew or other players",async()=>{
 const {meetingSpot}=await import("../multiplayer.mjs");
 const {ShipInterior}=await import("../ship-interior.mjs");
 const interior=new ShipInterior();
 const host={zone:"ship:upper",x:-1.32,z:-9.85,yaw:-Math.PI/4};
 const roster=[{id:1,pose:host}];
 for(let slot=2;slot<=8;slot++){
  const p=meetingSpot(interior,host,slot,roster);
  assert.ok(p&&interior.canOccupy(p.x,p.z,{deck:p.deck}));
  assert.ok(roster.every(({pose:q})=>Math.hypot(p.x-q.x,p.z-q.z)>=.8));
  assert.ok(Math.abs(Math.sin(p.yaw)*(host.z-p.z)+Math.cos(p.yaw)*(host.x-p.x))<1e-6);
  roster.push({id:slot,pose:{...p,zone:host.zone}});
 }
 assert.equal(meetingSpot(interior,{...host,zone:"ship:roof"},2,roster),null);
});

test("lost join and both relay disconnects recover the same guest slot",async t=>{
 const oldSocket=globalThis.WebSocket;
 globalThis.location=new URL("https://example.invalid/game");
 const sockets=[],rooms=[];
 let loseFirst=true;
 class Socket{
  readyState=1;
  bufferedAmount=0;
  constructor(){sockets.push(this);queueMicrotask(()=>this.onopen());}
  close(){if(this.readyState===1){this.readyState=3;queueMicrotask(()=>this.onclose());}}
  deliver(bytes){queueMicrotask(()=>{if(this.readyState===1)this.onmessage({data:bytes.buffer});});}
  send(bytes){
   if(bytes[0]===16)this.deliver(Uint8Array.of(32,2,0,0));
   if(bytes[0]===130)this.deliver(Uint8Array.of(144,3,0,1,0));
   if(bytes[0]===48){
    if(loseFirst){loseFirst=false;return;}
    for(const s of sockets)s.deliver(bytes);
   }
  }
 }
 globalThis.WebSocket=Socket;
 t.after(()=>{for(const r of rooms)r.close();globalThis.WebSocket=oldSocket;delete globalThis.location;});
 const wait=async check=>{
  for(let n=0;n<150;n++){if(check())return;await sleep(40);}
  assert.fail("no recovered guest snapshot");
 };
 let round=1,invite,received,echoed;
 const make=(guest,options={})=>onlineRoom({Peer:null,...options,status(){},fail:msg=>assert.fail(msg),
  read:()=>({pose:{x:round,y:0,z:1,yaw:0,zone:"ship:upper",motion:"idle"},signal:round}),
  show:(id,url,list)=>{
   assert.ok(list.length<=2);
   if(guest){assert.equal(id,2);received=list[0].pose?.x;}
   else{invite=url;echoed=list[1]?.pose?.x;}
  }});
 rooms.push(make(false));
 await wait(()=>invite);
 const [room,owner]=new URL(invite).hash.slice(7).split(".");
 rooms.push(make(true,{room,owner}));
 await wait(()=>received===1&&echoed===1);
 for(const i of [1,0]){
  sockets[i].close();
  round++;
  await wait(()=>received===round&&echoed===round);
 }
});
