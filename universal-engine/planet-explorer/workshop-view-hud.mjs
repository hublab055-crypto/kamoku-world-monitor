import {coordinateState,setCoordinateMode,resetAbsolute,coordinateValue,axisCaption,isDoubleTap} from "./machining-coordinates.mjs?v=20261207-probe-buttons";
import {MACHINES,handwheelPoints,spindleHandwheelPoints,TOOL_NAMES,machineAxisValue,machineAxisLimits} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {LOCAL_BUTTONS,canLocalAction,canLocalDial} from "./workshop-local-controls.mjs?v=20261222-walk-clearance";
import {dialAngle,dialFeed,DIAL_RATES} from "./manual-machining-dials.mjs?v=20261222-walk-clearance";
export const BUTTON_IDS=LOCAL_BUTTONS;
export function machineButtonPoints(kind,machine){const s=MACHINES[kind];const ids=kind==="lathe"?BUTTON_IDS.flatMap(id=>id==="start"?["lathe-start","mill-start","c-start"]:id==="stop"?["lathe-stop","mill-stop","c-stop"]:[id]):BUTTON_IDS,cols=kind==="lathe"?8:6;const points=ids.map((id,i)=>({id,x:s.x-.78,y:i<cols?.70:.80,z:s.z+((i%cols)-(cols-1)/2)*.105}));if(kind==="lathe"&&(machine?.pendingHolder?.tool??machine?.tool)==="probe"){points.push({id:"probe-menu",x:s.x-.78,y:.56,z:s.z-.315});if(machine.probeMenuOpen&&machine.tool==="probe"&&!machine.automation)for(const [i,id] of ["probe-center","probe-z","probe-parallel"].entries())points.push({id,x:s.x-.78,y:.56,z:s.z-.105+i*.21});}if(kind==="lathe"&&(machine?.pendingHolder?.tool??machine?.tool)==="live-mill")points.push({id:machine.automation?.kind==="nc"?"nc-stop":"nc-menu",x:s.x-.78,y:.56,z:s.z-.315});return points;}
export function hudControlPoints(kind,machine){return [...handwheelPoints(kind),...spindleHandwheelPoints(kind),...machineButtonPoints(kind,machine).filter(c=>!["angle","load"].includes(c.id))];}
export function visibleWorkshopControls(eye,project,allowed){
 if(!eye||!eye.every(Number.isFinite))return [];
 const result=[];
 for(const kind of Object.keys(MACHINES)){if(!allowed(kind))continue;const s=MACHINES[kind];
  // Controls face the aisle; do not expose the back of the control panel.
  if(eye[0]>s.x-.66+.08)continue;
  for(const c of hudControlPoints(kind)){const distance=Math.hypot(eye[0]-c.x,eye[1]-c.y,eye[2]-c.z);if(distance>2.5)continue;const q=project([c.x-.04,c.y,c.z]);if(q?.onScreen)result.push({...c,kind,u:q.u,v:q.v,distance});}
 }
 return result;
}
export function layoutControls(points,width,height){
 if(width<60||height<70)return [];
 // Compact bottom dock: never scatter controls across the machining area.
 const margin=4,gap=3,w=width>=360&&width<410?Math.min(48,Math.floor((width-8-21)/8)):48,axisH=84,buttonH=34,cols=Math.max(1,Math.floor((width-2*margin+gap)/(w+gap)));
 const groups=[points.filter(p=>p.axis!==undefined),points.filter(p=>p.axis===undefined)],rows=[];
 for(const group of groups)for(let i=0;i<group.length;i+=cols)rows.push({items:group.slice(i,i+cols),h:group[0].axis===undefined?buttonH:axisH});
 let top=Math.max(margin,height-margin-rows.reduce((n,r)=>n+r.h+gap,0)+gap);
 const result=[];for(const row of rows){const left0=Math.max(margin,(width-row.items.length*(w+gap)+gap)/2);row.items.forEach((p,i)=>result.push({...p,left:left0+i*(w+gap),top,w,h:row.h}));top+=row.h+gap;}
 return result.filter(p=>p.top+p.h<=height);
}
export function installWorkshopHUD({container,canvas,getMachine,getSelectedItem=()=>null,canUse,feed,action,onEnd}){
 const layer=document.createElement("div");layer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:3540;overflow:hidden";layer.hidden=true;layer.dataset.workshopDock="";container.append(layer);
 const style=document.createElement("style");style.textContent=`
 .ue-workshop-hud{position:absolute;pointer-events:auto;box-sizing:border-box;color:#d9faff;background:#102a35bd;border:1px solid #79d6e5;border-radius:8px;display:grid;justify-items:center;align-content:center;gap:0;font:600 9px/1.1 system-ui;overflow:hidden;min-width:0;touch-action:none;user-select:none;-webkit-user-select:none}
 .ue-workshop-hud[hidden]{display:none!important}
 .ue-workshop-hud button{font:inherit;color:inherit;background:#234750;border:1px solid #79d6e5;border-radius:5px;touch-action:none;min-height:0!important;height:100%;width:100%;padding:1px!important;line-height:1.1;white-space:normal;overflow:hidden;box-sizing:border-box}
 .ue-workshop-hud button:disabled{opacity:.4}
 .ue-workshop-hud-wheel{width:32px;height:32px;border-radius:50%;position:relative;background:repeating-conic-gradient(#93c2cc 0deg 2deg,#284955 2deg 30deg);border:1px solid #b1e5ef;touch-action:none;cursor:grab}
 .ue-workshop-hud-wheel span{position:absolute;inset:5px;border-radius:50%;background:#3e6370;transform:rotate(var(--r,0deg));pointer-events:none}
 .ue-workshop-hud-wheel span:before{content:"";position:absolute;width:4px;height:9px;background:#ffd078;top:2px;left:calc(50% - 2px);border-radius:2px}
 .ue-workshop-hud .ue-rate{font:9px/1 system-ui!important;height:14px!important;min-height:0!important;max-width:100%;background:#17353e;color:#e1faff;border:0;padding:0!important;white-space:nowrap}
 .ue-workshop-hud output{font:9px/1.1 monospace;max-width:100%;overflow:hidden}
 .ue-workshop-hud .ue-axis-mode{height:11px!important;font:8px/1 system-ui!important;border:0;background:transparent;padding:0!important}
 .ue-workshop-hud[data-enlarged="true"]{z-index:5;font-size:13px;gap:3px;background:#102a35f2}
 .ue-workshop-hud[data-enlarged="true"] .ue-workshop-hud-wheel{width:64px;height:64px}
 .ue-workshop-hud[data-enlarged="true"] output{font-size:15px}
 .ue-workshop-hud[data-enlarged="true"] .ue-axis-mode,.ue-workshop-hud[data-enlarged="true"] .ue-rate{height:22px!important;font-size:12px!important}
 .ue-workshop-hud[data-action]{display:block;padding:1px}
 .ue-workshop-hud[data-action]>span{display:none}
 `;layer.append(style);
 const labels={"nc-menu":"NC加工","nc-stop":"NC停止","probe-menu":"測定","probe-parallel":"平行出し","probe-center":"自動芯出し","probe-z":"Z出し","c-start":"C ON","c-stop":"C OFF",lathe:"複合",mill:"フライス",clamp:"固定",unclamp:"解除",start:"主軸始動",stop:"主軸停止","lathe-start":"旋盤 起動","lathe-stop":"旋盤 停止","mill-start":"フライス 起動","mill-stop":"フライス 停止",preview:"検査",tool:"工具切替",store:"取外し",mount:"交換/取付", "inv-next":"収納品",zoom:"ズーム"},nodes=new Map();let drag=null,visible=new Set(),enlarged=null;
 function cancel(){if(!drag)return;const d=drag;drag=null;if(d.wheel.hasPointerCapture?.(d.pointer))d.wheel.releasePointerCapture(d.pointer);onEnd(d.kind);}
 function clear(){enlarged=null;visible.clear();cancel();layer.hidden=true;container.style.removeProperty("--ue-workshop-dock-height");for(const node of nodes.values())node.el.hidden=true;}
 function create(p){const el=document.createElement("div");el.className="ue-workshop-hud";el.style.width=p.w+"px";el.style.height=p.h+"px";const title=document.createElement("span");title.textContent=p.axis===undefined?labels[p.kind]:axisCaption(getMachine(p.kind),p.axis);el.append(title);const key=p.kind+":"+p.id;const node={el,title};nodes.set(key,node);layer.append(el);
  for(const type of ["pointerdown","pointermove","pointerup","pointercancel","click","touchstart","touchmove","touchend","wheel","keydown"])el.addEventListener(type,e=>e.stopPropagation());
  if(p.axis===undefined){el.dataset.action=p.id;const button=document.createElement("button");button.type="button";button.textContent=labels[p.id];if(p.id==="stop"||p.id.endsWith("-stop"))button.style.color="#ffaaa7";if(p.id==="start"||p.id.endsWith("-start"))button.style.color="#aaffca";el.append(button);node.button=button;button.onclick=()=>{if(visible.has(key)&&canUse(p.kind))action(p.kind,p.id);};return node;}
  const wheel=document.createElement("div"),rotor=document.createElement("span"),out=document.createElement("output"),rate=document.createElement("button");wheel.className="ue-workshop-hud-wheel";wheel.tabIndex=0;wheel.setAttribute("role","slider");wheel.setAttribute("aria-label",labels[p.kind]+p.id+"軸");wheel.setAttribute("aria-valuemin","-100");wheel.setAttribute("aria-valuemax","100");wheel.append(rotor);const rates=(p.axis===3||p.axis===8)?[1,10,90,360]:p.axis===4?[100,500,1000,3000]:DIAL_RATES,unit=(p.axis===3||p.axis===8)?"°":p.axis===4?"rpm":"mm";rate.type="button";rate.className="ue-rate";rate.value=String((p.axis===3||p.axis===8)?360:p.axis===4?3000:10);const showRate=()=>{rate.textContent=rate.value+unit;rate.setAttribute("aria-label",p.id+" 送り量 "+rate.value+unit+"/回。押すと変更");};showRate();rate.onclick=()=>{cancel();rate.value=String(rates[(rates.indexOf(Number(rate.value))+1)%rates.length]);showRate();};const coord=document.createElement("div");coord.style.cssText="display:flex;width:100%;height:11px";const modes={};for(const mode of ["ABS","INT"]){const btn=document.createElement("button");btn.type="button";btn.className="ue-axis-mode";btn.textContent=mode;btn.setAttribute("aria-label",mode==="INT"?"INT：現在位置をゼロに設定":"ABS：絶対座標に戻す");btn.onclick=()=>{cancel();const m=getMachine(p.kind);if(m&&canUse(p.kind))setCoordinateMode(m,mode);};coord.append(btn);modes[mode]=btn;}const zero=document.createElement("button");zero.type="button";zero.className="ue-axis-mode";zero.textContent="0";zero.setAttribute("aria-label","ABS原点を現在位置に設定");zero.onclick=()=>{cancel();const m=getMachine(p.kind);if(m&&canUse(p.kind))resetAbsolute(m,p.axis);};coord.append(zero);coord.hidden=p.axis===4;el.append(out,wheel,rate,coord);Object.assign(node,{wheel,out,rate,coord,modes});let press=null,lastTap=null;
  const toggleSize=()=>{cancel();enlarged=enlarged===key?null:key;};
  wheel.addEventListener("pointerdown",e=>{if(drag||!visible.has(key)||!canUse(p.kind)||e.button!==0)return;e.preventDefault();const rect=wheel.getBoundingClientRect(),a=dialAngle(e.clientX,e.clientY,rect);press={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};wheel.setPointerCapture(e.pointerId);drag={key,kind:p.kind,wheel,pointer:e.pointerId,angle:a,rect,rate:Number(rate.value),started:false};});
  wheel.addEventListener("pointermove",e=>{if(drag?.pointer!==e.pointerId||drag.key!==key)return;e.preventDefault();if(!visible.has(key)||!canUse(p.kind)){cancel();return;}if(!drag.started){if(!press||Math.hypot(e.clientX-press.x,e.clientY-press.y)<5)return;press.moved=true;drag.started=true;lastTap=null;}if(!canLocalDial(getMachine(p.kind),p.axis))return;const a=dialAngle(e.clientX,e.clientY,drag.rect),d=p.axis<3?dialFeed(drag.angle,a,drag.rate):drag.angle===null||a===null?0:Math.atan2(Math.sin(a-drag.angle),Math.cos(a-drag.angle))*drag.rate/(2*Math.PI);drag.angle=a;if(d)feed(p.kind,p.axis,d);});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])wheel.addEventListener(ev,e=>{if(drag?.pointer===e.pointerId&&drag.key===key){const tap=ev==="pointerup"&&press&&!press.moved?{x:e.clientX,y:e.clientY,time:performance.now()}:null;press=null;cancel();if(tap){if(isDoubleTap(lastTap,tap)){lastTap=null;toggleSize();}else lastTap=tap;}else lastTap=null;}});
  wheel.addEventListener("keydown",e=>{const d=["ArrowRight","ArrowUp"].includes(e.key)?1:["ArrowLeft","ArrowDown"].includes(e.key)?-1:0;if(d&&visible.has(key)&&canUse(p.kind)&&canLocalDial(getMachine(p.kind),p.axis)){e.preventDefault();feed(p.kind,p.axis,d*Number(rate.value)/20);onEnd(p.kind);}});
  return node;
 }
 function update(points){if(!points?.length){clear();return;}const rect=container.getBoundingClientRect(),screen=(canvas??container).getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h){clear();return;}
  const nearest=[...points].sort((a,b)=>a.distance-b.distance)[0].kind;const chosen=hudControlPoints(nearest,getMachine(nearest)).map(p=>({...p,kind:nearest,u:.5,v:.5}));const items=layoutControls(chosen.map(p=>({...p,u:(screen.left-rect.left+p.u*screen.width)/w,v:(screen.top-rect.top+p.v*screen.height)/h})),w,h);
  visible=new Set(items.map(p=>p.kind+":"+p.id));if(drag&&!visible.has(drag.key))cancel();layer.hidden=false;container.style.setProperty("--ue-workshop-dock-height",Math.ceil(h-Math.min(...items.map(p=>p.top),h))+"px");
  for(const [key,node] of nodes)node.el.hidden=!visible.has(key);
  for(const p of items){const key=p.kind+":"+p.id,node=nodes.get(key)??create(p),m=getMachine(p.kind);node.el.hidden=false;
   if(drag?.key!==key){const large=enlarged===key&&!!node.wheel;node.el.dataset.enlarged=String(large);node.el.style.width=(large?p.w*2:p.w)+"px";node.el.style.height=(large?p.h*2:p.h)+"px";node.el.style.left=(large?Math.max(4,Math.min(w-p.w*2-4,p.left-p.w/2)):p.left)+"px";node.el.style.top=(large?Math.max(4,Math.min(...items.map(i=>i.top))-p.h*2-6):p.top)+"px";}
   if(node.wheel){const v=coordinateValue(m,p.axis),[lo,hi]=machineAxisLimits(m,p.axis),offset=machineAxisValue(m,p.axis)-v;node.wheel.setAttribute("aria-valuemin",String(lo-offset));node.wheel.setAttribute("aria-valuemax",String(hi-offset));const enabled=canUse(p.kind)&&canLocalDial(m,p.axis);for(const mode of ["ABS","INT"]){const selected=coordinateState(m).mode===mode;node.modes[mode].setAttribute("aria-pressed",String(selected));node.modes[mode].style.color=selected?"#ffd078":"#a2bdc7";}node.coord.style.height=enlarged===key?"22px":"11px";node.wheel.style.setProperty("--r",machineAxisValue(m,p.axis)/Number(node.rate.value)*360+"deg");node.wheel.setAttribute("aria-valuenow",String(v));node.wheel.setAttribute("aria-disabled",String(!enabled));node.wheel.style.opacity=enabled?"1":".45";node.out.textContent=p.axis===4?v.toFixed(0)+"rpm":v.toFixed(p.axis===3||p.axis===8?1:3)+(p.axis===3||p.axis===8?"°":"");}
   else {const item=getSelectedItem();node.button.disabled=!canUse(p.kind)||!canLocalAction(m,p.id,item);node.title.textContent=p.id.startsWith("lathe-")?(m.canStopSpindle("lathe")?"旋盤 回転中":"旋盤 停止中"):p.id.startsWith("mill-")?(m.canStopSpindle("mill")?"フライス 回転中":"フライス 停止中"):p.id==="tool"?TOOL_NAMES[m.tool]:p.id==="inv-next"?(item?.name??"未選択"):p.id==="zoom"?(m.zoomWorkpiece?"拡大中":"通常") :labels[p.kind];node.title.style.cssText="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";node.button.title=node.title.textContent;node.button.setAttribute("aria-label",labels[p.id]+" "+node.title.textContent);node.button.textContent=p.id==="probe-menu"?(m.probeMenuOpen?"測定 ×":"測定"):p.id==="tool"?"工具\n"+(TOOL_NAMES[m.tool]??""):p.id==="inv-next"?(item?.name??"収納品"):p.id==="zoom"?(m.zoomWorkpiece?"拡大中":"ズーム"):labels[p.id];}
  }
 }
 window.addEventListener("blur",clear);
 return {update,clear,get dragging(){return !!drag;}};
}
