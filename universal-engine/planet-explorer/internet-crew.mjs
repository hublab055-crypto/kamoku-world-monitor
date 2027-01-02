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

function member(id,name,p){
 return {id,name:clean(name)||"隊員"+id,pose:safePose(p?.pose),
  signal:[0,1,2,3].includes(p?.signal)?p.signal:null};
}

// One encrypted data channel per guest. The host alone resolves membership and slots.
export function onlineRoom({room,owner,name,read,show,status,fail,Peer,now=Date.now}){
 const hosting=!room;
 if(hosting){room=token();owner=token();}
 if(!validId(room)||!validId(owner))throw Error("招待URLが正しくありません");
 const link=new URL(location.pathname,location.href);
 link.hash="party="+room+"."+owner;
 const peer=new Peer("ue-"+(hosting?owner:token()),{secure:true,debug:0});
 const guests=new Map(),connections=new Set();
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
  peer.destroy();
  if(message)fail(message);
 }
 function remove(c){
  connections.delete(c);
  guests.delete(c);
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
   if(!hosting)send(c,{join:room,name:clean(name)});
  });
  c.on("data",raw=>{
   if(done||!connections.has(c)||typeof raw!=="string"||raw.length>(hosting?1400:14000))return;
   let d;
   try{d=JSON.parse(raw);}catch{return;}
   if(!d||typeof d!=="object")return;
   if(hosting){
    const g=guests.get(c);
    if(!g){
     if(d.join!==room){c.close();return;}
     const ids=new Set([...guests.values()].map(x=>x.state.id));
     const id=[2,3,4,5,6,7,8].find(i=>!ids.has(i));
     if(!id){send(c,{full:true});setTimeout(()=>c.close(),500);return;}
     guests.set(c,{state:member(id,d.name),time:now()});
     previous="";
     send(c,{slot:id});
    }else if(now()-received>=50){
     received=now();
     g.time=now();
     g.state=member(g.state.id,g.state.name,d);
    }
   }else{
    if(d.full)return stop("この部屋は満員です（最大8人）");
    if(Number.isInteger(d.slot)&&d.slot>=2&&d.slot<=8){slot=d.slot;last=now();return;}
    if(!slot||!Array.isArray(d.list)||d.list.length>8||d.list[0]?.id!==1)return;
    const ids=d.list.map(m=>m?.id);
    if(!ids.includes(slot)||new Set(ids).size!==ids.length||
       !ids.every(i=>Number.isInteger(i)&&i>=1&&i<=8))return;
    last=now();
    show(slot,link.href,d.list.map(m=>member(m.id,m.name,m)),false);
   }
  });
  if(hosting)setTimeout(()=>{if(!done&&connections.has(c)&&!guests.has(c)&&now()-opened>=9000)c.close();},10000).unref?.();
 }
 peer.on("connection",c=>{if(hosting&&!done)wire(c);else c.close();});
 peer.on("open",()=>{
  if(done)return;
  reconnectAt=0;
  if(started){previous="";return;}
  started=true;
  last=now();
  if(hosting)show(1,link.href,[member(1,name)],true);
  else{
   status("ホストと接続中…");
   upstream=peer.connect("ue-"+owner,{reliable:true,serialization:"json"});
   wire(upstream);
  }
 });
 peer.on("disconnected",()=>{if(!done)reconnectAt=now()+1500;});
 peer.on("error",e=>{
  if(done)return;
  if(e.type==="peer-unavailable")return stop("ホストが見つかりません。新しい招待URLを受け取ってください");
  if(hosting&&started&&["webrtc","peer-error","connection-closed"].includes(e.type))return;
  if(e.type==="network"&&started){reconnectAt=now()+2000;return;}
  stop("オンライン接続に失敗しました。別の回線でお試しください");
 });
 const timer=setInterval(()=>{
  const t=now();
  if(reconnectAt&&t>=reconnectAt){
   reconnectAt=t+5000;
   if(peer.disconnected&&!peer.destroyed)try{peer.reconnect();}catch{}
  }
  if((!started||!hosting)&&t-last>25000)return stop("接続がタイムアウトしました。別の回線でお試しください");
  if(!started||(!hosting&&!slot))return;
  const local=read();
  if(local.signal!=null){signal=local.signal;until=t+4000;}
  const data={pose:local.pose,signal:t<until?signal:null};
  if(hosting){
   const list=[member(1,name,data)];
   for(const [c,g] of guests){
    if(t-g.time>22000){remove(c);c.close();}
    else list.push(t-g.time>6000?member(g.state.id,g.state.name):g.state);
   }
   list.sort((a,b)=>a.id-b.id);
   const key=JSON.stringify(list);
   if(previous===key&&t-lastSent<2000)return;
   previous=key;
   show(1,link.href,list,true);
   for(const c of guests.keys())send(c,{list});
  }else{
   const key=JSON.stringify(data);
   if(key===previous&&t-lastSent<2000)return;
   previous=key;
   send(upstream,data);
  }
  lastSent=t;
 },120);
 return {close:()=>stop()};
}
