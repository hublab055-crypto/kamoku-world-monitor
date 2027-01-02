import {onlineRoom,loadPeer} from "./internet-crew.mjs?v=13-ops1";
import {playerLook,animals,animalStyle} from "./player-animal.mjs?v=9";
// Remote players are drawn separately from the local squad.
import {voiceChat} from "./crew-voice.mjs?v=6";
import {fleetUI} from "./fleet-ui.mjs?v=12";
let voice,arena,getView,space;
export function drawSector(dt){return arena?.draw(dt);}
const messages=["集合！","ついてきて","了解！","助けて！"];
const peers=new Map();
let socket, self, timer, pose, updated, pending;
const $=id=>document.getElementById(id);

// Encode the complete invite locally, including the room secret in the fragment.
export function setOnlineInvite(link){
 const panel=$("crew-invite"),root=$("crew-qr"),error=$("crew-qr-error");
 $("crew-link").value=link;
 panel.hidden=true;
 error.hidden=true;
 root.replaceChildren?.();
 root.removeAttribute?.("title");
 if(!link)return;
 try{
  const QR=window.QRCode;
  new QR(root,{text:link,width:512,height:512,correctLevel:QR.CorrectLevel.M});
  root.removeAttribute("title");
  panel.open=true;
  panel.hidden=false;
 }catch{
  root.replaceChildren?.();
  root.removeAttribute?.("title");
  error.hidden=false;
 }
}

function forget(id){
 peers.get(id)?.label.remove();
 peers.delete(id);
}
function leave(message){
 space?.stop();
 arena?.destroy();arena=null;
 $("crew-sector").hidden=true;
 sharing?.disconnect();
 clearInterval(timer);
 voice?.destroy();
 voice=null;
 $("crew-voice").hidden=true;
 socket?.close();
 setOnlineInvite("");
 if(location.hash.startsWith("#party=")&&typeof history!=="undefined")history.replaceState(history.state,"",location.pathname+location.search);
 socket=null;
 self=pose=pending=null;
 for(const id of peers.keys())forget(id);
 $("crew-status").textContent=message;
 $("crew-list").textContent="";
 $("crew-live").hidden=true;
 $("crew-start").hidden=false;
 $("crew-button").textContent="マルチプレイ";
}
function snapshot(list){
 voice?.sync(list);
 const names=[];
 for(const id of peers.keys())if(!list.some(m=>m.id===id))forget(id);
 for(const m of list){
  const title=m.id+" · "+m.name+(m.voice?.mic?" 🎙":m.voice?" 🎧":"")+(messages[m.signal]?"　"+messages[m.signal]:"");
  const animal=animals[animalStyle(m.pose?.model)];
  names.push(title+(animal?" · "+animal[1]:"")+(m.id===self?"（自分）":arena?"　艦隊":m.pose?.zone?.startsWith("ship:")?"　船内":m.pose?"　地表":"　移動中"));
  if(m.id===self)continue;
  if(!peers.has(m.id)){
   const label=document.createElement("span");
   label.className="crew-tag";
   label.hidden=true;
   $("world").parentElement.append(label);
   peers.set(m.id,{label});
  }
  const peer=peers.get(m.id);
  if(peer.label.textContent!==title)peer.label.textContent=title;
  peer.target=m.pose;
  if(!m.pose)peer.label.hidden=true;
 }
 const roster=names.join("\n");
 if($("crew-list").textContent!==roster)$("crew-list").textContent=roster;
 $("crew-button").textContent="マルチ "+list.length+"/8";
}
function connect(code){
 if(location.hostname.endsWith(".github.io")){
  $("crew-status").textContent="この公開ページでは接続できません。ホストの専用サーバーからゲームを開いてください。";
  return;
 }
 leave("接続中…");
 $("crew-link").value="";
 $("crew-start").hidden=true;
 $("crew-live").hidden=false;
 $("crew-share-box").hidden=false;
 $("crew-signals").hidden=false;
 const url=new URL("/crew",location.href);
 url.protocol=location.protocol==="https:"?"wss:":"ws:";
 url.search=new URLSearchParams({room:code,name:$("crew-name").value});
 const ws=socket=new WebSocket(url);
 ws.onclose=()=>{if(socket===ws)leave("切断しました。専用サーバーの接続と部屋番号をご確認ください。");};
 ws.onmessage=event=>{
  if(socket!==ws)return;
  const data=JSON.parse(event.data);
  if(data.error)return leave(data.error);
  if(Array.isArray(data))return snapshot(data);
  self=data.id;
  $("crew-code").value=data.room;
  const link=new URL(location.href);
  link.hash="crew="+data.room;
  $("crew-link").value=link.href;
  $("crew-status").textContent="部屋 "+data.room+"　｜　隊員 "+self;
  timer=setInterval(()=>{
   if(ws.readyState!==1||ws.bufferedAmount>4096)return;
   ws.send(JSON.stringify(readPose()));
  },120);
 };
}
function readPose(){
 const live=sampleShip?.();
 const active=!document.hidden&&(live!==undefined?!!live:performance.now()-updated<3000&&(!sampleShip||!pose?.zone?.startsWith("ship:")));
 if(!active)for(const p of peers.values())p.label.hidden=true;
 const data={pose:active?(live??pose):null,signal:pending,voice:voice?.info()};
 pending=null;
 return data;
}
let meetHost,sampleShip,sharing;
async function internet(room,owner,fleet=false,universe=false){
 leave("インターネットに接続中…");
 $("crew-start").hidden=true;
 $("crew-live").hidden=false;
 $("crew-share-box").hidden=true;
 $("crew-signals").hidden=true;
 if(universe&&!space?.start())return leave("通常プレイで宇宙船を読み込んでください");
 if(fleet)arena=fleetUI(getView,$("crew-dialog"));
 $("crew-sector").hidden=!fleet;
 let joined=false,met=false;
 const attempt=socket={close(){}};
 try{
  const Peer=await loadPeer().catch(()=>null);
  if(socket!==attempt)return;
  socket=onlineRoom({Peer,room,owner,fleet,universe,name:$("crew-name").value,read:()=>universe?space.read(readPose()):fleet?{...readPose(),pose:null,input:arena.read()}:{...readPose(),...sharing?.read()},
   status:text=>{
    $("crew-status").textContent=text;
    if(joined&&text.includes("再接続"))$("crew-button").textContent="再接続中…";
   },
   fail:message=>{
    leave(message);
    if(!$("crew-dialog").open)$("crew-dialog").showModal();
   },
   show:(slot,link,list,hosting,state)=>{
    self=slot;
    if(!voice){
     $("crew-voice").hidden=false;
     voice=voiceChat(Peer,{join:$("crew-listen"),mic:$("crew-mic"),state:$("crew-voice-state"),
      mute:$("crew-mute"),stop:$("crew-mic-alert"),resume:$("crew-resume")});
    }
    $("crew-share-box").hidden=!hosting;
    $("crew-signals").hidden=false;
    if(hosting&&$("crew-link").value!==link)setOnlineInvite(link);
    const status=(hosting?"ホスト":"参加中")+"　｜　"+list.length+" / 8人";
    if($("crew-status").textContent!==status)$("crew-status").textContent=status;

    if(!hosting&&!joined){
     joined=true;
     $("crew-dialog").close();
     $("world").scrollIntoView?.({block:"center"});
    }
    if(universe){snapshot(space.sync(slot,list));return;}
    if(fleet){
     if(state)arena.sync(slot,list,state);
     snapshot(list);return;
    }
    const host=list[0]?.pose;
    if(!hosting&&!met&&host?.zone.startsWith("ship:")){
     met=true;
     if(host.zone.startsWith("ship:"))meetHost?.(host,slot,list);
    }
    sharing?.sync(slot,list);
    snapshot(list);
   }
  });
 }catch{if(socket!==attempt)return;leave("接続できませんでした。ブラウザの通信設定をご確認ください");}
}
export function setupCrew(onShipInvite,ship,flight,view,universe){
 space=universe;
 $("crew-universe").onclick=()=>internet(undefined,undefined,false,true);
 getView=view;
 $("crew-fleet").onclick=()=>internet(undefined,undefined,true);
 $("crew-sector").onclick=()=>arena?.open();
 sharing=flight;
 sampleShip=ship;
 meetHost=onShipInvite;
 const publicPage=location.hostname?.endsWith(".github.io");
 $("crew-lan").hidden=!!publicPage;
 $("crew-online").onclick=()=>internet();
 $("crew-share").onclick=async()=>{
  const url=$("crew-link").value;
  if(!url)return;
  if(!navigator.share)return $("crew-copy").click();
  try{await navigator.share({title:"Universal Engine",text:"一緒に探索しよう！",url});}
  catch(e){if(e.name!=="AbortError")$("crew-copy").click();}
 };
 $("crew-copy").onclick=async()=>{
  const field=$("crew-link");
  if(!field.value)return;
  try{await navigator.clipboard.writeText(field.value);$("crew-copy").textContent="コピー済み";}
  catch{field.focus();field.select();$("crew-copy").textContent="選択したURLをコピー";}
  setTimeout(()=>{$("crew-copy").textContent="コピー";},2500);
 };

 const invite=location.hash.slice(1).match(/^crew=([A-F0-9]{12})$/);
 if(invite){
  $("crew-code").value=invite[1];
  $("crew-status").textContent="招待された部屋に「番号で参加」できます";
  $("crew-button").textContent="マルチ招待あり";
 }
 $("crew-button").onclick=()=>{
  $("viewport-quick-toggle").click();
  $("crew-dialog").showModal();
 };
 $("crew-link").onclick=()=> $("crew-link").select();
 $("crew-host").onclick=()=>connect("");
 $("crew-join").onclick=()=>{
  const code=$("crew-code").value.trim().toUpperCase();
  if(/^[A-F0-9]{12}$/.test(code))connect(code);
  else $("crew-status").textContent="12桁の部屋番号を入力してください";
 };
 $("crew-leave").onclick=()=>leave("退出しました");
 $("crew-dialog").addEventListener("keydown",e=>e.stopPropagation());
 $("crew-dialog").addEventListener("keyup",e=>e.stopPropagation());
 messages.forEach((message,i)=>{
  const b=document.createElement("button");
  b.textContent=message;
  b.onclick=()=>{pending=i;$("crew-dialog").close();};
  $("crew-signals").append(b);
 });
 window.addEventListener("pagehide",()=>leave("未接続"));
 function joinInvite(){
  const match=location.hash.match(/^#party=([a-f0-9]{32})[.]([a-f0-9]{32})$/);
  if(!match)return;
  if(!$("crew-dialog").open)$("crew-dialog").showModal();
  const query=new URLSearchParams(location.search);
  const universe=query.get("universe")==="1";
  internet(match[1],match[2],!universe&&query.get("fleet")==="1",universe);
 }
 window.addEventListener("hashchange",joinInvite);
 if(new URLSearchParams(location.search).get("universe")==="1")queueMicrotask(joinInvite);else joinInvite();
}

export function present(renderer,local,dt,locate,draw){
 if(!self)return;
 updated=performance.now();
 const {model,outfit}=playerLook(renderer);
 pose=local?{...local,model,outfit:outfit||"work"}:null;
 for(const [id,p] of peers){
  const t=p.target;
  const dest=t&&local&&t.zone===local.zone?locate(t):null;
  if(!dest||![dest.x,dest.y,dest.z].every(Number.isFinite)){
   p.label.hidden=true;
   p.current=null;
   continue;
  }
  let a=p.current;
  if(!a||a.zone!==t.zone||Math.hypot(dest.x-a.x,dest.z-a.z)>8){
   a=p.current={...dest,yaw:t.yaw,zone:t.zone};
  }
  const f=1-Math.exp(-16*dt);
  for(const k of ["x","y","z"])a[k]+=(dest[k]-a[k])*f;
  const turn=t.yaw-a.yaw;
  a.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*f;
  const screen=draw("guest-"+id,a,t);
  p.label.hidden=!screen?.onScreen||!!renderer.xrView;
  if(!p.label.hidden){
   p.label.style.left=100*screen.u+"%";
   p.label.style.top=100*screen.v+"%";
  }
 }
}

// Enter only the temporary cabin preview, never move a player in an active save.
export function meetingSpot(interior,host,slot,roster){
 const deck=host.zone.slice(5);
 if(!["upper","lower"].includes(deck))return null;
 const others=roster.filter(m=>m.id!==slot&&m.pose?.zone===host.zone);
 for(const radius of [2.4,1.6,3.2]){
  for(const offset of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6]){
   const angle=host.yaw+(offset+[0,0,0,1,-1,2,-2,3,-3][slot])*Math.PI/6;
   const x=host.x+radius*Math.sin(angle),z=host.z-radius*Math.cos(angle);
   if(!interior.canOccupy(x,z,{deck})||others.some(({pose:p})=>Math.hypot(x-p.x,z-p.z)<.8))continue;
   return {x,z,deck,yaw:Math.atan2(host.x-x,z-host.z)};
  }
 }
 return null;
}
