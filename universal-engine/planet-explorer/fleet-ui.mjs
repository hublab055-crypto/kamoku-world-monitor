import {items,forms,weapons,modes,sites,dist,health,maximum} from "./fleet-sector.mjs?v=12";
import {playerLook} from "./player-animal.mjs?v=9";
const colors=["#6eeaff","#ff986f"],teams=["青","赤"],locations=["中央","鉱山","農園"];
const options=values=>values.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join("");
export function fleetUI(view,lobby){
 const d=document.createElement("dialog");
 d.id="fleet-field";d.setAttribute("aria-label","軌道フィールド");
 d.innerHTML=`
 <div class="ff-stage"></div><canvas class="ff-overlay"></canvas>
 <header><button data-do="lobby">招待・通話</button><select aria-label="参加モード" name="mode">${options(modes)}</select><button data-do="team">青</button><button data-do="zoom">視点</button></header>
 <div class="ff-hud"></div><div class="ff-score"></div>
 <div class="ff-pad" aria-label="移動スティック"><i></i></div>
 <button class="ff-fire">攻撃</button>
 <footer><div><select name="target" aria-label="目的地"></select><button data-do="aim">ロック</button><button data-do="bag">作業・取引</button></div>
 <div><select name="form" aria-label="搭乗">${options(forms)}</select><select aria-label="装備" name="tool">${options(weapons)}</select><button data-do="restart">再試合</button></div>
 <small></small></footer>
 <section hidden><button data-do="bag" style="float:right">閉じる</button><b>艦隊の作業台</b>
 <p class="ff-stock"></p><div><button data-do="gather">採取</button><button data-do="cut">野菜カット</button><button data-do="cook">スープ調理</button><button data-do="eat">食べる</button></div>
 <div><button data-do="craft">修理キット −2</button><button data-do="drone">ドローン −4</button><button data-do="build">整備基地 −3</button></div>
 <p>鉱山・農園にロックして近くで採取。鉱石で製作・建設できます。支援ドローンはシールドを自動回復します。</p>
 <b class="ff-recipient"></b><div><select name="item" aria-label="渡す物">${options(items)}</select><select name="price" aria-label="価格"><option value="0">贈る</option><option value="10">10 Cr</option><option value="30">30 Cr</option><option value="50">50 Cr</option></select></div>
 <button data-do="offer">1個を提案</button><button data-do="cancel">提案取消</button><div class="ff-inbox"></div>
 <p>所持品と通貨は部屋限定。退出時に失われます。</p></section>`;
 document.body.append(d);
 const el=k=>d.querySelector(k),field=k=>el('[name="'+k+'"]'),button=k=>el('[data-do="'+k+'"]');
 const canvas=el(".ff-overlay"),pad=el(".ff-pad"),fire=el(".ff-fire"),panel=el("section"),ctx=canvas.getContext("2d");
 let lastDraw=0,force=true;
 let scene,me,slot,names={},models={},seq=0,signature="",lastOffer="",zoom=1,first=true,restore,marks=[],pulse=0;
 const queue=[],keys=new Set(),control={x:0,z:0,fire:false},visual=new Map();
 const target=()=>Number(field("target").value);
 const label=id=>id<9?id+" "+(names[id]||"隊員"):id===9?"ボール":locations[id-10];
 function order(op,a=0,b=0,c=0){
  if(!me||queue.length>7)return;
  queue.push({op,a,b,c,seq:++seq,target:target()});
 }
 function neutral(){
  keys.clear();Object.assign(control,{x:0,z:0,fire:false});pulse=0;
  pad.firstChild.style.transform="";
 }
 function open(){
  if(!me||d.open||!d.isConnected)return;
  const world=view()?.canvas;if(!world)return;
  if(lobby.open)lobby.close();
  const marker=document.createComment("planet canvas");world.before(marker);
  force=true;restore=()=>marker.replaceWith(world);el(".ff-stage").append(world);d.showModal();
 }
 function menu(){
  neutral();if(d.open)d.close();restore?.();restore=null;
  if(!lobby.open)lobby.showModal();
 }
 lobby.addEventListener("close",open);
 d.oncancel=e=>{e.preventDefault();menu();};
 d.addEventListener("click",e=>{
  const op=e.target.dataset.do;if(!op)return;
  if(op==="lobby")return menu();
  if(op==="zoom"){zoom=zoom===1?1.9:1;return;}
  if(op==="bag"){panel.hidden=!panel.hidden;neutral();return;}
  if(op==="aim")return order(op,me.lock===target()?0:target());
  if(op==="offer")return order(op,+field("item").value,+field("price").value);
  if(op==="drone")return order("craft",5);
  if(op==="restart")return order(op,me.mode);
  if(op==="accept")return order(op,+e.target.dataset.from,0,+e.target.dataset.key);
  order(op);
 });
 for(const k of ["mode","form","tool"])field(k).onchange=()=>order(k,+field(k).value);
 field("target").onchange=()=>{if(me.lock)order("aim",target());};
 const aimAt=(x,z)=>{
  const p=scene.players.filter(p=>p.id!==slot).map(p=>({id:p.id,d:dist({x,z},p)}));
  p.push(...sites.map((v,i)=>({id:i+10,d:dist({x,z},v)})),{id:9,d:dist({x,z},scene.ball)});
  return p.sort((a,b)=>a.d-b.d)[0]?.id;
 };
 canvas.onpointerdown=e=>{
  const x=e.clientX,y=e.clientY;
  const id=x>=innerWidth-124&&y>=60&&y<=154?aimAt(x-innerWidth+64,y-107):
   marks.find(m=>m.id!==slot&&Math.hypot(x-m.u*innerWidth,y-m.v*innerHeight)<32)?.id;
  if(id){field("target").value=id;order("aim",id);}
 };
 function stick(e){
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2,l=Math.max(34,Math.hypot(x,z));
  control.x=x/l;control.z=z/l;
  pad.firstChild.style.transform="translate("+control.x*29+"px,"+control.z*29+"px)";
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e);};
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e);};
 pad.onlostpointercapture=()=>{control.x=control.z=0;pad.firstChild.style.transform="";};
 function trigger(){if(me.mode===4)order("kick");else{control.fire=true;pulse=performance.now()+380;}}
 fire.onpointerdown=e=>{fire.setPointerCapture(e.pointerId);trigger();};
 fire.onlostpointercapture=()=>{control.fire=false;};
 d.onkeydown=d.onkeyup=e=>{
  e.stopPropagation();
  if(e.target.tagName==="SELECT"&&e.code.startsWith("Arrow"))return;
  if(!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code))return;
  e.preventDefault();
  if(e.type==="keydown"){keys.add(e.code);if(e.code==="Space"&&!e.repeat)trigger();}
  else{keys.delete(e.code);if(e.code==="Space")control.fire=false;}
 };
 window.addEventListener("blur",neutral);
 function read(){
  const key=(a,b)=>Number(keys.has(a)||keys.has(b));
  const model=view()?playerLook(view()).model:"";
  return {model,target:target(),...queue[0],x:control.x||key("KeyD","ArrowRight")-key("KeyA","ArrowLeft"),
   z:control.z||key("KeyS","ArrowDown")-key("KeyW","ArrowUp"),fire:d.open&&(control.fire||pulse>performance.now())};
 }
 function sync(id,list,s){
  if(me?.ack!==s.players.find(p=>p.id===id)?.ack)force=true;
  slot=id;scene=s;me=s.players.find(p=>p.id===id);if(!me)return;
  names=Object.fromEntries(list.map(m=>[m.id,m.name]));
  models=Object.fromEntries(s.players.map(p=>[p.id,p.model]));
  seq=Math.max(seq,me.ack);
  while(queue.length&&queue[0].seq<=me.ack)queue.shift();
  const sig=JSON.stringify(names);
  if(sig!==signature){
   signature=sig;const sel=field("target"),old=target();
   const ids=[...list.filter(m=>m.id!==id).map(m=>m.id),id,9,10,11,12];
   sel.replaceChildren(...ids.map(i=>new Option(i===id?"自分":label(i),i)));
   if(old!==id&&ids.includes(old))sel.value=old;
  }
  for(const k of ["mode","form","tool"])if(!queue.some(q=>q.op===k))field(k).value=me[k];
  button("team").textContent=teams[me.team]+"組";button("team").style.color=colors[me.team];
  button("restart").hidden=slot!==1||![2,3,4].includes(me.mode);
  const winner=s.wins[me.mode];
  el(".ff-score").textContent=winner?(me.mode===2?label(winner):teams[winner-1]+"組")+" 勝利":
   ["交流中 ・ 攻撃無効","訓練 ・ 威力55%","3点先取  "+s.players.filter(p=>p.mode===2).map(p=>label(p.id)+" "+p.score).join(" / "),
   "占領 60点先取　青 "+Math.floor(s.points[0])+"  赤 "+Math.floor(s.points[1]),"3点先取　青 "+s.goals[0]+"  赤 "+s.goals[1]][me.mode];
  fire.textContent=me.mode===4?"シュート":me.tool>=3?weapons[me.tool]:me.form===0?"艦砲":me.form===2?(me.tool===1?"機関砲":"格闘"):"攻撃";
  fire.classList.toggle("support",me.tool>=3);
  const offers=s.players.filter(p=>p.offer?.to===id);
  const key=offers.map(p=>p.offer.key).join(",");
  if(key!==lastOffer){
   lastOffer=key;el(".ff-inbox").replaceChildren(...offers.map(p=>{
    const b=document.createElement("button"),o=p.offer;
    Object.assign(b.dataset,{do:"accept",from:p.id,key:o.key});
    b.textContent=label(p.id)+" → "+items[o.item]+" "+(o.price?o.price+" Cr で購入":"受け取る");return b;
   }));
  }
  button("bag").textContent=offers.length?"受取 "+offers.length:"作業・取引";
  el(".ff-stock").textContent=me.cash+" Cr　"+items.map((v,i)=>v+" "+me.bag[i]).join("　");
  if(first){first=false;if(id!==1||!lobby.open)open();}
 }
 function draw(dt){
  if(!scene)return false;
  const r=view();if(!d.open||!r)return true;
  const now=performance.now();
  const busy=scene.players.some(p=>p.fx||p.hit||dist(p,visual.get(p.id)??p)>.03)||Math.abs(scene.ball.vx)+Math.abs(scene.ball.vz)>.1;
  if(!force&&now-lastDraw<(busy?45:180))return true;
  force=false;dt=Math.min(.15,(now-lastDraw)/1000);lastDraw=now;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
  const players=scene.players.map(p=>{
   const prev=visual.get(p.id)??p,f=dist(p,prev)>9?1:1-Math.exp(-dt*15);
   const q={...p,x:prev.x+(p.x-prev.x)*f,z:prev.z+(p.z-prev.z)*f,walk:dist(p,prev)>.04};
   visual.set(p.id,q);return q;
  });
  marks=[];
  r.frame({altitudeM:0,sector:{scene:{...scene,players},me:visual.get(slot),models,marks,sites,zoom}},dt);
  ctx.clearRect(0,0,w,h);
  ctx.textAlign="center";ctx.font="bold 12px system-ui";
  for(const m of marks){
   const p=visual.get(m.id),x=m.u*w,y=m.v*h;
   const txt=p?(p.id===slot?"自分":label(m.id))+" "+Math.ceil(p[health(p)]):locations[m.site];
   const width=ctx.measureText(txt).width+12;
   const to=p?.fx&&marks.find(n=>n.id===p.fx);
   if(to&&to!==m){ctx.beginPath();ctx.moveTo(x,y+20);ctx.lineTo(to.u*w,to.v*h+20);ctx.strokeStyle=p.tool>=3?"#70ffc0":"#ffce66";ctx.lineWidth=3;ctx.stroke();}
   ctx.fillStyle="#031423cf";ctx.fillRect(x-width/2,y-13,width,18);
   ctx.fillStyle=p?colors[p.team]:"#fff4b0";ctx.fillText(txt,x,y);
  }
  ctx.save();ctx.translate(w-64,107);
  ctx.fillStyle="#06162bea";ctx.fillRect(-56,-42,112,84);
  ctx.strokeStyle="#6799b5";ctx.lineWidth=1;ctx.strokeRect(-50,-37,100,74);
  const dot=(p,color,size)=>{ctx.beginPath();ctx.fillStyle=color;ctx.arc(p.x,p.z,size,0,7);ctx.fill();};
  sites.forEach((s,i)=>dot(s,Math.abs(scene.flags[i])>=3?colors[Number(scene.flags[i]<0)]:"#91aabd",5));
  dot(scene.ball,"#ffda45",3);
  for(const p of players){
   if(p.id===target())dot(p,"#f8f7b2",6);
   dot(p,p.id===slot?"white":colors[p.team],3.5);
  }
  ctx.restore();
  const t=target(),q=t===9?scene.ball:t>=10?sites[t-10]:visual.get(t);
  button("aim").textContent=me.lock===t?"解除":"ロック";
  el(".ff-recipient").textContent="宛先　"+label(t);
  el(".ff-hud").textContent=forms[me.form]+"　"+Math.ceil(me[health(me)])+"/"+maximum(me)+"　盾 "+Math.ceil(me.shield)+"\n"+
   (q?label(t)+"　"+Math.round(dist(me,q))+" m"+(q.id?"・"+modes[q.mode]+(q!==visual.get(slot)?" 盾"+Math.ceil(q.shield):""):""):"");
  el("small").textContent=me.down?"復帰まで "+Math.ceil(me.down)+" 秒":me.msg;
  return true;
 }
 return {sync,read,draw,open,destroy(){neutral();restore?.();lobby.removeEventListener("close",open);window.removeEventListener("blur",neutral);d.close();d.remove();}};
}
