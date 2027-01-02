// A separate Peer keeps media failures independent of game transport.
// Each sender calls each listener once. Answering never sends a local track.
export function voiceInfo(value){
 if(typeof value?.id!=="string"||!/^uev-[0-9a-f]{32}$/.test(value.id))return null;
 return {id:value.id,mic:value.mic===true};
}

export function voiceChat(Peer,ui){
 const calls=new Map(),cooldown=new Map();
 let peer,stream,localId,roster=[],message="",pending=false,attempt=0;
 let joining=false,muted=false,disposed=false;
 const id=()=> "uev-"+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
 const audioPeers=()=>roster.map(m=>m.voice).filter(v=>v&&v.id!==localId);
 function update(){
  if(disposed)return;
  const all=[...calls.values()];
  ui.join.textContent=peer?"通話を退出":"聞くだけで参加";
  ui.mic.disabled=pending||joining||!Peer;
  ui.join.disabled=!Peer;
  ui.mic.textContent=pending?"許可待ち…":stream?"マイクを切る":"マイクON";
  ui.stop.hidden=!stream;
  ui.mute.hidden=!peer;
  ui.mute.textContent=muted?"受信音を戻す":"受信音を消す";
  ui.resume.hidden=!all.some(c=>c.blocked);
  const sending=all.filter(c=>c.out&&c.connected).length;
  const receiving=all.filter(c=>!c.out&&c.connected).length;
  ui.state.textContent=message||(joining?"通話を準備中…":!peer?"音声OFF · マイクは許可したときだけ使います":
   (stream?"マイクON · 送信 "+sending+"人":"マイクOFF")+" · 受信 "+receiving+"人"+(muted?"（消音中）":""));
 }
 function drop(key,delay=0){
  const entry=calls.get(key);
  if(!entry)return;
  calls.delete(key);
  clearTimeout(entry.deadline);
  if(delay)cooldown.set(key,Date.now()+delay);
  if(entry.audio){entry.audio.pause();entry.audio.srcObject=null;entry.audio.remove();}
  entry.call.close();
  update();
 }
 function silence(){
  ++attempt;
  pending=false;
  const old=stream;stream=null;
  for(const track of old?.getTracks()||[])track.stop();
  for(const [key,c] of calls)if(c.out)drop(key);
  update();
 }
 function leave(){
  silence();
  for(const key of calls.keys())drop(key);
  const old=peer;
  peer=null;localId=null;joining=false;muted=false;
  old?.destroy();cooldown.clear();
  message="";
  update();
 }
 async function play(entry){
  entry.audio.muted=muted;
  try{await entry.audio.play();entry.blocked=false;}
  catch{entry.blocked=true;}
  update();
 }
 function attach(call,out){
  const key=(out?"out:":"in:")+call.peer;
  drop(key);
  const entry={call,out};
  calls.set(key,entry);
  const current=()=>calls.get(key)===entry;
  const failed=()=>{
   if(!current())return;
   message="音声の接続を再試行しています";
   drop(key,4000);
  };
  entry.deadline=setTimeout(failed,15000);
  call.on("error",failed);
  call.on("close",()=>{if(current())drop(key,1500);});
  call.on("stream",remote=>{
   if(!current()||out||entry.audio)return;
   const audio=entry.audio=document.createElement("audio");
   audio.setAttribute("playsinline","");
   audio.srcObject=remote;
   document.body.append(audio);
   play(entry);
  });
  if(!out)call.answer();
  const pc=call.peerConnection;
  if(!pc){failed();return;}
  const changed=()=>{
   if(!current())return;
   if(pc.connectionState==="connected"||["connected","completed"].includes(pc.iceConnectionState)){
    entry.connected=true;message="";clearTimeout(entry.deadline);update();
   }else if(["failed","closed"].includes(pc.connectionState))failed();
  };
  pc.addEventListener("connectionstatechange",changed);
  pc.addEventListener("iceconnectionstatechange",changed);
  changed();
 }
 function reconcile(){
  if(!localId||!peer||disposed)return;
  const others=audioPeers();
  for(const [key,c] of calls){
   const participant=others.find(v=>v.id===c.call.peer);
   if(!participant||(c.out?!stream:!participant.mic))drop(key);
  }
  if(stream&&peer.open&&roster.some(m=>m.voice?.id===localId&&m.voice.mic))for(const v of others){
   const key="out:"+v.id;
   if(calls.has(key)||cooldown.get(key)>Date.now())continue;
   try{
    const call=peer.call(v.id,stream);
    if(call)attach(call,true);
   }catch{cooldown.set(key,Date.now()+4000);}
  }
 }
 function join(){
  if(peer)return true;
  if(!Peer)return false;
  joining=true;message="";
  try{
   const current=peer=new Peer(id(),{secure:true,debug:0});
   current.on("open",key=>{
    if(current!==peer)return;
    localId=key;joining=false;message="";reconcile();update();
   });
   current.on("call",call=>{
    if(current!==peer||!audioPeers().some(v=>v.id===call.peer&&v.mic)){call.close();return;}
    attach(call,false);
   });
   current.on("error",e=>{
    if(current!==peer)return;
    if(e.type==="peer-unavailable"||e.type==="webrtc")return;
    leave();message="音声接続が切れました。再参加してください";update();
   });
   current.on("disconnected",()=>{
    if(current!==peer)return;
    leave();message="通話を終了しました。音声に再参加してください";update();
   });
   update();
   return true;
  }catch{leave();message="通話を開始できません";update();return false;}
 }
 ui.join.onclick=()=>peer?leave():join();
 ui.mute.onclick=()=>{
  muted=!muted;
  for(const entry of calls.values())if(entry.audio)entry.audio.muted=muted;
  update();
 };
 ui.resume.onclick=()=>{for(const entry of calls.values())if(entry.blocked)play(entry);};
 ui.stop.onclick=()=>{message="";silence();};
 ui.mic.onclick=async()=>{
  message="";
  if(stream){silence();return;}
  if(pending||!join())return;
  if(!navigator.mediaDevices?.getUserMedia){message="マイク対応のHTTPSブラウザが必要です";update();return;}
  const generation=++attempt;
  pending=true;update();
  try{
   const media=await navigator.mediaDevices.getUserMedia({video:false,audio:{
    echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(generation!==attempt||disposed){media.getTracks().forEach(t=>t.stop());return;}
   stream=media;
   media.getAudioTracks()[0].onended=()=>{if(stream===media)silence();};
   reconcile();
  }catch(e){
   if(generation!==attempt)return;
   message=e.name==="NotAllowedError"?"マイクの許可がありません。聞くだけで参加できます":"マイクを使用できません";
  }finally{if(generation===attempt){pending=false;update();}}
 };
 if(!Peer)message="音声は現在利用できません";
 const timer=setInterval(reconcile,1500);
 update();
 return {
  info:()=>localId?{id:localId,mic:!!stream}:null,
  sync(list){roster=list;reconcile();},
  destroy(){leave();disposed=true;clearInterval(timer);}
 };
}
