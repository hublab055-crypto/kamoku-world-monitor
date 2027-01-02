import {deckDestination,stairsRoute} from "./cabin-assist.mjs?v=8";
import {placeCrewBubbles} from "./bridge-layout.mjs?v=20270101-forward";
import {isStationPort,dockPortId} from "./space-station.mjs?v=20261231-orbital-nav";
import {CREW_GESTURES,crewGestureVisible} from "./ship-crew-greetings.mjs?v=20270101-forward";
import {shipEncounterPosition} from "./space-combat.mjs?v=20270101-departure-rescue";
import {departCarrier,cancelCarrierDocking} from "./carrier-docking.mjs?v=20261231-orbital-nav";
import {pickShipContact,installShipViewGestures} from "./ship-view-gestures.mjs?v=20261219-screw-rack";
import {bodyById} from "./solar-system.mjs?v=20261112-warp";
import {installShipInterior3D} from "./ship-interior-3d.mjs?v=20270101-forward";
import {groundScenePhase} from "./ship-shared-scene.mjs?v=20270101-departure-rescue";
import {shipTouchAxes,shipTouchPilot} from "./ship-view-controls.mjs?v=20270101-bridge-five";
import {normalizeShipViewSettings,shipCameraStickDelta} from "./ship-dashboard-layout.mjs?v=20261116-crew-recall-v1";
import {installShipSensorHUD} from "./ship-sensor-hud.mjs?v=20270101-departure-rescue";
import {installShipCockpitHologram} from "./ship-cockpit-hologram.mjs?v=20270101-bridge-five";
import {windshieldTelemetry,windshieldBodyId,paintWindshieldHUD} from "./ship-windshield-hud.mjs?v=roof-motion-1";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function disk(ctx,x,y,r,color){
 const gradient=ctx.createRadialGradient(x-r*.27,y-r*.32,1,x,y,r);
 gradient.addColorStop(0,"#e7f3ff");gradient.addColorStop(.16,color);
 gradient.addColorStop(.72,color);gradient.addColorStop(1,"#0a1228");
 ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle="#b3c8e08a";ctx.lineWidth=1;ctx.stroke();
}
import {driverSteeringInput} from "./buggy-drive.mjs?v=20270101-bridge-five";
export function installSpaceFlightUI({get,onLaunch,onTransfer,onLand,onCancel,onSave,getCargo,getCompanions,getWorldCanvas,getWorldRenderer,notify,onEditAvatar,onExitCrewTest,crewAvatarReady=()=>true,getCombat=()=>null,switchWeapon=()=>{},onHatch=()=>{},onCrewSpeech=()=>{},onOfficerCommand=()=>false,onArmoryTap=()=>false,crewRestrictedUnlocked=()=>false}){
 const style=document.createElement("style");
 style.textContent=`
 #space-flight[hidden]{display:none!important}
 #space-flight{position:fixed;inset:0;z-index:3500;background:#071320f7;color:#d9ecfa;display:flex;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom));font:13px/1.45 system-ui;box-sizing:border-box;overscroll-behavior:contain}
 #space-flight .flight-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between;padding:5px 7px}
 #space-flight .flight-head strong{font-size:16px}
 #space-flight .flight-head button{min-height:34px}
 #space-flight .flight-display{position:relative;flex:1;min-height:190px;max-height:68vh;border:1px solid #5a8297;border-radius:12px;overflow:hidden;background:#020915}
 #space-flight canvas{width:100%;height:100%;display:block}
 #space-flight .flight-hud{position:absolute;top:12px;left:12px;color:#cde7f7;font:12px/1.5 ui-monospace,monospace;text-shadow:0 1px 4px #000}
 #space-flight .flight-readout{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0}
 #space-flight .flight-stat{background:#122d3f;padding:5px;border-radius:6px;text-align:center}
 #space-flight .flight-actions{display:flex;gap:7px;flex-wrap:wrap;align-items:center;justify-content:center;padding:3px}
 #space-flight .flight-actions button{min-height:42px;min-width:68px;padding:5px 10px;border:1px solid #6595b1;border-radius:8px;background:#183b55;color:#effaff;font-size:13px}
 #space-flight .flight-actions button:disabled{opacity:.43}
 #space-flight .flight-actions .primary{background:#226b68;border-color:#79bcae}
 #space-flight input[type=range]{width:min(220px,45vw);accent-color:#77dbd4}
 #space-flight{overflow-y:auto}
 #space-flight .flight-display{flex-shrink:1}
 #space-flight .flight-guide{font-size:11px;color:#abcbdc;text-align:center;margin:3px}
 #space-flight #ship-3d-canvas[hidden],#space-flight #flight-canvas[hidden]{display:none!important}
 #space-flight .flight-crew{display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center;min-height:36px;margin:2px 0}
 #space-flight .flight-crew button,#space-flight .flight-walk button{min-width:38px;min-height:36px;border:1px solid #688ea5;border-radius:6px;background:#19384b;color:#eaf4ff}
 #space-flight .flight-walk{display:flex;justify-content:center;gap:5px;flex-wrap:wrap;padding:3px;touch-action:none}
 #space-flight .flight-walk[hidden],#space-flight .flight-crew[hidden]{display:none!important}
 #space-flight .flight-walk button{touch-action:none;user-select:none;-webkit-user-select:none}
 #space-flight .flight-crew .crew-gestures{display:flex;justify-content:center;gap:4px;flex-wrap:wrap}
 #space-flight .flight-crew .crew-gestures button:disabled{opacity:.45}
 @media(pointer:coarse){
  #space-flight:not(.ship-piloting) #flight-nearby{padding:0 5px;max-height:34%;overflow:auto}
  #space-flight:not(.ship-piloting) #flight-nearby button{min-height:42px}
  #space-flight.is-crew-test #flight-nearby{margin-right:62px}
 }
 #space-flight .flight-crew button[aria-expanded="true"]{background:#236478}
 #space-flight .flight-crew button:focus-visible,#space-flight .flight-walk button:focus-visible{outline:2px solid #a2efee}
 #space-flight #flight-dialogue:not(:empty){background:#102f3fe9;padding:5px 10px;border-radius:7px;color:#ccefe8;max-height:82px;overflow:auto}
 #space-flight #flight-view{background:#2d5061;color:#e4f5ff}
 #space-flight .ship-crew-chat-bubble{position:absolute;z-index:278;pointer-events:none;
  box-sizing:border-box;width:max-content;max-width:min(235px,43vw);min-width:85px;padding:7px 10px;
  background:#0a293be9;border:1px solid #68cabfc9;border-radius:12px;
  box-shadow:0 2px 15px #0007;color:#ecfffa;font:12px/1.5 system-ui;
  text-shadow:0 1px 2px #001}
 #space-flight .bridge-decisions{pointer-events:auto;z-index:285;position:absolute;bottom:82px;left:50%;transform:translateX(-50%);width:min(330px,80vw);max-height:40%;overflow:auto;color:#e8f5fa;background:#102b3fef;border:1px solid #77b7c9;border-radius:9px;padding:8px;box-sizing:border-box}
 #space-flight .bridge-decisions[hidden]{display:none!important}
 #space-flight .bridge-decisions section{margin:4px 0;padding:5px;border-bottom:1px solid #53758a}
 #space-flight .bridge-decisions button{display:block;width:100%;min-height:40px;margin:3px 0;border:1px solid #669aaf;border-radius:6px;color:#fff;background:#1b4057}
 #space-flight .bridge-decisions small{color:#f5c77f}
 #space-flight .ship-crew-chat-bubble[hidden]{display:none!important}
 #space-flight .ship-crew-chat-bubble strong{display:block;font-size:11px;color:#8ee7db}
 #space-flight .crew-bubble-line{position:absolute;height:1px;background:#68cabc;transform-origin:0 50%;pointer-events:none}
 #space-flight #ship-3d-canvas{touch-action:none}
 #space-flight.integrated{position:absolute;inset:0;z-index:3500;padding:3px;background:transparent;pointer-events:none;overflow-y:auto}
 #space-flight.integrated .flight-head,#space-flight.integrated .flight-readout,
 #space-flight.integrated .flight-actions,#space-flight.integrated .flight-walk,
 #space-flight.integrated .flight-crew,#space-flight.integrated #seamless-ship,
 #space-flight.integrated #flight-dialogue,#space-flight.integrated .flight-guide{pointer-events:auto}
 #space-flight.integrated .flight-head{background:#071e30d9;border-radius:8px;gap:4px}
 #space-flight.integrated .flight-head > div{display:flex;justify-content:flex-end;gap:3px;flex-wrap:wrap}
 #space-flight .flight-head button[hidden]{display:none!important}
 #space-flight.is-crew-test #flight-walk,#space-flight.is-crew-test .flight-actions,
 #space-flight.is-crew-test #seamless-ship,#space-flight.is-crew-test .flight-guide,
 #space-flight.is-crew-test .flight-engine-lever{display:none!important}
 #space-flight.integrated .flight-display{flex:1;min-height:70px;max-height:none;background:transparent;border:0;pointer-events:none}
 #space-flight.integrated #ship-3d-canvas{display:none!important}
 #space-flight.integrated #flight-canvas:not([hidden]){display:block!important;position:absolute;top:4px;right:4px;width:min(300px,50vw);height:auto;max-height:150px;border:1px solid #70a5b6aa;border-radius:8px;background:#08172bd9;pointer-events:none;opacity:.86}
 #space-flight.integrated .flight-hud{top:3px;left:3px;background:#07192c88;border-radius:5px;padding:3px 6px}
 #space-flight.integrated .flight-readout{margin:3px 0}
 #space-flight.integrated .flight-guide{background:#102b3fc9;border-radius:6px}
 #space-flight.integrated .flight-actions{background:#10263ac9;border-radius:7px}
 @media(max-width:590px){#space-flight.integrated .flight-display{min-height:24px}
 #space-flight.integrated .flight-guide{font-size:10px}#space-flight.integrated .flight-actions button{min-height:33px}}

 #space-flight .flight-hud{white-space:pre-line}

 @media(max-width:560px){#space-flight .flight-readout{font-size:11px}#space-flight .flight-head strong{font-size:13px}#space-flight .flight-actions button{min-width:55px}}

 /* In-viewport touch controls with explicit pointer ownership. */
 #space-flight .flight-touch-pad{position:absolute;z-index:280;bottom:calc(79px + env(safe-area-inset-bottom,0px));left:calc(12px + env(safe-area-inset-left,0px));width:106px;height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;touch-action:none;user-select:none;-webkit-user-select:none;pointer-events:auto;color:#e6f9ff}
 #space-flight .flight-touch-ring{width:88px;height:88px;border-radius:50%;border:2px solid #94cadb;display:grid;place-items:center;background:#0b3348ba;box-shadow:0 0 0 4px #04182273}
 #space-flight .flight-touch-nub{width:39px;height:39px;border-radius:50%;background:#8dbdc9;border:2px solid #f1ffff;pointer-events:none}
 #space-flight .flight-touch-caption{font-size:10px;font-weight:600;text-shadow:0 1px 3px #001}
 #space-flight .flight-view-distance{position:absolute;right:10px;bottom:205px;display:flex;gap:5px;z-index:41;pointer-events:auto}
 #space-flight .flight-view-distance[hidden]{display:none!important}
 #space-flight .flight-view-distance button{min-height:38px;min-width:44px;background:#0b354edf;color:#fff;border:1px solid #8bbbc9;border-radius:7px}
 #space-flight.flight-wide .flight-guide,#space-flight.flight-wide .flight-readout,#space-flight.flight-wide #flight-walk{display:none!important}
 #space-flight.flight-wide .flight-head #flight-save,#space-flight.flight-wide .flight-head #flight-cancel{display:none!important}
 #space-flight.flight-wide .flight-head{flex:0 0 auto}
 #space-flight.flight-wide .flight-display{min-height:220px;max-height:none}
 #space-flight.flight-wide .flight-actions{padding:2px}
 @media(pointer:coarse){#space-flight.flight-wide #flight-left,#space-flight.flight-wide #flight-right{display:none!important}}
 #space-flight.integrated.flight-wide #flight-canvas:not([hidden]){display:none!important}
 #space-flight.integrated .flight-touch-pad,#space-flight.integrated .flight-view-distance,#space-flight.integrated .flight-engine-lever{pointer-events:auto}
 /* Dedicated lever for engine output, independent of pitch/yaw stick. */
 #space-flight .flight-engine-lever{position:absolute;z-index:280;bottom:calc(79px + env(safe-area-inset-bottom,0px));left:calc(9px + env(safe-area-inset-left,0px));display:flex;flex-direction:column;align-items:center;gap:3px;min-width:65px;padding:7px 4px;border:1px solid #80bbca;border-radius:10px;background:#103246dd;pointer-events:auto;touch-action:none;user-select:none;color:#e0fbff;font-size:10px}
 #space-flight .flight-engine-lever.flight-vol-lever{left:calc(65px + env(safe-area-inset-left,0px))}
 #space-flight .flight-engine-lever{min-width:54px;padding-inline:2px}
 #space-flight .flight-engine-lever[hidden]{display:none!important}
 #space-flight .flight-throttle-track{position:relative;height:112px;width:44px;touch-action:none;cursor:ns-resize}
 #space-flight .flight-throttle-track::before{content:"";position:absolute;inset:8px 19px;border-radius:6px;background:linear-gradient(#78dcc8,#83a8b1 50%,#e99966)}
 #space-flight .flight-throttle-track::after{content:"";position:absolute;top:calc(var(--lever-position,14%) + var(--lever-inset,5.76px));left:50%;width:26px;height:14px;transform:translate(-50%,-50%);border-radius:4px;border:1px solid #e0fbff;background:#305d75;pointer-events:none}
 #space-flight .flight-engine-lever output{font:700 11px ui-monospace,monospace}
 #space-flight .flight-engine-lever small{font-size:9px;color:#afd7e0}
 #space-flight.ship-piloting .flight-touch-caption{white-space:nowrap}
 @media(max-height:430px){#space-flight .flight-throttle-track{height:76px}#space-flight .flight-engine-lever{padding:3px}}
 #space-flight .ship-windshield-hud{position:absolute;inset:0;z-index:265;pointer-events:none;width:100%;height:100%;display:block;opacity:.96}
#space-flight .ship-windshield-hud[hidden],#space-flight .flight-hud[hidden]{display:none!important}
#space-flight .flight-sensor-layer{position:absolute;inset:0;z-index:270;pointer-events:none;overflow:hidden}
 #space-flight .flight-sensor-layer[hidden]{display:none!important}
 #space-flight .flight-sensor{position:absolute;display:flex;align-items:center;gap:4px;
  transform:translate(-50%,-50%);border:0!important;border-radius:0!important;
  padding:0;background:transparent!important;box-shadow:none!important;color:#a8dfea;
  font:600 11px/1.3 system-ui,sans-serif;text-shadow:0 1px 3px #000,0 0 5px #000,0 0 7px #000;
  white-space:nowrap;width:124px;min-height:32px;cursor:pointer}
 #space-flight .flight-sensor[data-category="hostile"]{color:#ff9a41}
 #space-flight .flight-sensor[data-category="friendly"]{color:#62baff}
 #space-flight .flight-sensor[data-category="neutral"]{color:#71eea2}
 #space-flight .flight-sensor[data-category="resource"]{color:#e6c985}
 #space-flight .flight-sensor[data-locked="true"]{color:#ff4747}
 #space-flight .flight-sensor-arrow{display:inline-block;min-width:17px;color:inherit;text-align:center;font-size:15px}
 #space-flight .flight-sensor-name{overflow:hidden;text-overflow:ellipsis}
 #space-flight .flight-sensor-details{min-width:0;display:flex;flex-direction:column;gap:1px;background:transparent!important}
 #space-flight .flight-sensor-distance{font:400 10px/1.2 ui-monospace,monospace;color:inherit}
 @media(max-width:590px){#space-flight .flight-sensor{font-size:10px;padding:2px 4px}
 #space-flight .flight-sensor-distance{font-size:9px}}
 #space-flight .flight-look-pad{position:absolute;z-index:280;bottom:calc(79px + env(safe-area-inset-bottom,0px));right:calc(10px + env(safe-area-inset-right,0px));width:106px;height:112px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:3px;color:#e6f9ff;pointer-events:auto;touch-action:none;user-select:none}
 #space-flight .flight-look-pad[hidden]{display:none!important}
 #space-flight .flight-look-ring{width:88px;height:88px;border:2px solid #b5d3ff;border-radius:50%;display:grid;place-items:center;background:#182d52c9;box-shadow:0 0 0 4px #04182273}
 #space-flight .flight-look-nub{width:39px;height:39px;border-radius:50%;border:2px solid #e0ecff;background:#6c9ce1;pointer-events:none}
 #space-flight .flight-look-caption{font-size:10px;font-weight:650;text-shadow:0 1px 4px #001}
 #space-flight.integrated .flight-look-pad{pointer-events:auto}
 @media(pointer:fine){#space-flight .flight-touch-pad,#space-flight .flight-look-pad{display:none!important}}
 @media(max-width:590px){#space-flight .flight-look-pad{width:95px;height:100px}#space-flight .flight-look-ring{width:78px;height:78px}}
 @media(max-width:590px){#space-flight .flight-head strong{font-size:12px;max-width:45%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#space-flight .flight-head button{font-size:11px;padding:4px 5px}#space-flight .flight-touch-pad{width:95px;height:100px}#space-flight .flight-touch-ring{width:78px;height:78px}#space-flight.flight-wide .flight-actions input[type=range]{width:90px}}
 `;
 document.head.append(style);
 const root=document.createElement("section");root.id="space-flight";root.hidden=true;root.setAttribute("role","region");root.setAttribute("aria-label","惑星間宇宙船の操縦席");
 root.innerHTML='<div class="flight-head"><strong id="flight-route">🚀 宇宙船 / 航行準備</strong><div><button id="flight-crew-exit" type="button" hidden>テストを終了</button> <button id="flight-avatar-v10" type="button" aria-haspopup="dialog">アバター編集</button> <button id="flight-crew-view" type="button" aria-pressed="false">三人称</button> <button id="flight-view" type="button">🎮 船内 / 操縦席</button> <button id="flight-camera" type="button" aria-pressed="false">🚀 船外追従</button> <button id="flight-hud-mode" type="button" aria-pressed="true">🪟 窓HUD</button> <button id="flight-remote" type="button" aria-pressed="false">📡 リモコン</button> <button id="flight-wide" type="button" aria-pressed="false">⛶ 広画面</button> <button id="flight-save" type="button">💾 航行保存</button> <button id="flight-cancel" type="button">↶ 出発取消</button></div></div>'+
  '<div class="flight-display"><canvas id="flight-canvas" width="960" height="540" aria-label="宇宙船の操縦席から見える星空と目的惑星"></canvas><canvas id="ship-3d-canvas" aria-label="3D宇宙船船内：操縦室、連絡通路、貨物室" hidden></canvas><canvas class="ship-windshield-hud" id="ship-windshield-hud" aria-label="重力圏フロントガラスHUD：水平線、ピッチ、方位、速度、高度、経緯度" hidden></canvas><div class="flight-sensor-layer" id="flight-sensors" hidden aria-label="宇宙船目標表示"></div><div class="flight-hud" id="flight-hud"></div><div class="flight-engine-lever" hidden><small>↑ ワープ</small><small id="flight-warp-target" hidden></small><div id="flight-throttle" class="flight-throttle-track" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="-100" aria-valuemax="125" aria-valuenow="72" aria-label="アフターバーナーとワープギア"></div><small>↓ 逆噴射</small><output>72%</output></div><div class="flight-engine-lever flight-vol-lever" hidden><small>VOL ↑</small><div id="flight-vol" class="flight-throttle-track" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" aria-label="VOL上下スラスター"></div><small>↓</small><output>0%</output></div><div class="flight-touch-pad" role="group" aria-label="宇宙船・船内の仮想スティック"><div class="flight-touch-ring"><div class="flight-touch-nub"></div></div><small class="flight-touch-caption">船内歩行</small></div><div class="flight-look-pad" role="group" aria-label="右スティック：カメラの視線移動"><div class="flight-look-ring"><div class="flight-look-nub"></div></div></div><div class="flight-view-distance" hidden><button type="button" id="flight-zoom-near" aria-label="宇宙船にカメラを近づける">＋</button><button type="button" id="flight-zoom-far" aria-label="宇宙船からカメラを離す">－</button></div></div>'+
  '<div class="flight-readout"><div class="flight-stat" id="flight-phase"></div><div class="flight-stat" id="flight-fuel"></div><div class="flight-stat" id="flight-heading"></div></div>'+
  '<div id="flight-walk" class="flight-walk"><button type="button" data-flight-move="leftTurn">↶ 視点</button><button type="button" data-flight-move="forward">↑ 前進</button><button type="button" data-flight-move="back">↓ 後退</button><button type="button" data-flight-move="left">← 横移動</button><button type="button" data-flight-move="right">横移動 →</button><button type="button" data-flight-move="rightTurn">視点 ↷</button></div><div id="flight-nearby" class="flight-crew"></div><div id="flight-dialogue" role="status" aria-live="polite"></div><div class="flight-actions"><button type="button" id="flight-left">◀ 左旋回</button><button type="button" id="flight-right">右旋回 ▶</button><button type="button" id="flight-auto">自動航行</button><button type="button" id="flight-translate" aria-pressed="false" hidden>平行移動</button><button type="button" id="flight-main" class="primary">🚀 離陸</button></div>'+
  '<div class="flight-guide">船内：WASD／方向ボタンで歩行、Q/E・ドラッグで見回し。操縦盤の青=スキャン、黄=兵装、赤=発射。船外ハッチ右側の点灯スイッチはVRトリガーで開閉。Quest Xは近接乗船・着席に対応。宇宙戦：📡スキャンで🔹味方・♦資源・🔸敵性・🟢中立を可視化。敵をタップ／VRで視線保持してロックオン♦️、トリガー・Space・発射ボタンで攻撃。📻通信で停戦・降伏の交渉ができます。</div>';
 (document.querySelector(".canvas-wrap")||document.body).append(root);
 const crewBubbles=new Map();
 function clearCrewBubbles(){for(const bubble of crewBubbles.values())bubble.remove();crewBubbles.clear();}
 const decisionPanel=document.createElement("div");decisionPanel.className="bridge-decisions";decisionPanel.hidden=true;
 decisionPanel.setAttribute("aria-label","艦長の未決案件");root.append(decisionPanel);
 let decisionKey="";
 function renderDecisions(v){
  const items=v.interior.bridge?.items||[];
  decisionPanel.hidden=!items.length;
  const key=items.map(i=>i.id).join(":");
  if(key!==decisionKey){
   decisionKey=key;decisionPanel.replaceChildren();
   for(const item of items){
    const section=document.createElement("section");
    const title=document.createElement("strong");title.textContent=(item.speakerId==="navigator"?"副官":"火器管制官")+" — 判断待ち";
    const prompt=document.createElement("div");prompt.textContent=item.text;
    const timer=document.createElement("small");timer.dataset.decisionTimer=item.id;
    section.append(title,prompt,timer);
    for(const [id,label] of item.options){
     const button=document.createElement("button");button.type="button";button.textContent=label;
     button.onclick=()=>{const current=get();if(current!==v)return;
      const result=v.interior.bridge.answer(item.id,id,v,getCombat?.());
      notify?.(result.message);if(result.ok){onCrewSpeech(item.speakerId,result.message,v.interior);onSave?.();}renderDecisions(v);
     };section.append(button);
    }
    decisionPanel.append(section);
   }
  }
  for(const timer of decisionPanel.querySelectorAll("[data-decision-timer]")){
   const item=items.find(i=>i.id===timer.dataset.decisionTimer);
   const label=item?.remaining===null?"回答まで保持":"残り "+Math.ceil(item?.remaining||0)+" 秒";
   if(timer.textContent!==label)timer.textContent=label;
  }
 }

 const holograms=installShipCockpitHologram({root,getVoyage:get,getCombat,onLaunch,onTransfer,onLand,onHatch,switchWeapon,notify});
 const $=id=>root.querySelector("#"+id);
 const screen=$("flight-canvas"),ctx=screen.getContext("2d"),shipCanvas=$("ship-3d-canvas");
 const windshield=$("ship-windshield-hud"),windshieldCtx=windshield.getContext("2d");
 const worldCanvas=getWorldCanvas?.();
 const unified=Boolean(worldCanvas);
 const ship3D=unified?{supported:true,render:()=>true,destroy:()=>{}}:
  installShipInterior3D(shipCanvas,{get:()=>{
   const voyage=get();return {voyage,interior:voyage?.interior};
  }});
 root.classList.toggle("integrated",unified);
 for(const el of root.querySelectorAll(".flight-sensor-layer,.flight-touch-pad,.flight-look-pad,.flight-engine-lever,.flight-view-distance"))root.append(el);
 const held=new Set();let nearKey="",lastView="";
 const viewStorageKey="ue:ship-view:v1";
 let savedView={};try{savedView=JSON.parse(localStorage.getItem(viewStorageKey)||"{}");}catch(_){}
 let viewSettings=normalizeShipViewSettings(savedView);
 let translating=false;
 let chase=false,wide=viewSettings.wide,remotePilot=false;
 let chaseDistance=52,orbitYaw=0,orbitPitch=.31,shipPointer=null,shipStick={x:0,y:0};
 const shipSensors=installShipSensorHUD(root,{getRenderer:getWorldRenderer});
 const touchPad=root.querySelector(".flight-touch-pad"),touchNub=root.querySelector(".flight-touch-nub");
 const lookPad=root.querySelector(".flight-look-pad"),lookNub=root.querySelector(".flight-look-nub");
 let lookPointer=null,lookStick={x:0,y:0};
 function resetLookStick(){lookPointer=null;lookStick={x:0,y:0};lookNub.style.transform="translate(0px,0px)";}
 function updateLookStick(e){
  const bounds=lookPad.querySelector(".flight-look-ring").getBoundingClientRect();
  const radius=Math.max(1,Math.min(bounds.width,bounds.height)*.31);
  const dx=e.clientX-(bounds.left+bounds.width/2),dy=e.clientY-(bounds.top+bounds.height/2);
  const scale=Math.min(1,radius/Math.max(1,Math.hypot(dx,dy)));
  lookStick={x:dx*scale/radius,y:dy*scale/radius};
  lookNub.style.transform="translate("+Math.round(dx*scale)+"px,"+Math.round(dy*scale)+"px)";
 }
 lookPad.addEventListener("pointerdown",e=>{
  if(lookPointer!==null||root.hidden||(e.pointerType==="mouse"&&e.button!==0))return;
  e.preventDefault();lookPointer=e.pointerId;lookPad.setPointerCapture?.(e.pointerId);updateLookStick(e);
 });
 lookPad.addEventListener("pointermove",e=>{if(e.pointerId===lookPointer){e.preventDefault();updateLookStick(e);}});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])
  lookPad.addEventListener(type,e=>{if(e.pointerId===lookPointer)resetLookStick();});
 function resetShipStick(){shipPointer=null;shipStick={x:0,y:0};touchNub.style.transform="translate(0px,0px)";}
 function updateShipStick(e){
  const bounds=touchPad.querySelector(".flight-touch-ring").getBoundingClientRect();
  const radius=Math.max(1,Math.min(bounds.width,bounds.height)*.31);
  const dx=e.clientX-(bounds.left+bounds.width/2),dy=e.clientY-(bounds.top+bounds.height/2);
  const scale=Math.min(1,radius/Math.max(1,Math.hypot(dx,dy)));
  shipStick={x:dx*scale/radius,y:dy*scale/radius};
  touchNub.style.transform="translate("+Math.round(dx*scale)+"px,"+Math.round(dy*scale)+"px)";
 }
 touchPad.addEventListener("pointerdown",e=>{
  if(shipPointer!==null||root.hidden||(e.pointerType==="mouse"&&e.button!==0))return;
  e.preventDefault();shipPointer=e.pointerId;touchPad.setPointerCapture?.(e.pointerId);updateShipStick(e);
 });
 touchPad.addEventListener("pointermove",e=>{
  if(e.pointerId===shipPointer){e.preventDefault();updateShipStick(e);}
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"])
  touchPad.addEventListener(type,e=>{if(e.pointerId===shipPointer)resetShipStick();});
 document.addEventListener("visibilitychange",()=>{if(document.hidden){resetShipStick();resetLookStick();}});
 function setViewSettings(values={}){
  viewSettings=normalizeShipViewSettings({...viewSettings,...values});
  wide=viewSettings.wide;
  try{localStorage.setItem(viewStorageKey,JSON.stringify(viewSettings));}catch(_){}
  syncShipCamera();return {...viewSettings};
 }
 function getViewSettings(){return {...viewSettings};}
 function seatedPilot(v){return Boolean(v&&(v.seated===true||v.kind!=="surface-to-surface"&&v.interior?.mode==="cockpit"));}
 function canPilot(v){return Boolean(v?.active&&!v.interior?.buggyMounted&&(seatedPilot(v)||remotePilot)&&!v?.isCrewTest);}
 function syncShipCamera(){
  const v=get(),seated=seatedPilot(v),piloting=canPilot(v);
  if(!piloting)chase=false;
  const viewer=getWorldRenderer?.();
  if(viewer){
   viewer.shipCameraMode=chase?"chase":remotePilot&&!seated?"remote":"cockpit";
   viewer.shipHUDMode=viewSettings.hudMode;
   viewer.shipRemotePilot=remotePilot&&!seated&&!v?.interior?.buggyMounted;
   viewer.shipWideView=wide;
   viewer.shipCrewView=crewView;
    viewer.shipCockpitFov=viewSettings.fov;
   viewer.shipChaseDistance=chaseDistance;
   viewer.shipOrbitYaw=orbitYaw;viewer.shipOrbitPitch=orbitPitch;
  }
  const crewViewButton=$("flight-crew-view");
  crewViewButton.hidden=piloting||!unified;
  crewViewButton.setAttribute("aria-pressed",String(crewView));
  crewViewButton.textContent=crewView?"一人称":"三人称";
  root.classList.toggle("flight-wide",wide);
  root.classList.toggle("ship-piloting",piloting);
  for(const lever of root.querySelectorAll(".flight-engine-lever"))lever.hidden=!piloting;
  $("flight-camera").hidden=!piloting;
  $("flight-camera").textContent=chase?"🪑 操縦席視点":"🚀 船外追従";
  $("flight-camera").setAttribute("aria-pressed",String(chase));
  $("flight-wide").textContent=wide?"▣ 詳細UI":"⛶ 広画面";
  $("flight-wide").setAttribute("aria-pressed",String(wide));
  root.querySelector(".flight-view-distance").hidden=!chase;
  const modeButton=$("flight-hud-mode");
  modeButton.textContent=viewSettings.hudMode==="glass"?"🪟 窓HUD":"◉ 画面HUD";
  modeButton.setAttribute("aria-pressed",String(viewSettings.hudMode==="glass"));
  modeButton.title="窓固定HUDと従来の画面固定HUDを切り替えます。VRでは窓固定を優先します。";
  const remoteButton=$("flight-remote");
  remoteButton.hidden=Boolean(v?.isCrewTest);
  remoteButton.textContent=remotePilot?"📡 リモコン ON":"📡 リモコン";
  remoteButton.setAttribute("aria-pressed",String(remotePilot));
   lookPad.hidden=!viewSettings.rightStick&&!v?.interior?.buggyMounted;
  const translationMode=translating&&v?.canTranslate;
  const translationButton=$("flight-translate");
  translationButton.hidden=!piloting||!v?.canTranslate;
  translationButton.textContent=translationMode?"操舵に戻す":"平行移動";
  translationButton.setAttribute("aria-pressed",String(Boolean(translationMode)));
  touchPad.querySelector(".flight-touch-caption").textContent=piloting?
   (translationMode?"↔ 横移動 / ↑上昇 ↓下降":"↔ 旋回 / ↑機首上げ ↓機首下げ"):(v?.interior?.buggyQuickDrive?"↔ ステアリング":"船内歩行");
  touchPad.style.left=piloting?"calc(125px + env(safe-area-inset-left,0px))":"";
  touchPad.style.transform="";
 }
 $("flight-camera").addEventListener("click",()=>{if(!canPilot(get()))return;chase=!chase;syncShipCamera();});
 $("flight-wide").addEventListener("click",()=>setViewSettings({wide:!wide}));
 $("flight-hud-mode").addEventListener("click",()=>setViewSettings({hudMode:viewSettings.hudMode==="glass"?"overlay":"glass"}));
 $("flight-remote").addEventListener("click",()=>{
  const v=get();
  if(!v?.active||v?.isCrewTest)return;
  // Explicit activation: never move the player or silently start engines.
  remotePilot=!remotePilot;
  chase=false;translating=false;resetShipStick();
  if(remotePilot)setViewSettings({hudMode:"overlay"});
  syncShipCamera();render();
 });
 $("flight-zoom-near").addEventListener("click",()=>{chaseDistance=Math.max(28,chaseDistance-12);syncShipCamera();});
 $("flight-zoom-far").addEventListener("click",()=>{chaseDistance=Math.min(150,chaseDistance+12);syncShipCamera();});

 function cockpitAvailable(){const v=get();return Boolean(v?.interior&&ship3D.supported);}
 function showCargo(){
  const resources=getCargo?.()||{};
  const entries=Object.entries(resources).filter(([,v])=>Number(v)>0).sort((a,b)=>a[0].localeCompare(b[0],"ja"));
  $("flight-dialogue").textContent=entries.length?
   "📦 船倉： "+entries.slice(0,18).map(([k,v])=>k+" ×"+v).join(" ／ ")+(entries.length>18?" ほか"+(entries.length-18)+"種":""):
   "📦 船倉は空です。惑星で採掘した資源がここに表示されます。";
 }
 const gestureIcons={salute:"🫡",handshake:"🤝",thumbsUp:"👍",doubleThumbs:"👍👍",hug:"🫂"};
 let crewTarget=null,crewView=false,activeVoyage=null;
 function showCrew(id){
  const current=get(),interior=current?.interior;
  if(!interior||!interior.canTalkToCrew(interior.crew.find(person=>person.id===id)))return false;
  if(interior.seated&&interior.crew.find(c=>c.id===id)?.bridgeRole){
   const reply=interior.talk(id,current);
   if(reply.ok){onCrewSpeech(id,reply.message,interior);renderDecisions(current);return true;}
  }
  if(interior.mode!=="interior"||interior.seated)return false;
  if(id==="navigator"&&!current.isCrewTest){
   const reply=interior.talk(id,current);
   if(reply?.ok&&onOfficerCommand(current)){
    crewTarget=id;held.clear();resetShipStick();resetLookStick();updateNearby();return true;
   }
  }
  crewTarget=crewTarget===id?null:id;
  updateNearby();
  return true;
 }
 $("flight-avatar-v10").addEventListener("click",()=>{
  held.clear();resetShipStick();resetLookStick();
  onEditAvatar?.(crewTarget||"player");
 });
 $("flight-crew-exit").addEventListener("click",()=>onExitCrewTest?.());
 $("flight-crew-view").addEventListener("click",()=>{
  crewView=!crewView;syncShipCamera();
 });
 function renderCrewChat(v,interiorView){
  const viewport=unified?worldCanvas:shipCanvas;
  const viewer=getWorldRenderer?.();
  const speeches=v?.interior?.bridge?.speeches(v.interior.routine?.speech)||[];
  if(!viewport||(!interiorView&&(!v?.seated||chase||remotePilot))||root.hidden){
   clearCrewBubbles();return;
  }
  const rect=viewport.getBoundingClientRect(),parent=root.getBoundingClientRect();
  const active=new Set(),positions=[];
  for(const speech of speeches){
   const point=viewer?.shipCrewSpeechPoints?.find(p=>p.id===speech.speakerId&&p.onScreen);
   if(!point)continue;
   const id=speech.speakerId,actor=v.interior.crew.find(c=>c.id===id);
   active.add(id);
   let bubble=crewBubbles.get(id);
   if(!bubble){
    bubble=document.createElement("div");bubble.className="ship-crew-chat-bubble";
    bubble.dataset.speaker=id;bubble.setAttribute("role","status");
    bubble.append(document.createElement("strong"),document.createElement("span"),document.createElement("i"));
    bubble.lastChild.className="crew-bubble-line";root.append(bubble);crewBubbles.set(id,bubble);
   }
   const label=(actor?.title||actor?.name||"クルー")+" · "+speech.topic,text="「"+speech.text+"」";
   if(bubble.firstChild.textContent!==label)bubble.firstChild.textContent=label;
   if(bubble.children[1].textContent!==text)bubble.children[1].textContent=text;
   positions.push({id,x:rect.left-parent.left+point.u*rect.width,y:rect.top-parent.top+point.v*rect.height,w:bubble.offsetWidth,h:bubble.offsetHeight});
  }
  for(const [id,bubble] of crewBubbles)if(!active.has(id)){bubble.remove();crewBubbles.delete(id);}
  for(const p of placeCrewBubbles(positions,parent.width,parent.height)){
   const bubble=crewBubbles.get(p.id),line=bubble.lastChild;
   bubble.style.left=p.left+"px";bubble.style.top=p.top+"px";
   const startX=Math.max(8,Math.min(p.w-8,p.x-p.left)),startY=p.h;
   const dx=p.x-p.left-startX,dy=p.y-p.top-startY;
   line.style.left=startX+"px";line.style.top=startY+"px";
   line.style.width=Math.hypot(dx,dy)+"px";line.style.transform="rotate("+Math.atan2(dy,dx)+"rad)";
  }
 }
 let stairs=null;
 function updateNearby(){
  const v=get(),interior=v?.interior;
  if(!interior||interior.mode!=="interior")return;
  const people=interior.seated?interior.crew.filter(c=>interior.canTalkToCrew(c)):interior.nearCrew(),stations=v.isCrewTest?[]:interior.nearStations();
  const companionName=getCompanions?.()?.[0];
  if(!people.some(person=>person.id===crewTarget))crewTarget=null;
  const target=people.find(person=>person.id===crewTarget),busy=interior.greetings.pair;
  const distance=target?interior.distance(target):Infinity;
  const loaded=Boolean(target&&crewAvatarReady(target));
  const gestures=Object.entries(CREW_GESTURES).filter(([id])=>crewGestureVisible(id,crewRestrictedUnlocked()));
   const motionKey=target?gestures.map(([id,move])=>id+":" +
   Number(!busy&&(!move.distance||distance<=move.distance))).join(""):"";
  const destination=deckDestination(v);
  const key=[destination,!!stairs,crewTarget,motionKey,...people.map(p=>p.id+(p.id==="companion"?companionName||"":"")),
   ...stations.map(s=>s.id)].join(":");
  if(key===nearKey)return;nearKey=key;
  const panel=$("flight-nearby");panel.replaceChildren();
  if(destination){
   const button=document.createElement("button");
   button.type="button";button.id="flight-stairs";
   button.style.cssText="min-height:44px;padding:6px 12px;background:#105855;border-color:#78ded0";
   button.textContent=stairs?"■ 移動を中止":destination==="lower"?"↓ 格納庫へ":"↑ 2階へ";
   button.onclick=()=>{
    if(get()!==v||!deckDestination(v))return;
    if(stairs){stairs=null;updateNearby();return;}
    stairs=stairsRoute(interior,destination);
    if(!stairs)notify?.("階段までの通路を確認してください");
    else {notify?.("階段へ自動歩行中。スティックで中止できます");updateNearby();}
   };
   panel.prepend(button);
  }
  const label=document.createElement("span");label.textContent="近く：";panel.append(label);
  for(const person of people){
   const button=document.createElement("button");button.type="button";
   const name=person.title?person.title+"（"+person.name+"）":person.id==="companion"&&companionName?companionName:person.name;
   button.textContent="💬 "+name;
   button.setAttribute("aria-expanded",String(crewTarget===person.id));
   button.addEventListener("click",()=>showCrew(person.id));
   panel.append(button);
  }
  if(target){
   const person=target;
   const row=document.createElement("div");
   row.className="crew-gestures";row.setAttribute("role","group");row.setAttribute("aria-label","乗員とのアクション");
   const talk=document.createElement("button");talk.type="button";talk.textContent="話す";
   talk.addEventListener("click",()=>{
    const current=get();const reply=current?.interior?.talk(person.id,current);
    if(reply?.message)$("flight-dialogue").textContent=reply.ok?
     (person.title||person.name)+"「"+reply.message+"」":reply.message;
    if(reply?.ok&&reply.message)onCrewSpeech(person.id,reply.message,current?.interior);
    if(reply?.ok&&person.id==="navigator"&&!current.isCrewTest)onOfficerCommand(current);
   });
   row.append(talk);
   for(const [id,move] of gestures){
    const button=document.createElement("button");button.type="button";button.dataset.crewGesture=id;
    button.textContent=(gestureIcons[id]||"")+" "+move.label;
    button.disabled=Boolean(busy||move.distance&&distance>move.distance);
    if(!loaded)button.title="アニメーションモデル読み込み中。動作は実行できます";
    else if(!busy&&button.disabled)button.title=move.distance+"m以内まで近づいてください";
    button.addEventListener("click",()=>{
     if(!crewGestureVisible(id,crewRestrictedUnlocked()))return;
     const living=get()?.interior;
     const result=living?.greetings.start(living,person.id,id);
     if(result)$("flight-dialogue").textContent=result.message;
     updateNearby();
    });
    row.append(button);
   }
   panel.append(row);
  }
  for(const station of stations){
   const button=document.createElement("button");button.type="button";button.textContent=station.id==="cargo"?"📦 貨物確認":station.id==="helm"?"🪑 操縦席":station.id==="engine"?"⚙️ 発電機制御":station.id==="engine-door"?(interior.engineRoomDoorOpen?"扉を閉じる":"機関室を開く"):"🧭 航法盤";
   button.addEventListener("click",()=>{
    if(station.id==="cargo"){showCargo();return;}
    if(station.id==="helm"){
     const current=get();if(current?.kind==="surface-to-surface"){
      const result=current.sit();if(result?.message)$("flight-dialogue").textContent=result.message;
     }else if(current)current.interior.mode="cockpit";
     render();return;
    }
    const current=get();
    if(station.id==="engine-door"){const result=current.interior.toggleEngineRoomDoor();$("flight-dialogue").textContent=result.message;render();return;}
    if(station.id==="engine"&&current?.powerPlant){const plant=current.powerPlant;if(plant.failed)plant.requestRepair();$("flight-dialogue").textContent=plant.statusText();return;}
    $("flight-dialogue").textContent=station.id==="engine"?
     "⚙️ 推進系：燃料"+Math.round(current?.fuel||0)+"%／スロットル"+Math.round((current?.throttle||0)*100)+"%":
     "🧭 航路：目的地 "+(bodyById(current?.destinationId)?.name||"未設定")+"／進捗 "+Math.round((current?.progress||0)*100)+"%";
   });panel.append(button);
  }
  if(!people.length&&!stations.length)label.textContent="";
 }
 // Pointer-held buttons and keyboard are two input paths for the same collision-aware navigation.
 for(const button of root.querySelectorAll("[data-flight-move]")){
  const name=button.dataset.flightMove;
  button.addEventListener("pointerdown",e=>{
   if(root.hidden||!cockpitAvailable()||document.querySelector("dialog[open]"))return;
   e.preventDefault();button.setPointerCapture?.(e.pointerId);held.add(name);
   applyMove(.12);
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])
   button.addEventListener(event,()=>held.delete(name));
 }
 const keys=new Map([["w","forward"],["arrowup","forward"],["s","back"],["arrowdown","back"],
  ["a","left"],["arrowleft","left"],["d","right"],["arrowright","right"],
  ["q","leftTurn"],["e","rightTurn"]]);
 document.addEventListener("keydown",event=>{
  if(root.hidden||!get()?.interior||!keys.has(event.key.toLowerCase())||event.target.closest?.("dialog[open]")||
     (["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName)||event.target.closest?.(".flight-throttle-track")))return;
  event.preventDefault();held.add(keys.get(event.key.toLowerCase()));
 });
 document.addEventListener("keyup",event=>{const key=keys.get(event.key.toLowerCase());if(key)held.delete(key);});
 window.addEventListener("blur",()=>{held.clear();resetShipStick();resetLookStick();});
 const dragTarget=unified?worldCanvas:shipCanvas;
 installShipViewGestures(dragTarget,{
  isActive:()=>!root.hidden,isRoaming:()=>chase&&seatedPilot(get()),getInterior:()=>get()?.interior,
  onMaintenanceStart:(x,y,rect)=>getWorldRenderer?.()?.hangarBuggyControl?.()?.beginMaintenanceGesture(x,y,rect),
  onOrbit:(dx,dy)=>{orbitYaw=(orbitYaw+dx*.008)%(2*Math.PI);orbitPitch=clamp(orbitPitch+dy*.005,-.42,1.37);syncShipCamera();},
  onZoom:delta=>{chaseDistance=clamp(chaseDistance+Math.sign(delta)*6,28,150);syncShipCamera();},
  onTap:(x,y)=>{
   if(onArmoryTap(x,y))return;
   const viewer=getWorldRenderer?.(),canvas=viewer?.canvas;
   if(canvas&&viewer.shipCrewHitPoints?.length){
    const box=canvas.getBoundingClientRect();
    const crew=pickShipContact(viewer.shipCrewHitPoints,box,x,y,36);
    if(crew&&showCrew(crew.id))return;
   }
   viewer?.handleShipTap?.(x,y);
  }
 });
 function applyMove(dt){
  const v=get(),state=v?.interior;
  if(!state||!Number.isFinite(dt)||dt<=0||document.querySelector("#avatar-v10-dialog[open],#officer-command-dialog[open]"))return;
  if(stairs&&(stairs.person!==state||!deckDestination(v)||remotePilot))stairs=null;
  if(lookPointer!==null&&!state.mechMounted){
   const d=shipCameraStickDelta(lookStick,dt);
   if(chase&&canPilot(v)){
    orbitYaw=(orbitYaw+d.yaw)%(Math.PI*2);
    orbitPitch=clamp(orbitPitch-d.pitch,-.42,1.37);
    syncShipCamera();
   }else state.turn(d.yaw,d.pitch);
  }
  const n=key=>Number(held.has(key));
  if(state.mechMounted)return;
  if(state.buggyMounted){state.turn((n("rightTurn")-n("leftTurn"))*dt*1.7);return;}
  if(state.mode==="interior"&&!state.seated&&!remotePilot){
   state.turn((n("rightTurn")-n("leftTurn"))*dt*1.7);
   const axis=shipPointer===null?{forward:0,sideways:0}:shipTouchAxes(shipStick);
   const f=n("forward")-n("back")+axis.forward,s=n("right")-n("left")+axis.sideways;
   if((v.airlockWalk||v.airlockSequence)&&(Math.abs(f)+Math.abs(s)>.15))v.cancelAirlockWalk();
   if(stairs&&Math.hypot(f,s)>.12)stairs=null;
   if(stairs){
    if(document.querySelector("dialog[open]"))return;
    const result=stairs.advance(dt,lookPointer===null&&!n("rightTurn")&&!n("leftTurn"));
    if(result!=="walking"){
     notify?.(result==="blocked"?"通路がふさがれています":stairs.destination==="lower"?"格納庫に着きました":"2階に着きました");
     stairs=null;
    }
   }else if(!v.airlockWalk&&!v.airlockSequence)state.walk(f,s,dt);
  }else if(canPilot(v)){
   if(translating&&v.canTranslate)return;
   const joystick=shipPointer===null?{x:0,y:0}:shipStick;
   const pilot=shipTouchPilot({x:joystick.x+n("right")-n("left"),
    y:joystick.y+n("back")-n("forward")},dt,
    v.kind==="surface-to-surface"?{yawDegPerSecond:26,pitchDegPerSecond:21}:undefined);
   if((pilot.yawDelta||pilot.pitchDelta)&&
      !["docked","preflight","landed","touchdown"].includes(v.status))
    v.setAutopilot?.(false);
   if(!v.autopilot&&!["docked","preflight","landed","touchdown"].includes(v.status)){
    if(pilot.yawDelta&&typeof v.steer==="function")v.steer(pilot.yawDelta);
    if(pilot.pitchDelta&&typeof v.pitch==="function")v.pitch(pilot.pitchDelta);
   }
  }
 }
 $("flight-view").addEventListener("click",()=>{
  const current=get();if(!current)return;
  if(current.kind==="surface-to-surface"){
   const result=current.seated?current.stand():
    current.isNearSeat()?current.sit():{ok:false,message:"船内を歩いて操縦席へ近づいてください"};
   if(result?.message)$("flight-dialogue").textContent=result.message;
   if(!result?.ok)return;
  }else{
   current.interior.mode=current.interior.mode==="interior"?"cockpit":"interior";
  }
  nearKey="";held.clear();resetShipStick();render();
 });

 const main=$("flight-main");
 const run=(fn)=>{const result=fn();if(result?.message)notify?.(result.message);return result;};
 function bindLever(id,max,read,command){
  const track=$(id),output=track.parentElement.querySelector("output");
  let pointer=null;
  function drag(event){
   const bounds=track.getBoundingClientRect();
   if(!bounds.height)return;
   const position=(event.clientY-bounds.top-8)/Math.max(1,bounds.height-16);
   command(Math.round(clamp(max-(max+100)*position,-100,max)));
  }
  track.addEventListener("pointerdown",event=>{
   if(pointer!==null||event.button!==0||!canPilot(get()))return;
   if(id==="flight-throttle")warpFeedback="";
   event.preventDefault();pointer=event.pointerId;
   track.setPointerCapture(pointer);drag(event);
  });
  track.addEventListener("pointermove",event=>{if(event.pointerId===pointer)drag(event);});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])
   track.addEventListener(type,event=>{if(event.pointerId===pointer)pointer=null;});
  track.addEventListener("keydown",event=>{
   const voyage=get();
   if(!canPilot(voyage))return;
   const value=read(voyage);
   const up=max>100&&value===100?max:value+5;
   const down=value>100?100:value-5;
   const next={ArrowUp:up,ArrowRight:up,ArrowDown:down,ArrowLeft:down,Home:-100,End:max,Escape:0}[event.key];
   if(next===undefined)return;
   if(id==="flight-throttle")warpFeedback="";
   event.preventDefault();event.stopPropagation();command(clamp(next,-100,max));
  });
  return (voyage,label)=>{
   const value=read(voyage),position=(max-value)/(max+100);
   track.style.setProperty("--lever-position",(position*100)+"%");
   track.style.setProperty("--lever-inset",(8-position*16)+"px");
   track.setAttribute("aria-valuenow",String(value));
   track.setAttribute("aria-valuetext",label);
   output.textContent=label;
  };
 }
 let warpFeedback="";
 const renderThrottle=bindLever("flight-throttle",125,v=>v.warpEngaged?125:Math.round(v.throttle*100),percent=>{
  const v=get();
  if(!canPilot(v)||v.engineRunning===false)return;
  if(percent>=115){
   if(!v.warpEngaged&&!warpFeedback){
    const result=run(()=>v.setWarp(true));
    if(!result.ok)warpFeedback=!v.canTranslate?"宇宙で使用":!v.destinationId?"目標を選択":"ワープ不可";
   }
   return;
  }
  warpFeedback="";
  v.setThrottle(Math.min(100,percent)/100);
  v.setAutopilot(false);
 });
 const renderVOL=bindLever("flight-vol",100,v=>Math.round((v.volThrottle||0)*100),percent=>{
  const v=get();
  if(!canPilot(v)||v.inWarp||v.engineRunning===false)return;
  v.volThrottle=percent/100;
  if(percent)v.setAutopilot(false);
 });
 $("flight-left").addEventListener("click",()=>{const v=get();if(canPilot(v))v.steer(-8);});
 $("flight-right").addEventListener("click",()=>{const v=get();if(canPilot(v))v.steer(8);});
 $("flight-auto").addEventListener("click",()=>{const v=get();if(canPilot(v))v.setAutopilot(!v.autopilot);});
 $("flight-translate").addEventListener("click",()=>{
  translating=!translating;resetShipStick();syncShipCamera();
 });
 function translationInput(){
  const v=get();
  if(root.hidden||!translating||!v?.canTranslate||!canPilot(v))return;
  const key=name=>Number(held.has(name));
  const stick=shipPointer===null?{x:0,y:0}:shipStick;
  const axes=shipTouchAxes({x:stick.x+key("right")-key("left"),y:stick.y+key("back")-key("forward")});
  if(axes.sideways||axes.forward)v.setAutopilot(false);
  return {strafe:axes.sideways,lift:axes.forward};
 }
 $("flight-save").addEventListener("click",()=>run(onSave));
 $("flight-cancel").addEventListener("click",()=>run(onCancel));
 main.addEventListener("click",()=>{const v=get();if(!v)return;if(v.carrierDocking){run(()=>v.carrierDocking.stage==="docked"?departCarrier(v):cancelCarrierDocking(v));return;}run(["preflight","docked","landed"].includes(v.status)?onLaunch:v.status==="origin-orbit"?onTransfer:onLand);});
 function render(dt=0){
  const v=get();
  if(activeVoyage!==v){
   stairs=null;
   clearCrewBubbles();activeVoyage=v;decisionKey="";decisionPanel.replaceChildren();remotePilot=false;crewTarget=null;crewView=false;nearKey="";lastView="";
   root.classList.toggle("is-crew-test",Boolean(v?.isCrewTest));
  }
  root.hidden=!v?.active||!!v.carrierDocking?.visitor;if(root.hidden){remotePilot=false;decisionPanel.hidden=true;clearCrewBubbles();holograms.update({visible:false});held.clear();resetShipStick();resetLookStick();shipSensors.hide();return;}
  $("flight-crew-exit").hidden=!v.isCrewTest;
  $("flight-cancel").hidden=v.isCrewTest||!v.canCancelDeparture;
  $("flight-view").hidden=Boolean(v.isCrewTest);
  $("flight-save").hidden=Boolean(v.isCrewTest);
  syncShipCamera();
  shipSensors.update(v,{visible:canPilot(v)&&!v.monitorRescuePreview,chase,wide,fovDeg:viewSettings.fov,
   distance:chaseDistance,orbitYaw,orbitPitch});
  if(!ship3D.supported&&v.interior.mode==="interior")v.interior.mode="cockpit";
  applyMove(dt);
  const interiorView=v.interior.mode==="interior"&&!remotePilot;
  shipCanvas.hidden=unified||!interiorView;screen.hidden=interiorView;
  $("flight-walk").hidden=!interiorView;$("flight-nearby").hidden=!interiorView;
  $("flight-view").textContent=v.kind==="surface-to-surface"?(v.seated?"🚶 立って船内へ":"🪑 着席"):(interiorView?"🛰️ 操縦席の星図":"🚶 3D船内");
  if(lastView!==v.interior.mode){lastView=v.interior.mode;crewTarget=null;nearKey="";$("flight-dialogue").textContent="";}
  if(interiorView){updateNearby();if(!unified)ship3D.render();}
   renderCrewChat(v,interiorView);renderDecisions(v);

  const target=bodyById(v.destinationId||(v.status==="atmosphere"?v.originId:null))||{name:"目的地未設定",color:"#a8e2e6"},origin=bodyById(v.originId);
  $("flight-route").textContent=v.isCrewTest?"船内クルーテスト":"🚀 "+origin.name+" → "+target.name+(v.navigationTarget?" ／ 🎯 "+v.navigationTarget.name:"");
  const entryView=["entry","atmosphere","vtol","touchdown"].includes(v.status);
  const height=entryView||v.status==="ascent"?Math.round(groundScenePhase(v).lift):null;
  const gravityBody=entryView||["docked","landed","ascent"].includes(v.status)?bodyById(v.flightBodyId||v.originId):null;
  const gAlt=height??0;
  const gravity=gravityBody?gravityBody.gravity*Math.pow(gravityBody.radiusM/(gravityBody.radiusM+gAlt),2):null;
  holograms.update({visible:seatedPilot(v)&&!chase&&!interiorView,altitude:height,gravity});
  // Transparent, full-windscreen 2D HUD; WebXR uses the equivalent 3D mesh.
  const glassData=canPilot(v)&&!chase&&!interiorView&&!v.isCrewTest&&
   (remotePilot||viewSettings.hudMode==="overlay")?
   windshieldTelemetry(v,{body:bodyById(windshieldBodyId(v)),height}):null;
  windshield.hidden=!glassData;
  $("flight-hud").hidden=Boolean(glassData);
  if(glassData&&windshieldCtx){
   const viewport=windshield.parentElement;
   const cw=Math.max(1,viewport.clientWidth),ch=Math.max(1,viewport.clientHeight);
   const dpr=Math.min(2,window.devicePixelRatio||1);
   const pixelW=Math.round(cw*dpr),pixelH=Math.round(ch*dpr);
   if(windshield.width!==pixelW||windshield.height!==pixelH){windshield.width=pixelW;windshield.height=pixelH;}
   windshieldCtx.setTransform(dpr,0,0,dpr,0,0);
   paintWindshieldHUD(windshieldCtx,cw,ch,glassData);
  }
  $("flight-phase").textContent="段階："+v.phase+
   (height!==null?" ／ 対地高度 約"+height.toLocaleString("ja-JP")+"m":
    v.kind==="surface-to-surface"&&!v.autopilot&&["cruise","approach","flyby"].includes(v.status)?" ／ 惑星へ接近すると着陸降下":"");
  $("flight-fuel").textContent="燃料："+Math.round(v.fuel)+"%"+(v.powerPlant?" / "+v.powerPlant.statusText():"");
  $("flight-fuel").style.color=v.powerPlant?.failed||v.powerPlant?.load>100?"#ffa86a":"";
  const courseSpeed=Math.hypot(v.routeVelocity?.along||0,v.routeVelocity?.cross||0,v.verticalVelocity||0)*100;
  $("flight-heading").textContent="進路："+Math.round(v.heading)+"° / 機首："+Math.round(v.pitchDeg||0)+
   "° / "+(["atmosphere","ascent"].includes(v.status)?"速度 "+Math.round(v.airSpeed)+ " m/s ／ 重力 "+v.gravityMps2.toFixed(2)+" m/s²":"航路速度 "+courseSpeed.toFixed(2)+"%/秒")+
   (v.canTranslate?" / XYZ "+shipEncounterPosition(v).map(n=>Math.round(n)).join(", ")+" m":"");
  $("flight-auto").textContent=v.autopilot?"🧭 自動ON":"🧭 自動OFF";
  $("flight-auto").setAttribute("aria-pressed",String(v.autopilot));
  renderThrottle(v,v.inWarp?(v.warpEngaged?"WARP ":"減速 ")+Math.round(v.warpSpeed/.24*100)+"%":
   warpFeedback||Math.round(v.throttle*100)+"%");
  const warpTarget=$("flight-warp-target");
  warpTarget.hidden=!v.destinationId&&!v.pendingDestination;
  warpTarget.textContent=v.pendingDestination?"予約："+bodyById(v.pendingDestination.id)?.name:v.destinationId?(v.inWarp?Math.round(v.warpProgress*100)+"% ": "")+target.name:"";
  renderVOL(v,Math.round((v.volThrottle||0)*100)+"%");

  const groundReady=["preflight","docked","landed"].includes(v.status);
  main.textContent=v.status==="atmosphere"?"🛬 VTOL着陸":v.status==="vtol"?"🛬 垂直降下中":groundReady?(v.departurePending?(v.departureReady?"🚀 離陸許可":"点呼・着席 "+v.departureCount+"/"+v.interior.crew.length):"📢 出発準備") :v.readyToLand?"🔥 大気圏突入":
   v.status==="origin-orbit"&&v.destinationId?"🛰️ 惑星間航行開始":
   v.status==="origin-orbit"||v.status==="parking-orbit"?"🧭 航路を設定":
   v.status==="touchdown"?"🛬 接地確認":v.status==="landed"?"✅ 着陸完了":"🛰️ 航行中";
  main.disabled=v.kind==="surface-to-surface"?
   !(v.seated&&(groundReady&&(!v.departurePending||v.departureReady)||v.status==="atmosphere"||v.readyToLand||v.status==="origin-orbit"&&v.destinationId)):!(groundReady?(v.seated!==false&&v.hatchOpen!==true):v.readyToLand);
  if(v.carrierDocking){main.textContent=v.carrierDocking.stage==="docked"?(isStationPort(dockPortId(v.carrierDocking))?"🚀 出港":"🚀 発艦"):v.carrierDocking.stage.startsWith("depart")?"発艦中":"着艦中止";main.disabled=!v.seated||v.carrierDocking.stage.startsWith("depart");}
  if(v.seated===false){
   $("flight-left").disabled=true;$("flight-right").disabled=true;
  }else{
   $("flight-left").disabled=false;$("flight-right").disabled=false;
  }
  if(interiorView){
   $("flight-hud").textContent=v.isCrewTest?"乗員へ近づいてアクションを選択":entryView?
    "🛬 "+target.name+" / "+(v.landingSite?"着陸地点を捕捉":"地表測量中")+
    "\n"+(v.status==="touchdown"?"接地・エンジン停止":("高度 約"+height.toLocaleString("ja-JP")+"m"))+
    "\n"+(v.status==="touchdown"?"操縦席から外の地表を確認できます":v.status==="atmosphere"?"スティック：旋回・上昇下降／レバー：速度／VTOL着陸で降下":"進入姿勢を維持してください"):
    "3D SHARED SCENE · "+v.phase+"\n"+target.name+" "+Math.round(v.progress*100)+
    "% / 航路速度 "+courseSpeed.toFixed(2)+"%/秒"+(v.status==="flyby"?"\n⚠ 高速通過・逆噴射で減速":"");
   return;
  }
  const w=screen.width,h=screen.height,p=v.progress,elapsed=v.elapsedSeconds;
  const bg=ctx.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,"#030a18");bg.addColorStop(.63,"#0c2038");bg.addColorStop(1,"#0a1526");
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  for(let i=0;i<175;i++){
   const a=(i*1664525+1013904223)>>>0,b=(i*22695477+1)>>>0;
   const x=((a%10000)/10000*w+(elapsed*(v.throttle+.15)*(i%3+1))%w)%w,y=(b%10000)/10000*h*.78;
   ctx.fillStyle=i%6===0?"#dcecff":"#7097b4";ctx.globalAlpha=.28+(i%8)/12;
   ctx.fillRect(x,y,i%7===0?2:1,i%7===0?2:1);
  }
  ctx.globalAlpha=1;
  const shift=v.heading*3.2;
  const destinationSize=clamp(13+Math.pow(p,2.6)*245,13,280);
  const sourceSize=clamp(155*(1-p)* (1-p)+4,4,155);
  const tx=w*.62-shift,ty=h*.35,ox=w*.2-shift*.3,oy=h*.37;
  disk(ctx,ox,oy,sourceSize,origin.color);
  disk(ctx,tx,ty,destinationSize,target.color);
  if(p<.12){
   ctx.strokeStyle="#addef588";ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(ox,oy,sourceSize*1.12,0,Math.PI*2);ctx.stroke();
  }
  // Stylized cockpit and flight attitude indicators; never blocks the current game world state.
  ctx.fillStyle="#071421de";ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,h*.82);
  ctx.lineTo(w*.21,h*.88);ctx.lineTo(w*.32,h*.79);ctx.lineTo(w*.68,h*.79);
  ctx.lineTo(w*.79,h*.88);ctx.lineTo(w,h*.82);ctx.lineTo(w,h);ctx.fill();
  ctx.strokeStyle="#629fb3";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,h*.82);ctx.lineTo(w*.21,h*.88);
  ctx.lineTo(w*.32,h*.79);ctx.lineTo(w*.68,h*.79);ctx.lineTo(w*.79,h*.88);ctx.lineTo(w,h*.82);ctx.stroke();
  ctx.strokeStyle="#9ce5d2";ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(w/2-29,h*.47);ctx.lineTo(w/2-8,h*.47);ctx.moveTo(w/2+8,h*.47);ctx.lineTo(w/2+29,h*.47);
  ctx.moveTo(w/2,h*.47-25);ctx.lineTo(w/2,h*.47-7);ctx.moveTo(w/2,h*.47+7);ctx.lineTo(w/2,h*.47+25);ctx.stroke();
  ctx.fillStyle="#0d3348";ctx.fillRect(w*.15,h*.92,w*.7,12);
  ctx.fillStyle=v.status==="orbit"?"#76e0af":"#79c3e5";
  ctx.fillRect(w*.15,h*.92,w*.7*p,12);
  ctx.fillStyle="#d9eefb";ctx.font="18px ui-monospace, monospace";
  ctx.fillText(Math.round(p*100)+"% / "+v.flightDays.toFixed(1)+" ゲーム日",w*.32,h*.90);
  $("flight-hud").textContent="HELIO NAV · "+v.status.toUpperCase()+"\n"+
   target.name+"  接近"+Math.round(p*100)+"%\n航路速度 "+courseSpeed.toFixed(2)+"%/秒"+
   (v.status==="flyby"?"\n⚠ 目標軌道を高速通過。逆噴射で減速":"");
 }
 return {render,translationInput,getViewSettings,setViewSettings,showCrew,mechMove:()=>{if(root.hidden)return {};const a=shipTouchAxes(shipPointer===null?{x:0,y:0}:shipStick),n=k=>Number(held.has(k));return {forward:a.forward+n("forward")-n("back"),side:a.sideways+n("right")-n("left"),turn:n("rightTurn")-n("leftTurn")};},buggySteering:()=>root.hidden?0:driverSteeringInput(shipPointer===null?0:shipStick.x,held.has("right"),held.has("left")),resetBuggySteering:()=>{held.clear();resetShipStick();},
  toggleCamera:()=>{if(!canPilot(get()))return {ok:false,message:"操縦席かリモコン操縦を有効にしてください"};chase=!chase;syncShipCamera();return {ok:true,message:chase?"🎥 船外追従視点":"👁 操縦席視点"};},
  toggleWide:()=>{setViewSettings({wide:!wide});return {ok:true,message:wide?"⛶ 広画面ON":"▣ 詳細UI表示"};},
  close:()=>{held.clear();resetShipStick();resetLookStick();root.hidden=true;},
  show:()=>{root.hidden=false;nearKey="";render();},destroy:ship3D.destroy};
}
