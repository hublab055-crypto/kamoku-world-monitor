// Run against a local relay with Node 22+. The second client is a raw socket.
import assert from "node:assert/strict";
import {setTimeout as delay} from "node:timers/promises";
import {setupCrew,present} from "../multiplayer.mjs";
const nodes=new Map();
function element(){
 return {style:{},children:[],value:"",append(c){this.children.push(c)},remove(){this.removed=true},
  addEventListener(){},click(){this.onclick?.()},close(){},showModal(){}};
}
function get(id){
 if(!nodes.has(id))nodes.set(id,element());
 return nodes.get(id);
}
globalThis.document={getElementById:get,createElement:element};
globalThis.window=element();
globalThis.location=new URL("http://127.0.0.1:9876/");
get("world").parentElement=element();
setupCrew();
const wait=async check=>{
 for(let i=0;i<100;i++){if(check())return;await delay(30)}
 throw Error("Timeout: "+check+" "+get("crew-status").textContent);
};
const guests=[];
async function join(code){
 const ws=new WebSocket("ws://127.0.0.1:9876/crew?room="+code);
 guests.push(ws);
 ws.onmessage=e=>{
  const data=JSON.parse(e.data);
  if(Array.isArray(data))ws.list=data;
  else ws.reply=data;
 };
 await wait(()=>ws.reply);
 return ws;
}
const local={zone:"ship:upper",x:1,y:0,z:3,yaw:0,motion:"walk"};
let other;
const frame=setInterval(()=>present({avatarV10:{player:{model:"ren"}}},local,.016,t=>t,(id,a)=>{
 other=a.x;
 return {onScreen:true,u:.5,v:.5};
}),16);
try{
 get("crew-host").click();
 await wait(()=>get("crew-code").value);
 const code=get("crew-code").value;
 const peer=await join(code);
 await wait(()=>peer.list?.[0]?.pose?.x===1);
 local.x=7;
 await wait(()=>peer.list?.[0]?.pose?.x===7);
 const send=x=>peer.send(JSON.stringify({pose:{...local,x,model:"ren",outfit:"work"},signal:0}));
 send(2);
 await wait(()=>other===2);
 await delay(120);
 send(5);
 await wait(()=>other>4.9);
 const label=get("world").parentElement.children[0];
 assert.match(label.textContent,/集合/);
 local.zone="ground:1";
 await wait(()=>label.hidden);
 for(let i=0;i<6;i++)assert.equal((await join(code)).reply.id,i+3);
 assert.ok((await join(code)).reply.error);
 peer.close();
 await wait(()=>label.removed);
 assert.equal((await join(code)).reply.id,2);
 console.log("PASS sync, interpolation, signal, zone, capacity, departure, reuse");
}finally{
 clearInterval(frame);
 for(const ws of guests)ws.close();
 get("crew-leave").click();
}
