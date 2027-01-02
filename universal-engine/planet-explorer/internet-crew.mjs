// Ephemeral Realtime Broadcast. Only the public browser key belongs here.
const endpoint="wss://htwcscrllohavtbejhjr.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_JAfSoZsiNAM2FSCVd3e_1Q_-g9AuMko";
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

// The host assigns stable slots. Never accept a remote slot number as a player ID.
export function onlineRoom({room,owner,name,read,show,status,fail,open=url=>new WebSocket(url),now=Date.now}){
 const hosting=!room;
 const me=token();
 if(hosting){room=token();owner=me;}
 if(!validId(room)||!validId(owner))throw Error("招待URLが正しくありません");
 const topic="realtime:ue-crew-v1-"+room;
 const slots=Array(8).fill(null);
 slots[0]=owner;
 const members=new Map();
 let ws,ready=false,done=false,serial=0,ref,started,lastHost,lastAck,lastPulse,lastRoster,lastPose,lastHello;
 let previous="",retries=0,retryTimer,signal=null,signalEnd=0;
 const link=new URL(location.pathname,location.href);
 link.hash="party="+room+"."+owner;
 function send(event,payload,channel=topic){
  if(ws?.readyState!==1||ws.bufferedAmount>32768)return;
  ws.send(JSON.stringify({topic:channel,event,payload,ref:String(++serial),join_ref:channel===topic?ref:null}));
 }
 function cast(kind,body={}){
  if(ready)send("broadcast",{type:"broadcast",event:"crew",payload:{kind,from:me,...body}});
 }
 function roster(){
  cast("roster",{slots});
  lastRoster=now();
 }
 function view(){
  const list=[];
  slots.forEach((key,i)=>{
   if(!key)return;
   const m=members.get(key);
   const active=m&&now()-m.time<6000;
   list.push({id:i+1,name:m?.name||"隊員"+(i+1),pose:active?m.pose:null,
    signal:active&&now()-m.time<4200?m.signal:null});
  });
  const slot=slots.indexOf(me)+1;
  if(slot)show(slot,link.href,list,hosting);
 }
 function receive(d){
  if(!validId(d?.from)||d.from===me)return;
  const from=d.from;
  if(hosting&&d.kind==="hello"){
   if(!slots.includes(from)){
    const slot=slots.indexOf(null);
    if(slot===-1)return cast("full",{to:from});
    slots[slot]=from;
    members.set(from,{name:clean(d.name),time:now()});
   }
   previous="";
   roster();
   view();
   return;
  }
  if(from===owner){
   if(d.kind==="end")return stop("ホストが部屋を閉じました");
   if(d.kind==="full"&&d.to===me)return stop("この部屋は満員です（最大8人）");
   if(d.kind==="roster"){
    const a=d.slots;
    if(!Array.isArray(a)||a.length!==8||a[0]!==owner||a.some(k=>k!==null&&!validId(k))||
       new Set(a.filter(Boolean)).size!==a.filter(Boolean).length)return;
    lastHost=now();
    if(!a.includes(me)){
     if(slots.includes(me)){slots.fill(null);slots[0]=owner;lastHello=0;started=now();}
     return;
    }
    if(a.some((k,i)=>slots[i]!==k))previous="";
    slots.splice(0,8,...a);
    for(const key of members.keys())if(!slots.includes(key))members.delete(key);
    retries=0;
    view();
    return;
   }
  }
  if(!slots.includes(from))return;
  if(hosting&&d.kind==="bye"){
   slots[slots.indexOf(from)]=null;
   members.delete(from);
   roster();
   view();
  }else if(d.kind==="state"){
   members.set(from,{name:clean(d.name),pose:safePose(d.pose),time:now(),
    signal:[0,1,2,3].includes(d.signal)?d.signal:null});
   view();
  }
 }
 function stop(message){
  if(done)return;
  done=true;
  clearInterval(timer);
  clearTimeout(retryTimer);
  if(ready)cast(hosting?"end":"bye");
  ws?.close();
  if(message)fail(message);
 }
 function dial(){
  started=lastAck=lastPulse=now();
  lastHello=lastRoster=lastPose=-Infinity;
  previous="";
  ready=false;
  const conn=ws=open(endpoint);
  conn.onopen=()=>{
   if(done||conn!==ws)return;
   ref=String(serial+1);
   send("phx_join",{config:{broadcast:{ack:false,self:false},presence:{enabled:false},private:false}});
  };
  conn.onmessage=e=>{
   if(done||conn!==ws||typeof e.data!=="string"||e.data.length>4096)return;
   let m;
   try{m=JSON.parse(e.data);}catch{return;}
   if(m?.topic==="phoenix"&&m.event==="phx_reply"){lastAck=now();return;}
   if(m?.topic!==topic)return;
   if(m.event==="phx_reply"&&m.ref===ref){
    if(m.payload?.status!=="ok")return stop("通信サービスに接続できませんでした");
    ready=true;
    started=lastHost=now();
    if(hosting){retries=0;view();}
    else status("ホストに参加をリクエストしています…");
   }else if(m.event==="phx_error"||m.event==="phx_close")conn.close();
   else if(ready&&m.event==="broadcast"&&m.payload?.event==="crew")receive(m.payload.payload);
  };
  conn.onclose=()=>{
   if(done||conn!==ws)return;
   ready=false;
   ws=null;
   if(++retries>3)return stop("接続できません。通信環境を確認して再度お試しください");
   status("再接続中…");
   retryTimer=setTimeout(dial,1000*retries);
  };
 }
 function tick(){
  if(done||!ws)return;
  const t=now();
  if(!ready){if(t-started>12000)ws.close();return;}
  if(t-lastAck>45000)return ws.close();
  if(t-lastPulse>=18000){send("heartbeat",{},"phoenix");lastPulse=t;}
  if(!hosting&&!slots.includes(me)){
   if(t-started>12000)return stop("ホストが見つかりません。新しい招待URLを受け取ってください");
   if(t-lastHello>=1300){cast("hello",{name:clean(name)});lastHello=t;}
   return;
  }
  if(hosting){
   let changed=false;
   for(const [key,m] of members)if(key!==me&&t-m.time>16000){
    slots[slots.indexOf(key)]=null;
    members.delete(key);
    changed=true;
   }
   if(changed||t-lastRoster>=3000){roster();view();}
  }else if(t-lastHost>16000)return stop("ホストとの接続が切れました");
  const count=slots.filter(Boolean).length;
  if(t-lastPose<Math.max(115,1000*count*count/78))return;
  const local=read();
  if(local.signal!=null){signal=local.signal;signalEnd=t+3900;}
  const data={name:clean(name),pose:local.pose,signal:t<signalEnd?signal:null};
  const current=JSON.stringify(data);
  if(current===previous&&t-lastPose<2200)return;
  previous=current;
  lastPose=t;
  members.set(me,{...data,time:t});
  if(count>1)cast("state",data);
  view();
 }
 const timer=setInterval(tick,60);
 try{dial();}catch(error){stop();throw error;}
 return {close:()=>stop()};
}
