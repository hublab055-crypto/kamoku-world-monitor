import {partControls,rangeText} from "./avatar-review-parameters.mjs?v=trio23-rin41c";
import {createPointPanel} from "./avatar-point-panel.mjs?v=points3";
import {exportFaceText,importFaceText} from "./avatar-point-text.mjs?v=points3";
import {pointLimits} from "./avatar-point-data.mjs?v=points3";
import {createPointMotion} from "./avatar-point-motion.mjs?v=points3";
import {createPointOverlay} from "./avatar-point-overlay.mjs?v=points3";

// Shared by the roster editor and the independent Rin fitting room.
// Keep the point handles alive across frames (pointer capture and per-part undo).
export function installPointEditor({dialog,trial,read,edit,importFit,view,redraw,save,reference,onReturn}){
 const $=selector=>dialog.querySelector(selector);
 const title=$("#avatar-v10-title"),defaultTitle=title.textContent;
 const open=document.createElement("button");
 open.id="avatar-point-open";open.type="button";open.textContent="顔を点で調整（目・鼻・唇・輪郭・頬・眉）";
 $("select[name=model]").closest("label").after(open);
 const views=document.createElement("div");views.className="point-views";
 views.innerHTML=`<button type="button" data-angle="0">正面</button><button type="button" data-angle="30">斜め</button>
  <button type="button" data-angle="85">横顔</button><button type="button" data-before aria-pressed="false">調整前を見る</button>`;
 const canvas=$(".avatar-v10-preview canvas"),motion=createPointMotion(redraw);
 let currentPanel=null,chartOnly=false;
 const overlay=createPointOverlay(canvas,{panel:()=>currentPanel,freeze:motion.freeze,redraw});
 overlay.element.after(views);
 views.after(motion.element);
 const scale=document.createElement("div");scale.className="point-scale";
 for(const [name,sign] of [["拡大",1],["縮小",-1]]){
  const button=document.createElement("button");button.type="button";button.textContent=sign>0?"＋":"−";
  button.setAttribute("aria-label",name);
  button.addEventListener("click",()=>view(null,zoom=>zoom+.15*sign));scale.append(button);
 }
 const options=document.createElement("div");options.className="point-options";
 options.innerHTML=`<button type="button" data-wide aria-pressed="false">顔全体</button>
 <button type="button" data-hair aria-pressed="false">髪を隠す</button>
 <button type="button" data-dots aria-pressed="false">点を隠す</button>`;
 const dots=options.querySelector("[data-dots]");
 const help=document.createElement("div");help.className="point-help";
 motion.element.after(help);
 views.after(scale,options);
 const hair=options.querySelector("[data-hair]"),wide=options.querySelector("[data-wide]");
 function toggle(button,enabled){
  button.setAttribute("aria-pressed",String(enabled));
  if(button===hair)button.textContent=enabled?"髪を表示":"髪を隠す";
  else if(button===dots)button.textContent=enabled?"点を表示":"点を隠す";
  else button.textContent=enabled?"部分を見る":"顔全体";
 }
 const pressed=button=>button.getAttribute("aria-pressed")==="true";
 dots.addEventListener("click",()=>{
  toggle(dots,!pressed(dots));overlay.clear();setComparison(false);redraw();
 });
 hair.addEventListener("click",()=>{toggle(hair,!pressed(hair));redraw();});
 wide.addEventListener("click",()=>{toggle(wide,!pressed(wide));view(null,1.35);});
 const work=document.createElement("section");work.className="point-work";
 work.innerHTML=`<div class="point-slot"></div>
 <details class="point-proportions"><summary></summary><div></div></details>
 <div class="point-actions">
  <button type="button" data-copy>設定をコピー</button>
  <button type="button" data-paste aria-expanded="false">貼り付け</button>
  <button type="button" data-save></button>
 </div>
 <div class="point-message" role="status"></div>
 <div class="point-exchange" hidden>
  <textarea rows="3" maxlength="16000" aria-label="顔設定テキスト" placeholder="UE-FACE/1 の設定をここに貼り付け" spellcheck="false" autocorrect="off" autocapitalize="off"></textarea>
  <button type="button" data-import>読み込む</button>
 </div>
 <small></small>`;
 $(".avatar-v10-grid").append(work);
 const message=$(".point-message"),text=$(".point-exchange textarea"),exchange=$(".point-exchange");
 const before=views.querySelector("[data-before]"),paste=work.querySelector("[data-paste]");
 const back=document.createElement("button");back.type="button";back.className="point-back";back.textContent="編集に戻る";
 if(!trial)title.after(back);
 dialog.classList.toggle("point-trial",trial);
 const saveButton=work.querySelector("[data-save]");
 saveButton.textContent=trial?"端末に保存":"保存して反映";
 work.querySelector("small").textContent=trial?
  "試作用です。「端末に保存」で次回も続きから調整できます。ゲーム内の凛には影響しません。":
  "点の移動量と顔・髪の設定をコピーできます。同じモデルで読み込めます。";
 let active=false,comparing=false,group="eye",timer=0,base=null;
 function setComparison(flag){
  if(flag)overlay.clear();
  comparing=flag;
  before.setAttribute("aria-pressed",String(flag));
  before.textContent=flag?"編集中に戻る":"調整前を見る";
 }
 function change(next){
  edit(next);setComparison(false);message.textContent="";
  // Keep copy/save synchronous and coalesce repeated GPU buffer updates.
  if(!timer)timer=setTimeout(()=>{timer=0;redraw();},75);
 }
 const details=$(".point-proportions");
 // Global sliders and local landmarks share one preset. Resetting either
 // layer must not discard the other layer or its per-part undo stack.
 function proportions(){
  const labels={eye:"目",nose:"鼻",lip:"唇",contour:"輪郭",cheek:"頬",brow:"眉"};
  const part=({contour:"face",cheek:"face",lip:"mouth"})[group]||group;
  const fields=partControls[part].controls.filter(({key})=>part!=="face"||((key==="cheekDepth")===(group==="cheek")));
  details.querySelector("summary").textContent=labels[group]+"の全体調整（"+fields.length+"項目）";
  const list=details.querySelector("div");
  list.replaceChildren();
  for(const {key,label,min,max} of fields){
   const row=document.createElement("label"),slider=document.createElement("input"),out=document.createElement("output");
   slider.type="range";slider.min=min;slider.max=max;slider.step=1;slider.value=read().appearance[key];
   slider.setAttribute("aria-label",labels[group]+"・"+label);
   function refresh(){
    out.value=rangeText(key,slider.valueAsNumber);
    slider.setAttribute("aria-valuetext",out.value);
   }
   slider.addEventListener("input",()=>{
    change({...read(),appearance:{...read().appearance,[key]:slider.valueAsNumber}});
    refresh();
   });
   refresh();row.append(label,slider,out);list.append(row);
  }
  const reset=document.createElement("button");
  reset.type="button";reset.textContent="この全体調整を戻す";
  reset.addEventListener("click",()=>{
   const appearance={...read().appearance};
   for(const {key} of fields)appearance[key]=base.appearance[key];
   change({...read(),appearance});proportions();
  });
  list.append(reset);
 }
 function fallback(){
  if(!active||chartOnly)return;
  chartOnly=true;overlay.clear();dots.disabled=true;
  help.textContent="顔の点を表示できないため、下の模式図で調整できます。";
  currentPanel.showChart();
 }
 let lastAngle=0;
 function instruction(angle){
  lastAngle=angle;
  if(chartOnly||!currentPanel)return;
  const [x,,z]=pointLimits(currentPanel.pointSelection().key);
  const side=Math.abs(angle)>1.46,front=Math.abs(angle)<.08;
  const axes=!z?(side?"上下で高さを調整":"左右で幅を調整"):
   front?(x?"左右で幅を調整":"上下で高さを調整"):
   side||!x?"左右で奥行きを調整":"左右で幅と奥行きを調整";
  const tip=comparing?"調整前を表示中":pressed(dots)?"点を非表示中":axes;
  const hint=tip+"　·　点のない場所で回転";
  if(help.textContent!==hint)help.textContent=hint;
 }
 function panel(){
  proportions();
  overlay.clear();
  currentPanel=createPointPanel({points:read().points,group,direct:true,
   onSelect(){overlay.highlight();instruction(lastAngle);},
   onGroup(next){
    if(group!==next){overlay.clear();group=next;proportions();view(null,1.35);}
   },
   onChange(points){change({...read(),points});}
  });
  $(".point-slot").replaceChildren(currentPanel);
  if(chartOnly)currentPanel.showChart();
 }
 function showExchange(show){
  exchange.hidden=!show;paste.setAttribute("aria-expanded",String(show));
  if(show){text.focus();text.select();}
 }
 function setActive(value){
  overlay.dispose();motion.reset();chartOnly=false;dots.disabled=false;toggle(dots,false);
  active=value;
  clearTimeout(timer);timer=0;
  dialog.classList.toggle("point-editing",value);
  title.textContent=value?(trial?"凛  /  顔の調整":"顔の調整"):defaultTitle;
  showExchange(false);text.value="";message.textContent="";
  setComparison(false);
  toggle(wide,false);toggle(hair,false);details.open=false;
  if(value){
   group="eye";base={...reference(),points:undefined};
   panel();view(0,1.35);
  }
  else{
   $(".point-slot").replaceChildren();currentPanel=null;base=null;view(0,1);
   if(dialog.open)onReturn();
  }
  dialog.scrollTop=0;
 }
 open.addEventListener("click",()=>setActive(true));
 back.addEventListener("click",()=>{setActive(false);open.focus();});
 views.querySelectorAll("[data-angle]").forEach(b=>b.addEventListener("click",()=>view(Number(b.dataset.angle)*Math.PI/180)));
 before.addEventListener("click",()=>{setComparison(!comparing);redraw();});
 saveButton.addEventListener("click",()=>{
  const stored=save();
  if(trial)message.textContent=stored?"この端末に保存しました。":"保存できませんでした。設定をコピーしてください。";
 });
 paste.addEventListener("click",()=>{
  message.textContent="";text.value="";showExchange(exchange.hidden);
 });
 work.querySelector("[data-copy]").addEventListener("click",async()=>{
  const value=exportFaceText(read());
  try{
   await navigator.clipboard.writeText(value);
   message.textContent="設定をコピーしました。チャットに貼り付けてください。";showExchange(false);
  }catch{
   text.value=value;showExchange(true);text.setSelectionRange(0,value.length);
   message.textContent="下のテキストを全選択し、コピーしてください。";
  }
 });
 work.querySelector("[data-import]").addEventListener("click",()=>{
  try{
   importFit(importFaceText(text.value,read()));
   setComparison(false);panel();showExchange(false);redraw();
   message.textContent="設定を読み込みました。";
  }catch(e){message.textContent=e.message;}
 });
 return {
  get active(){return active;},
  get dragging(){return overlay.dragging;},
  fallback,
  frame(now,angle,scale,focal){
   const frame=motion.frame(now);
   if(!chartOnly){
    instruction(angle);
    if(!comparing&&!pressed(dots))frame.opts.capturePoints=overlay.capture(group,angle,scale,focal);
   }
   return frame;
  },
  finish(frame){
   if(frame.opts.capturePoints&&!overlay.found)fallback();
   if(frame.running)redraw();
  },
  get group(){return pressed(wide)?"full":group;},
  get hideHair(){return pressed(hair);},
  get fit(){return comparing?base:read();},
  set disabled(flag){open.hidden=flag;},
  start(){setActive(true);},
  close(){if(active)setActive(false);}
 };
}
