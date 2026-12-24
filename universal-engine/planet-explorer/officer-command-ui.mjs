import {installOfficerRTS,officerBriefing} from "./officer-rts.mjs?v=20261224-officer-rts";
// The captain must be beside the actual navigator: no remote commands from
// another ship, a crew test, a seated pilot, or an inaccessible deck.
export function canOpenOfficerCommand(v){
 const i=v?.interior;
 return !!(v?.active&&v.kind==="surface-to-surface"&&!v.isCrewTest&&!v.carrierDocking?.visitor&&!v.seated&&
  i?.mode==="interior"&&!i.seated&&!i.buggyMounted&&
  i.nearCrew?.().some(m=>m.id==="navigator"));
}
// Assignment switches the real actor's duty and lets the existing collision-
// aware walking and fire controller take over. Never duplicate or teleport it.
export function assignOfficerCompanion(v,task){
 if(!canOpenOfficerCommand(v))return {ok:false,message:"副官に近づいてから指示してください"};
 const i=v.interior,m=i.crew.find(c=>c.id==="companion"),d=i.duties;
 if(!m||!d||m.securityManaged||m.deck!=="upper"||i.deck!=="upper"||
    i.greetings?.pair?.member===m||i.greetings?.formal?.member===m)
  return {ok:false,message:"同行者が別の動作中です"};
 if(!["follow","fire","standby"].includes(task))return {ok:false,message:"任務が不明です"};
 i.routine?.endIfParticipant?.(i,m.id);
 m.routineTarget=null;m.duty=null;d.fire=task==="fire";
 if(task==="follow"){
  m.following=true;m.returning=false;m.seated=false;m.seatLocked=false;
  return {ok:true,message:"同行者に艦内追従を指示しました"};
 }
 m.following=false;m.returning=true;m.seated=false;m.seatLocked=true;
 return {ok:true,message:task==="fire"?"同行者に火器管制を指示しました":"同行者に持ち場待機を指示しました"};
}
export function officerCargoGateAvailable(v,{reserved=false,manual=false}={}){
 const i=v?.interior,m=i?.crew.find(c=>c.id==="security");
 return !!(v?.active&&v.isGrounded?.()&&v.airlock&&typeof v.crewCargoGate==="function"&&v.powerOn&&!v.carrierDocking&&!v.hatchLocked&&
  !v.airlockSequence&&!v.airlockWalk&&!v.securityTransit&&!reserved&&!manual&&m&&!m.securityManaged&&!m.following);
}
// One DOM instance is shared with the compact crew HUD. While briefing, move
// that existing panel into the dialog so it keeps its live state/listeners.
export function installOfficerCommandDialog({host,controls,getVoyage,onOpen=()=>{},onClose=()=>{},getState=null,runOrder=()=>{},onConversation=()=>{}}){
 const doc=host.ownerDocument,dialog=doc.createElement("dialog"),style=doc.createElement("style");
 dialog.id="officer-command-dialog";dialog.setAttribute("aria-labelledby","officer-command-heading");
 dialog.innerHTML='<header><div><h2 id="officer-command-heading">副官 ｜ 艦長指揮室</h2><p data-brief>航法・通信 / 任務管理</p></div><button type="button" data-close aria-label="任務指揮画面を閉じる">閉じる</button></header><output data-feedback role="status" aria-live="polite"></output><nav data-tabs aria-label="指揮室"></nav><section data-conversation hidden><p data-dialogue aria-live="polite"></p><div data-questions></div></section><section data-rts hidden></section><div data-controls></div>';
 style.textContent=`
 #officer-command-dialog{box-sizing:border-box;width:min(760px,calc(100vw - 24px));max-height:86vh;max-height:86dvh;overflow:auto;overscroll-behavior:contain;border:1px solid #548797;border-radius:14px;padding:14px;background:#101f2b;color:#e8f7ff;box-shadow:0 12px 48px #000a;font:14px/1.5 system-ui}
 #officer-command-dialog::backdrop{background:#031018b0}
 #officer-command-dialog header{position:sticky;top:-14px;z-index:2;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:8px 0 10px;background:#101f2b;border-bottom:1px solid #365a69}
 #officer-command-dialog h2{font-size:19px;margin:0;color:#e8f7ff}#officer-command-dialog header p{font-size:13px;color:#a8c8d8;margin:4px 0 0}
 #officer-command-dialog button,#officer-command-dialog select{min-height:42px!important;padding:5px 10px;border:1px solid #568797;border-radius:7px;background:#214453;color:#fff;touch-action:manipulation;font:inherit}
 #officer-command-dialog button:disabled,#officer-command-dialog select:disabled{opacity:.45}
 #officer-command-dialog input[type=checkbox]{width:18px;height:18px;vertical-align:middle;accent-color:#66c8b8}
 #officer-command-dialog button:focus-visible,#officer-command-dialog input:focus-visible,#officer-command-dialog select:focus-visible{outline:2px solid #9be4d9;outline-offset:2px}
 #officer-command-dialog [data-tabs],#officer-command-dialog [data-questions],#officer-command-dialog [data-modes],#officer-command-dialog [data-actions],#officer-command-dialog [data-units]{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
 #officer-command-dialog [aria-pressed="true"]{background:#34766e;border-color:#a4f4df}
 #officer-command-dialog [data-dialogue]{white-space:pre-line;border:1px solid #365a69;border-radius:8px;padding:12px;background:#162b39;line-height:1.65}
 #officer-command-dialog [data-rts] canvas{width:100%;height:auto;max-height:45dvh;object-fit:contain;display:block;border:1px solid #365a69;border-radius:8px;touch-action:manipulation}
 #officer-command-dialog [data-units]{max-height:180px;overflow:auto;align-items:start}
 #officer-command-dialog [data-units] button{font-size:12px;min-height:36px!important}
 #officer-command-dialog [data-selected],#officer-command-dialog [data-map-status]{color:#b8d9de;margin:6px 0}
 #officer-command-dialog [data-controls].officer-report-view fieldset:not([data-officer-role]),#officer-command-dialog [data-controls].officer-report-view [data-wave]{display:none!important}
 #officer-command-dialog [data-feedback]:not(:empty){display:block;margin:8px 0;padding:7px 9px;border-left:3px solid #79d6c2;background:#173842}
 #officer-command-dialog .officer-command-content{position:static!important;width:100%!important;max-height:none!important;overflow:visible!important;background:none!important;border:0!important;padding:0!important;font-size:14px!important}
 #officer-command-dialog .officer-command-content>summary{display:none}
 #officer-command-dialog [data-status]{margin:8px 0;color:#b8d9de}
 #officer-command-dialog [data-role-grid]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:start}
 #officer-command-dialog fieldset{margin:0;padding:8px 10px;min-width:0;border:1px solid #355463;border-radius:9px;background:#162b39}
 #officer-command-dialog legend{font-weight:650;color:#a4e1d5;padding:0 5px}#officer-command-dialog fieldset output{font-size:12px;color:#c1dbe5;overflow-wrap:anywhere}
 #officer-command-dialog fieldset details{margin-top:8px}#officer-command-dialog fieldset summary{cursor:pointer;min-height:30px}
 #crew-duty-panel [hidden],#officer-command-dialog [hidden]{display:none!important}
 @media(max-width:550px){#officer-command-dialog [data-role-grid]{grid-template-columns:1fr}#officer-command-dialog{max-height:90dvh;padding:12px}}
 `;
 doc.head.append(style);host.append(dialog);
 let active=null,previousOpen=false;
 const feedback=dialog.querySelector("[data-feedback]"),target=dialog.querySelector("[data-controls]");
 const get=key=>dialog.querySelector("[data-"+key+"]");
 let mode="tasks",rts=null,selectMode=()=>{};
 if(getState){
  const tabs=get("tabs"),conversation=get("conversation"),rtsRoot=get("rts"),dialogue=get("dialogue");
  const makeButton=(label,fn)=>{const b=doc.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",fn);return b;};
  const state=which=>active?getState(active,which):null;
  rts=installOfficerRTS({root:rtsRoot,getState:state,runOrder:(id,p)=>{if(active===getVoyage()&&canOpenOfficerCommand(active))runOrder(id,p);}});
  const buttons=[["conversation","会話"],["tasks","任務指揮"],["rts","RTS指揮"],["report","業務報告"]].map(([id,label])=>{
   const b=makeButton(label,()=>selectMode(id));tabs.append(b);return [id,b];
  });
  selectMode=next=>{
   mode=next;for(const [id,b] of buttons)b.setAttribute("aria-pressed",String(id===mode));
   conversation.hidden=mode!=="conversation";rtsRoot.hidden=mode!=="rts";target.hidden=mode!=="tasks"&&mode!=="report";
   if(mode==="report")target.classList.add("officer-report-view");else target.classList.remove("officer-report-view");
   if(mode==="rts")rts.refresh(true);
  };
  for(const [id,label] of [["duties","現在の任務は？"],["condition","船の状態は？"],["navigation","航行状況は？"],["conquest","コンクエストの状況は？"],["priority","何を優先する？"]]){
   get("questions").append(makeButton(label,()=>{
    if(active!==getVoyage()||!canOpenOfficerCommand(active))return;
    const answer=officerBriefing(state("brief"),id);dialogue.textContent="艦長： "+label+"\n副官： "+answer;onConversation(label,answer);
   }));
  }
  const oldOpen=onOpen;
  onOpen=()=>{oldOpen();rts.reset();dialogue.textContent="副官： "+officerBriefing(state("brief"),"hello");selectMode("conversation");};
 }
 function restore(){
  if(!active)return;
  active=null;target.hidden=false;target.classList.remove("officer-report-view");controls.classList.remove("officer-command-content");controls.open=previousOpen;
  host.append(controls);onClose();
 }
 function close(){if(dialog.open)dialog.close();restore();}
 dialog.querySelector("[data-close]").addEventListener("click",close);
 dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
 dialog.addEventListener("close",()=>{if(!dialog.open)restore();});
 dialog.addEventListener("keydown",e=>e.stopPropagation());
 dialog.addEventListener("pointerdown",e=>e.stopPropagation());
 return {
  get isOpen(){return dialog.open&&!!active;},
  open(v){
   if(v!==getVoyage()||!canOpenOfficerCommand(v))return false;
   if(active===v&&dialog.open)return true;
   if(active)close();
   previousOpen=controls.open;active=v;controls.open=true;
   controls.classList.add("officer-command-content");target.append(controls);feedback.textContent="";
   try{dialog.showModal();}catch{restore();return false;}
   onOpen();return true;
  },
  feedback(message){if(active)feedback.textContent=String(message||"");},
  update(){if(active&&(active!==getVoyage()||!canOpenOfficerCommand(active)))close();else if(active&&mode==="rts")rts?.refresh();},
  close
 };
}
