import {MACHINES,handwheelPoints,spindleHandwheelPoints} from "./manual-machining.mjs?v=20261203-five-axis";
import {dialAngle,dialFeed,DIAL_RATES} from "./manual-machining-dials.mjs?v=20261201-micron";
export const BUTTON_IDS=["clamp","start","stop","tool","angle","load","store","unclamp","preview"];
export function machineButtonPoints(kind){const s=MACHINES[kind];return BUTTON_IDS.map((id,i)=>({id,x:s.x-.66,y:i>=7?1.30:1.17,z:s.z+(i===7?-3:i===8?0:i-3)*.17}));}
export function hudControlPoints(kind){return [...handwheelPoints(kind).map(c=>({...c,id:"XYZ"[c.axis]})),...(kind==="mill"?spindleHandwheelPoints(kind):[]),...machineButtonPoints(kind).filter(c=>["clamp","unclamp","start","stop","preview"].includes(c.id))];}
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
 const margin=4,boxes=[],clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 for(const p of [...points].sort((a,b)=>(a.axis===undefined)-(b.axis===undefined)||a.v-b.v||a.u-b.u)){
  const w=p.axis===undefined?64:76,h=p.axis===undefined?50:100,x=p.u*width,y=p.v*height;
  let best=null,score=Infinity;
  for(let ring=0;ring<9;ring++)for(const [dx,dy] of ring===0?[[0,0]]:[[ring*42,0],[-ring*42,0],[0,-ring*44],[0,ring*44],[ring*42,-ring*44],[-ring*42,-ring*44],[ring*42,ring*44],[-ring*42,ring*44]]){
   const left=clamp(x+dx-w/2,margin,Math.max(margin,width-w-margin)),top=clamp(y+dy-h/2,margin,Math.max(margin,height-h-margin));
   const overlap=boxes.reduce((sum,b)=>sum+Math.max(0,Math.min(left+w,b.left+b.w+4)-Math.max(left,b.left-4))*Math.max(0,Math.min(top+h,b.top+b.h+4)-Math.max(top,b.top-4)),0);
   const cost=overlap*100+Math.hypot(left+w/2-x,top+h/2-y);if(cost<score){score=cost;best={...p,left,top,w,h};}
  }
  boxes.push(best);
 }
 return boxes;
}
export function installWorkshopHUD({container,canvas,getMachine,canUse,feed,action,onEnd}){
 const layer=document.createElement("div");layer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:19;overflow:hidden";layer.hidden=true;container.append(layer);
 const style=document.createElement("style");style.textContent=`
 .ue-workshop-hud{position:absolute;pointer-events:auto;box-sizing:border-box;color:#d9faff;background:#102a35e8;border:1px solid #79d6e5;border-radius:8px;display:grid;justify-items:center;align-content:center;gap:1px;font:600 11px system-ui;touch-action:none;user-select:none;-webkit-user-select:none}
 .ue-workshop-hud[hidden]{display:none!important}
 .ue-workshop-hud button{font:inherit;color:inherit;background:#234750;border:1px solid #79d6e5;border-radius:5px;touch-action:none;min-height:32px;width:100%}
 .ue-workshop-hud button:disabled{opacity:.4}
 .ue-workshop-hud-wheel{width:48px;height:48px;border-radius:50%;position:relative;background:repeating-conic-gradient(#93c2cc 0deg 2deg,#284955 2deg 30deg);border:1px solid #b1e5ef;touch-action:none;cursor:grab}
 .ue-workshop-hud-wheel span{position:absolute;inset:7px;border-radius:50%;background:#3e6370;transform:rotate(var(--r,0deg));pointer-events:none}
 .ue-workshop-hud-wheel span:before{content:"";position:absolute;width:4px;height:13px;background:#ffd078;top:2px;left:calc(50% - 2px);border-radius:2px}
 .ue-workshop-hud select{font:10px system-ui;max-width:70px;background:#17353e;color:#e1faff;border:0}
 `;layer.append(style);
 const labels={lathe:"旋盤",mill:"フライス",clamp:"固定",unclamp:"解除",start:"始動",stop:"停止",preview:"検査"},nodes=new Map();let drag=null,visible=new Set();
 function cancel(){if(!drag)return;const d=drag;drag=null;if(d.wheel.hasPointerCapture?.(d.pointer))d.wheel.releasePointerCapture(d.pointer);onEnd(d.kind);}
 function clear(){visible.clear();cancel();layer.hidden=true;for(const node of nodes.values())node.el.hidden=true;}
 function create(p){const el=document.createElement("div");el.className="ue-workshop-hud";el.style.width=p.w+"px";el.style.height=p.h+"px";const title=document.createElement("span");title.textContent=labels[p.kind]+(p.axis===undefined?"":" "+p.id);el.append(title);const key=p.kind+":"+p.id;const node={el};nodes.set(key,node);layer.append(el);
  for(const type of ["pointerdown","pointermove","pointerup","pointercancel","click","touchstart","touchmove","touchend","wheel","keydown"])el.addEventListener(type,e=>e.stopPropagation());
  if(p.axis===undefined){const button=document.createElement("button");button.type="button";button.textContent=labels[p.id];if(p.id==="stop")button.style.color="#ffaaa7";if(p.id==="start")button.style.color="#aaffca";el.append(button);node.button=button;button.onclick=()=>{if(visible.has(key)&&canUse(p.kind))action(p.kind,p.id);};return node;}
  const wheel=document.createElement("div"),rotor=document.createElement("span"),out=document.createElement("output"),rate=document.createElement("select");wheel.className="ue-workshop-hud-wheel";wheel.tabIndex=0;wheel.setAttribute("role","slider");wheel.setAttribute("aria-label",labels[p.kind]+p.id+"軸");wheel.setAttribute("aria-valuemin","-100");wheel.setAttribute("aria-valuemax","100");wheel.append(rotor);for(const n of DIAL_RATES)rate.append(new Option(n+(p.axis>=5?"°/回":"mm/回"),n));rate.value="10";el.append(wheel,out,rate);Object.assign(node,{wheel,out,rate});
  wheel.addEventListener("pointerdown",e=>{if(drag||!visible.has(key)||!canUse(p.kind)||e.button!==0)return;e.preventDefault();const rect=wheel.getBoundingClientRect(),a=dialAngle(e.clientX,e.clientY,rect);if(a===null)return;wheel.setPointerCapture(e.pointerId);drag={key,kind:p.kind,wheel,pointer:e.pointerId,angle:a,rect,rate:Number(rate.value)};});
  wheel.addEventListener("pointermove",e=>{if(drag?.pointer!==e.pointerId||drag.key!==key)return;e.preventDefault();if(!visible.has(key)||!canUse(p.kind)){cancel();return;}const a=dialAngle(e.clientX,e.clientY,drag.rect),d=dialFeed(drag.angle,a,drag.rate);drag.angle=a;if(d)feed(p.kind,p.axis,d);});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])wheel.addEventListener(ev,e=>{if(drag?.pointer===e.pointerId&&drag.key===key)cancel();});
  wheel.addEventListener("keydown",e=>{const d=["ArrowRight","ArrowUp"].includes(e.key)?1:["ArrowLeft","ArrowDown"].includes(e.key)?-1:0;if(d&&visible.has(key)&&canUse(p.kind)){e.preventDefault();feed(p.kind,p.axis,d*Number(rate.value)/20);onEnd(p.kind);}});
  rate.addEventListener("change",cancel);return node;
 }
 function update(points){if(!points?.length){clear();return;}const rect=container.getBoundingClientRect(),screen=(canvas??container).getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h){clear();return;}
  const items=layoutControls(points.map(p=>({...p,u:(screen.left-rect.left+p.u*screen.width)/w,v:(screen.top-rect.top+p.v*screen.height)/h})),w,h);
  visible=new Set(items.map(p=>p.kind+":"+p.id));if(drag&&!visible.has(drag.key))cancel();layer.hidden=false;
  for(const [key,node] of nodes)node.el.hidden=!visible.has(key);
  for(const p of items){const key=p.kind+":"+p.id,node=nodes.get(key)??create(p),m=getMachine(p.kind);node.el.hidden=false;
   if(drag?.key!==key){node.el.style.left=p.left+"px";node.el.style.top=p.top+"px";}
   if(node.wheel){const v=p.axis===5?m.aAngle:p.axis===6?m.cAngle:m.position[p.axis];node.wheel.style.setProperty("--r",v/Number(node.rate.value)*360+"deg");node.wheel.setAttribute("aria-valuenow",String(v));node.out.textContent=v.toFixed(3)+(p.axis>=5?"°":"");}
   else node.button.disabled=!canUse(p.kind)||(p.id==="start"?(m.running||!m.clamped||!m.count()):p.id==="stop"?!m.running:p.id==="clamp"?(m.clamped||m.running):p.id==="preview"?(m.clamped||m.running||!m.count()):(!m.clamped||m.running));
  }
 }
 window.addEventListener("blur",clear);
 return {update,clear,get dragging(){return !!drag;}};
}
