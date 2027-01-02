import {test} from "node:test";
import assert from "node:assert/strict";
import {sector,stepSector,controls,dist,validSector,sites} from "../fleet-sector.mjs";
function room(n=2){
 const s=sector(),r=Array.from({length:n},(_,i)=>({id:i+1,input:{seq:0}}));
 function tick(count=1){let out;while(count--)out=stepSector(s,r,.2);return out;}
 function act(i,op,a,b,c,target=2){
  const row=r[i-1];row.input={op,seq:row.input.seq+1,a,b,c,target};tick();
 }
 tick();return {s,r,tick,act,p:s.players[0],q:s.players[1]};
}
test("separate ship rendezvous, landing, M01 and manual lock cancellation",()=>{
 const {r,tick,act,p,q}=room();
 assert.ok(dist(p,q)>30);act(1,"aim",2);tick(24);assert.equal(Math.round(dist(p,q)),6);
 act(1,"form",1);act(1,"aim",2);tick(8);assert.ok(dist(p,q)<3);
 const ship={...p.ship};r[0].input.x=-1;tick(5);assert.equal(p.lock,0);assert.deepEqual(p.ship,ship);
 act(1,"form",2);assert.equal(p.form,2);act(1,"form",0);assert.equal(dist(p,ship),0);
});
test("PvP needs matching modes, shield, respawn, three points, repair and healing",()=>{
 const {r,s,tick,act,p,q}=room();
 act(1,"form",1);act(2,"form",1);act(1,"aim",2);tick(50);
 act(1,"mode",2);act(1,"tool",2);r[0].input.fire=true;tick(8);assert.equal(q.shield,50);
 act(2,"mode",2);tick(5);assert.ok(q.hp<100);tick(240);assert.equal(s.wins[2],1);assert.equal(p.score,3);
 act(1,"restart",2);assert.equal(s.wins[2],0);
 for(const id of [1,2])act(id,"mode",1);
 act(1,"aim",2);tick(50);act(1,"tool",0);r[0].input.fire=true;tick(17);assert.ok(q.hp<100);
 act(1,"tool",3);r[0].input.fire=true;tick(7);assert.equal(q.hp,100);
 act(2,"form",2);act(1,"form",2);act(1,"tool",1);r[0].input.fire=true;tick(24);assert.ok(q.armor<160);
 const damaged=q.armor;act(1,"tool",4);r[0].input.fire=true;tick(8);assert.equal(q.armor,Math.min(damaged+65,160));assert.equal(p.bag[4],0);
});
test("conquest capture, base construction, food prep and sport",()=>{
 const {s,tick,act,p}=room();act(1,"cut");act(1,"cook");assert.equal(p.bag[3],1);
 act(1,"build");assert.equal(s.posts.length,1);act(1,"aim",11);tick(42);
 assert.ok(dist(p,sites[1])<1);act(1,"gather");act(1,"craft");assert.equal(p.bag[4],2);
 act(1,"mode",3);act(2,"mode",3);tick(325);assert.equal(s.wins[3],1);
 act(1,"mode",4);act(2,"mode",4);act(1,"aim",9);tick(50);
 for(let i=0;i<3;i++){act(1,"kick");tick(11);}
 assert.equal(s.wins[4],1);
});
test("sales are accepted exactly once and gifts transfer a support unit",()=>{
 const {tick,act,p,q}=room();
 act(1,"offer",0,30);act(2,"accept",1,0,999);assert.equal(q.cash,100);
 const key=p.offer.key;act(2,"accept",1,0,key);tick(10);act(2,"accept",1,0,key);
 assert.deepEqual([p.cash,q.cash,p.bag[0],q.bag[0]],[130,70,3,5]);
 act(1,"offer",5,0);act(2,"accept",1,0,p.offer.key);assert.equal(q.bag[5],2);assert.equal(p.bag[5],0);
});
test("compact eight-person state ignores fabricated health, inventory and malformed inputs",()=>{
 const {r,tick,p}=room(8);
 r[0].input={op:"admin",seq:3,bag:[999],hp:999,model:"a".repeat(9000),x:Infinity,z:-200,fire:"1"};
 assert.equal(controls(r[0].input).fire,false);
 const wire=tick();assert.equal(p.hp,100);assert.equal(p.bag[0],4);
 assert.ok(validSector(wire,r.map(x=>x.id)));assert.ok(JSON.stringify(wire).length<6000);
 assert.ok(!validSector({...wire,players:[null]},[1]));
});

test("internet room hands off authenticated slots and host resolves guest controls",async t=>{
 const {onlineRoom}=await import("../internet-crew.mjs");
 const {EventEmitter}=await import("node:events");
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 globalThis.location=new URL("https://example.invalid/planet-explorer/");
 const clients=[];
 t.after(()=>{for(const c of clients)c.close();delete globalThis.location;});
 let server;
 function backup(opts){
  if(opts.hosting)server=opts;
  queueMicrotask(()=>{
   if(!opts.hosting){
    const a=new EventEmitter(),b=new EventEmitter();
    for(const [x,y] of [[a,b],[b,a]]){
     x.open=x.relay=true;x.close=()=>{x.open=false;};
     x.send=raw=>queueMicrotask(()=>y.emit("data",raw));
    }
    server.accept(a);opts.accept(b);
   }
   opts.ready();
  });
  return {close(){}};
 }
 function start(url){
  const [room,owner]=url?new URL(url).hash.slice(7).split("."):[];
  const client={input:{}};
  clients.push(onlineRoom({room,owner,backup,fleet:true,name:"crew",status(){},fail(){},read:()=>({input:client.input}),
   show(id,link,list,hosting,s){Object.assign(client,{id,link,s});}}));
  return client;
 }
 const wait=async fn=>{for(let n=0;n<100;n++){if(fn())return;await sleep(50);}assert.fail("missing room update");};
 const h=start();await wait(()=>h.link);assert.ok(h.link.includes("fleet=1#party="));
 const g=start(h.link);
 await wait(()=>g.s?.players.length===2);assert.equal(g.id,2);
 g.input={seq:1,op:"aim",a:1,hp:9999};await wait(()=>h.s.players[1]?.lock===1);
 await wait(()=>dist(...g.s.players)<25);
 assert.equal(g.s.players[1].hp,100);
});

test("M01 field renderer batches idle and eight walking phases within WebGL index limits",async()=>{
 const {ExplorerRenderer}=await import("../render.mjs");
 const gl=new Proxy({},{get:(_,key)=>key==="bufferData"?(_,buffer)=>{
  assert.ok(buffer.every(Number.isFinite));
 }:()=>0});
 const r={gl,ownerPrimitiveMeshes:{cube:1,sphere:1,cylinder:1,cone:1},drawMesh(m){
  assert.ok(m.count>10000&&m.count<65536);
 }};
 for(let i=0;i<=9;i++){
  r.windClock=i/10;
  ExplorerRenderer.prototype.drawFleetMech.call(r,new Float32Array(16),{x:0,z:0,yaw:0,walk:i>0});
 }
 assert.equal(r.fleetMechs.size,9);
});
