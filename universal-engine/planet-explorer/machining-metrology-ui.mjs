import {GAUGES,MODES,measureStock,rackPoint,stockLocal} from "./machining-metrology.mjs?v=20261201-micron";
import {machinePose} from "./manual-machining-visual.mjs?v=20261206-five-axis";
import {MACHINES} from "./manual-machining.mjs?v=20261206-five-axis";
const labels={caliper:"ノギス",micrometer:"マイクロメーター",indicator:"ダイヤルゲージ"},modes={outside:"外側寸法",inside:"内側寸法",depth:"深さ",surface:"表面高さ／変位"};
export function installMetrology({container,getMachine,canUse,onChange}){
 const panel=document.createElement("details");panel.innerHTML='<summary>測定工具（主軸停止時）</summary><div style="display:flex;flex-wrap:wrap;gap:6px"><select data-gauge></select><select data-mode></select><select data-axis></select></div><div data-coords></div><label data-ref>基準面 mm <input type="number" value="60" min="-60" max="120" step=".5"></label><div><button type="button" data-zero>ゼロセット</button> <button type="button" data-record>記録</button></div><output data-value style="display:block;font:600 20px monospace;margin:6px 0"></output><small data-resolution></small><div data-history style="white-space:pre-line;font-size:12px"></div>';
 container.append(panel);const $=s=>panel.querySelector(s),g=$("[data-gauge]"),mode=$("[data-mode]"),axis=$("[data-axis]"),ref=$("[data-ref] input"),coords=$("[data-coords]"),value=$("[data-value]"),history=$("[data-history]");
 for(const k of GAUGES)g.append(new Option(labels[k],k));for(let i=0;i<3;i++)axis.append(new Option("XYZ"[i]+" 方向",i));
 const fields=[];for(let i=0;i<3;i++){const l=document.createElement("label"),v=document.createElement("output"),r=document.createElement("input");l.style.cssText="display:grid;grid-template-columns:26px 1fr 60px;gap:6px;align-items:center";l.append("XYZ"[i]);r.type="range";r.min=-60;r.max=59.5;r.step=.5;r.value=0;r.style.width="100%";v.textContent="0.0";l.append(r,v);coords.append(l);fields.push({r,v});}
 let current=null,currentRevision=null,zero=null,result=null,held=null,records=[];
 function setModes(){mode.replaceChildren(...MODES[g.value].map(m=>new Option(modes[m],m)));axis.value=current?.kind==="lathe"?"1":"2";}
 function refresh(){const m=getMachine();if(m!==current){if(current)current.gauge=null;current=m;zero=null;held=null;records=[];history.textContent="";setModes();}if(!m||!panel.open||!canUse()){if(m)m.gauge=null;result=null;value.textContent="工作機械の前で操作してください";return;}
  const pitch=m.resolution,half=m.stockSize/2;$("[data-resolution]").textContent=`形状分解能 ${m.resolutionLabel}（測定器の表示桁とは別）`;if(currentRevision!==m.grid){currentRevision=m.grid;zero=null;records=[];history.textContent="";ref.value=String(half);ref.step=String(pitch);for(const {r} of fields){r.min=String(-half);r.max=String(half-pitch);r.step=String(pitch);r.value="0";}}const a=Number(axis.value),point=fields.map(({r,v})=>{v.textContent=Number(r.value).toFixed(3);return Number(r.value);});for(let i=0;i<3;i++)fields[i].r.disabled=i===a&&mode.value!=="inside";
  $("[data-ref]").hidden=mode.value!=="depth";$("[data-zero]").hidden=g.value!=="indicator";
  result=measureStock(m,{kind:g.value,mode:mode.value,axis:a,point,reference:Number(ref.value),zero});
  value.textContent=result.ok?result.value.toFixed(3)+" mm（測定線の格子 "+result.resolution+" mm）":result.message;
  $("[data-record]").disabled=!result.ok;$("[data-zero]").disabled=!result.ok;
  m.gauge=result.ok?{kind:g.value,axis:a,point,contacts:result.contacts,value:result.value}:null;
 }
 function close(){if(current)current.gauge=null;panel.open=false;held=null;}
 g.addEventListener("change",()=>{zero=null;setModes();refresh();});axis.addEventListener("change",()=>{zero=null;refresh();});mode.addEventListener("change",()=>{zero=null;refresh();});panel.addEventListener("input",refresh);panel.addEventListener("toggle",()=>{refresh();onChange?.();});
 $("[data-zero]").onclick=()=>{if(result?.ok&&canUse()&&!getMachine()?.running){zero=result.surface;refresh();}};
 $("[data-record]").onclick=()=>{if(!result?.ok||!canUse()||getMachine()?.running)return;records.unshift(labels[g.value]+" "+modes[mode.value]+" "+result.value.toFixed(3)+" mm @ "+fields.map(f=>f.r.value).join(", "));records=records.slice(0,8);history.textContent=records.join("\n");};
 function grab(hand,point,m,kind){if(m.running)return false;const station=MACHINES[kind];for(const k of GAUGES){const r=rackPoint(station,k);if(Math.hypot(point.x-r.x,point.y-r.y,point.z-r.z)<.12){panel.open=true;refresh();g.value=k;zero=null;setModes();held={hand,kind};refresh();return true;}}return false;}
 function move(hand,point,m){if(held?.hand!==hand||m.running)return false;const p=stockLocal(held.kind,machinePose(held.kind,MACHINES[held.kind],m.position,m.stockSize),point,m.visualStockPhase??0);for(let i=0;i<3;i++)fields[i].r.value=String(Math.max(-m.stockSize/2,Math.min(m.stockSize/2-m.resolution,Math.round(p[i]/m.resolution)*m.resolution)));refresh();return true;}
 function release(hand){if(held?.hand!==hand)return false;held=null;return true;}
 return {refresh,close,grab,move,release,get held(){return held;}};
}
