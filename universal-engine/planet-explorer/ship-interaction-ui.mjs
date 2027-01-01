import {installCabinLifeUI} from "./ship-cabin-life-ui.mjs?v=cabinStudio1";
import {installPersonalCabinUI} from "./ship-personal-cabin-ui.mjs?v=20261228-life";
import {isStationPort,dockPortId} from "./space-station.mjs?v=20261231-orbital-nav";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20270101-forward";
/** Adds ship-specific navigation and proximity controls to the existing voyage HUD. */
export function installShipInteractionUI({get,getRoutes,onSit,onStand,onHatch,onExit,onTransfer,onChooseRoute,notify,onCabinSave,onCabinLife,getCabinGear,getWatchHand}){
 const lifeUI=installCabinLifeUI({get,getWatchHand,perform:onCabinLife,getGear:getCabinGear,notify});
 const cabinUI=installPersonalCabinUI({get,save:onCabinSave,notify});
 const parent=document.getElementById("space-flight");
 if(!parent)return {update:()=>{}};
 const style=document.createElement("style");
 style.textContent=`#seamless-ship[hidden]{display:none!important}#seamless-ship{border:1px solid #416a79;border-radius:9px;padding:8px;margin:6px 0;background:#0e283b;color:#e6f6ff;font:12px/1.4 system-ui}#seamless-ship .ship-section{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:5px 0}#seamless-ship button,#seamless-ship select{background:#17566c;color:#efffff;border:1px solid #5d94a4;border-radius:6px;min-height:38px;padding:6px}#seamless-ship button:disabled{opacity:.5}#seamless-ship .small{color:#aecbd8;font-size:11px}`;
 style.textContent += `
#ship-seat-quick[hidden]{display:none!important}
#ship-seat-quick{position:absolute;left:12px;top:76px;z-index:3600;max-width:min(45vw,235px);
 background:#123448ed;color:#eafaff;border:1px solid #71cde0;border-radius:10px;
 padding:9px 13px;font:600 13px/1.3 system-ui;min-height:44px;
 box-shadow:0 4px 16px #0007;touch-action:manipulation;cursor:pointer}
#ship-seat-quick:focus-visible{outline:3px solid #fff;outline-offset:2px}
`;
 document.head.append(style);
 const root=document.createElement("section");root.id="seamless-ship";root.hidden=true;
 const seatQuick=document.createElement("button");
 seatQuick.id="ship-seat-quick";seatQuick.type="button";seatQuick.hidden=true;
 seatQuick.setAttribute("aria-label","操縦席に座る／操縦席から立つ");
 const canvasHost=document.querySelector(".canvas-wrap");
 if(canvasHost)canvasHost.append(seatQuick);
 root.innerHTML='<button type="button" id="ship-panel-close">× 閉じる</button><div id="ship-prompt"></div><div class="ship-section" id="ship-actions"></div><div class="ship-section" id="ship-navigation" hidden><label>🪐 目的地 <select id="ship-route"></select></label><button type="button" id="ship-chart">航路設定</button><button type="button" id="ship-depart">🛰️ 惑星間航行開始</button></div><div class="small" id="ship-instructions"></div>';
 const guide=parent.querySelector(".flight-guide");
 if(guide)guide.before(root);else parent.append(root);
 const $=id=>root.querySelector("#"+id),route=$("ship-route"),actions=$("ship-actions");
 const run=fn=>{const r=fn?.();if(r?.message)notify?.(r.message);update(true);return r;};
 seatQuick.addEventListener("click",()=>{const v=get();run(v?.seated?onStand:onSit);});
 $("ship-chart").addEventListener("click",()=>run(()=>onChooseRoute(route.value)));
 $("ship-depart").addEventListener("click",()=>run(onTransfer));
 $("ship-panel-close").addEventListener("click",()=>{root.removeAttribute("data-ui-open");});
 let key="",optionKey="";
 function action(name,fn){
  const button=document.createElement("button");button.type="button";button.textContent=name;
  button.addEventListener("click",()=>run(fn));actions.append(button);
 }
 function update(force=false){
  cabinUI.update(force);lifeUI.update(force);
  const v=get(),show=v?.kind==="surface-to-surface"&&!v.carrierDocking?.visitor;
  root.hidden=!show;
  seatQuick.hidden=!show||(!v.seated&&!v.isNearSeat())||!!v.interior?.buggyMounted||(!v.seated&&v.interior?.deck==="lower");
  if(!show){key="";return;}
  const label=v.seated?"🚶 操縦席から立つ":"🪑 操縦席に座る";
  if(!seatQuick.hidden&&seatQuick.textContent!==label)seatQuick.textContent=label;
  const nearbyHatch=v.isNearHatch(),nearSeat=v.isNearSeat();
  const currentKey=[v.status,v.carrierDocking?.stage,v.hatchOpen,v.seated,nearSeat,nearbyHatch,Math.floor(v.interior.z*2),Math.floor(v.interior.x*2),v.destinationId].join("|");
  if(force||key!==currentKey){
   key=currentKey;actions.replaceChildren();
   $("ship-prompt").textContent="🚀 "+v.phase+" ／ "+(v.seated?"着席中":v.interior.deck==="roof"||v.interior.deck==="roof-ramp"||v.interior.orbitalExterior&&v.interior.z>EXIT_RAMP.start?"船外歩行中":"船内歩行中")+" ／ ハッチ："+(v.hatchOpen?"開":"閉");
   if(v.seated)action("🚶 操縦席から立つ",onStand);
   else if(nearSeat)action("🪑 操縦席に座る",onSit);
   if(!v.seated&&nearbyHatch&&v.canOpenHatch()){
    action(v.hatchOpen?"🔒 ハッチを閉じる":"🚪 ハッチを開ける",onHatch);
    
   }
   if(!v.seated&&v.canDisembark()&&v.interior.z>=EXIT_RAMP.end-.15)action(v.isCarrierDocked()?(isStationPort(dockPortId(v.carrierDocking))?"🚶 ステーションへ下船":"🚶 空母デッキへ"):"🚶 地表へ",onExit);
   const instructions={
    docked:"船内を歩き、外ハッチを閉じ、内ハッチを開けて入室し、操縦席の後ろか横で「操縦席に座る」を押して離陸してください。",
    ascent:"ハッチを閉じたまま大気圏を上昇します。操作中も船内を歩けます。",
    "origin-orbit":"周回軌道へ到達。操縦席から次の惑星を選んでください。",
    cruise:"巡航中。スロットル・旋回・自動航行で進行方向を調整できます。",
    approach:"目的地へ接近しています。着陸するには操縦席に座ってください。",
    orbit:"目的地の周回軌道上。着陸ボタンで大気圏へ突入します。",
    entry:"着陸降下中。操縦席から目的惑星の地表を確認できます。ハッチはロックされています。",
    touchdown:"🛬 着陸脚が接地しました。エンジン停止と着陸地点の確定を確認中です。",
    landed:"着陸しました。立ち上がって船尾の減圧室へ移動し、内ハッチ閉→外ハッチ開で降りてください。"
   };
   $("ship-instructions").textContent=v.isCarrierDocked()?"着艦完了。立ち上がり、船尾の内ハッチを閉じて外ハッチを開き、ランプの先まで歩くと下船できます。":instructions[v.status]||"";
  }
  const navVisible=v.status==="origin-orbit"&&v.seated;
  $("ship-navigation").hidden=!navVisible;
  if(navVisible){
   const routes=getRoutes?.()||[];
   const next=routes.map(x=>x.id+":"+x.flightDays).join("|");
   if(next!==optionKey){
    optionKey=next;route.replaceChildren();
    for(const r of routes){const opt=document.createElement("option");opt.value=r.id;opt.textContent=r.name+"（"+r.flightDays.toFixed(1)+"ゲーム日）";route.append(opt);}
   }
   $("ship-depart").disabled=!v.destinationId;
   if(v.destinationId&&routes.some(r=>r.id===v.destinationId))route.value=v.destinationId;
  }
 }
 return {update,open(){root.setAttribute("data-ui-open","true");update(true);}};
}


