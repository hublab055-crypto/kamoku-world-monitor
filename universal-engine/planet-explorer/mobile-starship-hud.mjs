/** Touch-only cockpit switch bank. The original flight levers and stick remain the flight controls. */
export function installMobileStarshipHUD({getVoyage,getCombat,isVR,onHatch,onLaunch,openRadio,notify=()=>{},doc=document}){
 const root=doc.getElementById("space-flight");
 if(!root)return {update(){}};
 const style=doc.createElement("style");
 style.textContent=`
 #mobile-starship-hud{display:none}
 @media(pointer:coarse),(max-width:900px){
 #mobile-starship-hud:not([hidden]){display:block;position:absolute;left:calc(8px + env(safe-area-inset-left,0px));top:calc(58px + env(safe-area-inset-top,0px));z-index:310;max-width:min(290px,46vw);color:#e2faff;pointer-events:auto;font-size:12px}
 #mobile-starship-hud button{font-size:11px;min-height:36px;padding:4px 6px;border:1px solid #6599ad;background:#112b40ed;color:#e2faff;border-radius:5px;touch-action:manipulation}
 #mobile-starship-hud button[aria-pressed="true"]{background:#164d48;border-color:#81e6c6;color:#caffec}
 #mobile-starship-hud button:disabled{opacity:.45}
 #mobile-starship-hud .switch-body{margin-top:4px;padding:5px;background:#071927ed;border:1px solid #6599ad;border-radius:7px;max-height:35vh;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
 #mobile-starship-hud .switch-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
 #mobile-starship-hud .radio-dial{display:grid;grid-template-columns:36px 1fr 36px;gap:4px;align-items:center;margin-top:5px;text-align:center}
 #mobile-starship-hud .radio-knob{grid-column:2;justify-self:center;width:46px;height:46px;border-radius:50%;background:repeating-conic-gradient(#426679 0deg 8deg,#173449 8deg 15deg);border:2px solid #8ab4c5;touch-action:none;position:relative;cursor:grab}
 #mobile-starship-hud .radio-knob:after{content:"";position:absolute;inset:5px 19px 22px;background:#b9fff0;transform-origin:50% 18px;transform:rotate(var(--dial-angle,0deg));border-radius:2px}
 #mobile-starship-hud output{font:600 12px monospace;color:#a3f1df}
 #mobile-starship-hud .radio-dial input{grid-column:1/-1;width:100%;margin:0;touch-action:pan-y}
 @media(max-width:480px) and (orientation:portrait){#mobile-starship-hud:not([hidden]){max-width:55vw}}
 }`;
 doc.head.append(style);
 const panel=doc.createElement("section");panel.id="mobile-starship-hud";panel.hidden=true;
 panel.setAttribute("aria-label","宇宙船スマホ操縦スイッチ");
 panel.innerHTML='<button type="button" data-expand aria-expanded="false">⚙ 操縦スイッチ</button><div class="switch-body" hidden><div class="switch-grid"></div><div class="radio-dial"><button type="button" data-step="-1" aria-label="通信周波数を下げる">−</button><output aria-live="polite"></output><button type="button" data-step="1" aria-label="通信周波数を上げる">＋</button><button type="button" class="radio-knob" aria-label="通信周波数ダイヤル（ドラッグで調整）"></button><input type="range" min="118000" max="136975" step="25" aria-label="通信周波数 MHz"></div></div>';
 root.append(panel);
 const body=panel.querySelector(".switch-body"),expand=panel.querySelector("[data-expand]"),grid=panel.querySelector(".switch-grid"),range=panel.querySelector("input"),out=panel.querySelector("output");
 let last=null;
 const knob=panel.querySelector(".radio-knob");
 let dialPointer=null,dialStart=0,dialFrequency=0;
 knob.addEventListener("pointerdown",e=>{
  if(knob.disabled||dialPointer!==null||e.button!==0)return;
  e.preventDefault();dialPointer=e.pointerId;dialStart=e.clientY;dialFrequency=getVoyage().radioFrequencyKHz;knob.setPointerCapture(e.pointerId);
 });
 knob.addEventListener("pointermove",e=>{if(e.pointerId===dialPointer)tune(dialFrequency+Math.round((dialStart-e.clientY)/4)*25);});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])knob.addEventListener(event,e=>{if(e.pointerId===dialPointer)dialPointer=null;});
 knob.addEventListener("keydown",e=>{if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();tune(getVoyage().radioFrequencyKHz+25*(["ArrowUp","ArrowRight"].includes(e.key)?1:-1));});
 expand.onclick=()=>{body.hidden=!body.hidden;expand.setAttribute("aria-expanded",String(!body.hidden));};
 const commands=[
 ["power","電源",v=>v.powerOn,v=>!v.isGrounded(),v=>v.setPower(!v.powerOn)],
 ["engine","エンジン",v=>v.engineRunning,v=>!v.isGrounded()||!v.powerOn,v=>v.setEngineRunning(!v.engineRunning)],
 ["hatch",v=>v.hatchOpen?"ハッチ 開":"ハッチ 閉",v=>v.hatchOpen,v=>!v.canOpenHatch()||v.hatchLocked,()=>onHatch()],
 ["lock","ハッチロック",v=>v.hatchLocked,v=>!v.canOpenHatch()||v.hatchOpen,v=>v.setHatchLocked(!v.hatchLocked)],
 ["gear",v=>"着陸脚 "+({auto:"AUTO",up:"格納",down:"展開"}[v.gearMode]),v=>v.gearDown,v=>!v.powerOn,v=>v.cycleGear()],
 ["horizon","ホライゾン",v=>v.horizon,v=>!v.powerOn||v.status!=="atmosphere",v=>{v.horizon=!v.horizon;}],
 ["fire","自動火器管制",(v,c)=>c?.autoFire, (v,c)=>!v.powerOn||!c,(v,c)=>{c.autoFire=!c.autoFire;v.autoFire=c.autoFire;}],
 ["target","自動ロックオン",(v,c)=>c?.fireControl,(v,c)=>!v.powerOn||!c,(v,c)=>{c.fireControl=!c.fireControl;v.autoLockOn=c.fireControl;}],
 ["auto","自動航行",v=>v.autopilot,v=>!v.engineRunning||!(v.canTranslate||v.status==="atmosphere"),v=>v.setAutopilot(!v.autopilot)],
 ["radio","通信",v=>v.radioEnabled,v=>!v.powerOn,v=>{v.radioEnabled=!v.radioEnabled;}],
 ["channel","交信メニュー",null,v=>!v.powerOn||!v.radioEnabled,()=>openRadio()],
 ["launch","離陸",null,v=>!v.isGrounded()||!v.engineRunning||v.hatchOpen,()=>onLaunch()]
 ];
 const buttons=commands.map(([id,label,pressed,disabled,run])=>{
  const b=doc.createElement("button");b.type="button";b.dataset.switch=id;grid.append(b);
  b.onclick=()=>{const v=getVoyage(),c=getCombat();if(!v?.seated||isVR()||disabled(v,c))return;const result=run(v,c);if(result?.message)notify(result.message);update();};
  return b;
 });
 function tune(n){const v=getVoyage();if(v?.seated&&!isVR()&&v.powerOn&&v.radioEnabled){v.radioFrequencyKHz=Math.max(118000,Math.min(136975,Math.round(n/25)*25));update();}}
 range.oninput=()=>tune(Number(range.value));
 for(const b of panel.querySelectorAll("[data-step]"))b.onclick=()=>tune((getVoyage()?.radioFrequencyKHz??121500)+25*Number(b.dataset.step));
 function update(){
  const v=getVoyage();panel.hidden=!v?.active||!v.seated||v.isCrewTest||isVR();
  if(panel.hidden||last!==v){body.hidden=true;expand.setAttribute("aria-expanded","false");last=v;}
  if(panel.hidden)return;
  const c=getCombat();
  commands.forEach(([id,label,pressed,disabled],i)=>{const b=buttons[i],on=pressed?Boolean(pressed(v,c)):false;
   const name=typeof label==="function"?label(v):label;
   const title=pressed&&typeof label!=="function"?name+" "+(on?"ON":"OFF"):name;
   if(b.textContent!==title)b.textContent=title;
   if(pressed)b.setAttribute("aria-pressed",String(on));
   b.disabled=Boolean(disabled(v,c));
  });
  const freq=v.radioFrequencyKHz;
  range.value=String(freq);range.disabled=!v.powerOn||!v.radioEnabled;
  knob.disabled=range.disabled;knob.style.setProperty("--dial-angle",(-135+270*(freq-118000)/18975)+"deg");
  for(const b of panel.querySelectorAll("[data-step]"))b.disabled=range.disabled;
  const display=(freq/1000).toFixed(3)+" MHz";
  if(out.textContent!==display)out.textContent=display;
 }
 return {update};
}
