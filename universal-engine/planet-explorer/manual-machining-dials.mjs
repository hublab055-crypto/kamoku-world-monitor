import {wheelDelta,machineAxisValue,canMachineAxis} from "./manual-machining.mjs?v=20261205-fasteners";
export const DIAL_RATES=Object.freeze([.001,.01,.05,.1,.5,1,5,10,20,50,100,200]);
export function dialAngle(x,y,rect){const dx=x-rect.left-rect.width/2,dy=y-rect.top-rect.height/2;return Math.hypot(dx,dy)<Math.min(rect.width,rect.height)*.15?null:Math.atan2(dx,-dy);}
export function dialFeed(previous,next,rate=10){return previous===null||next===null||!DIAL_RATES.includes(rate)?0:wheelDelta(previous,next)*rate/(2*Math.PI);}
export function installMachiningDials({container,getMachine,canMove,onMove,onEnd}){
 const style=document.createElement("style");style.textContent=`
 .ue-machining-dials{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0;align-items:start}
 .ue-machining-dial-cell{display:grid;justify-items:center;gap:3px;min-width:0;font-size:10px}
 .ue-machining-dial{width:min(100%,42px);aspect-ratio:1;position:relative;border:1px solid #a5bac5;border-radius:50%;background:repeating-conic-gradient(#abc0cb 0deg 1.5deg,transparent 1.5deg 30deg),radial-gradient(circle,#395361 0 60%,#233745 61%);touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;outline-offset:3px;padding:0;box-sizing:border-box}
 .ue-machining-dial:active{cursor:grabbing;border-color:#f4d080}
 .ue-machining-dial-rotor{position:absolute;inset:12%;border-radius:50%;background:#476372;transform:rotate(var(--dial-rotation,0deg));pointer-events:none;box-shadow:inset 0 0 0 2px #7593a3}
 .ue-machining-dial-rotor:before{content:"";position:absolute;top:5%;left:calc(50% - 3px);width:6px;height:24%;background:#ffd17d;border-radius:3px}
 .ue-machining-dial-rotor:after{content:"";position:absolute;inset:38%;border-radius:50%;background:#243743}
 .ue-machining-dial-cell[hidden]{display:none!important}
 .ue-machining-dial-cell output{font-variant-numeric:tabular-nums;white-space:nowrap}
 @media(pointer:coarse){.ue-machining-dial{width:min(100%,42px)}}
 `;container.append(style);
 const row=document.createElement("div");row.className="ue-machining-dials";container.append(row);
 const label=document.createElement("label");label.textContent="ダイヤル送り ";const select=document.createElement("select");for(const rate of DIAL_RATES)select.append(new Option(rate+" mm / 回転",String(rate)));select.value="10";label.append(select);container.prepend(label);
 const controls=[];let drag=null;
 function refresh(){const m=getMachine();if(!m)return;for(const {axis,button,value,cell,caption,localRate} of controls){cell.hidden=m.kind==="lathe"?axis===2:axis>=5;caption.textContent=m.kind==="lathe"?({0:"刃物 Z",1:"刃物 X",5:"台 X",6:"台 Y",7:"主軸 Z"}[axis]??"高さ"):"XYZ"[axis];const v=machineAxisValue(m,axis)??0;button.setAttribute("aria-disabled",String(!canMachineAxis(m,axis)));button.style.setProperty("--dial-rotation",((v/Number(localRate.value)*360)%360)+"deg");button.setAttribute("aria-valuenow",String(Math.round(v*1000)/1000));button.setAttribute("aria-valuetext",v.toFixed(3)+" mm");value.textContent=v.toFixed(3)+" mm";}}
 function cancel(){if(!drag)return;const d=drag;drag=null;if(d.button.hasPointerCapture?.(d.id))d.button.releasePointerCapture(d.id);onEnd();}
 function feed(axis,delta){if(!canMove()||!canMachineAxis(getMachine(),axis)||!Number.isFinite(delta)||delta===0)return;onMove(axis,delta);refresh();}
 for(const axis of [1,0,2,5,6,7]){const name=({0:"X",1:"Y",2:"Z",5:"台 X",6:"台 Y",7:"主軸 Z"})[axis],cell=document.createElement("div");cell.className="ue-machining-dial-cell";const caption=document.createElement("strong");caption.textContent=name+" 軸";const button=document.createElement("div");button.className="ue-machining-dial";button.tabIndex=0;button.setAttribute("role","slider");button.setAttribute("aria-label",name+"軸送りダイヤル");button.setAttribute("aria-valuemin","-100");button.setAttribute("aria-valuemax","100");const rotor=document.createElement("span");rotor.className="ue-machining-dial-rotor";button.append(rotor);const value=document.createElement("output");const localRate=document.createElement("select");for(const rate of DIAL_RATES)localRate.append(new Option(rate+" mm/回",String(rate)));localRate.value="10";localRate.setAttribute("aria-label",name+" 送り量");cell.append(caption,value,button,localRate);localRate.addEventListener("change",()=>{cancel();refresh();});row.append(cell);controls.push({axis,button,value,cell,caption,localRate});
  button.addEventListener("pointerdown",e=>{if(drag||!canMove()||!canMachineAxis(getMachine(),axis)||e.button!==0)return;e.preventDefault();e.stopPropagation();const a=dialAngle(e.clientX,e.clientY,button.getBoundingClientRect());if(a===null)return;button.setPointerCapture(e.pointerId);drag={id:e.pointerId,button,axis,angle:a,machine:getMachine(),rate:Number(localRate.value)};});
  button.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId||drag.button!==button)return;e.preventDefault();e.stopPropagation();if(!canMove()||getMachine()!==drag.machine){cancel();return;}const next=dialAngle(e.clientX,e.clientY,button.getBoundingClientRect());const delta=dialFeed(drag.angle,next,drag.rate);drag.angle=next;feed(axis,delta);});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(event,e=>{if(drag?.id===e.pointerId&&drag.button===button){e.stopPropagation();cancel();}});
  button.addEventListener("keydown",e=>{const d=["ArrowRight","ArrowUp"].includes(e.key)?1:["ArrowLeft","ArrowDown"].includes(e.key)?-1:0;if(!d)return;e.preventDefault();e.stopPropagation();feed(axis,d*Number(localRate.value)/20);onEnd();});
 }
 select.addEventListener("change",()=>{cancel();for(const c of controls)c.localRate.value=select.value;refresh();});window.addEventListener("blur",cancel);
 return {refresh,cancel,get dragging(){return !!drag;}};
}
