import {EXPRESSION_LABELS} from "./avatar-expression.mjs?v=portrait21";
import {pulse} from "./avatar-acting.mjs?v=portrait20";
import {speechTrack} from "./social-voice/lip-sync.mjs?v=viseme5";

// Use the same Japanese visemes as the crew. Leading and trailing rests
// close the mouth across the loop. A fixed pose clock keeps the head still.
const vowels=speechTrack("、あー、いー、うー、えー、おー。",.86);
const duration=2.8;
export class PointMotionClock{
 constructor(){this.reset();}
 reset(){
  this.expression="neutral";this.blink=false;this.mouth="rest";
  this.open=.5;this.frozen=false;this.restart();
 }
 get animated(){return this.blink||this.mouth==="talk"||this.mouth==="cycle";}
 restart(){this.t=0;this.last=null;this.paused=false;}
 pause(flag){this.paused=flag;this.last=null;}
 freeze(flag){
  // A temporary pointer hold must not overwrite the user's pause state.
  if(this.frozen!==flag){this.frozen=flag;this.last=null;}
 }
 seek(fraction){
  const u=Math.max(0,Math.min(1,fraction));
  if(this.mouth==="manual")this.open=u;
  else{this.pause(true);this.t=u*duration;}
 }
 frame(now){
  const running=this.animated&&!this.frozen&&!this.paused;
  // Ignore suspension gaps and avoid skipping an entire eyelid stroke
  // on slow preview devices. No timer runs independently of the renderer.
  const dt=running&&this.last!==null?Math.max(0,Math.min(.10,(now-this.last)/1000)):0;
  this.last=running?now:null;
  if(dt>0)this.t=(this.t+dt)%duration;
  const t=this.t;
  const opts={pointPreview:true,motion:"idle",time:0,expression:this.expression,
   previewBlink:this.blink?pulse(t,.25,.365,.46,.65):0,
   previewOpen:this.mouth==="manual"?this.open:this.mouth==="cycle"?pulse(t,.05,1.1,1.48,2.64):null,
   viseme:this.mouth==="talk"?vowels.sample(t):null};
  return {opts,dt,running};
 }
}

const css=`
#avatar-v10-dialog .point-motion{display:none}
#avatar-v10-dialog.point-editing .avatar-v10-preview>.point-motion{
 display:grid;gap:3px;color:#cce4ef;min-width:0;font-size:12px}
#avatar-v10-dialog .point-motion>div{display:grid;gap:5px;align-items:center;grid-template-columns:minmax(0,1fr) 56px minmax(0,1.2fr)}
#avatar-v10-dialog .point-motion .pm-timeline{grid-template-columns:68px minmax(0,1fr) 48px}
#avatar-v10-dialog .point-motion [hidden]{display:none!important}
#avatar-v10-dialog .point-motion :is(button,select){min-width:0;min-height:34px;padding:4px 5px;
 font-size:13px;box-sizing:border-box;white-space:nowrap;border-color:#517890}
#avatar-v10-dialog .point-motion button[aria-pressed=true]{background:#1b595f;border-color:#77e5d7}
#avatar-v10-dialog .point-motion input{margin:0;width:100%;min-width:0;height:32px;accent-color:#89e5d6}
#avatar-v10-dialog .point-motion .pm-value{font-variant-numeric:tabular-nums;text-align:right;color:#a4f1e1}
@media(max-width:690px){#avatar-v10-dialog .point-motion select{font-size:16px}}
`;
export function createPointMotion(redraw){
 const clock=new PointMotionClock();
 const element=document.createElement("section");
 element.className="point-motion";
 element.setAttribute("aria-label","表情と動作のプレビュー");
 element.innerHTML=`<style>${css}</style>
 <div>
  <select data-expression aria-label="表情"></select>
  <button type="button" data-blink aria-pressed="false">瞬き</button>
  <select data-mouth aria-label="口の動き">
   <option value="rest">口・表情連動</option>
   <option value="talk">あいうえお</option>
   <option value="cycle">口の開閉</option>
   <option value="manual">開き幅を指定</option>
  </select>
 </div>
 <div class="pm-timeline" hidden>
  <button type="button" data-play>一時停止</button><span hidden>口の開き</span>
  <input type="range" min="0" max="1000" step="1">
  <span class="pm-value"></span>
 </div>`;
 const find=s=>element.querySelector(s);
 const expression=find("[data-expression]"),blink=find("[data-blink]"),mouth=find("[data-mouth]");
 const timeline=find(".pm-timeline"),play=find("[data-play]"),label=find(".pm-timeline span"),
  slider=find("input"),value=find(".pm-value");
 for(const [id,name] of Object.entries(EXPRESSION_LABELS)){
  if(id!=="auto")expression.add(new Option(id==="neutral"?"表情・自然":name,id));
 }
 function position(){
  const manual=clock.mouth==="manual";
  const pos=Math.round(1000*(manual?clock.open:clock.t/duration));
  const text=manual?Math.round(pos/10)+"%":clock.t.toFixed(2)+" 秒";
  slider.value=String(pos);
  slider.setAttribute("aria-valuetext",text);
  value.textContent=text;
 }
 function refresh(){
  expression.value=clock.expression;mouth.value=clock.mouth;
  blink.setAttribute("aria-pressed",String(clock.blink));
  const manual=clock.mouth==="manual";
  timeline.hidden=!manual&&!clock.animated;
  play.hidden=!clock.animated;label.hidden=clock.animated;
  play.textContent=clock.paused?"再生":"一時停止";
  slider.setAttribute("aria-label",manual?"口の開き":"再生位置");
  position();
 }
 expression.addEventListener("change",()=>{clock.expression=expression.value;redraw();});
 mouth.addEventListener("change",()=>{clock.mouth=mouth.value;clock.restart();refresh();redraw();});
 blink.addEventListener("click",()=>{clock.blink=!clock.blink;clock.restart();refresh();redraw();});
 play.addEventListener("click",()=>{clock.pause(!clock.paused);refresh();redraw();});
 slider.addEventListener("input",()=>{clock.seek(slider.valueAsNumber/1000);refresh();redraw();});
 refresh();
 return {element,
  frame(now){
   const sample=clock.frame(now);
   if(sample.running&&clock.mouth!=="manual")position();
   return sample;
  },
  freeze(flag){
   clock.freeze(flag);
   if(!flag&&clock.animated&&!clock.paused)redraw();
  },
  reset(){clock.reset();refresh();}
 };
}
