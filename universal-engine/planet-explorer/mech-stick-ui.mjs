// Two independent pointer-captured game sticks, with reset on cancellation.
export function installMechSticks(host){
 const root=document.createElement("div");root.id="mech-sticks";root.hidden=true;
 root.style.cssText="position:absolute;inset:0;z-index:3613;pointer-events:none";
 root.innerHTML='<style>#mech-sticks[hidden]{display:none!important}#mech-sticks .ms{position:absolute;bottom:calc(110px + env(safe-area-inset-bottom,0px));width:74px;text-align:center;pointer-events:auto;touch-action:none;color:#e8feff;font:600 12px system-ui;text-shadow:0 1px 3px #000}#mech-sticks .ms-ring{width:68px;height:68px;border:2px solid #8ce2eb;border-radius:50%;display:grid;place-items:center;background:#0c3048ad;touch-action:none}#mech-sticks .ms-nub{width:23px;height:23px;border-radius:50%;background:#b5f4efb9;border:1px solid white;pointer-events:none}@media(max-height:500px){#mech-sticks .ms{bottom:calc(62px + env(safe-area-inset-bottom,0px))}}.mech-piloting #stick-area,.mech-piloting #space-flight .flight-touch-pad,.mech-piloting #space-flight .flight-look-pad{visibility:hidden!important}</style><div class="ms" data-move style="left:12px"><div class="ms-ring"><div class="ms-nub"></div></div><span data-axis>移動</span></div><div class="ms" data-aim style="right:12px"><div class="ms-ring"><div class="ms-nub"></div></div>旋回・照準</div>';
 host.append(root);const state={move:{x:0,y:0},aim:{x:0,y:0}},resetters=[];
 for(const key of ["move","aim"]){
  const pad=root.querySelector("[data-"+key+"]"),ring=pad.querySelector(".ms-ring"),nub=pad.querySelector(".ms-nub");let pointer=null;
  const reset=()=>{pointer=null;state[key]={x:0,y:0};nub.style.transform="";};resetters.push(reset);
  const update=e=>{const b=ring.getBoundingClientRect(),r=Math.max(1,b.width*.34);const x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r,n=Math.max(1,Math.hypot(x,y));state[key]={x:x/n,y:y/n};nub.style.transform="translate("+x/n*r+"px,"+y/n*r+"px)";};
  pad.addEventListener("pointerdown",e=>{if(pointer!==null||root.hidden)return;e.stopPropagation();e.preventDefault();pointer=e.pointerId;pad.setPointerCapture?.(pointer);update(e);});
  pad.addEventListener("pointermove",e=>{if(pointer===e.pointerId){e.stopPropagation();e.preventDefault();update(e);}});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(event,e=>{if(pointer===e.pointerId){e.stopPropagation();reset();}});
 }
 const reset=()=>resetters.forEach(f=>f());
 return {reset,flight(on){const label=root.querySelector("[data-axis]"),name=on?"昇降・左右":"移動";if(label.textContent!==name)label.textContent=name;},setVisible(visible){root.hidden=!visible;host.classList?.toggle("mech-piloting",visible);if(!visible)reset();},input(){const dead=v=>Math.abs(v)<.12?0:v;return {forward:dead(-state.move.y),side:dead(state.move.x),turn:dead(state.aim.x),look:dead(-state.aim.y),active:Math.hypot(state.move.x,state.move.y,state.aim.x,state.aim.y)>.12};}};
}
