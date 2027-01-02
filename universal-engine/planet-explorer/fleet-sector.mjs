// One room, one simulation. Clients only send controls. No career save is imported.
export const modes=["交流","訓練","PvP 試合","コンクエスト","サッカー"];
export const forms=["宇宙船","徒歩","M01"];
export const items=["鉱石","野菜","カット野菜","スープ","修理キット","支援ドローン"];
export const weapons=["剣","小型機関銃","エネルギー剣","回復","修理"];
export const sites=[{x:0,z:0},{x:-30,z:-24},{x:30,z:24}];
export const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const clip=(n,r)=>Math.max(-r,Math.min(r,n));
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max?v:0;
const ops="mode form aim tool team gather cut cook craft build eat offer accept cancel kick restart".split(" ");
export function controls(v){
 const axis=n=>Number.isFinite(n)?clip(n,1):0;
 return {model:typeof v?.model==="string"?v.model.slice(0,28):"",x:axis(v?.x),z:axis(v?.z),fire:v?.fire===true,target:int(v?.target,1,8),
  seq:int(v?.seq,1,1e9),op:ops.includes(v?.op)?v.op:"",a:int(v?.a,0,100),b:int(v?.b,0,100),c:int(v?.c,0,1e9)};
}
function spawn(id){
 const a=Math.PI*(id-1)*.75;
 return {x:Math.round(Math.cos(a)*21),z:Math.round(Math.sin(a)*21)};
}
function pilot(id){
 const pos=spawn(id);
 return {id,...pos,ship:{...pos},mode:0,form:0,team:(id-1)%2,tool:1,hp:100,hull:200,armor:160,
  shield:50,score:0,down:0,cd:0,lock:0,ack:0,bag:[4,2,0,0,1,1],cash:100,msg:"目的地を選んでロック",yaw:0,fx:0,hit:0,offer:null};
}
export const health=p=>["hull","hp","armor"][p.form];
export const maximum=p=>[200,100,160][p.form];
const targetPoint=(s,n)=>n===9?s.ball:n>9?sites[n-10]:s.players.find(p=>p.id===n);
const resetBall=()=>({x:0,z:0,vx:0,vz:0});
export function sector(){
 return {players:[],posts:[],ball:resetBall(),goals:[0,0],flags:[0,0,0],points:[0,0],wins:[0,0,0,0,0],serial:0};
}
function order(s,p,u){
 const {op,a,b}=u,q=targetPoint(s,u.target),bag=p.bag;
 if(op==="restart"&&p.id===1&&a>=1&&a<=4){
  s.wins[a]=0;
  if(a===4){s.ball=resetBall();s.goals=[0,0];}
  if(a===3){s.points=[0,0];s.flags=[0,0,0];}
  for(const t of s.players)if(t.mode===a)Object.assign(t,spawn(t.id),{score:0,hp:100,armor:160,hull:200,shield:50,down:0,lock:0});
  return "再試合";
 }
 if(p.down>0)return "復帰待ち";
 switch(op){
 case "mode":
  if(a>=modes.length)return;
  if(p.mode!==a){
   p.mode=a;p.lock=0;p.offer=null;
   if(a===4)p.form=1;
  }
  return modes[a]+"に参加";
 case "team":if(p.mode===0){p.team=1-p.team;return "チーム変更";}return "交流に戻って変更";
 case "form":
  if(a>2||p.mode===4)return "サッカー中は徒歩です";
  if(p.form===0)p.ship={x:p.x,z:p.z};
  if(a===0){p.x=p.ship.x;p.z=p.ship.z;}
  p.form=a;p.lock=0;return forms[a]+"に切替";
 case "aim":p.lock=a!==p.id&&targetPoint(s,a)?a:0;return p.lock?"自動追尾中":"ロック解除";
 case "tool":if(a<weapons.length)p.tool=a;return weapons[p.tool];
 case "gather":
  if(dist(p,sites[1])<6)bag[0]+=2;
  else if(dist(p,sites[2])<6)bag[1]+=2;
  else return "鉱山か農園の近くで採取";
  return "素材 +2";
 case "cut":if(!bag[1])return "野菜が必要";bag[1]--;bag[2]++;return "野菜をカット";
 case "cook":if(!bag[2])return "先に野菜をカット";bag[2]--;bag[3]++;return "スープ完成";
 case "eat":if(!bag[3])return "スープが必要";bag[3]--;p.hp=Math.min(100,p.hp+45);return "体力回復";
 case "craft":{
  const n=a===5?4:2;if(bag[0]<n)return "鉱石不足";
  bag[0]-=n;bag[n===4?5:4]++;return "製作完了";
 }
 case "build":
  if(bag[0]<3)return "鉱石が3個必要";
  if(s.posts.some(r=>dist(p,r)<7))return "別の場所に建設してください";
  if(s.posts.length>=12)return "施設上限";
  bag[0]-=3;s.posts.push({x:p.x,z:p.z,team:p.team});return "味方の整備基地を建設";
 case "offer":
  if(!q||q===p||a>=items.length||!bag[a])return "相手と品物を確認";
  p.offer={to:q.id,item:a,price:b,key:++s.serial};return b?"販売を提案":"贈り物を提案";
 case "cancel":p.offer=null;return "提案を取消";
 case "accept":{
  const seller=s.players.find(t=>t.id===a),o=seller?.offer;
  if(!o||o.key!==u.c||o.to!==p.id||!seller.bag[o.item]||o.price>p.cash)return "提案または残高を確認";
  seller.bag[o.item]--;bag[o.item]++;p.cash-=o.price;seller.cash+=o.price;
  seller.offer=null;seller.msg="受け渡し完了";return items[o.item]+"を受領";
 }
 case "kick":{
  if(p.mode!==4||s.wins[4]||dist(p,s.ball)>4)return "ボールに近づいてください";
  const goal=p.team?-48:48,d=Math.hypot(goal-p.x,p.z)||1;
  s.ball.vx=26*(goal-p.x)/d;s.ball.vz=-26*p.z/d;p.lock=0;return "シュート";
 }
 }
}
function action(s,p,q){
 if(!q||q.down||p.cd||p.mode===4)return;
 const tool=p.tool,d=dist(p,q);
 if(tool>=3){
  if(d>9||p.mode!==q.mode||p.mode===2&&q!==p||p.mode===3&&p.team!==q.team){p.msg="味方の9m以内へ";return;}
  if(tool===3&&q.form!==1||tool===4&&q.form===1){p.msg=tool===3?"徒歩の相手を選択":"機体を選択";return;}
  if(tool===4&&!p.bag[4]){p.msg="修理キットが必要";return;}
  if(q[health(q)]>=maximum(q)){p.msg="回復済み";return;}
  if(tool===4)p.bag[4]--;
  q[health(q)]=Math.min(maximum(q),q[health(q)]+(tool===3?24:65));p.cd=.9;p.msg=tool===3?"治療":"修理";
 }else{
  if(p===q||!p.mode||p.mode!==q.mode||s.wins[p.mode]||p.mode===3&&p.team===q.team){p.msg="同じ対戦モードの相手を選択";return;}
  const gun=tool===1||p.form===0;
  if(d>(gun?(p.form===0?36:24):p.form===2?6:3.5)){p.msg="射程外・ロックで接近";return;}
  const damage=(gun?[18,9,16][p.form]:tool===2?35:23)*(p.mode===1?.55:1);
  const block=Math.min(q.shield,damage);
  q.shield-=block;q[health(q)]=Math.max(0,q[health(q)]-damage+block);
  q.hit=.35;p.cd=gun?.36:.69;p.msg="命中 "+Math.round(damage);
  if(!q[health(q)]){
   q.down=4;q.lock=0;if(p.mode===2)p.score++;p.msg="撃破";
   if(p.mode===2&&p.score>=3)s.wins[2]=p.id;
   if(p.mode===3&&(s.points[p.team]+=5)>=60)s.wins[3]=p.team+1;
  }
 }
 p.fx=q.id;
}
function move(s,p,u,dt){
 p.cd=Math.max(0,p.cd-dt);p.hit=Math.max(0,p.hit-dt);if(!p.cd)p.fx=0;
 if(p.down){
  p.down=Math.max(0,p.down-dt);
  if(!p.down)Object.assign(p,spawn(p.id),{hp:100,armor:160,hull:200,shield:50,msg:"復帰"});
  return;
 }
 let x=u.x,z=u.z;
 if(x||z)p.lock=0;
 const dest=targetPoint(s,p.lock);
 if(dest){x=dest.x-p.x;z=dest.z-p.z;}else p.lock=0;
 const d=Math.hypot(x,z),stop=p.lock?(p.lock>=9?.25:p.form===0?6:2.3):0;
 const step=Math.min([13,5,9][p.form]*dt,p.lock?Math.max(0,d-stop):d*10);
 if(d)p.yaw=Math.atan2(x,z);
 if(d&&step){p.x=clip(p.x+x*step/d,49);p.z=clip(p.z+z*step/d,36);}
 if(p.form===0)p.ship={x:p.x,z:p.z};
 const base=s.posts.some(t=>t.team===p.team&&dist(p,t)<6);
 if(base||p.bag[5])p.shield=Math.min(50,p.shield+dt*(base?8:1.5));
 if(base&&p.form!==1)p[health(p)]=Math.min(maximum(p),p[health(p)]+dt*4);
}
function objectives(s,dt){
 if(!s.wins[3])sites.forEach((site,i)=>{
  const near=s.players.filter(p=>p.mode===3&&!p.down&&dist(p,site)<6);
  const team=near[0]?.team;
  if(near.length&&near.every(p=>p.team===team))s.flags[i]=clip(s.flags[i]+(team?-1:1)*dt,3);
  if(Math.abs(s.flags[i])>=3){
   const t=Number(s.flags[i]<0);
   if(s.players.some(p=>p.mode===3&&p.team!==t))s.points[t]+=dt;
   if(s.points[t]>=60)s.wins[3]=t+1;
  }
 });
 if(s.wins[4])return;
 const b=s.ball;b.x+=b.vx*dt;b.z+=b.vz*dt;
 if(Math.abs(b.x)>=47&&Math.abs(b.z)<7){
  const t=Number(b.x<0);s.ball=resetBall();if(++s.goals[t]>=3)s.wins[4]=t+1;
 }else{
  for(const [k,r] of [["x",47],["z",34]])if(Math.abs(b[k])>=r){b[k]=clip(b[k],r);b["v"+k]*=-.65;}
 }
}
export function stepSector(s,roster,dt){
 dt=Math.max(0,Math.min(.25,dt));
 const old=s.players;
 s.players=roster.map(r=>old.find(p=>p.id===r.id)??pilot(r.id));
 const inputs=roster.map(r=>controls(r.input));
 s.players.forEach((p,i)=>{
  if(p.offer&&!s.players.some(t=>t.id===p.offer.to))p.offer=null;
  const u=inputs[i];if(u.model)p.model=u.model;
  if(u.seq>p.ack){p.ack=u.seq;p.msg=order(s,p,u)||p.msg;}
  move(s,p,u,dt);
 });
 s.players.forEach((p,i)=>{
  const u=inputs[i];if(u.fire&&!p.down)action(s,p,s.players.find(t=>t.id===u.target));
 });
 objectives(s,dt);
 // Quantise the wire copy only. Keep fractional time on the host.
 return JSON.parse(JSON.stringify(s,(k,v)=>typeof v==="number"?Math.round(v*100)/100:v));
}

export function validSector(s,ids){
 const array=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<60&&Math.abs(p.z)<60;
 return !!s&&Array.isArray(s.players)&&s.players.length===ids.length&&array(s.wins,5)&&array(s.points,2)&&
  array(s.flags,3)&&array(s.goals,2)&&point(s.ball)&&Array.isArray(s.posts)&&s.posts.length<=12&&s.posts.every(point)&&
  s.players.every((p,i)=>point(p)&&p.id===ids[i]&&point(p.ship)&&array(p.bag,6)&&typeof p.msg==="string"&&
   [p.yaw,p.hp,p.armor,p.hull,p.shield,p.score,p.down,p.ack,p.cash,p.hit,p.fx,p.lock].every(Number.isFinite)&&
   [0,1].includes(p.team)&&forms.includes(forms[p.form])&&Number.isInteger(p.form)&&
   Number.isInteger(p.mode)&&!!modes[p.mode]&&Number.isInteger(p.tool)&&!!weapons[p.tool]&&
   (!p.offer||[p.offer.item,p.offer.to,p.offer.key,p.offer.price].every(Number.isInteger)));
}
