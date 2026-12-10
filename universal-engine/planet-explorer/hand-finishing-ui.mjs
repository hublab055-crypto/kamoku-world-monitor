import {HAND_TOOLS,canHandFinish,handStroke} from "./hand-finishing.mjs";
export function installHandFinishing({panel,getMachine,canUse,onCut,say}){
 const section=document.createElement("details");
 section.hidden=true;
 section.innerHTML='<summary>手工具加工（固定台）</summary><small>フライス主軸停止・固定済みのワーク。上面からドラッグして1ストローク加工。格子未満の送りは切削されません。</small><p><label>工具 <select data-hand-tool></select></label></p><label>幅 <input data-hand-width type="number" min=".025" max="40" step=".025" value="1" style="width:55px"> mm</label> <label>深さ/回 <input data-hand-depth type="number" min=".025" max="25" step=".025" value="5" style="width:55px"> mm</label><p><label>押込み係数 <input data-hand-pressure type="range" min=".1" max="1" step=".1" value="1"></label> <output data-hand-pct>100%</output></p><canvas data-hand-canvas width="240" height="240" aria-label="ワーク上面・加工ドラッグ領域" style="width:100%;max-width:240px;display:block;touch-action:none;background:#18252d;border:1px solid #79d6e5"></canvas><small>上面XY（上＝+Y）。明るいほど上面が高い。金ノコは同じ線を繰り返し、貫通後に固定解除→多数個取り。</small><p><output data-hand-status role="status"></output></p>';
 panel.append(section);
 const q=k=>section.querySelector("[data-hand-"+k+"]"),canvas=q("canvas"),ctx=canvas.getContext("2d"),sample=document.createElement("canvas");sample.width=sample.height=96;const sc=sample.getContext("2d");
 let drag=null,lastMachine=null,lastId=null,lastRevision=-1;
 q("tool").replaceChildren(...Object.entries(HAND_TOOLS).map(([k,v])=>new Option(v.name,k)));
 q("tool").addEventListener("change",()=>{const v=HAND_TOOLS[q("tool").value];q("width").value=v.width;q("depth").value=v.depth;});
 q("pressure").addEventListener("input",()=>q("pct").textContent=Math.round(Number(q("pressure").value)*100)+"%");
 function paint(m){
  if(!ctx||!sc)return;const w=canvas.width,h=canvas.height;ctx.fillStyle="#18252d";ctx.fillRect(0,0,w,h);
  if(!m||m.empty||m.precision)return;
  if(lastMachine!==m||lastId!==m.individualId||lastRevision!==m.revision){
   const g=m.grid,n=sample.width,img=sc.createImageData(n,n);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const ix=g.cell(((x+.5)/n-.5)*g.size),iy=g.cell((.5-(y+.5)/n)*g.size),row=m.columns[g.idx(ix,iy)]??[],i=4*(x+n*y),v=row.length?Math.round(65+155*(g.edge(row.at(-1))/g.size+.5)):0;img.data[i]=v||24;img.data[i+1]=v||37;img.data[i+2]=v?Math.min(255,v+12):45;img.data[i+3]=255;}
   sc.putImageData(img,0,0);lastMachine=m;lastId=m.individualId;lastRevision=m.revision;
  }
  ctx.imageSmoothingEnabled=false;ctx.drawImage(sample,0,0,w,h);
  if(drag){ctx.strokeStyle="#ffc96a";ctx.lineWidth=Math.max(1,Number(q("width").value)*w/m.grid.size);ctx.lineCap="round";ctx.beginPath();ctx.moveTo(drag.a[0],drag.a[1]);ctx.lineTo(drag.b[0],drag.b[1]);ctx.stroke();}
 }
 function refresh(){const m=getMachine();section.hidden=m?.kind!=="mill";if(section.hidden||!section.open){drag=null;return;}const ok=canUse()&&canHandFinish(m);canvas.style.opacity=ok?"1":".55";if(!ok){drag=null;q("status").textContent="停止・固定・格子素材を確認してください";}else if(q("status").textContent==="停止・固定・格子素材を確認してください")q("status").textContent="加工できます";paint(m);}
 const pos=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))];};
 canvas.addEventListener("pointerdown",e=>{const m=getMachine();if(e.button!==0||drag||!canUse()||!canHandFinish(m))return;e.preventDefault();e.stopPropagation();const a=pos(e);drag={id:e.pointerId,a,b:a,m,individual:m.individualId,revision:m.revision};canvas.setPointerCapture(e.pointerId);paint(m);});
 canvas.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();drag.b=pos(e);paint(drag.m);});
 canvas.addEventListener("pointerup",e=>{if(drag?.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const d=drag,m=getMachine();drag=null;try{if(!canUse()||m!==d.m||m.individualId!==d.individual||m.revision!==d.revision||!canHandFinish(m))throw Error("ワーク状態が変化しました。再操作してください");const mm=([x,y])=>[(x/canvas.width-.5)*m.grid.size,(.5-y/canvas.height)*m.grid.size];const r=handStroke(m,{tool:q("tool").value,start:mm(d.a),end:mm(pos(e)),width:Number(q("width").value),depth:Number(q("depth").value),pressure:Number(q("pressure").value)});q("status").textContent=r.cells?"除去 "+r.volume.toFixed(4)+" mm³":"除去なし：接触位置・格子ピッチを確認";onCut();}catch(err){q("status").textContent=err.message;say(err.message);}paint(m);});
 for(const ev of ["pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>{if(drag?.id===e.pointerId){drag=null;paint(getMachine());}});
 for(const ev of ["pointerdown","pointermove","pointerup","pointercancel","touchstart","touchmove","touchend","wheel"])section.addEventListener(ev,e=>e.stopPropagation());
 section.addEventListener("toggle",refresh);
 return {refresh};
}
