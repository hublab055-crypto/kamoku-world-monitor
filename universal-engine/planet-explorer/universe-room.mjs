import {bodyById} from "./solar-system.mjs?v=20261112-warp";
import {sampleNav,cabinRoster,canBoard,grounded,orbit,relativeShip,localPoint,ramp,routeTo,formationPad} from "./universe-net.mjs?v=13-ops1";
import {applyWorld} from "./shared-flight.mjs?v=13";
const $=name=>document.getElementById("u-"+name);
const where=n=>bodyById(n.body)?.name+" ・ "+(n.visit?"他船に乗船中":n.mech?n.mech.frame:orbit(n)?"周回軌道":n.phase==="ground"?"地表":grounded(n)?"船内":n.warp?"ワープ中":"航行中");
const point=(c,n,ship=false)=>n.body!==c.sys.currentId?null:localPoint(c,ship||!n.ground?ramp(n.pad,c.planet.radiusM):n.ground);
const range=d=>d>=1000?(d/1000).toFixed(1)+" km":Math.round(d)+" m";
const notice=s=>{$("note").textContent=s;};
const label=m=>m.id+" "+m.name;
export function universeRoom(ctx,actions){
 let active=false,key,id,allow=false,locked="",visit,roster=[],own,signature="",walkTarget,queued=false;
 const panel=document.getElementById("crew-universe-panel"),dialog=document.getElementById("crew-dialog");
 const other=k=>roster.find(m=>m.nav?.key===k&&m.id!==id);
 const selected=()=>other($("peer").value);
 function unlock(){
  const c=ctx();
  if(walkTarget&&c.ctl.moveTarget===walkTarget)c.ctl.clearMoveTarget();
  if(locked)c.controls?.cancelPeer?.();
  walkTarget=null;locked="";queued=false;
 }
 function depart(restore=true){
  if(!visit)return;
  const saved=visit;visit=null;
  if(restore&&ctx().v===saved.v)actions.exit();
  notice("自分の冒険に戻りました");
 }
 function stop(){
  if(!active)return;
  active=false;depart();unlock();allow=false;
  if(ctx().renderer)ctx().renderer.onlineUniverse=null;
  panel.hidden=true;roster=[];signature="";own=null;id=0;
 }
 function start(){
  if(!actions.ready())return false;
  key=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,"0")).join("");
  active=true;panel.hidden=false;
  actions.slots($("slots"),()=>{allow=false;unlock();});
  notice("お互いの位置を共有中。乗船を受け入れる船で「乗船許可」をONにします。");
  return true;
 }
 function read(data){
  const c=ctx();
  if(visit&&visit.v!==c.v)depart(false);
  const nav=visit?{...visit.home,visit:visit.key,world:undefined,accept:false}:
   sampleNav(c,key,allow,roster.some(m=>m.nav?.visit===key));
  if(nav?.mech)data.pose=null;
  if(data.pose?.zone?.startsWith("ground:")&&nav)data.pose={...data.pose,zone:"ground:"+nav.body};
  return {...data,nav};
 }
 function contacts(c){
  const out=[];
  if(!active||!own)return out;
  const base=visit?other(visit.key):{id,nav:own};
  if(!base)return out;
  for(const m of roster){
   const n=m.nav;
   if(!n||n.key===base.nav.key)continue;
   const pos=relativeShip(base.nav,n,base.id,m.id);
   out.push({name:label(m),id:m.id,nav:n,pos,locked:locked===n.key});
  }
  return out;
 }
 function walk(c,n){
  const target=point(c,n,!!(n.accept&&n.open));
  if(!target)return "別の天体です。自船の操縦席から航路を設定してください";
  if(c.driving)return "車両を降りるかM01の目的地を選択してください";
  if(target.d<=3)return "合流地点に到着";
  if(c.ctl.altitudeM>12||target.d>350)return "徒歩の自動移動は350 m以内です。M01か自船で接近してください";
  const f=(target.d-2)/target.d;
  if(!c.ctl.setMoveTarget(c.ctl.x+(target.x-c.ctl.x)*f,c.ctl.z+(target.z-c.ctl.z)*f))return "ここからは歩いて向かえません";
  walkTarget=c.ctl.moveTarget;
  return "合流地点へ移動中";
 }
 function sync(slot,list){
  id=slot;roster=list;own=list.find(m=>m.id===id)?.nav;
  const c=ctx();
  if(!own||!c.renderer)return cabinRoster(list,slot);
  if(visit){
   const host=other(visit.key)?.nav;
   if(visit.v!==c.v)depart(false);
   else if(!host?.accept||host.visit){depart();notice("乗船が終了したため自分の冒険に戻りました");}
   else{
    if(host.world)applyWorld(c.v,visit.model,host.world);
    else if(host.phase==="ground"&&host.pad){
     Object.assign(c.v,{originId:host.body,destinationId:null,status:"docked",hatchOpen:host.open,launchSite:{...host.pad,bodyId:host.body,padElevationM:host.pad.y}});
     c.v.syncAirlock();
    }
    if(c.v===visit?.v)actions.preview(c.v,host);
   }
  }
  if(locked&&!other(locked))unlock();
  const target=other(locked)?.nav;
  if(target&&walkTarget){
   if(c.ctl.moveTarget!==walkTarget||c.v?.active)walkTarget=null;
   else if(target.ground&&point(c,target)?.d>3)walk(c,target);
  }
  if(queued&&c.v?.status==="origin-orbit"&&c.v.seated&&target){
   queued=false;
   if(c.v.destinationId)notice(routeTo(c,target));
  }
  c.renderer.onlineUniverse={contacts:contacts(c),body:(visit?other(visit.key)?.nav:own)?.body};
  const names=list.filter(m=>m.nav&&m.id!==id);
  const next=names.map(m=>label(m)+m.nav.key).join();
  if(next!==signature||!$("peer").options.length){
   const old=$("peer").value;signature=next;
   $("peer").replaceChildren(...names.map(m=>new Option(label(m),m.nav.key)));
   if(!names.length)$("peer").add(new Option("相手の参加を待っています",""));
   if(other(old))$("peer").value=old;
  }
  const m=selected(),n=m?.nav,h=other(visit?.key)?.nav;
  const ground=n&&grounded(n)&&grounded(own)?point(c,n,!!(n.accept&&n.open)):null;
  const delta=n&&relativeShip(own,n,id,m.id);
  $("local").textContent=visit?"乗船中　"+where(h??own):"現在地　"+where(own);
  $("info").textContent=n?where(n)+(ground?"　"+range(ground.d):delta?"　"+range(Math.hypot(...delta)):"")+
   (n.accept?"\n乗船許可 ON"+(grounded(n)?n.open?" ・ ハッチ開":" ・ ハッチ閉":""):"\n乗船許可 OFF"):"";
  $("open").textContent=allow?"乗船許可 ON":"乗船許可 OFF";
  $("open").hidden=$("load").hidden=!!visit;
  $("return").hidden=!visit;
  $("peer").hidden=$("lock").hidden=$("info").hidden=!!visit;
  $("lock").disabled=!n;
  $("lock").textContent=n&&locked===n.key?"ロック解除":"目的地ロック";
  $("board").textContent=visit?"この惑星で下船":"相手の船に乗る";
  $("board").disabled=visit?!(h?.open&&h.pad&&grounded(h)&&!visit.wasFlying):!canBoard(c,own,n);
  return cabinRoster(list,slot);
 }
 $("open").onclick=()=>{
  allow=!allow;
  notice(allow?"地表では船尾ハッチを開け、相手がスロープに近づくと乗船できます。軌道では同じ天体で停船し、相手は操縦席から立ってください。":"乗船を終了しました");
 };
 $("peer").onchange=()=>{unlock();notice("目的地を選択しました");};
 $("return").onclick=()=>{depart();dialog.close();};
 $("board").onclick=()=>{
  const c=ctx(),n=selected()?.nav;
  if(visit){
   const host=other(visit.key)?.nav;
   if(!host?.pad||!grounded(host)||!host.open||visit.wasFlying)return;
   const body=host.body,pad=host.pad;
   depart();const result=actions.ashore(body,pad);
   notice(result.message);if(result.ok)dialog.close();return;
  }
  if(!canBoard(c,own,n)||!actions.allowed()){notice("乗船条件を確認してください");return;}
  const seat=actions.board(n);
  if(!seat)return;
  unlock();allow=false;
  visit={...seat,home:own,key:n.key,wasFlying:!!c.v?.active};
  notice("同乗中。元の場所には「自船に戻る」で戻れます。地表から乗船した場合は着陸後に下船できます。");
  dialog.close();
 };
 $("lock").onclick=()=>{
  const m=selected(),c=ctx();if(!m||visit)return;
  if(locked===m.nav.key){unlock();notice("ロック解除");return;}
  unlock();locked=m.nav.key;
  const n=m.nav;
  if(own?.mech){c.controls?.navigatePeer?.("nav:crew:"+m.id);notice("M01の目的地に指定。活動範囲外の場合は母艦で接近してください。");}
  else if(!c.v?.active)notice(c.ctl.altitudeM>12?actions.mapTarget(n):walk(c,n));
  else{
   notice(routeTo(c,n));queued=!!c.v.pendingDestination;
   if(n.pad&&grounded(n))notice($("note").textContent+"　大気圏突入時に相手の近くの安全な着陸地を探します。");
  }
 };
 function destination(terrain,evaluate){
  const n=other(locked)?.nav;
  return n&&grounded(n)&&n.body===terrain.planet.id?formationPad(terrain,n.pad??n.ground,evaluate,id):null;
 }
 function mechTargets(p){
  const c=ctx(),out=[];
  for(const m of contacts(c)){
   const n=m.nav;
   const q=p.space?null:point(c,n);
   if(p.space&&!m.pos||!p.space&&!q)continue;
   const [x,y,z]=p.space?m.pos:[q.x,actions.height(q.x,q.z),q.z];
   if(!Number.isFinite(y))continue;
   out.push({id:"nav:crew:"+m.id,name:m.name,waypoint:true,x,y,z,radius:p.space?45:4});
  }
  return out;
 }
 return {start,stop,read,sync,destination,mechTargets,get visiting(){return !!visit;},get model(){return visit?.model;}};
}
