import {HABITAT_CENTER,HABITAT_RADIUS} from "./rotating-habitat.mjs?v=20261227-sphere";
// Local orbital flight and walkable interior for independently serialized
// constructed ships. Position is in the ASTRA-01 port frame (local -Z bow).
export const LARGE_DOCK=Object.freeze([410,0,0]);
export const SHUTTLE_SECONDS=20;
export function largeShuttlePose(s){if(!s?.shuttle)return null;const t=clamp(s.shuttle.elapsed/SHUTTLE_SECONDS,0,1),points=[[410,15,0],[410,45,245],[0,45,245],[0,24,-125]],u=t*3,i=Math.min(2,Math.floor(u)),f=u-i;return {progress:t,position:points[i].map((n,k)=>n+(points[i+1][k]-n)*f),target:points[i+1]};}
export const LARGE_GATE=Object.freeze([410,0,-430]);
const STAGES=new Set(["docked","departure","manual","return-vertical","return-overhead","return-gate","return-align","return-dock"]);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const add=(a,b)=>a.map((n,i)=>n+b[i]),sub=(a,b)=>a.map((n,i)=>n-b[i]),mul=(a,f)=>a.map(n=>n*f),norm=a=>Math.hypot(...a);
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const wrap=n=>Math.atan2(Math.sin(n),Math.cos(n));
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
export const flightSpeed=s=>norm(s.velocity);
export const speedLimit=spec=>Math.max(28,Math.min(150,(spec.propulsion||130)*.73*(180/spec.length)**.4));
const clearance=spec=>Math.max(260,HABITAT_RADIUS+20+spec.length/2+95+Math.abs(HABITAT_CENTER[1]));
export function largeLayout(spec){
 const end=Math.max(27,spec.length*.38),half=Math.max(8,spec.width*.27);
 return {end,half,deckY:[3,13],ceiling:7,partitions:[-end*.48,end*.48],doorHalf:3.2,
  helm:{deck:1,x:0,z:-end+7},lift:{x:0,z:0},hatch:{deck:0,x:0,z:end-4}};
}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export function largeNearby(s,spec){const l=largeLayout(spec),p=s.person;return {helm:p.deck===1&&distance(p,l.helm)<=4,lift:distance(p,l.lift)<=4,hatch:p.deck===0&&distance(p,l.hatch)<=4};}
export function largeRoom(s,spec){
 const p=s.person,l=largeLayout(spec);
 return p.deck===1?(p.z<l.partitions[0]?"ブリッジ":p.z>l.partitions[1]?"居住区":"中央通路・居住区"):
  (p.z<l.partitions[0]?"機関室":p.z>l.partitions[1]?"乗降ロビー":"貨物・工作区画");
}
export function createLargeSession(spec,fuel=100){
 const l=largeLayout(spec);return {shipId:spec.id,stage:"docked",position:[...LARGE_DOCK],velocity:[0,0,0],yaw:0,fuel:clamp(fuel,0,100),seated:false,view:"cockpit",returnSign:1,person:{...l.hatch,yaw:0,pitch:0}};
}
export function restoreLargeSession(raw,spec){
 if(!raw||raw.shipId!==spec.id||!STAGES.has(raw.stage)||!vec(raw.position)||!vec(raw.velocity)||norm(raw.position)>12000||!Number.isFinite(raw.yaw))return null;
 const l=largeLayout(spec),p=raw.person;
 if(!p||![p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)||(p.deck!==0&&p.deck!==1))return null;
 const session={shipId:spec.id,stage:raw.stage,position:raw.position.slice(),velocity:mul(raw.velocity,Math.min(1,160/(norm(raw.velocity)||1))),yaw:wrap(raw.yaw),fuel:clamp(Number.isFinite(raw.fuel)?raw.fuel:100,0,100),seated:!!raw.seated,view:raw.view==="chase"?"chase":"cockpit",returnSign:raw.returnSign===-1?-1:1,
  person:{deck:p.deck,x:clamp(p.x,-l.half+.6,l.half-.6),z:clamp(p.z,-l.end+.6,l.end-.6),yaw:wrap(p.yaw),pitch:clamp(p.pitch,-1.3,1.3)}};
 if(raw.shuttle&&session.stage==="docked"&&!session.seated)session.shuttle={elapsed:clamp(Number(raw.shuttle.elapsed)||0,0,SHUTTLE_SECONDS)};
 if(session.seated){session.person={...l.helm,yaw:0,pitch:0};}
 if(session.stage==="docked"){session.position=[...LARGE_DOCK];session.velocity=[0,0,0];session.yaw=0;}
 else if(session.stage!=="manual"){session.seated=true;session.person={...l.helm,yaw:0,pitch:0};}
 else if(protectedPosition(session.position,spec))return null;
 return session;
}
export function largeAction(s,spec,action,args={}){
 const n=largeNearby(s,spec),st=s.stage,l=largeLayout(spec);
 if(s.shuttle)return no("シャトル移動中です");
 if(action==="shuttle"){if(st!=="docked"||s.seated||!n.hatch)return no("係留後に乗降ロビーへ移動してください");s.shuttle={elapsed:0};return ok("中型シャトルに乗船。大型艦は外郭宇宙港に係留したままです。");}
 if(action==="sit"){if(s.seated||!n.helm)return no("ブリッジの操縦席へ近づいてください");s.seated=true;s.person={...l.helm,yaw:0,pitch:0};return ok("操縦席に着席");}
 if(action==="stand"){if(!s.seated||!["docked","manual"].includes(st)||flightSpeed(s)>.5)return no("停止・自動航行完了後に立ち上がってください");s.seated=false;s.person={...l.helm,z:l.helm.z+2,yaw:0,pitch:0};s.view="cockpit";return ok("操縦席から立ち上がりました");}
 if(action==="lift"){if(s.seated||!n.lift)return no("中央昇降機に近づいてください");s.person.deck=1-s.person.deck;s.person.x=0;s.person.z=0;return ok(s.person.deck?"上層デッキへ移動":"下層デッキへ移動");}
 if(action==="view"){if(!s.seated||!["cockpit","chase"].includes(args.view))return no("着席して視点を切り替えてください");s.view=args.view;return ok("視点変更");}
 if(action==="launch"){if(!s.seated||st!=="docked"||s.fuel<12)return no("着席・乾ドック・燃料12%以上を確認してください");s.stage="departure";s.velocity=[0,0,0];return ok("管制：大型乾ドックより自動出港を開始");}
 if(action==="return"){if(!s.seated||st!=="manual")return no("操縦席に着席し、航行中に帰港を選択してください");s.returnSign=s.position[1]<0?-1:1;s.stage="return-vertical";s.velocity=[0,0,0];return ok("管制：帰港誘導開始");}
 if(action==="refuel"){if(st!=="docked")return no("乾ドックで補給してください");s.fuel=100;return ok("造船所の試用補給：燃料100%");}
 return no("操作が不明です");
}
export const canLeaveLargeShip=(s,spec)=>s.stage==="docked"&&!s.seated&&largeNearby(s,spec).hatch&&(!s.shuttle||s.shuttle.elapsed>=SHUTTLE_SECONDS);
function walk(s,spec,dt,input){
 const p=s.person,l=largeLayout(spec),f=clamp(Number(input.forward)||0,-1,1),a=clamp(Number(input.strafe)||0,-1,1);
 p.yaw=wrap(p.yaw+clamp(Number(input.turn)||0,-1,1)*1.8*dt);
 const step=7*dt/Math.max(1,Math.hypot(f,a)),dx=(Math.sin(p.yaw)*f+Math.cos(p.yaw)*a)*step,dz=(-Math.cos(p.yaw)*f+Math.sin(p.yaw)*a)*step;
 const old={x:p.x,z:p.z};
 const can=(x,z)=>{
  if(Math.abs(x)>l.half-.5||Math.abs(z)>l.end-.5)return false;
  if(p.deck===1&&Math.abs(x)<Math.min(l.half-4,6)+.5&&Math.abs(z-(-l.end+2.3))<1.1)return false;
  if(Math.abs(x)>l.half-3.5&&Math.abs(z)<l.end-5&&Math.abs(z)>5&&!l.partitions.some(w=>Math.abs(z-w)<3))return false;
  for(const wall of l.partitions)if((p.z-wall)*(z-wall)<=0&&Math.abs(x)>l.doorHalf-.5)return false;
  // Wall thickness is handled on both axes so walking along a doorway
  // cannot enter the solid partition from its side.
  if(l.partitions.some(w=>Math.abs(z-w)<.65&&Math.abs(x)>l.doorHalf-.5))return false;
  return true;
 };
 if(can(p.x+dx,p.z))p.x+=dx;if(can(p.x,p.z+dz))p.z+=dz;
 return distance(old,p);
}
const AABBS=[[-239,239,-28,59,-182,182],[-42,42,-30,55,HABITAT_CENTER[2]-HABITAT_RADIUS-50,-172],[325,512,-24,53,-192,192],[130,330,-21,2,-150,-132]];
export function protectedPosition(pos,spec){const r=spec.length/2+12;return norm(sub(pos,HABITAT_CENTER))<HABITAT_RADIUS+20+r||AABBS.some(([x0,x1,y0,y1,z0,z1])=>pos[0]>x0-r&&pos[0]<x1+r&&pos[1]>y0-r&&pos[1]<y1+r&&pos[2]>z0-r&&pos[2]<z1+r);}
function move(s,target,dt,maxSpeed){
 const delta=sub(target,s.position),d=norm(delta);
 if(d<.22){s.position=target.slice();s.velocity=[0,0,0];return true;}
 const desired=mul(delta,Math.min(maxSpeed,Math.sqrt(2*30*d),Math.max(1,d*2))/(d||1)),change=sub(desired,s.velocity);
 s.velocity=add(s.velocity,mul(change,Math.min(1,35*dt/(norm(change)||1))));
 // prevent overshoot at the target while braking.
 const move=mul(s.velocity,dt);
 if(norm(move)>=d&&move.reduce((q,v,i)=>q+v*delta[i],0)>0){s.position=target.slice();s.velocity=[0,0,0];return true;}
 s.position=add(s.position,move);return false;
}
function align(s,dt){const d=wrap(-s.yaw);s.yaw=wrap(s.yaw+clamp(d,-.75*dt,.75*dt));return Math.abs(s.yaw)<.01;}
function auto(s,spec,dt){
 const st=s.stage,limit=Math.min(speedLimit(spec),52),safe=clearance(spec),alt=s.returnSign*safe;
 if(st==="departure"){if(move(s,LARGE_GATE,dt,28)){s.stage="manual";s.velocity=[0,0,0];}}
 else if(st==="return-vertical"){if(move(s,[s.position[0],alt,s.position[2]],dt,limit))s.stage="return-overhead";}
 else if(st==="return-overhead"){if(move(s,[LARGE_GATE[0],alt,LARGE_GATE[2]],dt,limit))s.stage="return-gate";}
 else if(st==="return-gate"){if(move(s,LARGE_GATE,dt,35))s.stage="return-align";}
 else if(st==="return-align"){s.velocity=[0,0,0];if(align(s,dt)){s.yaw=0;s.stage="return-dock";}}
 else if(st==="return-dock"){if(move(s,LARGE_DOCK,dt,22)){s.stage="docked";s.yaw=0;}}
 if(st!=="return-align")align(s,dt);
 s.fuel=Math.max(0,s.fuel-dt*.015);
}
// Seated pilot uses space translation, yaw and vertical thrusters. Walking
// does not move the ship; releasing controls brakes it safely.
export function stepLargeShip(s,spec,dt,input={}){
 dt=clamp(Number(dt)||0,0,.12);if(!dt)return 0;
 if(s.shuttle){s.shuttle.elapsed=Math.min(SHUTTLE_SECONDS,s.shuttle.elapsed+dt);return 0;}
 if(!["manual","docked"].includes(s.stage)){auto(s,spec,dt);return 0;}
 if(!s.seated){
  const moved=walk(s,spec,dt,input);if(s.stage==="manual")s.velocity=[0,0,0];return moved;
 }
 if(s.stage==="docked")return 0;
 if(s.fuel<8){s.returnSign=s.position[1]<0?-1:1;s.stage="return-vertical";s.velocity=[0,0,0];return 0;}
 s.yaw=wrap(s.yaw+clamp(Number(input.turn)||0,-1,1)*.58*dt);
 const f=clamp(Number(input.forward)||0,-1,1),a=clamp(Number(input.strafe)||0,-1,1),lift=clamp(Number(input.lift)||0,-1,1),speed=speedLimit(spec);
 const desired=input.brake?[0,0,0]:mul([Math.sin(s.yaw)*f+Math.cos(s.yaw)*a,lift,-Math.cos(s.yaw)*f+Math.sin(s.yaw)*a],speed/Math.max(1,Math.hypot(f,a,lift)));
 const change=sub(desired,s.velocity);s.velocity=add(s.velocity,mul(change,Math.min(1,(input.brake?150:28)*dt/(norm(change)||1))));
 if(input.brake)s.velocity=mul(s.velocity,Math.max(0,1-3*dt));
 const next=add(s.position,mul(s.velocity,dt));
 // Leave a conservative clearance envelope around the entire station and
 // dock. Only the serialized autopilot may enter the actual docking lane.
 if(norm(next)>6000||protectedPosition(next,spec))s.velocity=[0,0,0];else s.position=next;
 s.fuel=Math.max(0,s.fuel-dt*(.006+.027*Math.min(1,Math.hypot(f,a,lift))));
 return 0;
}
export const largeStageLabel=stage=>({docked:"外郭宇宙港・静止係留中",departure:"自動出港中",manual:"手動宇宙航行", "return-vertical":"帰港：安全高度へ","return-overhead":"帰港：誘導点へ","return-gate":"帰港：ゲートへ","return-align":"帰港：船体整列","return-dock":"帰港：乾ドック進入"})[stage]||stage;
