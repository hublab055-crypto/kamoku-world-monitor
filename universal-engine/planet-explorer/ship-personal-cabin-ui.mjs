import {CABIN_BOUNDS,CABIN_DOOR,CABIN_CATALOG,CABIN_THEMES,cabinFootprint,cabinEditAllowed,editCabin} from "./ship-personal-cabin.mjs?v=20261227-personal-cabin";
export function installPersonalCabinUI({get,save,notify}){
 const host=document.querySelector(".canvas-wrap");
 if(!host)return {update(){}};
 const style=document.createElement("style");
 style.textContent=`
 #personal-cabin-open,#personal-cabin-panel{position:absolute;z-index:3601;color:#e8f4f5;background:#133043f5;border:1px solid #6ba9b5;border-radius:10px;font:13px/1.4 system-ui;box-shadow:0 4px 16px #0007}
 #personal-cabin-open[hidden],#personal-cabin-panel[hidden]{display:none!important}
 #personal-cabin-open{left:12px;top:126px;padding:9px 12px;min-height:44px;touch-action:manipulation}
 #personal-cabin-panel{top:64px;right:10px;width:min(330px,calc(100% - 20px));max-height:min(64vh,530px);overflow:auto;overscroll-behavior:contain;padding:10px;box-sizing:border-box}
 #personal-cabin-panel .row{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:6px 0}
 #personal-cabin-panel button,#personal-cabin-panel select{border:1px solid #6396a5;border-radius:6px;background:#205368;color:#eaf9ff;min-height:38px;padding:5px 9px;font:inherit;touch-action:manipulation}
 #personal-cabin-panel button:disabled{opacity:.40}#personal-cabin-panel .small{font-size:11px;color:#c9dce0}
 #personal-cabin-panel .plan{position:relative;width:100%;height:180px;background:#28383a;border:1px solid #8fb7bb;border-radius:5px;box-sizing:border-box;touch-action:manipulation}
 #personal-cabin-panel .plan button{position:absolute;min-height:0;padding:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:10px;background:#6b5238;border-color:#d1bd91;border-radius:2px;color:#fff}
 #personal-cabin-panel .plan button[aria-pressed=true]{background:#3e96a2;border:2px solid #fff;z-index:2}
 #personal-cabin-panel .plan .door{position:absolute;background:#8fe1d0;width:5px;right:0;pointer-events:none}
 #personal-cabin-panel .plan .player{position:absolute;background:#fff;width:7px;height:7px;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;z-index:3}
 #personal-cabin-panel .status{min-height:1.1em;margin-top:4px;color:#f7e0b9}
 `;
 document.head.append(style);
 const open=document.createElement("button");open.id="personal-cabin-open";open.type="button";open.textContent="🛋️ 自室を編集";open.hidden=true;
 const panel=document.createElement("section");panel.id="personal-cabin-panel";panel.hidden=true;
 panel.innerHTML='<div class="row"><strong style="flex:1">自分の部屋</strong><button data-action="close" aria-label="閉じる">×</button></div><label class="row">内装 <select data-field="theme"></select></label><div class="plan" role="group" aria-label="家具配置図"></div><div class="small">家具を選択して移動先をタップ、または矢印で移動</div><div class="row"><select data-field="item" aria-label="配置済みの家具"></select></div><div class="row"><button data-action="left" aria-label="左へ">←</button><button data-action="right" aria-label="右へ">→</button><button data-action="forward" aria-label="船首へ">↑</button><button data-action="back" aria-label="船尾へ">↓</button><button data-action="rotate">↻</button><button data-action="remove">収納</button></div><div class="row"><select data-field="kind" aria-label="追加する家具"></select><button data-action="add">＋ 配置</button><button data-action="reset">初期配置</button></div><div class="status" role="status" aria-live="polite"></div>';
 host.append(open,panel);
 const field=name=>panel.querySelector('[data-field="'+name+'"]'),theme=field("theme"),item=field("item"),kind=field("kind"),plan=panel.querySelector(".plan"),status=panel.querySelector(".status");
 const addOption=(el,value,label)=>{const o=document.createElement("option");o.value=value;o.textContent=label;el.append(o);};
 Object.entries(CABIN_THEMES).forEach(([id,v])=>addOption(theme,id,v.label));
 Object.entries(CABIN_CATALOG).forEach(([id,v])=>addOption(kind,id,v.label));
 let selected="",renderKey="",shown=false,lastInterior=null,marker=null;
 const accessible=()=>{const v=get();return v?.active&&v.kind==="surface-to-surface"&&!v.carrierDocking?.visitor&&cabinEditAllowed(v.interior)?v.interior:null;};
 const width=CABIN_BOUNDS.x2-CABIN_BOUNDS.x1,depth=CABIN_BOUNDS.z2-CABIN_BOUNDS.z1;
 const px=x=>100*(x-CABIN_BOUNDS.x1)/width,pz=z=>100*(z-CABIN_BOUNDS.z1)/depth;
 function repaint(i){
  const cabin=i.personalCabin;
  if(!cabin)return;
  if(!cabin.items.some(f=>f.id===selected))selected=cabin.items[0]?.id||"";
  theme.value=cabin.theme;
  item.replaceChildren();if(!selected)addOption(item,"","家具なし");
  cabin.items.forEach((f,n)=>addOption(item,f.id,CABIN_CATALOG[f.kind].label+" "+(n+1)));
  item.value=selected;
  plan.replaceChildren();
  const door=document.createElement("span");door.className="door";door.style.top=pz(CABIN_DOOR.z1)+"%";door.style.height=(pz(CABIN_DOOR.z2)-pz(CABIN_DOOR.z1))+"%";plan.append(door);
  for(const f of cabin.items){
   const b=cabinFootprint(f),btn=document.createElement("button");btn.type="button";btn.textContent=CABIN_CATALOG[f.kind].label;btn.title=btn.textContent;
   btn.style.cssText='left:'+px(b.x1)+'%;top:'+pz(b.z1)+'%;width:'+(px(b.x2)-px(b.x1))+'%;height:'+(pz(b.z2)-pz(b.z1))+'%';
   btn.setAttribute("aria-pressed",String(f.id===selected));btn.addEventListener("click",e=>{e.stopPropagation();selected=f.id;renderKey="";update();});plan.append(btn);
  }
  marker=document.createElement("span");marker.className="player";plan.append(marker);
  panel.querySelectorAll('[data-action="left"],[data-action="right"],[data-action="forward"],[data-action="back"],[data-action="rotate"],[data-action="remove"]').forEach(b=>b.disabled=!selected);
 }
 function update(force=false){
  const i=accessible();open.hidden=!i;
  if(i!==lastInterior){lastInterior=i;renderKey="";selected="";if(!i)shown=false;}
  if(!i){panel.hidden=true;return;}
  panel.hidden=!shown;
  if(!shown)return;
  const key=JSON.stringify(i.personalCabin)+"|"+selected;
  if(force||key!==renderKey){repaint(i);renderKey=JSON.stringify(i.personalCabin)+"|"+selected;}
  if(marker){marker.style.left=px(i.x)+"%";marker.style.top=pz(i.z)+"%";}
 }
 function run(action){
  const i=accessible();if(!i)return;
  const result=editCabin(i.personalCabin,action,[i,...i.crew]);
  if(!result.ok){status.textContent=result.message;update(true);return;}
  const old=i.personalCabin;i.personalCabin=result.cabin;
  try{
   const saved=save?.(result.cabin);
   if(saved?.ok===false)throw Error(saved.message||"保存失敗");
  }catch(error){i.personalCabin=old;status.textContent="保存できませんでした："+error.message;update(true);return;}
  selected=result.selected||selected;status.textContent=result.message;renderKey="";update(true);
 }
 open.addEventListener("click",()=>{shown=!shown;status.textContent="";update(true);});
 theme.addEventListener("change",()=>run({type:"theme",theme:theme.value}));
 item.addEventListener("change",()=>{selected=item.value;renderKey="";update();});
 panel.addEventListener("click",e=>{
  const a=e.target.closest("[data-action]")?.dataset.action;if(!a)return;
  if(a==="close"){shown=false;update();return;}
  if(a==="add"){run({type:"add",kind:kind.value});return;}
  if(a==="reset"){if(window.confirm("家具配置と内装を初期状態へ戻しますか？"))run({type:"reset"});return;}
  if(a==="remove"||a==="rotate"){run({type:a,id:selected});return;}
  const f=accessible()?.personalCabin.items.find(i=>i.id===selected);if(!f)return;
  const m={left:[-.25,0],right:[.25,0],forward:[0,-.25],back:[0,.25]}[a];
  if(m)run({type:"move",id:selected,x:f.x+m[0],z:f.z+m[1]});
 });
 plan.addEventListener("click",e=>{
  if(!selected||e.target.tagName==="BUTTON")return;
  const r=plan.getBoundingClientRect();
  const x=Math.round((CABIN_BOUNDS.x1+(e.clientX-r.left)/r.width*width)*4)/4,z=Math.round((CABIN_BOUNDS.z1+(e.clientY-r.top)/r.height*depth)*4)/4;
  run({type:"move",id:selected,x,z});
 });
 for(const el of [open,panel])for(const event of ["pointerdown","pointerup","pointermove","touchstart","touchend","touchmove","wheel"])el.addEventListener(event,e=>e.stopPropagation(),{passive:true});
 return {update};
}
