import {CABIN_GADGETS,CABIN_OUTFITS,CABIN_GEAR,cabinUseLabel,crewCabinAt} from "./ship-cabin-life.mjs?v=orbit367";
import {CABIN_CATALOG,cabinContains} from "./ship-personal-cabin.mjs?v=20261228-life";
export function installCabinLifeUI({get,perform,getGear,notify,getWatchHand}){
 const host=document.querySelector(".canvas-wrap");if(!host)return {update(){}};
 const style=document.createElement("style");style.textContent=`
 #cabin-life-open,#cabin-life-panel,#crew-cabin-sign{position:absolute;z-index:3600;color:#edfaff;background:#153546f2;border:1px solid #79b5c3;border-radius:9px;font:13px/1.4 system-ui;padding:9px;box-shadow:0 3px 12px #0005}
 #cabin-life-open{left:12px;top:176px;min-height:44px}
 #cabin-life-panel{right:10px;top:64px;width:min(330px,calc(100% - 20px));max-height:64vh;overflow:auto;box-sizing:border-box}
 #crew-cabin-sign{left:12px;top:126px;pointer-events:none}
 #cabin-life-panel button,#cabin-life-panel select{min-height:38px;border:1px solid #70a4b4;border-radius:6px;background:#235468;color:white;padding:6px;font:inherit}
 #cabin-life-panel .row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:6px 0}
 #cabin-life-open[hidden],#cabin-life-panel[hidden],#crew-cabin-sign[hidden]{display:none!important}
 `;document.head.append(style);
 const open=document.createElement("button");open.id="cabin-life-open";open.type="button";open.textContent="🏠 自室で過ごす";open.hidden=true;
 const sign=document.createElement("div");sign.id="crew-cabin-sign";sign.hidden=true;
 const panel=document.createElement("section");panel.id="cabin-life-panel";panel.hidden=true;
 panel.innerHTML='<div class="row"><strong style="flex:1">自室で過ごす</strong><button data-close aria-label="閉じる">×</button></div><output data-life></output><div class="row" data-options></div><div class="row" data-choices></div><div class="row" data-guests></div><output data-status aria-live="polite"></output>';
 host.append(open,sign,panel);
 const options=panel.querySelector("[data-options]"),choices=panel.querySelector("[data-choices]"),guests=panel.querySelector("[data-guests]"),status=panel.querySelector("[data-status]");
 const add=(parent,label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",fn);parent.append(b);return b;};
 let opened=false,selection=null,lastKey="";
 // Load the synth only on first use. Keep the frame alive between visits
 // so unsaved takes stay in memory until the game page is closed.
 let pc=null,screen=null;
 function closePC(){
  if(!pc?.open)return;
  screen.contentWindow?.suspendStudio?.();
  pc.close();
 }
 function showPC(){
  if(!pc){
   pc=document.createElement("dialog");pc.id="cabin-studio";
   pc.setAttribute("aria-label","自室PC・ORBIT BGM Studio");
   pc.style.cssText="width:min(1240px,100vw);height:100%;height:100dvh;max-width:100vw;max-height:100dvh;padding:0;margin:auto;border:0;color:white;background:#10151f;overflow:hidden";
   const bar=document.createElement("div");
   bar.style.cssText="display:flex;align-items:center;justify-content:space-between;padding:env(safe-area-inset-top) 14px 0;height:48px;background:#18202d;font:600 14px system-ui";
   bar.textContent="自室PC　/　ORBIT";
   const back=add(bar,"自室に戻る ×",closePC);
   back.style.cssText="min-height:38px;color:white;background:#293849;border:1px solid #62839c;border-radius:7px;padding:4px 14px";
   screen=document.createElement("iframe");screen.title="ORBIT BGM Studio";
   screen.allow="microphone 'self'; clipboard-write 'self'";
   screen.style.cssText="display:block;width:100%;height:calc(100% - 48px - env(safe-area-inset-top));border:0;background:#0d1017";
   screen.src=new URL("./orbit-studio/index.html",import.meta.url).href;
   pc.append(bar,screen);host.append(pc);
   pc.addEventListener("cancel",e=>{e.preventDefault();closePC()});
   for(const ev of ["keydown","keyup","pointerdown","pointerup","wheel","touchstart","touchend"])pc.addEventListener(ev,e=>e.stopPropagation());
  }
  document.exitPointerLock?.();
  pc.showModal();screen.focus();
 }
 const interior=()=>{const v=get();return v?.active&&v.kind==="surface-to-surface"&&!v.carrierDocking?.visitor?v.interior:null;};
 function run(id,a,key){
  const r=perform?.(id,a,key);status.textContent=r?.message||"";if(r?.message)notify?.(r.message);
  selection=null;lastKey="";update(true);
 }
 function choose(id,a){selection={id,a};lastKey="";update(true);}
 function update(force=false){
  const i=interior(),inCabin=i?.deck==="upper"&&cabinContains(i.x,i.z);
  const room=i?.deck==="upper"&&crewCabinAt(i.x,i.z);sign.hidden=!room;if(room)sign.textContent="🚪 "+room.name;
  open.hidden=!inCabin;if(!inCabin){closePC();opened=false;selection=null;panel.hidden=true;return;}
  // Keep the editor and life menu mutually exclusive.
  if(!document.getElementById("personal-cabin-panel")?.hidden){opened=false;selection=null;}
  panel.hidden=!opened;if(!opened)return;
  const nearby=i.cabinOptions(),l=i.personalCabin.life,gear=getGear?.(),activity=i.cabinActivity;
  const key=JSON.stringify([nearby,l,gear?.player?.equipped,gear?.stock,activity?.action,selection,i.crew.map(c=>[c.id,c.cabinOrder?.kind,Math.floor(i.distance(c)*2),i.social.status(c.id)?.id])]);
  if(!force&&lastKey===key)return;lastKey=key;
  panel.querySelector("[data-life]").textContent="食事 "+l.food+"　飲み物 "+l.drink+"　休息 "+Math.round(l.energy)+"%　空腹 "+Math.round(l.hunger)+"%　渇き "+Math.round(l.thirst)+"%";
  options.replaceChildren();choices.replaceChildren();guests.replaceChildren();
  if(i.personalCabin.items.some(f=>f.kind==="desk")){
   const usable=nearby.some(f=>f.kind==="desk");
   const launch=add(options,usable?"💻 自室PC ｜ BGMスタジオ":"💻 デスクに近づくとPCが使えます",showPC);
   launch.disabled=!usable;
   if(!usable)launch.style.opacity=".7";
  }
  if(activity){add(options,activity.action==="sit"||activity.action==="sleep"?"🚶 立つ":"終了",()=>run(activity.id,"stand"));return;}
  if(!nearby.length){const message=document.createElement("span");message.textContent="ベッド・椅子・クローゼットなどに近づいてください。展示棚と整備台は自室編集から配置できます。";options.append(message);}
  for(const f of nearby){
   const label=CABIN_CATALOG[f.kind].label+"｜"+cabinUseLabel(f.action);
   add(options,label,()=>["outfit","weapon","gadget","service"].includes(f.action)?choose(f.id,f.action):run(f.id,f.action));
  }
  if(selection&&nearby.some(f=>f.id===selection.id&&f.action===selection.a)){
   const {id,a}=selection;
   if(a==="outfit")for(const [k,name] of Object.entries(CABIN_OUTFITS))add(choices,name,()=>run(id,a,k));
   if(a==="gadget")for(const [k,name] of Object.entries(CABIN_GADGETS))add(choices,name+(k==="watch"?(getWatchHand?.()==="right"?"・右手首":"・左手首"):"")+(l.gadgets[k].equipped?"（装備中・収納する）":"（装備する）"),()=>run(id,a,k));
   if(a==="weapon"){
    for(const [k,name] of Object.entries(CABIN_GEAR))add(choices,name+"｜"+(gear?.player?.equipped===k?"携行中":"予備 "+(gear?.stock?.[k]??0)),()=>run(id,a,k));
    if(gear?.player?.equipped)add(choices,"装備を返却",()=>run(id,a,"return"));
   }
   if(a==="service"){
    for(const [k,name] of Object.entries(CABIN_GADGETS))add(choices,name+" "+Math.round(l.gadgets[k].condition)+"%",()=>run(id,a,k));
    if(gear?.player?.equipped){const k=gear.player.equipped;add(choices,CABIN_GEAR[k]+" "+Math.round(l.gear[k])+"%",()=>run(id,a,k));}
   }
  }
  for(const m of i.crew){
   if(m.cabinOrder?.kind==="invite"){
    add(guests,m.name+"との交流を終える",()=>run(m.id,"guest-return"));
    if(!m.cabinOrder.route.length&&i.distance(m)<2.6&&i.canReachCrew(m)){
     add(guests,m.name+"と雑談",()=>run(m.id,"guest-chat"));
     const meal=nearby.find(f=>f.action==="eat");
     if(meal)add(guests,m.name+"と食事",()=>run(meal.id,"eat-together",m.id));
    }
   }
   else if(i.distance(m)<3&&i.canReachCrew(m)&&["friend","bestFriend","lover","family"].includes(i.social.status(m.id)?.id))add(guests,m.name+"を招く",()=>run(m.id,"guest-invite"));
  }
 }
 open.addEventListener("click",()=>{opened=!opened;selection=null;lastKey="";const editor=document.getElementById("personal-cabin-panel");if(opened&&!editor?.hidden)editor.querySelector('[data-action="close"]')?.click();update(true);});
 panel.querySelector("[data-close]").addEventListener("click",()=>{opened=false;update();});
 for(const el of [open,panel])for(const event of ["pointerdown","pointerup","pointermove","touchstart","touchend","touchmove","wheel"])el.addEventListener(event,e=>e.stopPropagation(),{passive:true});
 return {update};
}
