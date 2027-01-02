import {createPointPanel} from "./avatar-point-panel.mjs?v=points1";
import {exportFaceText,importFaceText} from "./avatar-point-text.mjs?v=points1";

// Shared by the roster editor and the independent Rin fitting room.
// Keep the point handles alive across frames (pointer capture and per-part undo).
export function installPointEditor({dialog,trial,read,edit,importFit,view,redraw,save}){
 const $=selector=>dialog.querySelector(selector);
 const title=$("#avatar-v10-title"),defaultTitle=title.textContent;
 const open=document.createElement("button");
 open.id="avatar-point-open";open.type="button";open.textContent="目・鼻・唇を点で調整";
 $("select[name=model]").closest("label").after(open);
 const views=document.createElement("div");views.className="point-views";
 views.innerHTML=`<button type="button" data-angle="0">正面</button><button type="button" data-angle="30">斜め</button>
  <button type="button" data-angle="85">横顔</button><button type="button" data-before aria-pressed="false">調整前を見る</button>`;
 $(".avatar-v10-preview canvas").after(views);
 const scale=document.createElement("div");scale.className="point-scale";
 for(const [name,sign] of [["拡大",1],["縮小",-1]]){
  const button=document.createElement("button");button.type="button";button.textContent=sign>0?"＋":"−";
  button.setAttribute("aria-label",name);
  button.addEventListener("click",()=>view(null,zoom=>zoom+.15*sign));scale.append(button);
 }
 views.after(scale);
 const work=document.createElement("section");work.className="point-work";
 work.innerHTML=`<div class="point-slot"></div>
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
  comparing=flag;
  before.setAttribute("aria-pressed",String(flag));
  before.textContent=flag?"編集中に戻る":"調整前を見る";
 }
 function panel(){
  base={...read(),points:undefined};
  $(".point-slot").replaceChildren(createPointPanel({points:read().points,group,
   onGroup(next){group=next;redraw();},
   onChange(points){
    edit({...read(),points});
    setComparison(false);message.textContent="";
    // The sparse data is ready for copy/save immediately. Coalesce expensive
    // mesh rebuilds without delaying visual feedback until touchend.
    if(!timer)timer=setTimeout(()=>{timer=0;redraw();},75);
   }
  }));
 }
 function showExchange(show){
  exchange.hidden=!show;paste.setAttribute("aria-expanded",String(show));
  if(show){text.focus();text.select();}
 }
 function setActive(value){
  active=value;
  clearTimeout(timer);timer=0;
  dialog.classList.toggle("point-editing",value);
  title.textContent=value?(trial?"凛  /  輪郭の調整":"輪郭の調整"):defaultTitle;
  showExchange(false);text.value="";message.textContent="";
  setComparison(false);
  if(value){group="eye";panel();view(0,1.35);}
  else{$(".point-slot").replaceChildren();base=null;view(0,1);}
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
  get group(){return group;},
  get fit(){return comparing?base:read();},
  set disabled(flag){open.hidden=flag;},
  start(){setActive(true);},
  close(){if(active)setActive(false);}
 };
}
