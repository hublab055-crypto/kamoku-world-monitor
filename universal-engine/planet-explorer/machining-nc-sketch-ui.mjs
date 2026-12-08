// G54 sketch pad: numeric geometry and touch strokes use the same mm coordinates.
export function installNCSketch(root,{canEdit,onChange}){
 root.innerHTML='<p><label>作図 <select data-mode><option value="free">手描き</option><option value="line">線分</option><option value="rect">矩形</option><option value="circle">円</option></select></label> <label>表示幅 mm <input data-span type="number" min="2" max="600" value="40" style="width:58px"></label> <label>スナップ <select data-snap><option value="0">自由</option><option value=".1">0.1</option><option value="1">1</option><option value="5">5</option></select></label></p><canvas data-draw width="320" height="240" style="width:100%;height:auto;touch-action:none;background:#0b1c28;border:1px solid #417584" aria-label="G54 XY作図"></canvas><output data-pos></output><p><label>X1 <input data-x1 type="number" value="0" step=".01" style="width:52px"></label> <label>Y1 <input data-y1 type="number" value="0" step=".01" style="width:52px"></label> <label>X2 <input data-x2 type="number" value="10" step=".01" style="width:52px"></label> <label>Y2 <input data-y2 type="number" value="10" step=".01" style="width:52px"></label></p><p><button type="button" data-add>座標で追加</button> <button type="button" data-undo>↶ 戻す</button> <button type="button" data-clear>全消去</button></p><small>円：X1/Y1が中心、X2/Y2が円周上の点。矩形：対角2点。手描きは指を離すごとに別の線として記録。</small>';
 const q=k=>root.querySelector("[data-"+k+"]"),canvas=q("draw"),ctx=canvas.getContext("2d");
 let strokes=[],draft=null,pointer=null,anchor=null;
 const span=()=>Math.max(2,Math.min(600,Number(q("span").value)||40)),scale=()=>320/span(),snap=v=>{const g=Number(q("snap").value);return Math.round((g?Math.round(v/g)*g:v)*1000)/1000;};
 const pos=e=>{const r=canvas.getBoundingClientRect();return [snap(((e.clientX-r.left)/r.width-.5)*span()),snap((.5-(e.clientY-r.top)/r.height)*span()*240/320)];};
 const geo=(mode,a,b)=>{
  if(mode==="rect")return [a,[b[0],a[1]],b,[a[0],b[1]],a].map(p=>[...p]);
  if(mode==="circle"){const r=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.min(720,Math.max(24,Math.ceil(2*Math.PI*r/.25)));return Array.from({length:n+1},(_,i)=>[a[0]+r*Math.cos(i*2*Math.PI/n),a[1]+r*Math.sin(i*2*Math.PI/n)]);}
  return [a,b];
 };
 function paint(){if(!ctx)return;ctx.clearRect(0,0,320,240);const s=scale(),g=10**Math.floor(Math.log10(span()/8)),step=Math.max(g,.1)*s;ctx.strokeStyle="#264653";ctx.lineWidth=.5;ctx.beginPath();for(let x=160%step;x<320;x+=step){ctx.moveTo(x,0);ctx.lineTo(x,240);}for(let y=120%step;y<240;y+=step){ctx.moveTo(0,y);ctx.lineTo(320,y);}ctx.stroke();ctx.strokeStyle="#699aa9";ctx.beginPath();ctx.moveTo(160,0);ctx.lineTo(160,240);ctx.moveTo(0,120);ctx.lineTo(320,120);ctx.stroke();ctx.fillStyle="#acd6df";ctx.font="11px sans-serif";ctx.fillText("G54 0,0",164,133);ctx.fillText("+X",300,115);ctx.fillText("+Y",164,12);
  for(const [lines,color] of [[strokes,"#72dce7"],[draft?[draft]:[],"#ffba63"]]){ctx.strokeStyle=color;ctx.lineWidth=1.5;for(const line of lines){ctx.beginPath();line.forEach(([x,y],i)=>i?ctx.lineTo(160+x*s,120-y*s):ctx.moveTo(160+x*s,120-y*s));ctx.stroke();}}
  q("pos").textContent=strokes.length+" 本 / "+strokes.reduce((s,p)=>s+p.length,0)+" 点";
 }
 function add(line){if(line.length<2||!line.every(p=>p.every(v=>Number.isFinite(v)&&Math.abs(v)<=300))||!line.some(p=>Math.hypot(p[0]-line[0][0],p[1]-line[0][1])>1e-6))return false;if(strokes.length>=128||strokes.reduce((s,p)=>s+p.length,0)+line.length>4000){q("pos").textContent="点数上限";return false;}strokes.push(line.map(p=>[...p]));paint();onChange();return true;}
 canvas.addEventListener("pointerdown",e=>{if(!canEdit()||pointer!==null||e.button!==0)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;canvas.setPointerCapture(pointer);anchor=pos(e);draft=[anchor];});
 canvas.addEventListener("pointermove",e=>{if(pointer!==e.pointerId||!draft)return;e.preventDefault();e.stopPropagation();if(!canEdit()){pointer=null;draft=null;paint();return;}const p=pos(e),mode=q("mode").value;if(mode==="free"){const last=draft.at(-1);if(draft.length<2000&&Math.hypot(p[0]-last[0],p[1]-last[1])>=Math.max(.02,span()/320))draft.push(p);}else draft=geo(mode,anchor,p);paint();});
 canvas.addEventListener("pointerup",e=>{if(pointer!==e.pointerId)return;e.preventDefault();e.stopPropagation();const p=pos(e),mode=q("mode").value,line=draft;if(mode==="free"&&line.length<2000)line.push(p);pointer=null;draft=null;if(canEdit())add(mode==="free"?line:geo(mode,anchor,p));paint();});
 for(const ev of ["pointercancel","lostpointercapture"])canvas.addEventListener(ev,()=>{pointer=null;draft=null;paint();});
 root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();if(!canEdit())return;if(b===q("undo")){strokes.pop();paint();onChange();}else if(b===q("clear")){strokes=[];paint();onChange();}else if(b===q("add")){const nums=["x1","y1","x2","y2"].map(k=>q(k).value.trim()===""?NaN:Number(q(k).value));add(geo(q("mode").value,nums.slice(0,2),nums.slice(2)));}});
 root.addEventListener("input",e=>{e.stopPropagation();if(e.target===q("span"))paint();});
 root.addEventListener("change",e=>e.stopPropagation());
 for(const ev of ["pointerdown","pointermove","pointerup","touchstart","touchmove","touchend","wheel"])root.addEventListener(ev,e=>e.stopPropagation());
 paint();return {getStrokes:()=>strokes.map(line=>line.map(p=>[...p])),paint};
}
