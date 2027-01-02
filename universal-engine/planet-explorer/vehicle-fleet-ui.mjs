import {flightControls,flightReadout,reelWire,WIRE_RANGE} from "./m01-flight.mjs?v=m01-water7-ops1";
import {GATHER_MODES,gatherJob,gatherStep} from "./mech-gather.mjs";
import {frameLabel} from "./m02.mjs?v=m02-1-ops1";
import {BOARD_SECONDS,boardingPose,exchangeFrame} from "./crew-mech.mjs?v=mech-shield1-ops1";
import {mechNavigationCandidates,mechNavigationInput,mechNavManual} from "./mech-navigation.mjs?v=m01-water7";
import {mechLockCandidates,installMechTargetButtons,mechActionLabel} from "./mech-lock-ui.mjs?v=20261231-m01-utility-ops1";
import {planMechReturn,advanceMechReturn,mechTelemetry} from "./mech-return.mjs?v=m01-20270102";
import {mechDefenseCommand} from "./mech-defense.mjs?v=20261228-mech-arsenal";
import {launchMechCase,clearMechEffects} from "./mech-projectiles.mjs?v=m01-water7";
import {mechCargoAction,MECH_CARGO_LIMIT} from "./mech-cargo.mjs?v=20261229-mech-return";
import {mechParkYaw,MECH_BOOT_SECONDS,mechCanMount,mechReady,canMechEVALaunch,beginMechEVALaunch,mechCapacity,mechEquipmentCommand,restoreMechSystems,resupplyMech,MECH_EVA_RADIUS,coolMechSystems,mechFuelMax,mechLockedContact,advanceMechWeaponCycle,mechWeaponState,repairMechHull} from "./mech-mission.mjs?v=m02-1-ops1";
import {installMechSticks} from "./mech-stick-ui.mjs?v=m01-20270102";
import {MECH_GEAR,mechCanUse,mechCanRefit,MECH_WORK_LOADOUT,MECH_DEFENSE_LOADOUT} from "./crew-mech.mjs?v=mech-shield1-ops1";
import {advanceArmProgram,rememberArmPoint,restoreArmPrograms,WORK_COMMANDS} from "./excavator-teach.mjs";
import {stepExcavatorArm,cargoMass,BUCKET_LIMIT_KG,BED_LIMIT_KG} from "./excavator-work.mjs";
import {usesDriveHUD,equipmentExtended} from "./vehicle-drive-controls.mjs?v=20261227-mech";
import {installFleetActions} from "./fleet-service.mjs?v=m01-20270102";
import {shipFrame,shipToSurfacePose,surfaceToShipPose,canExitRamp,approachingRamp,surfaceHeight,surfaceHullBlocked} from "./buggy-surface-drive.mjs?v=20270101-bridge-five";
import {SHIP_STERN,EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {transactFleet,VEHICLE_BAYS,workshopObstacles} from "./vehicle-fleet.mjs?v=mech-shield1-ops1";
export function installVehicleFleet(panel,model,ledger,getVoyage,getGround,log,onHatch,{container,readPedals,getSteer,halt,getSurfaceContext=()=>null,onSurfaceExit=()=>false,onSurfaceReturn=()=>false,cameraMode=null,syncCameraButton=()=>{},getMechMove=()=>({})}={}){
 const section=document.createElement("details");section.innerHTML=`<summary>購入・新造車両の運転</summary><small>探査バイク・採掘車・大型搭乗ロボは各1台を無料初期配備。</small>
 <details data-v-build><summary>新規製造</summary><label>車名 <input data-v-name value="自作探査車" maxlength="40"></label>
 <label>車輪数 <select data-v-count><option>2</option><option selected>4</option><option>6</option></select></label>
 <div data-v-roles></div><label>車軸Z位置 mm（前→後、カンマ区切り）<input data-v-axleZ value="-750,750"></label>
 <label>エンジンZ mm <input data-v-engineZ type="number" value="200"></label>
 <label>駆動方式 <select data-v-mode><option value="chain">チェーン</option><option value="gear">歯車</option><option value="direct">直結</option></select></label>
 <label>駆動車軸 <select data-v-driven></select></label><label>総減速比 <input data-v-ratio type="number" value="5" step=".1"></label><label>質量 kg <input data-v-mass type="number" value="250"></label>
 <button data-v-action="build">製造・駐車枠へ</button><small data-v-build-info></small></details>
 <label>車両 <select data-v-vehicle></select></label><small data-v-info></small><div><button data-v-action="mount">乗車</button><button data-v-action="dismantle">全分解・床へ</button></div>
 <div data-v-drive hidden><button data-v-action="engine">始動／停止</button> <button data-v-action="hatch">ハッチ</button> <button type="button" data-v-action="view" aria-pressed="false" hidden>視点: 1人称</button> <button type="button" data-v-action="center" hidden>正面</button>
 <label>アクセル <input data-v-throttle type="range" min="0" max="1" step=".05" value="0"></label>
 <label>ブレーキ <input data-v-brake type="range" min="0" max="1" step=".05" value="1"></label>
 <label>操舵 <input data-v-steer type="range" min="-1" max="1" step=".05" value="0"></label>
 <label><input data-v-reverse type="checkbox"><span data-v-reverse-label>後退</span></label><button data-v-action="stop">停止</button><button data-v-action="park">駐車・降車</button><small data-v-status></small><div data-v-arm hidden role="group" aria-label="シャベル操作">
 <style>
 [data-v-arm][hidden]{display:none!important}
 [data-v-arm] .excavator-buttons{display:flex;flex-direction:row-reverse;justify-content:space-between;gap:8px;align-items:flex-start}
 [data-v-arm] .excavator-axes,[data-v-arm] .excavator-actions{display:grid;grid-template-columns:repeat(2,minmax(70px,1fr));gap:4px;align-items:center}
 [data-v-arm] button{min-height:44px;padding:4px 7px;touch-action:none;pointer-events:auto;background:#10232fe8;color:white;border:1px solid #6595a1;border-radius:8px;font:600 12px/1.15 system-ui;white-space:nowrap;user-select:none;-webkit-user-select:none}
 [data-v-arm] button:active,[data-v-arm] button[aria-pressed="true"]{background:#267d88}
 [data-v-arm] button:disabled{opacity:.38}
 [data-v-arm] output{font-size:11px;color:#fff;text-shadow:0 1px 3px #000,0 0 4px #000;white-space:pre-line;text-align:right}
 @media(orientation:landscape){[data-v-arm] .excavator-buttons{justify-content:flex-start}}
 @media(max-width:350px){[data-v-arm] .excavator-axes,[data-v-arm] .excavator-actions{grid-template-columns:repeat(2,minmax(60px,1fr))}[data-v-arm] button{padding:4px;font-size:11px}}
 </style>
 <div class="excavator-buttons">
 <div class="excavator-axes">
 ${[["slew","旋回","←","→"],["boom","ブーム","↓","↑"],["stick","アーム","引く","伸ばす"],["bucket","バケット","閉","開"],["dump","荷台","↓","↑"]].map(([k,label,minus,plus])=>`<button type="button" data-arm-axis="${k}" data-arm-dir="-1" aria-label="${label} ${minus}">${label} ${minus}</button><button type="button" data-arm-axis="${k}" data-arm-dir="1" aria-label="${label} ${plus}">${label} ${plus}<output data-arm-value="${k}" style="display:block"></output></button>`).join("")}
 </div>
 <div class="excavator-actions">
 <button type="button" data-work="scoop">すくう</button><button type="button" data-auto-work="scoop" disabled>▶ すくう</button>
 <button type="button" data-work="load">積込</button><button type="button" data-auto-work="load" disabled>▶ 積込</button>
 <button type="button" data-work="unload">荷下ろし</button><button type="button" data-auto-work="unload" disabled>▶ 荷下ろし</button>
 <button type="button" data-teach aria-pressed="false">● 教示</button><button type="button" data-auto-stop>■ 中止</button>
 <button type="button" data-v-action="stow" style="grid-column:span 2">走行姿勢</button>
 </div></div>
 <output data-arm-target style="display:block"></output><output data-arm-cargo style="display:block"></output><output data-arm-status aria-live="polite" style="display:block;max-width:280px;margin-left:auto"></output></div></div>`;
  const surfacePanel=document.createElement("div");surfacePanel.hidden=true;surfacePanel.style.cssText="position:absolute;left:8px;bottom:92px;z-index:3601;max-width:min(310px,85vw);max-height:45vh;overflow:auto;background:#10232ff2;color:#fff;border:1px solid #6595a1;border-radius:8px;padding:8px";container?.append(surfacePanel);
 const arm=section.querySelector("[data-v-arm]");
 // Transparent button clusters, not a modal/window; empty space remains usable.
 arm.style.cssText="position:absolute;z-index:3610;left:8px;right:8px;top:8px;color:white;pointer-events:none";
 arm.open=false;
 container.append(arm);
 const quickActive=()=>!!model.fleet.drive&&usesDriveHUD(model.fleet.get(model.fleet.activeId)?.kind);
 let lookYaw=0,lookPitch=0,saveElapsed=0,pendingBoard=null,returnJob=null;
 const mechSticks=installMechSticks(container);
 const mechPanel=document.createElement("div");mechPanel.hidden=true;mechPanel.id="mech-control";
 mechPanel.style.cssText="position:absolute;z-index:3612;inset:0;color:#d9faff;pointer-events:none";
 mechPanel.innerHTML=`<style>
 .canvas-wrap.mech-piloting :is(.avatar-vitals,#conquest-hud,#crew-duty-panel,#action-pad,#hand-actions,#stick-area,#mobile-action-buttons,#camera-stick){display:none!important}
 @media(max-width:600px) and (orientation:portrait){
  .mech-piloting #mech-control .mech-status{top:54px}
  .mech-piloting #mech-control :is(.mech-menu,.mech-destination-menu){top:54px}
  .mech-piloting #mech-control .mech-context{top:104px}
  .mech-piloting #mech-visor [data-camera-mode]{display:none}
 }
 #mech-control [hidden],#mech-control[hidden],#mech-visor[hidden]{display:none!important}
 #mech-control button,#mech-control summary{pointer-events:auto;min-height:44px;border:1px solid #79bcc7a8;border-radius:8px;background:#132a37d9;color:#fff;touch-action:manipulation;padding:4px 7px;font:600 11px/1.2 system-ui;box-sizing:border-box;white-space:pre-line}
 #mech-control button:disabled{opacity:.4}#mech-control button[aria-pressed=true]{background:#267d88}
 #mech-control output{display:block;font:11px/1.35 monospace;color:#d9faff;text-shadow:0 1px 4px #000,0 0 4px #000}
 #mech-control output:empty{display:none}
 #mech-control .mech-targets{position:absolute;inset:0;pointer-events:none}
 #mech-control .mech-targets button{position:absolute;transform:translate(-50%,-50%);width:48px;height:48px;padding:0;min-height:0;border:0;background:transparent;color:#ffbe54;font:36px/1 monospace;text-shadow:0 0 5px #101418,0 1px 3px #000}
 #mech-control .mech-targets button::after{content:attr(data-distance);position:absolute;left:50%;top:36px;transform:translateX(-50%);font:10px/1 monospace;white-space:nowrap}
 #mech-control .mech-targets button[aria-pressed=true]{color:#ff5454;background:transparent}
 #mech-control .mech-targets [data-destination]{color:#6fe6ff}
 #mech-control .mech-targets [data-destination][aria-pressed=true]{color:#6dffb6}
 #mech-control .mech-status{position:absolute;left:8px;top:22px;max-width:min(58%,calc(100% - 132px));pointer-events:none}
 #mech-control .mech-status [data-lock-state]{color:#ffbe54;margin-top:2px}
 #mech-control .mech-menu{position:absolute;right:8px;top:8px;width:auto;text-align:right;pointer-events:none}
 #mech-control .mech-destination-menu{position:absolute;top:8px;right:59px;text-align:right;pointer-events:none}
 #mech-control .mech-destination-menu summary{display:inline-grid;place-items:center;min-width:58px;cursor:pointer;list-style:none}
 #mech-control .mech-destination-menu .mech-settings{position:absolute;right:0;width:min(248px,calc(100vw - 74px))}
 #mech-control [data-destination-list] button{width:100%;text-align:left;color:#9deff9}
 #mech-control [data-destination-list] button[aria-pressed=true]{color:#7dffbb}
 #mech-control [data-nav-state]{color:#6dffb6}
 #mech-control .mech-menu summary{display:inline-grid;place-items:center;width:46px;height:44px;list-style:none;font-size:23px;padding:0;cursor:pointer}
 #mech-control summary::-webkit-details-marker{display:none}
 #mech-control .mech-settings{pointer-events:auto;width:min(270px,84vw);max-height:52vh;overflow:auto;background:#101f2eef;border:1px solid #5c8594;border-radius:9px;padding:8px;margin-top:4px;text-align:left;box-sizing:border-box;font:12px system-ui;overscroll-behavior:contain}
 #mech-control .mech-settings label{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:4px 0}
 #mech-control .mech-settings select{max-width:70%;min-height:32px;color:white;background:#172c3a;border:1px solid #5c8594;border-radius:5px}
 #mech-control .mech-settings button{margin:2px 2px 2px 0}
 #mech-control [data-target-list] button{width:100%;text-align:left}
 #mech-control [data-target-list] button[aria-pressed=true]{color:#ff7373}
 #mech-control .mech-context{position:absolute;right:8px;top:58px;display:flex;flex-direction:column;align-items:flex-end;gap:3px}
 #mech-control .mech-menu[open]~.mech-context,#mech-control .mech-destination-menu[open]~.mech-context{display:none}
 #mech-control .mech-move,#mech-control .mech-actions{position:absolute;bottom:calc(8px + env(safe-area-inset-bottom,0px));display:grid;gap:4px;align-items:end}
 #mech-control .mech-move{left:8px;grid-template-columns:repeat(2,minmax(46px,54px))}
 #mech-control .mech-actions{right:8px;grid-template-columns:repeat(2,minmax(58px,72px))}
 #mech-control .mech-actions button{font-size:11px;min-height:48px;max-width:72px}
 #mech-control .mech-actions [data-use=shoulder]{grid-column:span 2;max-width:none;min-height:44px}
 #mech-control .mech-move button{touch-action:none;padding:3px}
 #mech-control .mech-move [data-mech=flight]{color:#ffd4ac}
 #mech-control .mech-move [data-mech=level]{color:#acfff1;border-color:#72f3cf}
 #mech-control .mech-throttle{position:absolute;left:18px;bottom:calc(210px + env(safe-area-inset-bottom,0px));background:#071e2dd9;border:1px solid #8be8d688;border-radius:9px;text-align:center;color:#aefdef;font:11px monospace;pointer-events:auto;padding:5px 0}
 #mech-control .mech-throttle input{display:block;writing-mode:vertical-lr;direction:rtl;accent-color:#6be8cf;height:100px;width:44px;touch-action:none;margin:2px 0}
 #mech-visor [data-horizon-line]{height:0}
 #mech-visor [data-heat]{position:absolute;inset:0;overflow:hidden;pointer-events:none;
  background:radial-gradient(ellipse closest-side,transparent 78%,#ff681408 96%,#fe400035 135%,#ff931481 170%);
  mask-image:radial-gradient(ellipse closest-side,transparent 69%,black 124%);
  -webkit-mask-image:radial-gradient(ellipse closest-side,transparent 69%,black 124%)}
 #mech-visor [data-heat]::before{content:"";position:absolute;inset:-16%;
  background:repeating-conic-gradient(from 5deg,transparent 0deg 6deg,#ff4b153f 8deg,#ffc05a45 9deg,transparent 10deg 17deg);
  filter:blur(5px);animation:mech-flow .58s ease-in-out infinite alternate}
 @keyframes mech-flow{from{transform:scale(.96) rotate(-2deg)}to{transform:scale(1.14) rotate(2deg)}}
 @media(prefers-reduced-motion:reduce){#mech-visor [data-heat]::before{animation:none}}
 #mech-visor [data-pitch]{white-space:nowrap;text-shadow:0 1px 3px #000}
 #mech-visor [data-horizon-line]::before,#mech-visor [data-horizon-line]::after{position:absolute;left:16%;width:68%;border-top:1px dashed #93fff099;font:10px monospace}
 #mech-visor [data-horizon-line]::before{content:"+15°";top:-3.51vh}
 #mech-visor [data-horizon-line]::after{content:"−15°";top:3.51vh}
 @media(max-height:500px){#mech-control .mech-throttle{bottom:calc(62px + env(safe-area-inset-bottom,0px));left:94px}
 #mech-control .mech-throttle input{height:72px}
 #mech-visor [data-telemetry]{top:64px!important}#mech-visor [data-nav]{top:99px!important}}
 #mech-control [data-use=hand],#mech-control [data-use=left]{touch-action:none}
 @media(max-height:500px){#mech-control .mech-status{max-width:48%}#mech-control .mech-context{top:56px;flex-direction:row;flex-wrap:wrap;justify-content:flex-end;max-width:50%}#mech-control .mech-actions{grid-template-columns:repeat(3,minmax(52px,70px))}#mech-control .mech-actions [data-use=shoulder]{grid-column:auto;min-height:48px}#mech-control .mech-move{grid-template-columns:repeat(4,48px)}#mech-control .mech-move [data-mech=flight]{grid-column:auto}}
 </style>
 <div class="mech-targets" data-destination-markers></div><div class="mech-targets" data-target-markers></div>
 <div class="mech-status"><output data-state></output><output data-lock-state></output><output data-nav-state></output><output data-hit-state></output><output data-defense-state></output><output data-cargo-state></output></div>
 <details class="mech-destination-menu" data-destination-menu hidden><summary>目的地</summary><div class="mech-settings"><div data-destination-list></div></div></details>
 <details class="mech-menu" data-mech-menu><summary aria-label="装備・機体設定">⋯</summary><div class="mech-settings">
 <button data-mech="frame" hidden style="width:100%;border-color:#83e6ff">M-02 中型高機動戦闘機体に換装</button>
 <div data-target-list></div><button data-mech="lock">ロック解除</button><button data-mech="nextTarget">目標切替</button>
 <button data-mech="gatherMode">対象：鉱物</button><button data-mech="gather">自動採取開始</button>
 <button data-mech="salvo">斉射 1</button><button data-mech="flare">FLARE</button><button data-mech="jam">JAM</button><button data-mech="boost">高速飛行</button>
 <label>肩部 <select data-equip="shoulder"></select></label><label>右手 <select data-equip="hand"></select></label><label>左手 <select data-equip="left"></select></label>
 <button data-mech="mode">右手モード</button><button data-mech="modeLeft">左手モード</button><button data-mech="cargo">把持</button><button data-mech="combatgear">防衛ユニット換装</button><button data-mech="workgear">作業ユニット換装</button>
 <label>整備対象 <select data-service-slot><option value="hand">右手</option><option value="left">左手</option><option value="shoulder">肩部</option></select></label>
 <button data-mech="reload">装填</button><button data-mech="eject">排莢</button><button data-mech="repair">修理</button><button data-mech="resupply">格納庫補給</button><output data-gear-state></output>
 <button data-mech="autorepair">自動修理 OFF</button><button data-mech="hullrepair">機体修理</button><button data-mech="camera">視点切替</button><button data-mech="follow">進行方向</button><button data-mech="hud">HUD</button><button data-mech="horizon">ホライズン ON</button><button data-mech="wave">大型ロボ WAVE</button>
 <button data-mech="inner">内ハッチ</button><button data-mech="pressure">減圧</button><button data-mech="outer">外ハッチ</button><button data-mech="eva">船外へ</button>
 </div></details>
 <div class="mech-context"><button data-mech="sight">照準</button><button data-mech="wire">ワイヤー</button><button data-mech="navCancel" hidden>誘導中止</button><button data-mech="autopark">自動入庫</button><button data-mech="hatch">ハッチ</button><button data-mech="stand">立つ</button></div>
 <label data-throttle-box class="mech-throttle" hidden>THR<input type="range" min="0" max="100" step="5" value="0" aria-label="巡航スロットル" data-cruise><output data-throttle-percent>0%</output></label>
 <div class="mech-move"><button data-mech="flight" hidden>飛行終了</button><button data-hold="up" aria-label="ジャンプ・長押しで飛行">ジャンプ</button><button data-hold="dash">走る</button><button data-hold="down">↓ 降下</button><button data-mech="level" hidden>水平飛行</button><button data-hold="forward" hidden>前進</button><button data-mech="brake" hidden>手足を広げる</button></div>
 <div class="mech-actions"><button data-use="shoulder"></button><button data-use="left"></button><button data-use="hand"></button></div>`;
 container?.append(mechPanel);
 const visor=document.createElement("div");visor.id="mech-visor";visor.hidden=true;visor.style.cssText="position:absolute;inset:0;z-index:3200;pointer-events:none;box-shadow:inset 0 0 0 6px #141f2c,inset 0 0 45px 15px #0b253980;border:2px solid #597e8d;box-sizing:border-box";
 visor.innerHTML='<div hidden data-heat></div><div hidden data-sink style="position:absolute;top:28%;left:50%;transform:translateX(-50%);padding:5px 12px;font:bold 12px monospace;white-space:nowrap;background:repeating-linear-gradient(#b4faff 0 2px,transparent 2px 12px) left top/5px 100% repeat-y,#091b2bb8"></div><div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:22px monospace;color:#95fcf0;text-shadow:0 1px 4px #000">+</div><div style="position:absolute;left:8px;top:8px;font:11px monospace;color:#b1ffe5;text-shadow:0 1px 4px #000" data-camera-mode>M-01 / LIVE CAMERA</div><div style="position:absolute;left:50%;top:50%;width:36px;height:36px;border:1px solid #9df3ef88;transform:translate(-50%,-50%);border-radius:50%" data-reticle></div><div style="position:absolute;left:8px;top:110px;font:11px monospace;color:#c4ffff;line-height:1.35;white-space:pre-line;text-shadow:0 1px 4px #000" data-telemetry></div><div data-horizon style="position:absolute;left:50%;top:50%;width:min(36vw,180px);height:26vh;overflow:hidden;transform:translate(-50%,-50%);color:#93fff0"><div data-horizon-line style="position:absolute;left:8%;right:8%;top:50%;border-top:1px solid #93fff0;text-align:center;font:11px monospace;text-shadow:0 1px 3px #000">— 0° —</div><div style="position:absolute;top:8%;left:50%;transform:translateX(-50%);font:11px monospace" data-pitch></div></div><div data-nav style="position:absolute;left:8px;top:146px;font:11px monospace;color:#b1ffe5;text-shadow:0 1px 4px #000;white-space:pre-line"></div><div data-cockpit style="position:absolute;left:25%;right:25%;top:0;height:7%;transform:rotate(180deg);background:linear-gradient(170deg,#223b48cc,#0d141c);clip-path:polygon(0 60%,13% 0,87% 0,100% 60%,100% 100%,0 100%);border-top:2px solid #6fa0a6"></div>';
 const boot=document.createElement("div");boot.id="mech-boot";boot.hidden=true;
 boot.style.cssText="position:absolute;inset:0;z-index:3900;background:radial-gradient(ellipse,#0a222e,#030a10 74%);pointer-events:auto;touch-action:none";
 boot.innerHTML='<div data-ring role="progressbar" aria-label="M01 起動" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(34vmin,160px);aspect-ratio:1;border-radius:50%;box-shadow:0 0 28px #31def41c"><div style="position:absolute;inset:5px;border-radius:50%;display:grid;align-content:center;justify-items:center;background:#07151f;color:#bdfcff;font:600 24px monospace"><small style="font:12px system-ui;letter-spacing:2px;color:#78d5dc">M01 起動</small><span data-progress></span></div></div>';
 container?.append(visor,boot);
 function bootDisplay(p){
  const active=p?.bootRemaining>0;
  boot.hidden=!active;mechPanel.hidden=visor.hidden=active;mechSticks.setVisible(!active);
  if(active){
   const percent=Math.max(0,Math.min(99,Math.floor(100*(1-p.bootRemaining/MECH_BOOT_SECONDS))));
   const ring=boot.querySelector("[data-ring]");
   const label=frameLabel(p)+" 起動";
   ring.setAttribute?.("aria-label",label);
   boot.querySelector("small").textContent=label;
   ring.style.background="conic-gradient(#68f4ef "+percent+"%,#23404c 0)";
   ring.setAttribute?.("aria-valuenow",String(percent));
   boot.querySelector("[data-progress]").textContent=percent+"%";
  }
 }
 let lockCandidates=[],navCandidates=[],navJob=null,navNotice=null,jumpQueued=false;const holdResetters=[];
 const mechHeld=new Set(),cooldowns={shoulder:0,hand:0,left:0};
 const lever=mechPanel.querySelector("[data-cruise]");
 function setCruise(value){
  const p=model.fleet.drive;
  if(!p?.flightEngaged||p.bootRemaining>0||document.hidden||getSurfaceContext()?.mechPaused)return;
  cancelNavigation("手動飛行");p.wire=null;
  p.cruiseThrottle=Math.max(0,Math.min(1,value));
  if(!p.cruiseThrottle)p.boostMode=false;
 }
 lever.addEventListener("input",()=>setCruise(Number(lever.value)/100));
 for(const event of ["pointerdown","pointermove","pointerup"])lever.addEventListener(event,e=>e.stopPropagation());
 const mechButton=k=>mechPanel.querySelector('[data-mech="'+k+'"]');
 for(const slot of ["shoulder","hand","left"]){const el=mechPanel.querySelector('[data-equip="'+slot+'"]');el.replaceChildren(...Object.entries(MECH_GEAR).filter(([,g])=>g.slot===(slot==="left"?"hand":slot)).map(([id,g])=>new Option(g.name,id)));
 el.addEventListener("change",()=>{const f=model.fleet,item=f.get(f.activeId),p=f.drive;if(!mechCanRefit(f,item,p)||!MECH_GEAR[el.value]||MECH_GEAR[el.value].slot!==(slot==="left"?"hand":slot))return;
 if(slot!=="shoulder"&&item.gear[slot==="left"?"hand":"left"]===el.value){log("反対の手に装備済みです");el.value=item.gear[slot];return;}if(item.mechCargo?.hand===slot)return;const old=item.gear;if(slot==="left")p.mineModeLeft=false;else p.mineMode=false;item.gear={...old,[slot]:el.value};try{save();}catch{item.gear=old;log("装備の保存に失敗");}});}

 function releaseMech(){if(model.fleet.drive){model.fleet.drive.wire=null;model.fleet.drive.cruiseThrottle=0;}navJob=null;jumpQueued=false;holdResetters.forEach(reset=>reset());mechHeld.clear();firePointer=null;leftPointer=null;mechSticks.reset();for(const b of mechPanel.querySelectorAll("[data-hold]"))b.setAttribute("aria-pressed","false");}
 for(const b of mechPanel.querySelectorAll("[data-hold]")){const key=b.dataset.hold;let pointer=null;holdResetters.push(()=>{pointer=null;});
  b.addEventListener("pointerdown",e=>{if(b.disabled||pointer!==null)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;b.setPointerCapture?.(pointer);mechHeld.add(key);if(key==="up")jumpQueued=true;b.setAttribute("aria-pressed","true");});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>{if(pointer===e.pointerId){pointer=null;if(event==="pointercancel"&&key==="up")jumpQueued=false;mechHeld.delete(key);b.setAttribute("aria-pressed","false");}});
 }
 globalThis.window?.addEventListener("blur",releaseMech);document.addEventListener?.("visibilitychange",()=>{if(document.hidden)releaseMech();});
 const activeGear=(item,p,slot)=>{const g=MECH_GEAR[item.gear[slot]];return g?.mineTool&&(slot==="left"?p.mineModeLeft:p.mineMode)?{...g,tool:"mine"}:g;};
 const aim=(p,g)=>g.range<=5?{...p,spec:{...p.spec,eyeHeight:Math.min(p.spec.eyeHeight,2.2)}}:p;
 const view=(p)=>p.space&&!p.trackingPath?[p.yaw,p.aimPitch]:[p.yaw-lookYaw,lookPitch];
 function targetFor(p,item,ctx,slot,lockId=null){
  const gear=activeGear(item,p,slot);if(!gear||gear.tool)return null;
  return mechLockedContact(aim(p,gear),ctx?.mechContacts?.(p,gear)??[],gear.range,lockId);
 }
 function rangedTargets(p,item,ctx){return mechLockCandidates(p,ctx?.mechContacts?.(p,{})??[],{...Object.fromEntries(["hand","left","shoulder"].map(s=>[s,activeGear(item,p,s)])),wire:p.space?{range:WIRE_RANGE}:null});}
 function selectLock(id){
  const f=model.fleet,p=f.drive,item=f.get(f.activeId),ctx=getSurfaceContext();
  if(item?.kind!=="mech"||!mechCanUse(p,f.surfaceActive)||!ctx?.canDrive||ctx.mechPaused||document.hidden)return;
  const target=rangedTargets(p,item,ctx).find(t=>t.id===id);
  if(!target){log("目標は射程外または消失しました");return;}
  focusTarget(p,target);log("ロック："+target.name);
 }
 function destinationCandidates(p,ctx){
  const points=ctx?.mechDestinations?.(p)??(p.space?[{id:"nav:home",name:"母艦・船尾",home:true,x:0,y:2,z:EXIT_RAMP.end,approach:{x:0,y:0,z:EXIT_RAMP.end+1.5},radius:.45}]:[]);
  if(!p.flightEngaged||p.space)return mechNavigationCandidates(p,points,navJob?.id);
  const ahead=[1000,5000].map(d=>({id:"nav:ahead:"+d,waypoint:true,name:"正面 "+d/1000+" km",
   x:p.x+d*Math.sin(p.yaw),y:p.y,z:p.z-d*Math.cos(p.yaw)}));
  const fixed=navJob?.target?[{...navJob.target,waypoint:true}]:[];
  return mechNavigationCandidates(p,[...fixed,...points,...ahead],navJob?.id)
   .map(t=>({...t,distance:Math.hypot(t.goal.x-p.x,t.goal.z-p.z)}));
 }
 function selectDestination(id){
  const f=model.fleet,p=f.drive,ctx=getSurfaceContext();
  if(f.get(f.activeId)?.kind!=="mech"||!mechCanUse(p,f.surfaceActive)||!ctx?.canDrive||ctx.mechPaused||document.hidden)return;
  const t=destinationCandidates(p,ctx).find(t=>t.id===id);
  if(!t){log("目的地が現在の活動範囲外です");return;}
  if(p.space&&!t.home&&(p.fuel??p.charge??0)<=0){log("推進剤不足：母艦へ帰還してください");return;}
  const throttle=p.cruiseThrottle||1;
  returnJob=null;releaseMech();navNotice=null;p.boostMode=false;lookYaw=0;
  navJob={id:t.id,target:t,throttle,cruiseY:p.flightEngaged&&!p.space?p.y:null,vehicle:f.activeId,space:!!p.space,stuck:0,previous:{x:p.x,y:p.y,z:p.z},route:null,index:0};
  mechPanel.querySelector("[data-destination-menu]").open=false;log("目的地："+t.name+" へ誘導開始");
 }
 function cancelNavigation(message){if(!navJob)return;navJob=null;navNotice={message,remaining:2.5};log(message);}
 const destMenu=mechPanel.querySelector("[data-destination-menu]"),settingsMenu=mechPanel.querySelector("[data-mech-menu]");
 destMenu.addEventListener("toggle",()=>{if(destMenu.open)settingsMenu.open=false;});
 settingsMenu.addEventListener("toggle",()=>{if(settingsMenu.open)destMenu.open=false;});
 const destinationButtons=installMechTargetButtons(mechPanel.querySelector("[data-destination-markers]"),mechPanel.querySelector("[data-destination-list]"),selectDestination,{destination:true});
 const targetButtons=installMechTargetButtons(mechPanel.querySelector("[data-target-markers]"),mechPanel.querySelector("[data-target-list]"),selectLock);
 function focusTarget(p,target){
  if(!target){p.lockId=null;return;}
  const dx=target.x-p.x,dz=target.z-p.z,dy=target.y-p.y-(p.spec?.eyeHeight??4.42);
  p.trackingPath=false;p.lockId=target.id;p.yaw=Math.atan2(dx,-dz);lookYaw=0;lookPitch=Math.max(-1.25,Math.min(1.25,Math.atan2(dy,Math.hypot(dx,dz))));p.aimPitch=lookPitch;
 }
 let sightCamera=null;
 function fireSlot(slot,quiet=false){
  const f=model.fleet,p=f.drive,item=f.get(f.activeId),ctx=getSurfaceContext();
  const deny=message=>{if(!quiet)log(message);return false;};
  if(item?.kind!=="mech"||!slot||!p)return deny("機体に搭乗してください");
  if(!ctx?.canDrive||ctx.mechPaused||document.hidden)return deny("時間停止中：再開してから射撃");
  if((p.hull??200)<=0)return deny("機体停止：応急修理または格納庫へ戻ってください");
  if(!mechCanUse(p,f.surfaceActive))return deny("機体起動・着地姿勢の復帰を待ってください");
  if(cooldowns[slot]>0)return deny("次の射撃準備中");
  if(item.mechCargo?.hand===slot)return deny("把持中：荷下ろししてから使用してください");
  const id=item.gear[slot],gear=activeGear(item,p,slot);if(!gear||gear.inactive)return deny("装備を選択してください");
  const lock=p.lockId?targetFor(p,item,ctx,slot,p.lockId):null;
  if(p.lockId&&!gear.tool&&gear.range>5&&!lock)return deny("選択中の目標はこの装備の射程外");
  p.autoGather=null;
  const before=restoreMechSystems(item.mechSystems),fire=mechEquipmentCommand(item.mechSystems,id,"fire",id==="missile"?(p.missileSalvo??1):1);
  if(!fire.ok)return deny(fire.message);
  const [yaw,pitch]=view(p);p.gunYaw=yaw;p.gunPitch=pitch;const r=ctx.mechAction?.({...gear,slot,id,sightCamera,count:fire.fired??1},p,yaw,pitch,lock?.id??null);
  if(!r?.ok){item.mechSystems=before;return deny(r?.message??"装備を使用できません");}
  cooldowns[slot]=gear.cooldown;p.actionTime=gear.range<=5?.45:.24;p.actionSlot=slot;
  try{save();}catch{log("射撃済み：装備の保存に失敗。保存を再実行してください");}
  if(!quiet)log(r.message??"発射");return true;
 }
 const handFire=mechPanel.querySelector('[data-use="hand"]');let firePointer=null,lastPointer=0,leftPointer=null,leftLast=0;
 handFire.addEventListener("pointerdown",e=>{const f=model.fleet;if(f.get(f.activeId)?.gear?.hand!=="autocannon"||handFire.disabled||firePointer!==null)return;e.preventDefault();e.stopPropagation();firePointer=e.pointerId;lastPointer=Date.now();handFire.setPointerCapture?.(firePointer);mechHeld.add("fire");fireSlot("hand");});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])handFire.addEventListener(event,e=>{if(e.pointerId===firePointer){firePointer=null;lastPointer=Date.now();mechHeld.delete("fire");}});
 const leftFire=mechPanel.querySelector('[data-use="left"]');
 leftFire.addEventListener("pointerdown",e=>{const f=model.fleet;if(f.get(f.activeId)?.gear?.left!=="autocannon"||leftFire.disabled||leftPointer!==null)return;e.preventDefault();e.stopPropagation();leftPointer=e.pointerId;leftLast=Date.now();leftFire.setPointerCapture?.(leftPointer);mechHeld.add("fireLeft");fireSlot("left");});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])leftFire.addEventListener(event,e=>{if(e.pointerId===leftPointer){leftPointer=null;leftLast=Date.now();mechHeld.delete("fireLeft");}});
 mechPanel.addEventListener("click",e=>{e.stopPropagation();
  const slot=e.target.closest("[data-use]")?.dataset.use,cmd=e.target.closest("[data-mech]")?.dataset.mech;
  const f=model.fleet,p=f.drive,item=f.get(f.activeId),ctx=getSurfaceContext(),v=getVoyage(),i=v?.interior;
  if(item?.kind!=="mech"||!p||document.hidden||p.bootRemaining>0)return;
  if(e.detail===0&&e.target.closest("[data-hold]")?.dataset.hold==="up"){jumpQueued=true;return;}
  if(cmd==="level"){setCruise(navJob||p.cruiseThrottle?0:1);return;}
  if(cmd==="sight"){p.sight=!p.sight;return;}
  if(cmd==="wire"){
   if(p.wire){p.wire=null;return;}
   if(!p.space||!ctx?.canDrive||ctx.mechPaused||!mechCanUse(p,false)||p.evaLaunchRemaining>0)return;
   const t=mechLockedContact(p,ctx.mechContacts(p,{}),WIRE_RANGE,p.lockId);
   if(!t||!p.fuel){log("燃料を確認し、240 m以内の敵艦をロックしてください");return;}
   cancelNavigation("ワイヤー巻取");p.cruiseThrottle=0;p.wire={id:t.id,point:[t.x,t.y,t.z]};return;
  }
  if(cmd==="navCancel"){cancelNavigation("自動誘導を中止");return;}
  if(cmd==="camera"){cameraMode?.toggle();return;}
  if(cmd==="follow"){p.followPath=p.followPath===false;lookYaw=lookPitch=p.lookDelay=0;return;}
  if(cmd==="hud"){p.hudMode=((p.hudMode||0)+1)%3;return;}
  if(cmd==="brake"){p.brakeRequested=!p.brakeRequested;return;}
  if(cmd==="horizon"){p.horizonOn=p.horizonOn===false;return;}
  if(cmd==="autorepair"){item.mechSystems.autoRepair=!item.mechSystems.autoRepair;try{save();}catch{item.mechSystems.autoRepair=!item.mechSystems.autoRepair;}return;}
  if(cmd==="hatch"){if(f.surfaceActive){const result=ctx?.surfaceHatch?.(p,!ctx?.site?.hatchOpen);if(result?.ok)returnJob=null;log(result?.message??"母艦がありません");}else log((onHatch?.()??v?.toggleHatch?.())?.message??"ハッチ操作不可");return;}
  if(cmd==="autopark"){if(returnJob){returnJob=null;log("自動入庫を中止");return;}if(!f.surfaceActive||!mechReady(p)||p.lift>.05||ctx?.mechPaused){log("着地してから自動入庫してください");return;}const frame=ctx&&shipFrame(ctx.controller,ctx.site),job=planMechReturn(p,frame);if(!job){log("母艦から180m以内の地上で使用してください");return;}const opened=ctx.surfaceHatch?.(p,true);if(!opened?.ok){log(opened?.message??"ハッチ開放不可");return;}releaseMech();returnJob={...job,id:item.id};log("自動入庫：船尾ランプへ誘導");return;}
  if(cmd==="flight"){cancelNavigation("飛行終了・手動操作");p.wire=null;p.cruiseThrottle=0;p.flightEngaged=false;p.boostMode=false;p.upHeld=0;mechHeld.delete("up");return;}
  if(cmd==="boost"){if(p.flightEngaged)p.boostMode=!p.boostMode;return;}
  if((cmd==="gather"||cmd==="gatherMode")&&item.spec.frame!=="M02"){
   const s=item.mechSystems;
   if(cmd==="gatherMode"){
    const modes=Object.keys(GATHER_MODES),old=s.gatherMode;
    s.gatherMode=modes[(modes.indexOf(old)+1)%modes.length];p.autoGather=null;
    try{save();}catch{s.gatherMode=old;log("採取設定の保存失敗");}
   }else if(p.autoGather)p.autoGather=null;
   else if(f.surfaceActive&&mechCanUse(p,true)&&!p.inWater&&!p.flightEngaged&&!p.space&&p.lift<.05&&!item.mechCargo){
    if(navJob)cancelNavigation("自動採取を開始");
    p.autoGather=gatherJob(p,s.gatherMode);
   }else log("地上で着地し、荷物を降ろしてください");
   return;
  }
  if(cmd==="salvo"){const choices=p.spec.frame==="M02"?[1,2,4,8,12]:[1,2,4,8],n=choices.indexOf(p.missileSalvo??1);p.missileSalvo=choices[(n+1)%choices.length];return;}
  if(cmd==="flare"||cmd==="jam"){
   if(!mechCanUse(p,f.surfaceActive)||ctx?.mechPaused||!ctx?.canDrive){log("機体起動・時間再開後に使用してください");return;}
   const before=restoreMechSystems(item.mechSystems),decoys=p.decoys?.slice(),serial=p.decoySerial;
   const r=mechDefenseCommand(item.mechSystems,p,cmd);if(r.ok){try{save();}catch{item.mechSystems=before;p.decoys=decoys;p.decoySerial=serial;log("防御装備の保存失敗");return;}}log(r.message);return;
  }
  if(cmd==="wave"){const r=ctx?.mechWaveStart?.();log(r?.message??r??"WAVE開始不可");if(r?.ok&&activeGear(item,p,"hand")?.tool&&!item.mechCargo){const old=item.gear;item.gear={...old,hand:"autocannon",left:old.left==="autocannon"?old.hand:old.left};p.mineMode=false;try{save();log("戦闘用機関砲を装備しました");}catch{item.gear=old;log("装備の保存失敗");}}return;}
  if(cmd==="frame"){
   try{
    if(!exchangeFrame(f,item,p,save)){log("格納庫の駐機位置で立ち上がり、荷物を降ろしてください");return;}
    log(item.spec.name+"に換装しました");
    refresh();
   }catch{log("機体の保存に失敗したため換装を取り消しました");}
   return;
  }
  if(cmd==="combatgear"||cmd==="workgear"){if(!mechCanRefit(f,item,p)){log("格納庫の駐機位置に戻って換装してください");return;}const before=item.gear;item.gear={...(cmd==="workgear"?MECH_WORK_LOADOUT:MECH_DEFENSE_LOADOUT)};p.mineMode=false;p.mineModeLeft=false;p.lockId=null;try{save();log(cmd==="workgear"?"採掘・荷役ユニットへ換装":"防衛ユニットへ換装");}catch{item.gear=before;log("装備の保存失敗");}return;}
  if(cmd==="hullrepair"){if(!mechReady(p)||p.space||p.lift>.05||Math.abs(p.speed)>.1){log("地表で停止してから機体を修理してください");return;}const before=restoreMechSystems(item.mechSystems),r=repairMechHull(item.mechSystems);if(r.ok){try{save();}catch{item.mechSystems=before;log("修理の保存失敗");return;}p.hull=item.mechSystems.hull;}log(r.message);return;}
  if(cmd==="lock"||cmd==="nextTarget"){if(!mechCanUse(p,f.surfaceActive))return;const targets=rangedTargets(p,item,ctx);const index=targets.findIndex(t=>t.id===p.lockId);const target=cmd==="nextTarget"?targets.length?targets[(index+1)%targets.length]:null:p.lockId?null:targets[0];focusTarget(p,target);log(target?"ロック："+target.name:targets.length?"ロック解除":"有効射程内に敵なし");return;}
  if(cmd==="mode"||cmd==="modeLeft"){const left=cmd==="modeLeft",slot=left?"left":"hand",key=left?"mineModeLeft":"mineMode";if(!MECH_GEAR[item.gear[slot]].mineTool)return;p[key]=!p[key];return;}
  if(cmd==="cargo"){if(!mechReady(p))return;log(mechCargoAction(model,item,p,save,item.mechCargo?.hand??"hand").message);return;}
  if(cmd==="stand"){if(p.engine&&!f.surfaceActive&&!p.space)p.standRequested=true;return;}
  if(cmd==="inner"||cmd==="pressure"||cmd==="outer"){
   if(!v?.orbitalAirlockAllowed?.()||p.space||f.surfaceActive)return;
   if(cmd==="pressure"&&v.inChamber?.())i.suitOn=true;
   const r=cmd==="outer"?v.toggleHatch():v.airlockAction(cmd==="inner"?"inner":v.airlock.pressure>.5?"depress":"press");
   log(r?.message??"減圧室の状態を確認してください");return;
  }
  if(cmd==="eva"){
   if(canMechEVALaunch(p,v,EXIT_RAMP.end)){
    clearMechEffects(p);f.drive=beginMechEVALaunch(p,EXIT_RAMP.end,{jump:false});i.mechEVA=true;log(frameLabel(item)+" 船外活動開始");return;
   }
   if(p.space&&v?.interior?.orbitalExterior&&Math.abs(p.x)<.8&&Math.abs(p.y)<1.2&&Math.abs(p.z-EXIT_RAMP.end)<3&&Math.abs(p.speed)<.1){
    cancelNavigation("帰艦");i.mechEVA=false;clearMechEffects(p);f.drive={...p,x:0,y:0,z:EXIT_RAMP.end-2.0,yaw:0,space:false,flightEngaged:false,boostMode:false,evaLaunchRemaining:0,flightLean:0,flightVisualYaw:0,upHeld:0,mechStance:1,lift:0,vx:0,vy:0,vz:0,speed:0,spec:{...p.spec,eyeHeight:4.42}};log("船尾の足場へ帰艦しました");return;
   }
   log("減圧完了・外ハッチ開放後、船尾の中心へ移動してください");return;
  }
  if(cmd==="resupply"){
   const bay=f.bayPose(item.bay);if(!mechReady(p)||f.surfaceActive||p.space||Math.abs(p.speed)>.1||Math.hypot(p.x-bay.x,p.z-bay.z)>.7)return;
   const old=restoreMechSystems(item.mechSystems);const r=resupplyMech(item.mechSystems);try{save();}catch{item.mechSystems=old;log("補給の保存失敗");return;}p.fuel=p.charge=item.mechSystems.fuel;p.hull=item.mechSystems.hull;log(r.message);return;
  }
  if(cmd&&["reload","eject","repair"].includes(cmd)){
   if(!mechReady(p))return;const id=item.gear[mechPanel.querySelector("[data-service-slot]").value||"hand"],before=restoreMechSystems(item.mechSystems);
   const r=mechEquipmentCommand(item.mechSystems,id,cmd);if(r.ok){if(cmd==="eject"){p.ejectTime=.5;if(id!=="missile"&&mechCapacity(id,item.mechSystems))launchMechCase(p,mechPanel.querySelector("[data-service-slot]").value||"hand",view(p)[0]);}try{save();}catch{item.mechSystems=before;log("整備の保存失敗");return;}}log(r.message);return;
  }
  if(slot==="hand"&&item.gear.hand==="autocannon"&&Date.now()-lastPointer<350||slot==="left"&&item.gear.left==="autocannon"&&Date.now()-leftLast<350)return;
  if(slot&&item.mechCargo?.hand===slot&&mechReady(p)){log(mechCargoAction(model,item,p,save,slot).message);return;}
  if(slot&&slot!=="shoulder"&&!f.surfaceActive&&!p.space&&mechReady(p)&&item.gear[slot]==="grapple"){log(mechCargoAction(model,item,p,save,slot).message);return;}
  if(slot)fireSlot(slot);
 });
 const held=new Map();let armBefore=null,targetElapsed=1,teaching=null,playback=null;
 const status=msg=>{arm.querySelector("[data-arm-status]").textContent=msg;log(msg);};
 function flushLevers(){
  held.clear();if(!armBefore)return true;
  const {item,before}=armBefore;armBefore=null;
  try{ledger.save(model.snapshot());return true;}catch{item.arm=before;teaching=null;playback=null;status("作業レバーの保存に失敗しました");return false;}
 }
 function cancelProgram(){teaching=null;playback=null;return flushLevers();}
 function teachPoint(item){
  if(!teaching)return;
  if(teaching.id!==item?.id||!rememberArmPoint(teaching.points,item.arm)){teaching=null;status("教示を中止しました（記録上限または車両変更）");}
 }
 function workReady(item,ctx){
  const f=model.fleet,v=getVoyage();
  return arm.open&&!document.hidden&&item?.kind==="excavator"&&!item.service?.removed&&f.activeId===item.id&&!!f.drive?.engine&&Math.abs(f.drive.speed)<=.05&&
   (f.surfaceActive?ctx?.canDrive&&item.surfacePose?.bodyId===ctx.bodyId:v?.active&&v.isGrounded?.());
 }
 function syncWorkButtons(item){
  const teach=arm.querySelector("[data-teach]");
  teach.textContent=teaching?"● 記録中":"● 教示";
  teach.setAttribute?.("aria-pressed",String(!!teaching));
  for(const b of arm.querySelectorAll("[data-auto-work]")){
   b.disabled=!item?.armPrograms?.[b.dataset.autoWork]||!!teaching;
   b.setAttribute?.("aria-pressed",String(playback?.command===b.dataset.autoWork));
  }
 }
 function applyArm(item,next){
  for(const k of Object.keys(next))if(next[k]!==item.arm[k]){
   if(!armBefore)armBefore={item,before:{...item.arm}};
   model.fleet.setArm(item.id,k,next[k]);
  }
 }
 function performWork(command,item,ctx,prefix=""){
  const r=ctx?.excavation?.perform(command,item.id);
  status(prefix+(r?.message||"採掘システムを利用できません"));return r?.ok===true;
 }
 function updateLevers(item,dt,ctx){
  if(!arm.open){cancelProgram();return;}
  syncWorkButtons(item);
  if(!workReady(item,ctx)){if(held.size||teaching||playback)status("作業停止：停車・エンジンONを確認");cancelProgram();return;}
  const fleet=model.fleet,dirs={};for(const [axis,dir] of held.values())dirs[axis]=(dirs[axis]||0)+dir;
  if(playback){
   if(playback.id!==item.id){cancelProgram();return;}
   const r=advanceArmProgram(item.arm,playback,dt);
   applyArm(item,r.arm);playback.index=r.index;
   if(r.done){const command=playback.command;playback=null;if(flushLevers())performWork(command,item,ctx);}
  }else if(held.size)applyArm(item,stepExcavatorArm(item.arm,dirs,dt));
  for(const el of arm.querySelectorAll("[data-arm-value]"))el.value=Math.round(item.arm[el.dataset.armValue])+"°";
  targetElapsed+=dt;if(targetElapsed>=.25){targetElapsed=0;const node=fleet.surfaceActive?ctx?.excavation?.target(fleet.drive,item.arm):null;
   arm.querySelector("[data-arm-target]").textContent=fleet.surfaceActive?(node?"掘削範囲内："+(node.name||"鉱床"):"掘削範囲内に岩なし"):"船内：採掘は地表で";
  }
  const cargo=ctx?.excavation?.cargo(item.id);
  arm.querySelector("[data-arm-cargo]").textContent="バケット "+cargoMass(cargo?.bucket)+"/"+BUCKET_LIMIT_KG+" kg ｜ 荷台 "+cargoMass(cargo?.bed)+"/"+BED_LIMIT_KG+" kg";
 }
 const armButton=e=>e.target.closest("[data-arm-axis]");
 const currentItem=()=>model.fleet.get(model.fleet.activeId);
 const press=(key,b)=>{
  const item=currentItem();if(!workReady(item,getSurfaceContext())||held.has(key))return;
  if(playback){if(!cancelProgram())return;status("半自動中止・手動操作");}
  teachPoint(item);held.set(key,[b.dataset.armAxis,+b.dataset.armDir]);
 };
 const release=key=>{if(!held.has(key))return;teachPoint(currentItem());held.delete(key);if(!held.size)flushLevers();};
 arm.addEventListener("pointerdown",e=>{const b=armButton(e);if(!b)return;e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);press(e.pointerId,b);});
 for(const name of ["pointerup","pointercancel","lostpointercapture"])arm.addEventListener(name,e=>{if(armButton(e)){release(e.pointerId);e.stopPropagation();}});
 arm.addEventListener("keydown",e=>{const b=armButton(e);if(!b||![" ","Enter"].includes(e.key))return;e.preventDefault();e.stopPropagation();press("key",b);});
 arm.addEventListener("keyup",e=>{if(armButton(e)&&[" ","Enter"].includes(e.key)){e.preventDefault();e.stopPropagation();release("key");}});
 arm.addEventListener("focusout",()=>release("key"));
 globalThis.window?.addEventListener("blur",cancelProgram);document.addEventListener?.("visibilitychange",()=>{if(document.hidden)cancelProgram();});

 const nearbySurface=()=>{
  const ctx=getSurfaceContext();if(!ctx?.canDrive||!ctx.controller?.nearGround)return [];
  return model.fleet.vehicles.filter(v=>{const p=model.fleet.surfacePosition(v,ctx);return p&&Math.hypot(ctx.controller.x-p.x,ctx.controller.z-p.z)<=3;});
 };
 const q=k=>section.querySelector("[data-v-"+k+"]"),num=k=>q(k).value.trim()===""?NaN:Number(q(k).value),fill=(el,items)=>{const old=el.value;el.replaceChildren(new Option("選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-6),i.id)));if(items.some(i=>i.id===old))el.value=old;};
 for(const el of section.querySelectorAll("label"))el.style.display="block";
 for(const el of section.querySelectorAll("input[type=number]"))el.style.width="74px";
 let stamp="",roleFields={};function roles(){const n=+q("count").value,m=n===2?2:n/2,defs=[["frame","フレーム代表部品"],...Array.from({length:n},(_,i)=>["wheel"+i,"車輪 "+(i+1)]),...Array.from({length:m},(_,i)=>["axle"+i,"車軸 "+(i+1)]),["drive","伝達部品"],["seat","座席"],["steering","操舵部品"],["brake","ブレーキ"],["throttle","アクセル"]];roleFields={};q("roles").replaceChildren();for(const [k,label] of defs){const l=document.createElement("label"),s=document.createElement("select");l.style.display="block";l.append(label+" ",s);q("roles").append(l);roleFields[k]=s;}q("driven").replaceChildren(...Array.from({length:m},(_,i)=>new Option(String(i+1),String(i))));q("driven").value=String(m-1);q("axleZ").value=m===3?"-1000,0,1000":"-750,750";stamp="";}
 roles();q("count").addEventListener("change",()=>{roles();refresh();});
 function refresh(){const f=model.floor,v=model.fleet,ids=JSON.stringify([f.parts.map(p=>p.id),v.vehicles.map(p=>[p.id,!!p.surfacePose,p.spec?.frame])]);if(ids!==stamp){stamp=ids;for(const [k,el] of Object.entries(roleFields))fill(el,k.startsWith("wheel")||k.startsWith("axle")?f.parts.filter(p=>p.shape==="cylinder"&&!p.stock):f.parts);fill(q("vehicle"),v.vehicles.map(v=>({id:v.id,name:v.spec.name+(v.surfacePose?"（地表）":"")})));}q("build-info").textContent="床上エンジン "+(f.engine?.location==="floor"?"有":"無")+"｜空き駐車枠 "+(VEHICLE_BAYS.length-v.vehicles.length)+"｜外形判定・簡易走行モデル";const item=v.get(q("vehicle").value);q("info").textContent=item?.kind==="mech"?`大型二足歩行・駐車枠 ${"BCDEF"[item.bay]}`:item?` ${item.n}輪｜${item.spec.displacement} cc｜減速比 ${item.spec.ratio.toFixed(2)}｜地表最高 ${(item.spec.maxSpeed*3.6).toFixed(1)} km/h｜駐車枠 ${"BCDEF"[item.bay]}${item.kind?"｜購入車":""}`:"車両を選択";}
 const stop=()=>{q("throttle").value=0;q("brake").value=1;q("steer").value=0;};
 const near=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&i.z>-5&&i.z<SHIP_STERN-.2;};
 const save=()=>ledger.save(model.snapshot());
 function startControls(item,i){cancelProgram();stop();releaseMech();cooldowns.hand=cooldowns.left=cooldowns.shoulder=0;returnJob=null;
 const quick=quickActive();
 if(quick){halt();if(item.kind!=="mech")model.fleet.drive.engine=true;panel.open=false;}
 arm.open=false;
 if(i){panel.open=!quick;section.open=!quick;q("vehicle").value=item.id;}
 if(i){i.buggyMounted=true;i.buggyQuickDrive=quick;i.pitch=0;i.buggyLookYaw=0;i.buggyHeading=model.fleet.drive.yaw;}q("drive").hidden=quick;arm.hidden=true;q("reverse-label").textContent=item?.kind==="motorcycle"?"低速後退（取り回し）":"後退";}
 function mountInHangar(item){
  const v=getVoyage();if(!item||!(item.kind==="mech"?mechCanMount(v):v?.isGrounded?.())||!model.fleet.mount(item.id,v.interior)){log("停車状態と部品の装着を確認してください");return;}
  refresh();startControls(item,v.interior);
 }
 // Keep the drive occupied through kneeling and the entire reverse boarding motion.
 function beginAccess(item,at,spot,surface,exit){
  if(pendingBoard)return;
  const p=model.fleet.drive;
  pendingBoard={item,at,spot:{x:spot.x,z:spot.z},surface,exit,elapsed:0,
   stance:exit?p.mechStance??1:0,fromYaw:exit?p.yaw:at.yaw};
  item.boarding=true;item.boardTime=exit?1:0;item.boardingProgress=0;
  cancelProgram();halt();releaseMech();returnJob=null;
  boot.hidden=mechPanel.hidden=visor.hidden=true;mechSticks.setVisible(false);
  log(frameLabel(item)+(exit?" 膝をついて降機中":" 胸部ハッチ開放・搭乗中"));
 }
 function updateAccess(dt){
  const j=pendingBoard,{item,at,surface,exit,spot}=j,f=model.fleet,p=f.drive;
  const v=getVoyage(),i=v?.interior,ctx=getSurfaceContext();
  const valid=surface?(!v?.active&&ctx?.canDrive&&item.surfacePose?.bodyId===ctx.bodyId&&
   (exit||nearbySurface().includes(item))):(mechCanMount(v)&&i?.deck==="lower"&&
   (exit||Math.hypot(i.x-at.x,i.z-at.z)<=2.5));
  const reset=()=>{item.boarding=false;delete item.boardTime;delete item.boardingProgress;pendingBoard=null;};
  if(!valid||model.carousel.moving||model.drive||item.service?.removed||(exit?!p||f.activeId!==item.id:!!p)){
   reset();return false;
  }
  if(document.hidden||ctx?.mechPaused)return true;
  j.elapsed+=Math.min(.1,Math.max(0,dt||0));
  const delay=exit?1.25:0;
  if(exit){
   const t=Math.min(1,j.elapsed/delay),b=t*t*(3-2*t);
   p.mechStance=j.stance*(1-b);p.gaitBlend=0;p.speed=0;
   p.yaw=j.fromYaw+Math.atan2(Math.sin(at.yaw-j.fromYaw),Math.cos(at.yaw-j.fromYaw))*b;
   p.flightVisualYaw=p.yaw;
  }
  const t=Math.max(0,Math.min(1,(j.elapsed-delay)/BOARD_SECONDS));
  item.boardTime=exit?1-t:t;
  item.boardingProgress=boardingPose(item.boardTime).hatch;
  if(t<1)return true;
  reset();
  if(exit){
   if(surface)stopSurface(true,spot);
   else if(f.park()){
    clear(i);i.x=spot.x;i.z=spot.z;
    try{save();}catch{log("駐車状態の保存に失敗しました");}
   }
  }else if(surface){
   const parked=f.surfacePosition(item,ctx);
   if(parked&&f.mountAt(item,parked,true)){lookYaw=lookPitch=0;startControls(item,null);}
  }else mountInHangar(item);
  return false;
 }
 function requestMount(item){if(item?.kind==="mech"){
  if(pendingBoard||!mechCanMount(getVoyage()))return;
  const at=item.hangarPose||model.fleet.bayPose(item.bay);
  beginAccess(item,{...at,yaw:mechParkYaw(at)},getVoyage().interior,false,false);return;
 }mountInHangar(item);}
 const actions=installFleetActions({container,model,getVoyage,log,save,mount:requestMount});
 function stopSurface(place=true,exitSpot=null){const fleet=model.fleet,ctx=getSurfaceContext(),p=fleet.drive;if(!fleet.surfaceActive||!p||!ctx)return false;
  if(place&&p.inWater){log("水密ハッチ保護中・陸上で降りてください");return false;}
  if(place&&(Math.abs(p.speed)>.1||(p.lift??0)>.05)){log("停止してから降りてください");return false;}
  const frame=shipFrame(ctx.controller,ctx.site),side=p.spec.halfWidth+.62;
  const choices=[1,-1].map(k=>({x:p.x+k*Math.cos(p.yaw)*side,z:p.z+k*Math.sin(p.yaw)*side}));
  if(p.spec.mech)choices.unshift({x:p.x+2.3*Math.sin(p.yaw),z:p.z-2.3*Math.cos(p.yaw)});
  const spot=exitSpot??choices.find(q=>Number.isFinite(surfaceHeight(ctx.controller,q.x,q.z))&&!surfaceHullBlocked({...p,...q},frame));
  if(place&&!spot){log("平坦で降車可能な場所に停止してください");return false;}
  if(place&&p.spec.mech&&!exitSpot){
   beginAccess(fleet.get(fleet.activeId),{...p},spot,true,true);return true;
  }
  cancelProgram();fleet.updateSurface(ctx);try{save();}catch{log("車両位置の保存に失敗しました");return false;}fleet.abort();clear(null);if(place)ctx.placePlayer(spot,p,0);return true;}
 const clear=i=>{returnJob=null;mechSticks.setVisible(false);releaseMech();boot.hidden=mechPanel.hidden=visor.hidden=true;cancelProgram();halt();arm.hidden=true;arm.open=false;if(i){i.buggyMounted=false;delete i.buggyQuickDrive;delete i.buggyEyeY;delete i.buggyHeading;delete i.buggyLookYaw;delete i.mechMounted;delete i.mechEVA;}q("drive").hidden=true;stop();};
 function driveAction(a){
 if(pendingBoard)return;
 const v=getVoyage(),i=v?.interior,fleet=model.fleet;
 if(a==="arm"&&fleet.drive&&fleet.get(fleet.activeId)?.kind==="excavator"){
  if(!arm.open&&Math.abs(fleet.drive.speed)>.05){log("停止してから作業装置を開いてください");return;}
  cancelProgram();halt();targetElapsed=1;arm.open=!arm.open;arm.hidden=!arm.open;return;
 }
 if(fleet.drive){if(a==="center"){if(fleet.surfaceActive){lookYaw=lookPitch=0;}else if(i){i.buggyLookYaw=0;i.yaw=fleet.drive.yaw;i.pitch=0;}return;}if(a==="view"){if(["buggy","motorcycle","excavator","mech"].includes(fleet.get(fleet.activeId)?.kind))cameraMode?.toggle();syncCameraButton(section.querySelector('[data-v-action="view"]'));return;}if(a==="stow"){cancelProgram();const item=fleet.get(fleet.activeId),before={...item?.arm};if(item?.kind!=="excavator"||Math.abs(fleet.drive.speed)>.05||!fleet.drive.engine){log("停車・エンジンONで操作してください");return;}
 for(const [k,n] of Object.entries({slew:0,boom:22,stick:-45,bucket:-20,dump:0}))fleet.setArm(item.id,k,n);
 try{ledger.save(model.snapshot());}catch{item.arm=before;log("保存失敗：操作を取り消しました");}return;
 }if(a==="engine"){if(fleet.drive.bootRemaining>0||fleet.drive.space)return;cancelProgram();fleet.drive.engine=!fleet.drive.engine;if(quickActive())halt();else if(!fleet.drive.engine)stop();}else if(a==="stop"){cancelProgram();stop();}else if(a==="hatch"){if(fleet.surfaceActive){const ctx=getSurfaceContext(),r=ctx?.surfaceHatch?.(fleet.drive,!ctx?.site?.hatchOpen);if(r?.ok)returnJob=null;log(r?.message??"母艦がありません");return;}if(Math.abs(fleet.drive.speed)>.1||fleet.drive.z>SHIP_STERN-.5){log("船内で停止してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(!r?.ok)log(r?.message??"ハッチに近づいてください");}else if(a==="park"){if(fleet.drive.space){log("先に帰艦してください");return;}if(fleet.surfaceActive){stopSurface();return;}const item=fleet.get(fleet.activeId);
 if(item.kind==="mech"){
  const p=fleet.drive,bay=fleet.bayPose(item.bay);
  if(Math.abs(p.speed)>.1||Math.hypot(p.x-bay.x,p.z-bay.z)>.65){log("元の駐車枠で停止してください");return;}
  const yaw=mechParkYaw(bay);
  beginAccess(item,{...p,yaw},{x:bay.x+2.3*Math.sin(yaw),z:bay.z-2.3*Math.cos(yaw)},false,true);return;
 }
 if(!fleet.park()){log("元の駐車枠で停止してください");return;}clear(i);const spot=fleet.bayPose(item.bay);i.x=spot.x+Math.cos(spot.yaw)*(item.spec.halfWidth+.55);i.z=spot.z+Math.sin(spot.yaw)*(item.spec.halfWidth+.55);
 try{save();}catch{log("駐車状態の保存に失敗しました");}}return;}
 }
 arm.addEventListener("click",e=>{
  e.stopPropagation();
  const item=currentItem(),ctx=getSurfaceContext();
  if(e.target.closest('[data-v-action="stow"]')){driveAction("stow");return;}
  if(e.target.closest("[data-auto-stop]")){cancelProgram();status("作業中止");syncWorkButtons(item);return;}
  if(!workReady(item,ctx))return;
  if(e.target.closest("[data-teach]")){
   if(teaching){cancelProgram();status("教示を中止しました");}
   else if(cancelProgram()){teaching={id:item.id,points:[]};teachPoint(item);status("記録中：手動操作後、すくう・積込・荷下ろしを押して登録");}
  }else{
   const auto=e.target.closest("[data-auto-work]"),manual=e.target.closest("[data-work]");
   if(auto&&WORK_COMMANDS.includes(auto.dataset.autoWork)){
    const command=auto.dataset.autoWork,points=restoreArmPrograms(item.armPrograms)[command];
    if(points&&!teaching&&cancelProgram()){playback={id:item.id,command,points,index:0};status("半自動運転中");}
   }else if(manual&&WORK_COMMANDS.includes(manual.dataset.work)){
    const command=manual.dataset.work;
    playback=null;teachPoint(item);
    if(!flushLevers())return;
    let prefix="";
    if(teaching&&teaching.id===item.id){
     const points=teaching.points;teaching=null;
     // Save teaching independently of resource availability; replay still
     // performs the same physical reach/cargo/context checks as manual work.
     const old=item.armPrograms;item.armPrograms={...restoreArmPrograms(old),[command]:points};
     try{ledger.save(model.snapshot());prefix="教示保存："+manual.textContent+" ｜ ";}catch{item.armPrograms=old;status("教示の保存に失敗しました");return;}
    }
    performWork(command,item,ctx,prefix);
   }
  }
  syncWorkButtons(item);
 });

 section.addEventListener("click",e=>{
 e.stopPropagation();const b=e.target.closest("button[data-v-action]");if(!b||model.drive)return;
 const a=b.dataset.vAction,v=getVoyage(),i=v?.interior,fleet=model.fleet,id=q("vehicle").value;
 if(fleet.drive){driveAction(a);return;}
 if(!v?.active&&a==="mount"){
 const item=fleet.get(id),ctx=getSurfaceContext(),p=item&&fleet.surfacePosition(item,ctx);
 if(!p||!nearbySurface().includes(item)||model.fleetError||model.surfaceActive){log("地表の所有車両へ近づいてください");return;}
 if(item.kind==="mech"){if(!item.service?.removed)beginAccess(item,p,ctx.controller,true,false);return;}
 if(!fleet.mountAt(item,p,true))return;lookYaw=lookPitch=0;startControls(item,null);return;
 }
 if(!near())return;
 if(a==="mount"){if(model.fleetError||!(fleet.get(id)?.kind==="mech"?mechCanMount(v):v.isGrounded?.())){log("着陸中に選択車両へ近づいてください");return;}const item=fleet.get(id);if(item?.kind==="mech"){requestMount(item);return;}if(!fleet.mount(id,i)){log("着陸中に選択車両へ近づいてください");return;}startControls(item,i);return;}
 const result=transactFleet(model,ledger,(fleet,floor)=>{if(a==="dismantle")fleet.dismantle(floor,id);else if(a==="build"){const n=+q("count").value,m=n===2?2:n/2,rs={frame:[roleFields.frame.value],wheels:Array.from({length:n},(_,i)=>roleFields["wheel"+i].value),axles:Array.from({length:m},(_,i)=>roleFields["axle"+i].value),...Object.fromEntries(["drive","seat","steering","brake","throttle"].map(k=>[k,roleFields[k].value]))};fleet.build(floor,rs,{name:q("name").value,axleZ:q("axleZ").value.split(",").map(s=>s.trim()===""?NaN:Number(s)/1000),engineZ:num("engineZ")/1000,driveMode:q("mode").value,driveAxle:+q("driven").value,ratio:num("ratio"),mass:num("mass")});}else throw Error("操作不正");});log(result.message);refresh();});
 q("vehicle").addEventListener("change",refresh);panel.append(section);refresh();
 return {
 updateMechTargets(project,camera,offset=[0,0,0]){const p=model.fleet.drive,visible=!mechPanel.hidden;
  // Keep the actual rendered ray, including terrain clearance and orbital rebasing.
  sightCamera=project&&camera&&p?.spec?.mech?{
   eye:camera.eye.map((v,i)=>v+offset[i]),
   direction:camera.target.map((v,i)=>v-camera.eye[i])
  }:null;
  const occupied=targetButtons.markers(visible?lockCandidates:[],project,p?.lockId);
  destinationButtons.markers(visible?navCandidates.filter(t=>!t.waypoint||t.id===navJob?.id):[],project,navJob?.id,{limit:5,occupied});
 },
 selectDestination,cancelPeer(){if(navJob?.id.startsWith("nav:crew:"))cancelNavigation("ロック解除");},
 get mechAccess(){return pendingBoard;},
 get surfaceLook(){return {yaw:lookYaw,pitch:lookPitch};},
 turnSurface(dx,dy){if(!model.fleet.surfaceActive)return false;if(model.fleet.drive?.spec?.mech)model.fleet.drive.lookDelay=2;lookYaw=Math.atan2(Math.sin(lookYaw+dx*.006),Math.cos(lookYaw+dx*.006));lookPitch=Math.max(-1.25,Math.min(1.25,lookPitch-dy*.004));if(model.fleet.drive?.spec?.mech)model.fleet.drive.aimPitch=lookPitch;return true;},
 saveSurface(){const ctx=getSurfaceContext();if(model.fleet.surfaceActive&&model.fleet.updateSurface(ctx))save();},
 driveAction,
 get quickActive(){return quickActive();},
 get armOpen(){return arm.open;},
 get approachVisible(){return actions.visible;},
 setParking(active){if(active){mechSticks.setVisible(false);releaseMech();boot.hidden=mechPanel.hidden=visor.hidden=true;}if(active&&arm.open){cancelProgram();arm.open=false;arm.hidden=true;}surfacePanel.inert=active;if(active)surfacePanel.hidden=true;},
 stopInputs(){releaseMech();cancelProgram();stop();},
 finishParking(i){clear(i);section.open=false;panel.open=false;},
 parkSurface(){return stopSurface(false);},
 update(dt){
 if(pendingBoard&&updateAccess(dt))return;
 actions.update();
 const v=getVoyage(),i=v?.interior,fleet=model.fleet;if(!v?.active&&!fleet.drive&&!model.drive){const resume=getSurfaceContext();if(fleet.resumeMechFlight?.(resume)){const p=fleet.drive;lookYaw=0;lookPitch=p.aimPitch??0;resume.placePlayer(p,p,0);log(frameLabel(p)+"：保存した移動状態から再開");}}if(fleet.npcId){boot.hidden=mechPanel.hidden=visor.hidden=true;mechSticks.setVisible(false);section.hidden=true;section.open=false;surfacePanel.hidden=true;arm.hidden=true;cancelProgram();return;}const outside=!v?.active,nearby=outside?nearbySurface():[],showOutside=outside&&!model.surfaceActive&&(fleet.surfaceActive||nearby.length>0);
 const quick=quickActive();
 surfacePanel.hidden=quick||!showOutside;
 if(showOutside&&!quick&&section.parentNode!==surfacePanel){surfacePanel.append(section);section.open=true;if(!fleet.drive&&nearby[0])q("vehicle").value=nearby[0].id;}
 else if(!outside&&section.parentNode!==panel){panel.append(section);section.open=!!fleet.drive&&!quick;if(fleet.drive&&!quick)panel.open=true;}
 section.hidden=quick||!!model.drive||outside&&!showOutside;if(section.hidden)section.open=false;
 q("build").hidden=!!fleet.drive||outside;section.querySelector('[data-v-action="dismantle"]').hidden=outside;
 section.querySelector('[data-v-action="hatch"]').hidden=false;
 section.querySelector('[data-v-action="park"]').textContent=outside?"停止・降車":"駐車・降車";
 if(section.open)refresh();const ctx=getSurfaceContext();for(const item of fleet.vehicles)if(item.kind==="excavator")item.excavationCargo=ctx?.excavation?.cargo(item.id);if(!fleet.drive){returnJob=null;navJob=null;navNotice=null;boot.hidden=mechPanel.hidden=visor.hidden=true;mechSticks.setVisible(false);cancelProgram();arm.open=false;arm.hidden=true;return;}
 if(!fleet.surfaceActive&&(!v?.active||!i||!(fleet.get(fleet.activeId)?.kind==="mech"?mechCanMount(v):v.isGrounded?.()))){fleet.abort();clear(i);return;}
 if(!quick&&((!outside&&!panel.open)||!section.open||document.hidden))stop();
 const item=fleet.get(fleet.activeId),viewButton=section.querySelector('[data-v-action="view"]');
 viewButton.hidden=!["buggy","motorcycle","excavator","mech"].includes(item?.kind)||!cameraMode;section.querySelector('[data-v-action="center"]').hidden=viewButton.hidden;syncCameraButton(viewButton);
 if(item?.kind==="excavator")updateLevers(item,dt,ctx);else if(arm.open){cancelProgram();arm.open=false;arm.hidden=true;}
 const unsafe=equipmentExtended(item);
 const mech=item?.kind==="mech";
 const frame=ctx&&shipFrame(ctx.controller,ctx.site),ground=ctx&&( (x,z)=>surfaceHeight(ctx.controller,x,z) );
 let input=quick?readPedals(fleet.drive,fleet.surfaceActive?(ctx?.steer??0):getSteer(),unsafe||arm.open):
  {throttle:unsafe||arm.open?0:+q("throttle").value,brake:unsafe||arm.open?1:+q("brake").value,steer:+q("steer").value,reverse:q("reverse").checked};
 if(mech){
  let p=fleet.drive;const orbit=!fleet.surfaceActive&&!!v?.orbitalAirlockAllowed?.();
  const m=fleet.surfaceActive?ctx?.mechMove??{}:getMechMove(),stick=mechSticks.input();
  const move=stick.active?stick:m;
  input={...input,forward:move.forward??0,side:move.side??0,turn:stick.turn||m.turn||0,look:stick.look||0,up:mechHeld.has("up")||jumpQueued,down:mechHeld.has("down"),dash:mechHeld.has("dash")||!!(p.flightEngaged&&p.boostMode),carrying:!!item.mechCargo,disabled:document.hidden||ctx?.mechPaused};
  if(!p.flightEngaged||navJob||p.wire||mechHeld.has("down"))p.cruiseThrottle=0;
  if(p.flightEngaged){
   mechHeld.delete("up");
   input=flightControls(input,stick,mechHeld,p.cruiseThrottle);
   if(navJob&&!mechNavManual(input))delete input.vertical;
  }
  if(p.wire&&!input.disabled){
   if(navJob||p.lockId!==p.wire.id||stick.forward||stick.side||input.forward||input.down||input.up)p.wire=null;
   else input=reelWire(p,ctx.mechContacts(p,{}),input);
  }
  jumpQueued=false;
  const canJumpOff=orbit&&ctx?.canDrive!==false&&canMechEVALaunch(p,v,EXIT_RAMP.end);
  if(canJumpOff&&input.up&&!input.disabled&&!document.hidden&&dt>0){
   clearMechEffects(p);p=fleet.drive=beginMechEVALaunch(p,EXIT_RAMP.end);if(i)i.mechEVA=true;lookYaw=lookPitch=0;log("船尾からジャンプ・長押しで飛行");
  }
  if(navNotice){navNotice.remaining-=dt;if(navNotice.remaining<=0)navNotice=null;}
  navCandidates=mechReady(p)&&(fleet.surfaceActive||p.space)&&(p.hull??200)>0&&ctx?.canDrive&&!ctx.mechPaused&&!document.hidden?destinationCandidates(p,ctx):[];
  const destinationMenu=mechPanel.querySelector("[data-destination-menu]");destinationMenu.hidden=!navCandidates.length;if(destinationMenu.hidden)destinationMenu.open=false;
  if(destinationMenu.open)destinationButtons.list(navCandidates,navJob?.id);
  if(navJob&&!input.disabled){
   if((navJob.cruiseY!=null&&!p.flightEngaged)||navJob.vehicle!==fleet.activeId||navJob.space!==!!p.space||!mechReady(p)||(p.hull??200)<=0||!ctx?.canDrive||mechNavManual(input))cancelNavigation("手動操作：誘導中止");
   else{
    const target=navCandidates.find(t=>t.id===navJob.id);
    if(!target)cancelNavigation("目的地が活動範囲外になりました");
    else{
     if(!p.space&&target.home&&!p.flightEngaged&&frame&&!navJob.route){const route=planMechReturn(p,frame);if(route)navJob.route=route.path.slice(0,-1).map(q=>({...q,y:ground?.(q.x,q.z)??p.y}));}
     let waypoint=navJob.route?.[navJob.index];
     const guidance=mechNavigationInput(p,target,{ground:ctx?.flightGround??ground,waypoint,cruiseY:navJob.cruiseY,throttle:navJob.throttle,dash:input.dash,carrying:!!item.mechCargo});
     if(guidance.arrived){input={...input,...guidance.input};cancelNavigation(target.name+" に到着");}
     else if(guidance.failed)cancelNavigation("誘導停止：機体・燃料を確認");
     else if(guidance.waypointReached){navJob.index++;input={...input,...guidance.input};}
     else{
      const old=navJob.previous,delta=Math.hypot(p.x-old.x,p.y-old.y,p.z-old.z);
      navJob.previous={x:p.x,y:p.y,z:p.z};navJob.stuck=guidance.waiting||delta>Math.max(.0005,dt*.2)?0:navJob.stuck+dt;
      if(navJob.stuck>2.5)cancelNavigation("障害物のため誘導停止");else input={...input,...guidance.input};
     }
    }
   }
  }
  if(p.autoGather&&!input.disabled){
   if(navJob||!fleet.surfaceActive||!mechCanUse(p,true)||p.space||p.flightEngaged||p.inWater||p.lift>.05||item.mechCargo||!ctx?.canDrive||mechNavManual(input)||input.dash||p.lockId||p.sight||p.spec.frame==="M02")p.autoGather=null;
   else{
    const jobInput=gatherStep(p,item,ctx.gatherWorld(),dt,(node,slot,tool)=>{
     const id=item.gear[slot],before=restoreMechSystems(item.mechSystems);
     if(!mechEquipmentCommand(item.mechSystems,id,"fire").ok)return null;
     const r=ctx.gatherResource(node,tool);
     if(!r?.ok)item.mechSystems=before;
     else try{save();}catch{log("装備の保存失敗");p.autoGather=null;}
     return r;
    });
    if(jobInput.done)log("自動採取終了：範囲内に対応装備で採れる資源がありません");
    else Object.assign(input,jobInput);
   }
  }
  mechButton("navCancel").hidden=!navJob;
  const selectedNav=navCandidates.find(t=>t.id===navJob?.id);
  mechPanel.querySelector("[data-nav-state]").textContent=selectedNav?(navJob.cruiseY!=null?"自動巡航 ":"◎ ")+selectedNav.name+" "+Math.round(selectedNav.distance)+"m":navNotice?.message??"";
  if(i){i.mechMounted=true;i.mechEVA=!!p.space;}
  if(p.bootRemaining<=0&&mechReady(p)&&!p.space){if(fleet.surfaceActive){if(stick.turn)lookYaw=0;lookPitch=Math.max(-1.25,Math.min(1.25,lookPitch+stick.look*dt*1.3));}else if(i){if(stick.turn)i.buggyLookYaw=0;i.pitch=Math.max(-1.25,Math.min(1.25,(i.pitch??0)+stick.look*dt*1.3));}}
  if(fleet.surfaceActive||p.space){
   p.lookDelay=stick.look||stick.turn?2:Math.max(0,(p.lookDelay||0)-dt);
   const horizontal=Math.hypot(p.vx||0,p.vz||0);
   if(p.followPath!==false&&!p.sight&&!p.lockId&&!p.lookDelay&&(p.flightEngaged||p.lift>2)){
    const yaw=horizontal>1?p.yaw-Math.atan2(p.vx,-p.vz):0;
    const pitch=Math.max(-1.25,Math.min(1.25,Math.atan2(p.vy||0,Math.max(horizontal,1))));
    const blend=1-Math.exp(-dt*5);
    lookYaw+=Math.atan2(Math.sin(yaw-lookYaw),Math.cos(yaw-lookYaw))*blend;
    lookPitch+=(pitch-lookPitch)*blend;
    p.trackingPath=true;
   }else if(p.trackingPath){
    if(p.lift<=2&&!p.lookDelay&&!p.sight&&!p.lockId)lookYaw=lookPitch=0;
    p.trackingPath=false;
   }
   if(!p.space)p.aimPitch=lookPitch;
   else if(!p.trackingPath){lookPitch=p.aimPitch;lookYaw=0;}
  }
  [p.gunYaw,p.gunPitch]=view(p);
  bootDisplay(p);
  const falling=!p.space&&!p.flightEngaged&&p.lift>1&&p.vy<-.5;
  const sink=visor.querySelector("[data-sink]");
  sink.hidden=!falling||p.hudMode===2;
  if(!sink.hidden){
   sink.textContent=(p.diving?p.boost?"急降下・加速":"急降下":p.spread>.35?"伏せて減速":"自由落下")+"  ▼ "+Math.round(-p.vy)+" m/s　対地 "+Math.round(p.lift)+" m";
   sink.style.color=p.lift<Math.abs(p.vy)*4?"#ff9879":"#c7ffff";
   sink.style.backgroundPosition="0 "+((p.jetTime||0)*Math.min(220,38-p.vy))%12+"px";
  }
  const third=!!cameraMode?.thirdPerson,heat=visor.querySelector("[data-heat]");
  heat.hidden=third||!(p.plasma>.03);
  if(!heat.hidden)heat.style.opacity=String(p.plasma);
  visor.style.boxShadow=!heat.hidden?"inset 0 0 47px 4px rgba(255,85,12,"+(.6*p.plasma)+")":third?"none":"inset 0 0 0 6px #141f2c,inset 0 0 45px 15px #0b253980";visor.style.borderColor=third?"transparent":p.sonicTime>0?"#d5f7ff":p.actionTime>0?"#f9bc66":"#597e8d";
  visor.querySelector("[data-cockpit]").hidden=third;visor.querySelector("[data-camera-mode]").textContent=frameLabel(item)+(third?" / TPV":" / FPV");
  const mode=(p.hull??200)<=0?"機体停止":ctx?.mechPaused?"停止中":p.bootRemaining>0?"起動 "+Math.floor((5-p.bootRemaining)*20)+"%":!p.standRequested?"起動完了":p.space?(p.evaLaunchRemaining>0?"船外ジャンプ":p.flightEngaged?"船外飛行":"船外"):p.inWater?p.flightMode==="seabed"?"水底歩行":p.depth>4.42?"潜航":"渡水":p.diving?"急降下":p.landingRemaining>0?"着地":p.lift>.1?(p.plasma>.1?"再突入":p.spread>.1?"空力減速":p.freeSpace?"宇宙":p.boost?"ブースト":p.thrust?"飛行":"跳躍・落下"):p.flightMode==="run"?"走行":"歩行";
  mechPanel.querySelector("[data-state]").textContent=(p.flightEngaged&&!navJob&&!p.wire&&!input.disabled?flightReadout(p,p.cruiseThrottle):mode)+" ｜ FUEL "+Math.round(p.fuel??mechFuelMax(p))+"/"+mechFuelMax(p)+" ｜ HP "+Math.round(p.hull??200);
  mechPanel.querySelector('[data-hold="up"]').textContent=p.space?"上昇\n長押飛行":canJumpOff?"船外ジャンプ":"ジャンプ\n長押し飛行";
  mechSticks.flight(!!p.flightEngaged);
  const cruise=navJob?.cruiseY!=null?navJob.throttle:p.cruiseThrottle||0;
  mechPanel.querySelector('[data-hold="up"]').hidden=!!p.flightEngaged;
  mechPanel.querySelector('[data-hold="forward"]').hidden=!p.flightEngaged;
  mechButton("brake").hidden=!fleet.surfaceActive||p.flightEngaged||!(p.lift>1);
  mechButton("brake").textContent=p.brakeRequested?"閉じる\n急降下":"広げる\n減速";
  mechButton("camera").textContent=third?"一人称へ":"三人称へ";
  mechButton("follow").textContent=p.followPath===false?"自由視点":"進行方向に追従";
  mechButton("hud").textContent="HUD "+["詳細","簡易","OFF"][p.hudMode||0];
  mechButton("level").hidden=mechPanel.querySelector("[data-throttle-box]").hidden=!p.flightEngaged;
  mechButton("level").textContent=cruise?"ホバー":"水平飛行";
  mechButton("level").setAttribute?.("aria-pressed",String(!!cruise));
  if(Number(lever.value)!==Math.round(cruise*100))lever.value=String(Math.round(cruise*100));
  mechPanel.querySelector("[data-throttle-percent]").textContent=Math.round(cruise*100)+"%";
  mechPanel.querySelector('[data-hold="up"]').setAttribute?.("aria-label",p.inWater?"浮上・水面で長押し飛行":"ジャンプ・長押しで飛行");
  mechPanel.querySelector('[data-hold="down"]').textContent=p.flightEngaged?"後退":"↓ 降下";
  mechButton("wire").hidden=!p.space;
  mechButton("wire").textContent=p.wire?"切離 "+Math.round(p.wire.distance??0)+"m":"ワイヤー";
  mechButton("sight").hidden=!["hand","left"].some(k=>["autocannon","shotgun"].includes(item.gear[k])&&item.mechCargo?.hand!==k);
  if(mechButton("sight").hidden)p.sight=false;
  mechButton("sight").textContent=p.sight?"照準解除":"照準";
  p.sightBlend=(p.sightBlend??0)+(Number(!!p.sight)-(p.sightBlend??0))*Math.min(1,dt*15);
  if(p.inWater)mechPanel.querySelector('[data-hold="up"]').textContent="浮上";
  mechPanel.querySelector('[data-hold="down"]').textContent=p.inWater?"潜水":falling?"頭下げ":"↓ 降下";
  mechPanel.querySelector('[data-hold="down"]').hidden=!p.inWater&&!p.space&&!p.flightEngaged&&!(p.lift>.1);
  mechPanel.querySelector('[data-hold="dash"]').textContent=p.space||p.flightEngaged||falling||p.inWater?"加速":"走る";
  mechButton("flight").hidden=!(fleet.surfaceActive||p.space)||!p.flightEngaged;mechButton("boost").hidden=!(fleet.surfaceActive||p.space)||!p.flightEngaged;mechButton("boost").textContent="高速飛行 "+(p.boostMode?"ON":"OFF");mechButton("boost").setAttribute?.("aria-pressed",String(!!p.boostMode));mechButton("wave").hidden=!fleet.surfaceActive;mechButton("wave").disabled=!ctx?.mechWaveAvailable||!mechReady(p);mechButton("wave").textContent=ctx?.mechWaveLabel||"大型ロボ WAVE";
  mechButton("stand").hidden=p.standRequested||fleet.surfaceActive||p.space;mechButton("stand").disabled=!p.engine||p.bootRemaining>0;
  for(const cmd of ["inner","pressure","outer","eva"]){const b=mechButton(cmd);b.hidden=!orbit||p.space&&cmd!=="eva";b.disabled=!mechReady(p);}
  mechButton("pressure").textContent=(v?.airlock?.pressure??1)>.5?"減圧":"再与圧";
  mechButton("eva").textContent=p.space?"帰艦":"船外へ";
  if(!document.hidden&&!ctx?.mechPaused){coolMechSystems(item.mechSystems,dt);
   if(item.mechSystems.autoRepair&&mechReady(p)&&!p.space&&(p.lift??0)<.05&&Math.abs(p.speed??0)<.1&&(p.hull??200)<=135&&item.mechSystems.kits>0){
    p.serviceWait=(p.serviceWait??0)+dt;if(p.serviceWait>=2){p.serviceWait=0;const before=restoreMechSystems(item.mechSystems),result=repairMechHull(item.mechSystems);if(result.ok){const oldHull=p.hull;p.hull=item.mechSystems.hull;try{save();log(result.message);}catch{p.hull=oldHull;item.mechSystems=before;}}}
   }else p.serviceWait=0;
  }
  mechButton("autorepair").textContent="自動修理 "+(item.mechSystems.autoRepair?"ON":"OFF");
  mechButton("horizon").textContent="ホライズン "+(p.horizonOn===false?"OFF":"ON");
  mechButton("autopark").hidden=!fleet.surfaceActive;mechButton("autopark").textContent=returnJob?"自動入庫 中止":"自動入庫";mechButton("autopark").disabled=!returnJob&&(!ctx?.site||!mechReady(p)||p.lift>.05);
  mechButton("hatch").hidden=!!p.space||orbit;mechButton("hatch").textContent=(fleet.surfaceActive?ctx?.site?.hatchOpen:v?.hatchOpen)?"ハッチ閉":"ハッチ開";
  lockCandidates=mechCanUse(p,fleet.surfaceActive)&&ctx?.canDrive&&!ctx.mechPaused&&!document.hidden?rangedTargets(p,item,ctx):[];
  const lock=lockCandidates.find(t=>t.id===p.lockId);
  if(!lock&&mechCanUse(p,fleet.surfaceActive)&&ctx?.canDrive&&!ctx.mechPaused&&!document.hidden)p.lockId=null;
  if(mechPanel.querySelector("[data-mech-menu]").open)targetButtons.list(lockCandidates,p.lockId);
  mechPanel.querySelector("[data-lock-state]").textContent=(p.spec.frame==="M02"?"追跡 "+lockCandidates.length+"/50 ｜ ":"")+(lock?"◆ LOCK "+lock.name+" "+Math.round(lock.distance)+"m":lockCandidates.length?"◇ 敵 "+lockCandidates.length+"機":"");

  mechPanel.querySelector("[data-hit-state]").textContent=p.lastMechHit?.seconds>0?p.lastMechHit.message:"";
  const defense=item.mechSystems.defense,ready=mechCanUse(p,fleet.surfaceActive)&&!ctx?.mechPaused;
  mechButton("gatherMode").hidden=mechButton("gather").hidden=p.spec.frame==="M02";
  mechButton("gatherMode").textContent="対象："+GATHER_MODES[item.mechSystems.gatherMode];
  mechButton("gather").textContent=p.autoGather?"自動採取停止":"自動採取開始（60m）";
  if(p.autoGather)mechPanel.querySelector("[data-nav-state]").textContent="自動採取 "+p.autoGather.status;
  mechButton("salvo").hidden=item.gear.shoulder!=="missile";mechButton("salvo").textContent="斉射 "+(p.missileSalvo??1)+"発";
  mechButton("flare").textContent="FLARE "+defense.flares+(defense.flareCooldown>0?" / "+Math.ceil(defense.flareCooldown)+"s":"");mechButton("flare").disabled=!ready||!defense.flares||defense.flareCooldown>0;
  mechButton("jam").textContent=defense.jamTime>0?"JAM "+Math.ceil(defense.jamTime)+"s":defense.jamCooldown>0?"JAM待機 "+Math.ceil(defense.jamCooldown)+"s":"JAM";mechButton("jam").disabled=!ready||defense.jamCooldown>0;
  mechPanel.querySelector("[data-defense-state]").textContent=((p.incoming??[]).some(m=>!m.decoy&&!m.broken)?"⚠ 接近中の誘導弾 "+p.incoming.filter(m=>!m.decoy&&!m.broken).length+" ｜ ":"")+(p.defenseFeedbackTime>0?p.defenseFeedback:"");
  mechButton("lock").disabled=!mechCanUse(p,fleet.surfaceActive);mechButton("nextTarget").disabled=!mechCanUse(p,fleet.surfaceActive);const canRefit=mechCanRefit(fleet,item,p);const frameButton=mechButton("frame");
  frameButton.hidden=fleet.surfaceActive||!!p.space;
  frameButton.disabled=!canRefit||!!item.service?.removed||!!fleet.carousel?.moving;
  frameButton.textContent=(item.spec.frame==="M02"?"M-01 汎用型":"M-02 中型高機動戦闘機体")+"に換装"+(canRefit?"":"（格納庫で立って停止）");
  mechButton("combatgear").hidden=!canRefit;mechButton("workgear").hidden=!canRefit;mechButton("hullrepair").hidden=(p.hull??200)>=200;mechButton("hullrepair").textContent="機体修理 ("+item.mechSystems.kits+")";
  mechButton("lock").textContent=lock?"ロック解除":"最寄りロック";
  visor.querySelector("[data-reticle]").style.borderColor=lock?"#ff5454":"#9df3ef88";
  mechButton("mode").hidden=!MECH_GEAR[item.gear.hand].mineTool;mechButton("mode").textContent="右手 "+(p.mineMode?"採掘":"戦闘");mechButton("modeLeft").hidden=!MECH_GEAR[item.gear.left].mineTool;mechButton("modeLeft").textContent="左手 "+(p.mineModeLeft?"採掘":"戦闘");
  mechButton("cargo").hidden=fleet.surfaceActive||p.space;mechButton("cargo").textContent=item.mechCargo?"荷下ろし":"把持";
  mechPanel.querySelector("[data-cargo-state]").textContent=item.mechCargo?"把持 "+Math.round(item.mechCargo.kg)+"/"+MECH_CARGO_LIMIT+"kg":"";
  const telemetry=mechTelemetry(p,lockCandidates,fleet.surfaceActive||p.space?ctx?.mechHome?.(p):{x:0,y:0,z:EXIT_RAMP.end},view(p)[0]),horizon=visor.querySelector("[data-horizon]"),nav=visor.querySelector("[data-nav]");
  visor.querySelector("[data-telemetry]").hidden=p.hudMode===2;
  visor.querySelector("[data-camera-mode]").hidden=p.hudMode===2;
  horizon.hidden=p.hudMode===2||(third&&!p.flightEngaged)||p.horizonOn===false;nav.hidden=!!p.hudMode||third&&!p.flightEngaged;
  const pitchDeg=(p.space?view(p)[1]??0:fleet.surfaceActive?lookPitch:i?.pitch??0)*180/Math.PI;
  visor.querySelector("[data-horizon-line]").style.top=(50+Math.max(-42,Math.min(42,pitchDeg*.9)))+"%";
  visor.querySelector("[data-pitch]").textContent=p.flightEngaged?"CLIMB "+telemetry.climb.toFixed(1)+"°":"PITCH "+pitchDeg.toFixed(1)+"°";
  const fmt=d=>d>=1000?(d/1000).toFixed(2)+" km":Math.round(d)+" m";
  visor.querySelector("[data-telemetry]").textContent="SPD "+Math.round(telemetry.speedKmh)+" km/h"+(p.airDensity>0.0001?" M"+(p.mach??0).toFixed(2):"")+"\nALT "+fmt(telemetry.altitude)+" / V/S "+telemetry.vertical.toFixed(1)+"m/s"+" ｜ FUEL "+Math.round(100*(p.fuel??mechFuelMax(p))/mechFuelMax(p))+"%";
  if(p.spec.frame==="M02")visor.querySelector("[data-telemetry]").textContent+="\nM-02 ｜ 主翼 "+Math.round((p.wingSpread||0)*100)+"%"+(p.boost?" ｜ 最大推力":"");
  if(p.inWater)visor.querySelector("[data-telemetry]").textContent+="\n"+(p.flightMode==="seabed"?"水底歩行":p.depth>4.42?"潜航":"渡水")+"　深度 "+p.depth.toFixed(1)+" m / 水底 "+p.waterDepth.toFixed(1)+" m";
  if(p.plasma>.01||p.cone>.01)visor.querySelector("[data-telemetry]").textContent+="\n球状シールド / "+(p.plasma>.01?"突入熱":"音速突破");
  if(p.escapeSpeed)visor.querySelector("[data-telemetry]").textContent+="\n脱出速度 "+Math.round(p.escapeSpeed)+" m/s"+(Math.hypot(p.vx,p.vy,p.vz)>=p.escapeSpeed?" 到達":"");
  nav.textContent="HDG "+Math.round(telemetry.heading)+"° / "+(p.flightEngaged?"PITCH "+pitchDeg.toFixed(1):"CLIMB "+telemetry.climb.toFixed(1))+"°\n"+(telemetry.home?"◆ 母艦 "+Math.round(telemetry.home.bearing)+"° "+fmt(telemetry.home.distance):"");
  for(const slot of ["hand","left","shoulder"]){
   if(!document.hidden&&!ctx?.mechPaused){
    cooldowns[slot]=Math.max(0,cooldowns[slot]-dt);
    const id=item.gear[slot],before=restoreMechSystems(item.mechSystems),event=advanceMechWeaponCycle(item.mechSystems,id,dt);
    if(event){try{save();if(event==="eject"){p.ejectTime=.5;if(id!=="missile")launchMechCase(p,slot,view(p)[0]);}if(event==="reload")log(MECH_GEAR[id].name+"：自動装填完了");}catch{item.mechSystems=before;log("装填・排莢の保存失敗");}}
   }
   const id=item.gear[slot],gear=MECH_GEAR[id],g=item.mechSystems.equipment[id],cap=mechCapacity(id,item.mechSystems),b=mechPanel.querySelector('[data-use="'+slot+'"]'),status=mechWeaponState(item.mechSystems,id);
   const cargoUse=slot!=="shoulder"&&!fleet.surfaceActive&&!p.space&&mechReady(p)&&id==="grapple",carrying=item.mechCargo?.hand===slot;
   const label=mechActionLabel(slot,gear,g,cap,status,{mining:activeGear(item,p,slot)?.tool==="mine",carrying,grapple:cargoUse});
   const caption=label.text.replace(/^([左右]) /,"$1手 ");
   if(b.textContent!==caption)b.textContent=caption;b.title=label.title;b.setAttribute?.("aria-label",label.title);
   // Held triggers remain active while cycling or cooling.
   b.disabled=gear.inactive||(carrying?(!mechReady(p)||fleet.surfaceActive||p.space):!cargoUse&&(!mechCanUse(p,fleet.surfaceActive)||!!ctx?.mechPaused));
   const el=mechPanel.querySelector('[data-equip="'+slot+'"]');if(el.value!==id)el.value=id;el.disabled=!canRefit;
  }
  if(mechHeld.has("fire")&&item.gear.hand==="autocannon")fireSlot("hand",true);if(mechHeld.has("fireLeft")&&item.gear.left==="autocannon")fireSlot("left",true);
  const id=item.gear[mechPanel.querySelector("[data-service-slot]").value||"hand"],g=item.mechSystems.equipment[id];
  mechPanel.querySelector("[data-gear-state]").textContent="耐久 "+Math.round(g.condition)+"% ｜ 予備 "+g.reserve+" ｜ 修理 "+item.mechSystems.kits+(g.jam?" ｜ 故障":g.spent?" ｜ 排莢待ち":"");
  for(const b of mechPanel.querySelectorAll('[data-hold="up"],[data-hold="down"],[data-hold="forward"],[data-hold="dash"]'))b.disabled=!(fleet.surfaceActive||p.space||b.dataset.hold==="up"&&canJumpOff)||!mechReady(p)||!!ctx?.mechPaused;
  for(const cmd of ["reload","eject","repair"])mechButton(cmd).disabled=!mechReady(p);
  const bay=fleet.bayPose(item.bay),atBay=!fleet.surfaceActive&&!p.space&&Math.abs(p.speed)<.1&&Math.hypot(p.x-bay.x,p.z-bay.z)<.7;
  mechButton("resupply").hidden=!atBay;mechButton("resupply").disabled=!mechReady(p);
 }else{boot.hidden=mechPanel.hidden=visor.hidden=true;mechSticks.setVisible(false);}
 if(mech&&(document.hidden||ctx?.mechPaused)){if(document.hidden)returnJob=null;return;}
 if(mech&&fleet.drive.space){
  let remaining=Math.min(.16,Math.max(0,dt));while(remaining>1e-6){const step=Math.min(.025,remaining);fleet.tick(input,step,{space:true,flightEnvironment:ctx?.flightEnvironment,blocked:(a,b)=>(Math.abs(b.x)<12&&b.z>-17&&b.z<EXIT_RAMP.end-1&&b.y<13&&b.y>-4&&!(a.evaLaunchRemaining>0&&a.z>=EXIT_RAMP.end-2&&b.z>=a.z&&Math.abs(b.x)<.85))||ctx?.mechSpaceBlocked?.(a,b)});remaining-=step;}
  const p=fleet.drive;if(!document.hidden&&!ctx?.mechPaused){ctx?.mechCombatStep?.(p,dt);saveElapsed+=dt;if(saveElapsed>=5){saveElapsed=0;try{save();}catch{log("機体状態の保存に失敗しました");}}}Object.assign(i,{buggyMounted:true,buggyQuickDrive:true,mechMounted:true,mechEVA:true,deck:"lower",x:p.x,z:p.z,yaw:view(p)[0],pitch:view(p)[1],buggyLookYaw:p.trackingPath?-lookYaw:0,buggyHeading:p.yaw,buggyEyeY:p.y+p.spec.eyeHeight});
  return;
 }
 if(fleet.surfaceActive){
  if(!ctx||!ctx.canDrive||item.surfacePose?.bodyId!==ctx.bodyId){stopSurface(false);return;}
  const old=fleet.drive;let autoDone=false,manualEntry=false;if(returnJob&&(returnJob.id!==item.id||!frame||!ctx.site?.hatchOpen||Math.hypot(frame.x-returnJob.frame.x,frame.z-returnJob.frame.z)>.1||Math.abs(input.forward??0)>.2||Math.abs(input.side??0)>.2||input.up||input.down)){returnJob=null;log("自動入庫を中止");}
  let remaining=Math.min(.16,Math.max(0,dt));while(remaining>1e-6){const step=Math.min(.025,remaining);
   const previous=fleet.drive;
   if(returnJob){const result=advanceMechReturn(previous,returnJob,step,{ground,blocked:ctx.blocked});fleet.drive=result.pose;if(result.failed){returnJob=null;log("自動入庫停止：地形または障害物");break;}if(result.done){autoDone=true;returnJob=null;break;}}
   else {fleet.tick(input,step,{surface:true,ground,mechSurface:mech?ctx.mechSurface:undefined,flightGround:mech?ctx.flightGround:undefined,flightEnvironment:mech?ctx.flightEnvironment:undefined,blocked:(a,b)=>((b.lift??0)<15&&surfaceHullBlocked(b,frame))||((b.lift??0)<3&&ctx.blocked?.(a,b))});if((fleet.drive.lift??0)<.05&&approachingRamp(fleet.drive,previous,frame,ctx.site?.hatchOpen)){manualEntry=true;break;}}
   remaining-=step;}
  const p=fleet.drive;if(mech&&!document.hidden&&!ctx.mechPaused)ctx.mechCombatStep?.(p,dt);if(mech&&(p.sonicSerial??0)>(old.sonicSerial??0))ctx.mechSonic?.(p);if(mech&&(p.landingSerial??0)>(old.landingSerial??0))ctx.mechLanding?.(p);fleet.updateSurface(ctx);
  if((p.lift??0)<.05&&frame&&ctx.site?.hatchOpen&&(autoDone||manualEntry||approachingRamp(p,old,frame,true))){
   const local=surfaceToShipPose(p,frame,getGround);if(local){if(mech){navJob=null;clearMechEffects(local);local.flightEngaged=false;local.freeSpace=false;local.vx=local.vz=0;local.upHeld=0;local.mechStance=1;local.speed=0;local.lift=local.vy=0;local.spec={...local.spec,eyeHeight:4.42};}const oldPose=item.surfacePose;item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=local;
    if(onSurfaceReturn(local,lookYaw,lookPitch)){const interior=getVoyage()?.interior;if(interior)interior.buggyQuickDrive=quick;try{save();}catch{log("車両位置の保存に失敗しました");}return;}
    item.surfacePose=oldPose;fleet.surfaceActive=true;fleet.drive=p;
   }
  }
  ctx.placePlayer(p,p,lookYaw);saveElapsed+=dt;if(saveElapsed>=5){saveElapsed=0;try{save();}catch{log("車両位置の保存に失敗しました");}}
 }else{
  const orbital=mech&&v.orbitalAirlockAllowed?.();
  fleet.tick(input,dt,{hatch:v.hatchOpen,innerHatch:v.airlock?.inner!==false,ground:orbital?()=>0:getGround,blocked:orbital?(a,b)=>b.z>EXIT_RAMP.end-1.7:undefined},workshopObstacles(model));
  const p=fleet.drive;
  if(!orbital&&canExitRamp(p)&&frame&&-Math.cos(p.yaw)*p.speed>0){const world=shipToSurfacePose(p,frame,ground);if(world){if(mech)clearMechEffects(world);fleet.drive=world;fleet.surfaceActive=true;fleet.updateSurface(ctx);lookYaw=-(i.buggyLookYaw??0);lookPitch=i.pitch??0;
   if(onSurfaceExit(world,lookYaw,lookPitch)){try{save();}catch{log("車両位置の保存に失敗しました");}return;}
   item.surfacePose=null;fleet.surfaceActive=false;fleet.drive=p;
  }}
  i.buggyMounted=true;i.buggyQuickDrive=quick;i.mechMounted=mech;i.mechEVA=false;i.deck="lower";i.x=p.x;i.z=p.z;i.buggyHeading=p.yaw;i.yaw=p.yaw+(i.buggyLookYaw??0);i.buggyEyeY=p.y+(p.spec?.eyeHeight??(item?.kind==="excavator"?1.85:1.35));
 }
 const p=fleet.drive;q("status").textContent=(p.engine?"ON":"OFF")+"｜"+(Math.abs(p.speed)*3.6).toFixed(1)+" km/h｜"+Math.round(p.rpm)+" rpm"+(unsafe?"｜作業装置を初期位置へ":"");
 }};
}
