import {ENGINE_SERVICE_BENCH as B} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
import {ENGINE_PARTS} from "./engine-service.mjs?v=20261231-bridge-decisions";
import {pickMaintenanceTarget} from "./buggy-maintenance-gestures.mjs?v=20261231-bridge-decisions";

export function installEngineServiceUI({container,model,getVoyage,save,log}){
 const hud=document.createElement("div");
 hud.id="engine-service-hud";hud.hidden=true;
 hud.style.cssText="position:absolute;right:8px;bottom:calc(198px + env(safe-area-inset-bottom,0px));width:min(310px,calc(100% - 16px));z-index:3602;color:#eaffff;font:12px system-ui;pointer-events:none";
 hud.innerHTML='<button data-open type="button">🔧 エンジン整備台</button><div data-panel hidden><div class="es-row"><strong>単気筒エンジン整備台</strong><button data-close type="button" aria-label="整備台を閉じる">×</button></div><output data-status aria-live="polite"></output><div class="es-row"><button data-act="load">クレーンで台へ</button><button data-act="unload">棚へ返す</button></div><div data-controls hidden><label class="es-row">部品 <select data-part aria-label="整備部品"></select></label><label class="es-row">ネジ <select data-bolt aria-label="ネジ"></select></label><div class="es-grid"><button data-act="loosen">🔩 外す</button><button data-act="detach">↗ 分解</button><button data-act="fit">↘ 組立</button><button data-act="tighten">🔩 締結</button><button data-act="inspect">点検</button><button data-act="clean">清掃</button><button data-act="lubricate">給油</button><button data-act="test">手回し試験</button></div><output data-detail></output><small>タップで選択・スワイプで着脱。ネジ全数を外してから部品をトレイへ。</small></div></div>';
 const css=document.createElement("style");css.textContent=`
 #engine-service-hud [hidden],#engine-service-hud[hidden]{display:none!important}
 #engine-service-hud [data-panel]{background:#10232fec;border:1px solid #6595a1;padding:6px;border-radius:10px;box-sizing:border-box;max-height:42vh;overflow:auto;pointer-events:auto}
 #engine-service-hud button,#engine-service-hud select{pointer-events:auto;min-height:36px;color:#eaffff;background:#123448ed;border:1px solid #71cde0;border-radius:6px;font:600 12px system-ui;padding:3px 5px;touch-action:manipulation}
 #engine-service-hud button:disabled{opacity:.45}
 #engine-service-hud .es-row{display:flex;justify-content:space-between;align-items:center;gap:4px;margin:3px 0}
 #engine-service-hud select{min-width:0;flex:1}
 #engine-service-hud .es-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
 #engine-service-hud output,#engine-service-hud small{display:block;margin:4px 0;line-height:1.35}
 #engine-service-hud small{color:#b9d4da}
 @media(max-height:500px){#engine-service-hud{width:min(295px,43vw)!important}#engine-service-hud button,#engine-service-hud select{min-height:30px}}
 `;document.head.append(css);container.append(hud);
 const q=k=>hud.querySelector("[data-"+k+"]"),action=k=>hud.querySelector('[data-act="'+k+'"]');
 const partList=q("part"),boltList=q("bolt");
 partList.replaceChildren(...ENGINE_PARTS.map(p=>new Option(p.name,p.id)));partList.value="plug";
 let open=false,inView=false,targets=[],slot=null,stamp="",lastNotice="";
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.carrierDocking?.visitor&&!v.seated&&i?.deck==="lower"&&!model.drive&&!model.fleet.drive&&Math.hypot(i.x-B.x,i.z-B.z)<=B.reach;};
 const shown=()=>near()&&inView;
 const usable=()=>shown()&&open&&!model.removalMotion&&model.engineService.loaded;
 const setText=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
 function refresh(){
  const e=model.engineService,p=ENGINE_PARTS.find(p=>p.id===partList.value),s=e.parts[p.id],st=e.state(p.id);
  hud.hidden=!shown();q("open").hidden=open;q("panel").hidden=!open;q("controls").hidden=!e.loaded;
  action("load").hidden=e.loaded;action("unload").hidden=!e.loaded;
  action("load").disabled=!model.canTransferEngine(true);action("unload").disabled=!model.canTransferEngine(false);
  if(!e.loaded||model.removalMotion){
   setText(q("status"),model.removalMotion?.benchTransfer?"クレーンで搬送中…":!model.parts.engine.detached?"車両整備でエンジンを外して部品棚へ":model.floor.engine?.location==="mounted"?"標準エンジンに戻してから整備":!model.canTransferEngine(true)?"クレーンヘッドを棚のエンジン上へ":"棚のエンジンを整備台に移載できます");
   if(e.loaded&&model.removalMotion)q("controls").hidden=true;
   return;
  }
  const info=e.running?"手回し試験中（内部透視）":e.tested?"手回し2回転 完了":e.complete?"組立完了・手回し試験可能":"分解・整備中";
  setText(q("status"),info+(e.complete&&!model.canTransferEngine(false)&&!e.running?" ｜ 返却はクレーンを台の上へ":""));
  const nextStamp=p.id+":"+s.fasteners.join(",");
  if(nextStamp!==stamp){stamp=nextStamp;boltList.replaceChildren(new Option("自動",""),...s.fasteners.map((b,i)=>new Option((i+1)+(b?" 締結":" 取り外し"),String(i))));}
  boltList.value=slot===null?"":String(slot);boltList.disabled=e.busy||s.detached||!p.bolts;
  for(const k of ["loosen","tighten","detach","fit","inspect","clean","lubricate"])action(k).disabled=!st[k]||(k==="loosen"&&slot!==null&&!s.fasteners[slot])||(k==="tighten"&&slot!==null&&s.fasteners[slot]);
  action("test").disabled=!e.running&&(e.busy||!e.complete);setText(action("test"),e.running?"停止":"手回し試験");
  const blocked=p.blockers.filter(k=>!e.parts[k].detached).map(k=>ENGINE_PARTS.find(q=>q.id===k).name);
  setText(q("detail"),(p.id==="case"?"整備台固定":s.detached?"トレイ上":p.bolts?s.fasteners.filter(Boolean).length+"/"+p.bolts+" 本締結":"取付済")+(blocked.length?" ｜ 先に外す: "+blocked.join("・"):"")+"\n"+(s.inspected?p.measure:"未点検")+" ｜ "+(s.cleaned?"清掃済":"未清掃")+(s.lubricated?"・給油済":"")+(lastNotice?" ｜ "+lastNotice:""));
 }
 function command(k){
  if(!shown()||!open||model.removalMotion)return false;
  const e=model.engineService,before=model.snapshot(),id=partList.value;
  let ok=false;
  if(k==="load"||k==="unload")ok=model.transferEngine(k==="load");
  else if(k==="test")ok=e.running?e.stopTest():e.startTest();
  else if(k==="loosen"||k==="tighten")ok=e.bolt(id,k==="loosen"?-1:1,slot);
  else if(k==="detach"||k==="fit")ok=e.movePart(id,k==="detach");
  else ok=e.maintain(id,k);
  if(!ok){lastNotice="作業順・ネジ・クレーン位置を確認";refresh();return false;}
  try{save();lastNotice="";}catch{Object.assign(model,new model.constructor(before));lastNotice="保存失敗・操作を取り消しました";log(lastNotice);refresh();return false;}
  refresh();return true;
 }
 function select(id,i=null){if(!model.engineService.parts[id])return;partList.value=id;slot=i;lastNotice="";refresh();}
 q("open").onclick=()=>{if(shown()){open=true;refresh();}};
 q("close").onclick=()=>{open=false;model.engineService.stopTest();refresh();};
 partList.onchange=()=>select(partList.value);boltList.onchange=()=>{slot=boltList.value===""?null:Number(boltList.value);refresh();};
 hud.addEventListener("click",ev=>{ev.stopPropagation();const button=ev.target.closest("button[data-act]");if(button)command(button.dataset.act);});
 hud.addEventListener("keydown",ev=>ev.stopPropagation());
 return {
  get visible(){return shown();},
  get selected(){return usable()?"engine-service:"+partList.value:null;},
  get selectedBolt(){return usable()&&slot!==null?"engine-service:"+partList.value+":bolt:"+slot:null;},
  updateSpatial(project){
   inView=!!project&&[[B.x,B.top+.12,B.z-.82],[B.x,B.top+.42,B.z-.82],[B.x,B.top+.12,B.z+.45]].some(point=>project(point)?.onScreen);targets=[];
   if(!usable()||model.engineService.busy)return;
   for(const p of model.engineService.visuals()){
    const id=p.partId??p.id.replace("engine-service:","");if(!model.engineService.parts[id])continue;
    if(p.fastenerType&&!p.installed&&model.engineService.parts[id].detached)continue;
    const pos=project([p.x,p.y+(p.fastenerType?0:p.h*.5),p.z]);
    if(pos?.onScreen)targets.push({...pos,id,kind:p.fastenerType?"bolt":"part",slot:p.boltIndex,installed:p.installed,radius:20});
   }
  },
  beginGesture(x,y,rect){
   if(!usable()||model.engineService.busy)return null;
   const hit=pickMaintenanceTarget(targets,rect,x,y);if(!hit)return null;
   select(hit.id,hit.kind==="bolt"?hit.slot:null);
   return {finish(dx,dy){if(!usable()||Math.hypot(dx,dy)<24)return;select(hit.id,hit.kind==="bolt"?hit.slot:null);const s=model.engineService.parts[hit.id];if(hit.kind==="bolt")command(s.fasteners[hit.slot]?"loosen":"tighten");else command(s.detached?"fit":"detach");}};
  },
  update(dt){
   if(!shown()&&model.engineService.running)model.engineService.stopTest();
   if(model.engineService.tick(dt)){try{save();}catch{model.engineService.tested=false;log("手回し試験結果を保存できませんでした");}}
   refresh();
  }
 };
}
