import {stepLargeShip,largeNearby,largeRoom,largeStageLabel,largeLayout,flightSpeed,canLeaveLargeShip,largeShuttlePose} from "./large-ship.mjs?v=20261231-rescue-ring";
import {activeYardShip,shipRatings} from "./shipyard.mjs?v=20261231-rescue-ring";
export function installLargeShipUI({getYard,act,leave,save,notify}){
 const host=document.createElement("section");host.id="large-ship-hud";host.hidden=true;
 const style=document.createElement("style");style.textContent=`
 #large-ship-hud{position:absolute;inset:0;z-index:39;pointer-events:none;color:#e5f6ff;font:13px system-ui}
 #large-ship-hud[hidden],#large-ship-hud [hidden]{display:none!important}
 #large-ship-hud .ls-status{position:absolute;left:12px;top:12px;padding:9px 12px;background:#0b1d2de8;border:1px solid #466779;border-radius:8px;max-width:calc(100% - 48px);white-space:pre-line}
 #large-ship-hud .ls-move{position:absolute;bottom:16px;left:12px;display:grid;grid-template-columns:repeat(3,48px);gap:5px;pointer-events:auto}
 #large-ship-hud .ls-actions{position:absolute;bottom:16px;right:12px;display:grid;gap:5px;max-width:45%;pointer-events:auto}
 #large-ship-hud button{border:1px solid #527d94;background:#173647ee;border-radius:7px;color:#e5f6ff;padding:8px;min-height:42px;font:inherit;touch-action:none;user-select:none}
 #large-ship-hud .ls-move button{font-size:18px;height:44px;padding:3px}#large-ship-hud button:active{background:#377b90}#large-ship-hud button:disabled{opacity:.45}
 `;
 document.head.append(style);(document.querySelector(".canvas-wrap")||document.body).append(host);
 host.innerHTML='<div class="ls-status"></div><div class="ls-move"></div><div class="ls-actions"></div>';
 const status=host.querySelector(".ls-status"),move=host.querySelector(".ls-move"),actions=host.querySelector(".ls-actions");
 const held=new Set(),buttons={},keys={};let look=null,tick=0,checkpoint=0,stamp="";
 const button=(parent,label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;parent.append(b);return b;};
 for(const [label,key,title] of [["↶","left","左旋回"],["▲","forward","前進"],["↷","right","右旋回"],["◀","strafe-left","左移動"],["▼","back","後退"],["▶","strafe-right","右移動"],["↑","up","上昇"],["■","brake","制動"],["↓","down","下降"]]){
  const b=button(move,label,()=>{});buttons[key]=b;b.setAttribute("aria-label",title);
  b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(key);});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>held.delete(key));
 }
 const canvas=document.querySelector(".canvas-wrap canvas");
 canvas?.addEventListener("pointerdown",e=>{const s=getYard()?.session;if(!host.hidden&&s&&!s.seated&&e.button===0)look={id:e.pointerId,x:e.clientX,y:e.clientY};},true);
 canvas?.addEventListener("pointermove",e=>{const s=getYard()?.session;if(host.hidden||!s||s.seated||!look||look.id!==e.pointerId)return;s.person.yaw+=.006*(e.clientX-look.x);s.person.pitch=Math.max(-1.3,Math.min(1.3,s.person.pitch-.006*(e.clientY-look.y)));look.x=e.clientX;look.y=e.clientY;},true);
 window.addEventListener("pointerup",()=>look=null);window.addEventListener("pointercancel",()=>look=null);
 const keyMap={Space:"brake",KeyR:"up",KeyF:"down"};
 for(const type of ["keydown","keyup"])window.addEventListener(type,e=>{const k=keyMap[e.code];if(k&&!host.hidden){keys[k]=type==="keydown";if(getYard()?.session?.seated)e.preventDefault();}});
 function clear(){held.clear();for(const k in keys)delete keys[k];look=null;}
 window.addEventListener("blur",clear);
 function hide(){if(!host.hidden){host.hidden=true;clear();stamp="";}}
 const execute=(action,extra={})=>{const r=act("large-action",{action,...extra});if(r?.message)notify(r.message);if(r?.ok){clear();stamp="";checkpoint=0;save();}};
 function update(dt,input={},vr=false){
  const y=getYard(),s=y?.session,ship=activeYardShip(y);if(!s||!ship){hide();return 0;}host.hidden=false;
  const spec=shipRatings(ship),h=k=>held.has(k)||keys[k]?1:0;
  const moved=stepLargeShip(s,spec,dt,{forward:(input.forward||0)+h("forward")-h("back"),strafe:(input.strafe||0)+h("strafe-right")-h("strafe-left"),turn:(input.turn||0)+h("right")-h("left"),lift:(input.lift||0)+h("up")-h("down"),brake:!!h("brake")});
  checkpoint+=dt;tick+=dt;
  if(checkpoint>=5){checkpoint=0;const r=act("large-save");if(!r?.ok)notify(r?.message||"大型艦の保存に失敗しました");}
  const n=largeNearby(s,spec),manual=s.stage==="manual",dock=s.stage==="docked";
  const shuttle=largeShuttlePose(s);
  const st=[!!shuttle,s.seated,s.stage,s.view,n.helm,n.lift,n.hatch,flightSpeed(s)<.5,s.fuel>=12,vr].join("|");
  if(st!==stamp){
   stamp=st;actions.replaceChildren();
   move.hidden=!!shuttle||s.seated&&!manual;
   for(const key of ["up","down","brake"])buttons[key].hidden=!s.seated;
   if(shuttle){button(actions,"シャトル航行中",()=>{}).disabled=true;}
   else if(!s.seated){
    if(n.helm)button(actions,"操縦席に着席",()=>execute("sit"));
    if(n.lift)button(actions,s.person.deck===0?"昇降機 ↑ 2F":"昇降機 ↓ 1F",()=>execute("lift"));
    if(canLeaveLargeShip(s,spec)){
     button(actions,"中型シャトルで下船・荷下ろし",()=>execute("shuttle"));
     for(const [k,label] of [["structural","構造"],["equipment","設備"],["electronics","電装"]])button(actions,label+"キット積込",()=>{const r=act("shuttle-load",{material:k});notify(r.message);if(r.ok)save();});
    }
   }else{
    if(dock)button(actions,"自動出港",()=>execute("launch")).disabled=s.fuel<12;
    if(manual)button(actions,"自動帰港",()=>execute("return"));
    if(dock||manual)button(actions,"操縦席から立つ",()=>execute("stand")).disabled=flightSpeed(s)>.5;
    if(!vr)button(actions,s.view==="cockpit"?"外部追従視点":"操縦席視点",()=>execute("view",{view:s.view==="cockpit"?"chase":"cockpit"}));
   }
   if(!shuttle&&dock&&(s.seated||n.hatch))button(actions,"燃料補給",()=>execute("refuel"));
   button(actions,"保存",()=>{const r=act("large-save");if(r?.message)notify(r.message);if(r?.ok){const g=save();notify(g?.message||"大型艦を保存しました");}});
  }
  if(shuttle){status.textContent="中型シャトル｜人員・貨物輸送 "+Math.round(shuttle.progress*100)+"%";if(shuttle.progress>=1){clear();leave();}return 0;}
  if(tick>=.15||!status.textContent){tick=0;
   const l=largeLayout(spec),p=s.person;
   const dir=q=>{const a=Math.atan2(q.x-p.x,-(q.z-p.z))-p.yaw;const arrows=["↑","↗","→","↘","↓","↙","←","↖"];return arrows[((Math.round(a/(Math.PI/4))%8)+8)%8]+" "+Math.ceil(Math.hypot(q.x-p.x,q.z-p.z))+"m";};
   status.textContent=ship.name+" #"+ship.id+" ｜ "+largeStageLabel(s.stage)+"\n"+(s.seated?"速度 "+flightSpeed(s).toFixed(1)+" m/s ｜ 燃料 "+s.fuel.toFixed(1)+"% ｜ 港から "+Math.round(Math.hypot(s.position[0]-410,s.position[1],s.position[2]))+"m":(p.deck+1)+"F "+largeRoom(s,spec)+" ｜ 昇降機 "+dir(l.lift)+(p.deck===1?" ｜ 操縦席 "+dir(l.helm):" ｜ 乗降ハッチ "+dir(l.hatch)))+(s.seated&&manual?"\nR/F 上昇・下降 ／ SPACE 制動":"");
  }
  return moved;
 }
 return {update,hide};
}
