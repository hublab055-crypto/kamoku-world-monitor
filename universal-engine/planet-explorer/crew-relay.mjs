// Prototype fallback: MQTT 3.1.1, clean sessions, QoS 0, no retained messages.
// The random topic and the invitation key are independent. Never publish the key.
const encode=new TextEncoder(),decode=new TextDecoder();
const word=n=>[n>>8,n&255];
function stringField(s){
 const bytes=encode.encode(s);
 return [...word(bytes.length),...bytes];
}
function packet(type,body){
 const header=[type];
 for(let n=body.length;;){
  const low=n%128;
  n=Math.floor(n/128);
  header.push(low+(n?128:0));
  if(!n)break;
 }
 return Uint8Array.from([...header,...body]);
}
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,"0")).join("");

export function relay({room,owner,hosting,accept,error,ready,retrying=()=>{}}){
 const id=hosting?"host":random();
 const topic="ue-demo/v1/"+owner;
 const field=stringField(topic);
 const key=crypto.subtle.importKey("raw",Uint8Array.from(room.match(/../g),s=>parseInt(s,16)),
   "AES-GCM",false,["encrypt","decrypt"]);
 let ws,retryTimer,attempt=0;
 const channels=new Map();
 let done=false,joined=false,seq=0,tx=Promise.resolve(),rx=Promise.resolve();
 const send=(type,body)=>{if(ws.readyState===1&&ws.bufferedAmount<65536)ws.send(packet(type,body));};
 function publish(to,data){
  const raw=encode.encode(JSON.stringify({from:id,to,data,seq:++seq,time:Date.now()}));
  tx=tx.then(async()=>{
   if(!joined)return;
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encode.encode(topic)},await key,raw);
   send(48,[...field,...iv,...new Uint8Array(bytes)]);
  }).catch(()=>ws.close());
 }
 function channel(remote){
  const handlers={};
  let received=0;
  const c={open:true,relay:true,on:(event,fn)=>handlers[event]=fn,
   send:data=>publish(remote,data),
   close(notify=true){
    if(!c.open)return;
    if(notify)publish(remote,null);
    channels.delete(remote);
    c.open=false;
    handlers.close?.();
   },
   deliver(m){
    if(!c.open||m.seq<=received)return;
    received=m.seq;
    if(m.data===null)c.close(false);
    else handlers.data?.(m.data);
   }
  };
  channels.set(remote,c);
  accept(c);
  if(c.open)handlers.open?.();
  return c;
 }
 async function decrypt(payload){
  const iv=payload.slice(0,12);
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:encode.encode(topic)},await key,payload.slice(12));
  const m=JSON.parse(decode.decode(bytes));
  if(done||m.to!==id||typeof m.from!=="string"||!Number.isSafeInteger(m.seq)||
     !Number.isFinite(m.time)||Math.abs(Date.now()-m.time)>300000||
     (hosting?!/^[a-f0-9]{24}$/.test(m.from):m.from!=="host"))return;
  if(!channels.has(m.from)&&hosting&&channels.size<10&&typeof m.data==="string")channel(m.from);
  channels.get(m.from)?.deliver(m);
 }
 // Preserve sequence numbers and logical channels through short outages.
 function connect(){
  ws=new WebSocket("wss://broker.emqx.io:8084/mqtt","mqtt");
  ws.binaryType="arraybuffer";
  const deadline=setTimeout(()=>ws.close(),15000);
  ws.onopen=()=>send(16,[...stringField("MQTT"),4,2,0,60,...stringField("ue"+random().slice(0,20))]);
  let rest=new Uint8Array();
  ws.onmessage=e=>{
   if(done||!(e.data instanceof ArrayBuffer))return;
   if(rest.length+e.data.byteLength>65536)return ws.close();
   const bytes=new Uint8Array(rest.length+e.data.byteLength);
   bytes.set(rest);bytes.set(new Uint8Array(e.data),rest.length);
   rest=bytes;
   while(rest.length>=2){
    let i=1,size=0,factor=1;
    for(;;){
     if(i>4)return ws.close();
     if(i>=rest.length)return;
     const b=rest[i++];
     size+=(b&127)*factor;
     if(b<128)break;
     factor*=128;
    }
    if(rest.length<i+size)return;
    const type=rest[0],body=rest.slice(i,i+size);
    rest=rest.slice(i+size);
    if(type===32){
     if(body[1]!==0)return ws.close();
     send(130,[0,1,...field,0]);
    }else if(type===144&&!joined){
     if(body[2]!==0)return ws.close();
     joined=true;
     clearTimeout(deadline);
     attempt=0;
     ready();
     if(!hosting&&!channels.has("host"))channel("host");
    }else if(type===48&&joined&&body.length<18000&&field.every((b,j)=>body[j]===b)){
     const payload=body.slice(field.length);
     rx=rx.then(()=>decrypt(payload)).catch(()=>{});
    }
   }
  };
  ws.onclose=()=>{
   clearTimeout(deadline);
   joined=false;
   if(done)return;
   if(++attempt>3){
    done=true;
    clearInterval(pulse);
    for(const c of [...channels.values()])c.close(false);
    error();
    return;
   }
   retrying();
   retryTimer=setTimeout(connect,750*2**(attempt-1));
  };
 }
 connect();
 const pulse=setInterval(()=>{if(joined)send(192,[]);},20000);
 return {close(){
  if(done)return;
  clearInterval(pulse);
  clearTimeout(retryTimer);
  // Finish queued encrypted departure notifications before closing.
  for(const c of [...channels.values()])c.close();
  done=true;
  tx.finally(()=>ws.close());
 }};
}
