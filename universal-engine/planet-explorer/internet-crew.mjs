import {safeNav,forViewer} from "./universe-net.mjs?v=13-ops1";
import {sector,controls,stepSector,validSector} from "./fleet-sector.mjs?v=12";
import {sharedFields,allocate} from "./shared-flight.mjs?v=13";
import {relay} from "./crew-relay.mjs?v=5";
import {voiceInfo} from "./crew-voice.mjs?v=6";
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
const validId=id=>typeof id==="string"&&/^[a-f0-9]{32}$/.test(id);
const clean=s=>typeof s==="string"?s.replace(/[^\p{L}\p{N}ー ・_-]/gu,"").slice(0,12):"";
const motions=new Set(["idle","walk","run","Seated","wave","mine"]);
export function safePose(p){
 if(!p||typeof p.zone!=="string"||! /^(ship|ground):[\w.:-]{1,88}$/.test(p.zone)||
    !motions.has(p.motion)||![p.x,p.y,p.z,p.yaw].every(n=>Number.isFinite(n)&&Math.abs(n)<100000)||
    (p.zone.startsWith("ground:")&&(Math.abs(p.x)>90||Math.abs(p.z)>360)))return null;
 return {zone:p.zone,x:p.x,y:p.y,z:p.z,yaw:p.yaw,motion:p.motion,
  model:typeof p.model==="string"?p.model.slice(0,48):"",outfit:typeof p.outfit==="string"?p.outfit.slice(0,32):""};
}

let loading;
export function loadPeer(){
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js";
  script.onload=()=>window.Peer?resolve(window.Peer):reject(Error("PeerJS"));
  script.onerror=()=>reject(Error("PeerJS"));
  document.head.append(script);
 }).catch(error=>{loading=null;throw error;});
 return loading;
}

function member(id,name,p,universe=false){
 return {...(universe?{nav:safeNav(p?.nav)}:sharedFields(id,p)),id,name:clean(name)||"隊員"+id,pose:safePose(p?.pose),voice:voiceInfo(p?.voice),
  signal:[0,1,2,3].includes(p?.signal)?p.signal:null};
}

// One encrypted data channel per guest. The host alone resolves membership and slots.
export function onlineRoom({room,owner,name,read,show,status,fail,Peer,fleet=false,universe=false,backup=relay,now=Date.now}){
 const hosting=!room;
 if(hosting){room=token();owner=token();}
 if(!validId(room)||!validId(owner))throw Error("招待URLが正しくありません");
 const link=new URL(location.pathname,location.href);
 const owners=new Map();
 const arena=hosting&&fleet?sector():null;
 let tick=now();
 link.search=universe?"?v=cosmos13&universe=1":fleet?"?v=fleet12&fleet=1":"?v=flight11";
 link.hash="party="+room+"."+owner;
 let peer=null;
 if(Peer)try{peer=new Peer("ue-"+(hosting?owner:token()),{secure:true,debug:0});}catch{/* WebRTC not available */}
 const session=token();
 let lastJoin=-Infinity;
 const guests=new Map(),connections=new Set();
 let fallback,usingRelay=false,relayReady=false;
 let upstream,done=false,started=false,last=now(),signal=null,until=0,slot=0;
 let previous="",lastSent=0,reconnectAt=0;
 function send(c,data){
  if(!c?.open||c.dataChannel?.bufferedAmount>32768)return;
  try{c.send(JSON.stringify(data));}catch{c.close();}
 }
 function stop(message){
  if(done)return;
  done=true;
  clearInterval(timer);
  fallback?.close();
  peer?.destroy();
  if(message)fail(message);
 }
 function requestSlot(){
  lastJoin=now();
  send(upstream,{join:room,universe,session,name:clean(name)});
 }
 function remove(c){
  connections.delete(c);
  const departed=guests.get(c)?.state.id;
  if(arena&&departed){
   arena.players=arena.players.filter(p=>p.id!==departed);
   for(const p of arena.players){
    if(p.offer?.to===departed)p.offer=null;
    if(p.lock===departed)p.lock=0;
   }
   if(arena.wins[2]===departed)arena.wins[2]=0;
  }
  guests.delete(c);
  if(done)return;
  if(c===upstream&&!usingRelay&&backup){
   slot=0;
   startBackup();
   return;
  }
  if(c===upstream)stop("ホストとの接続が終了しました。招待URLから再参加できます");
 }
 function wire(c){
  if(!c||connections.size>=12){c?.close();return;}
  connections.add(c);
  const opened=now();
  let received=-Infinity;
  c.on("close",()=>remove(c));
  c.on("error",()=>{remove(c);c.close();});
  c.on("open",()=>{
   if(!hosting&&upstream===c)requestSlot();
  });
  c.on("data",raw=>{
   if(done||(!hosting&&upstream!==c)||!connections.has(c)||typeof raw!=="string"||raw.length>(hosting?(universe?6500:1400):14000))return;
   let d;
   try{d=JSON.parse(raw);}catch{return;}
   if(!d||typeof d!=="object")return;
   if(hosting){
    const g=guests.get(c);
    if(!g){
     if(d.join!==room||!!d.universe!==universe){c.close();return;}
     let prior;
     if(validId(d.session)){
      for(const [old,existing] of guests){
       if(existing.session===d.session){
        prior=existing.state.id;
        remove(old);
        old.close();
        break;
       }
      }
     }
     const ids=new Set([...guests.values()].map(x=>x.state.id));
     const id=prior??[2,3,4,5,6,7,8].find(i=>!ids.has(i));
     if(!id){send(c,{full:true});setTimeout(()=>c.close(),500);return;}
     guests.set(c,{session:d.session,state:member(id,d.name),time:now()});
     previous="";
     send(c,{slot:id});
    }else if(d.join===room){
     g.time=now();
     send(c,{slot:g.state.id});
     previous="";
    }else if(now()-received>=50){
     received=now();
     g.time=now();
     g.state=member(g.state.id,g.state.name,d,universe);
     if(arena)g.input=controls(d.input);
    }
   }else{
    if(d.ended)return stop("ホストが部屋を閉じました");
    if(d.full)return stop("この部屋は満員です（最大8人）");
    if(Number.isInteger(d.slot)&&d.slot>=2&&d.slot<=8){slot=d.slot;previous="";last=now();return;}
    if(!slot||!Array.isArray(d.list)||d.list.length>8||d.list[0]?.id!==1)return;
    const ids=d.list.map(m=>m?.id);
    if(!ids.includes(slot)||new Set(ids).size!==ids.length||
       !ids.every(i=>Number.isInteger(i)&&i>=1&&i<=8))return;
    last=now();
    if(fleet&&!validSector(d.fleet,ids))return;
    show(slot,link.href,d.list.map(m=>member(m.id,m.name,m,universe)),false,fleet?d.fleet:null);
   }
  });
  if(hosting)setTimeout(()=>{if(!done&&connections.has(c)&&!guests.has(c)&&now()-opened>=9000)c.close();},10000).unref?.();
 }
 function startBackup(){
  if(done||fallback||!backup)return;
  if(!hosting){
   usingRelay=true;
   const old=upstream;upstream=null;old?.close();
   status("暗号化中継でホストに接続中…");
   last=now();
  }
  try{
   fallback=backup({room,owner,hosting,accept:c=>{
    if(!hosting)upstream=c;
    wire(c);
   },retrying:()=>{
    relayReady=false;
    status("中継に再接続中…");
   },ready:()=>{
    previous="";
    if(!hosting&&upstream){
     slot=0;
     last=now();
     requestSlot();
    }
    relayReady=true;
    if(!started){
     started=true;
     last=now();
     if(hosting)show(1,link.href,[member(1,name)],true);
    }
   },error:()=>{
    relayReady=false;
    if(!hosting||!peer||peer.destroyed)stop("中継に接続できませんでした。回線を確認してください");
    else status("直接接続のみ利用できます");
   }});
  }catch{if(!hosting||!peer)stop("中継を利用できません");}
 }
 peer?.on("connection",c=>{if(hosting&&!done)wire(c);else c.close();});
 peer?.on("open",()=>{
  if(done||usingRelay)return;
  reconnectAt=0;
  if(started){previous="";return;}
  started=true;
  last=now();
  if(hosting){startBackup();show(1,link.href,[member(1,name)],true);}
  else{
   status("ホストと接続中…");
   upstream=peer.connect("ue-"+owner,{reliable:true,serialization:"json"});
   wire(upstream);
  }
 });
 peer?.on("disconnected",()=>{if(!done)reconnectAt=now()+1500;});
 peer?.on("error",e=>{
  if(done)return;
  if(usingRelay||(hosting&&relayReady))return;
  if(!slot&&backup){startBackup();return;}
  if(e.type==="peer-unavailable")return stop("ホストが見つかりません。新しい招待URLを受け取ってください");
  if(hosting&&started&&["webrtc","peer-error","connection-closed"].includes(e.type))return;
  if(e.type==="network"&&started){reconnectAt=now()+2000;return;}
  stop("オンライン接続に失敗しました。別の回線でお試しください");
 });
 const timer=setInterval(()=>{
  const t=now();
  if(!peer||(!slot&&!hosting&&t-last>5500)||(!started&&t-last>8000))startBackup();
  if(reconnectAt&&peer&&t>=reconnectAt){
   reconnectAt=t+5000;
   if(peer.disconnected&&!peer.destroyed)try{peer.reconnect();}catch{}
  }
  if((!started||!hosting)&&t-last>25000)return stop("接続がタイムアウトしました。別の回線でお試しください");
  if(!hosting&&upstream?.open&&(!slot||t-last>7000)&&t-lastJoin>=1800)requestSlot();
  if(!started||(!hosting&&!slot))return;
  const local=read();
  if(local.signal!=null){signal=local.signal;until=t+4000;}
  const data={...(universe?{nav:safeNav(local.nav)}:sharedFields(hosting?1:slot,local)),pose:local.pose,voice:local.voice,signal:t<until?signal:null};
  if(fleet)data.input=controls(local.input);
  if(hosting){
   const list=[member(1,name,data,universe)];
   for(const [c,g] of guests){
    if(t-g.time>22000){remove(c);c.close();}
    else list.push(t-g.time>6000?member(g.state.id,g.state.name):{...g.state});
   }
   list.sort((a,b)=>a.id-b.id);
   const packet={list};
   if(arena){
    const inputs=new Map([[1,data.input]]);
    for(const g of guests.values())if(t-g.time<1100)inputs.set(g.state.id,g.input);
    packet.fleet=stepSector(arena,list.map(m=>({id:m.id,input:inputs.get(m.id)})),(t-tick)/1000);
    tick=t;
   }else allocate(list,owners);
   if(t-lastSent<300&&[...guests.keys()].some(c=>c.relay))return;
   const key=JSON.stringify(packet);
   if(previous===key&&t-lastSent<2000)return;
   previous=key;
   for(const [c,g] of guests)send(c,universe?{list:forViewer(list,g.state.id)}:packet);
   show(1,link.href,universe?forViewer(list,1):list,true,packet.fleet);
  }else{
   if(usingRelay&&t-lastSent<300)return;
   const key=JSON.stringify(data);
   if(key===previous&&t-lastSent<(fleet?460:2000))return;
   previous=key;
   send(upstream,data);
  }
  lastSent=t;
 },120);
 return {close:()=>{
  if(hosting&&!done)for(const c of guests.keys())send(c,{ended:true});
  stop();
 }};
}
