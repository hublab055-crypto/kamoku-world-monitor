// The renderer publishes only walking poses. No remote player enters the local squad.
const messages=["集合！","ついてきて","了解！","助けて！"];
const peers=new Map();
let socket, self, timer, pose, updated, pending;
const $=id=>document.getElementById(id);

function forget(id){
 peers.get(id)?.label.remove();
 peers.delete(id);
}
function leave(message){
 clearInterval(timer);
 socket?.close();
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
 const names=[];
 for(const id of peers.keys())if(!list.some(m=>m.id===id))forget(id);
 for(const m of list){
  const title=m.id+" · "+m.name+(messages[m.signal]?"　"+messages[m.signal]:"");
  names.push(title+(m.id===self?"（自分）":m.pose?.zone?.startsWith("ship:")?"　船内":m.pose?"　地表":"　移動中"));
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
   const active=performance.now()-updated<750&&!document.hidden;
   if(!active)for(const p of peers.values())p.label.hidden=true;
   ws.send(JSON.stringify({pose:active?pose:null,signal:pending}));
   pending=null;
  },120);
 };
}
export function setupCrew(){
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
}

export function present(renderer,local,dt,locate,draw){
 if(!self)return;
 updated=performance.now();
 const {model,outfit}=renderer.avatarV10.player;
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
