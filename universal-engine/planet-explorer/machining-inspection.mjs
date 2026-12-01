import {cadMeshGeometry} from "./cad-mesh-geometry.mjs";
export function canInspect(m){return !!m&&!m.running&&!m.clamped&&m.count()>0;}
export function inspectionDimensions(m,q=m.preview){
 if(!q)return null;
 const round=v=>Math.round(v*1000)/1000;
 const x=round(q.width*1000),y=round(q.depth*1000),z=round(q.height*1000);
 return {x,y,z,volume:round(m.volume()),removed:round(100*(1-m.volume()/m.initialVolume)),resolution:m.resolution, resolutionLabel:m.resolutionLabel};
}
export function inspectionGrip(m,hand,point){if(!canInspect(m)||!m.preview||m.inspectionGrip||!point)return false;m.inspectionGrip={hand,point};return true;}
export function moveInspectionGrip(m,hand,point){if(m.inspectionGrip?.hand!==hand||!point)return false;m.inspectionGrip.point=point;return true;}
export function releaseInspectionGrip(m,hand){if(m.inspectionGrip?.hand!==hand)return false;m.inspectionGrip=null;return true;}
export function installInspection(container){
 const panel=document.createElement("section");panel.hidden=true;panel.style.cssText="position:absolute;inset:8px;z-index:35;background:#10232f;color:#eefaff;border:1px solid #6596aa;border-radius:10px;padding:8px;overflow:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:6px";panel.style.display="none";
 panel.innerHTML='<header style="display:flex;justify-content:space-between;align-items:center"><strong>加工品 3Dプレビュー</strong><button data-close>閉じる</button></header><canvas aria-label="加工品3D回転プレビュー" style="width:100%;flex:1;min-height:120px;max-height:50vh;touch-action:none;background:#172e3b;border-radius:6px"></canvas><div style="display:flex;gap:6px;flex-wrap:wrap"><button data-turn>回転</button><button data-plus>拡大</button><button data-minus>縮小</button><button data-reset>正面に戻す</button><button data-dims>寸法 ON/OFF</button></div><output data-info style="white-space:pre-line;font:13px monospace"></output><small>ドラッグで3D回転、ホイールまたは拡大／縮小。VRは解除済みの加工品を直接グリップ。</small>';
 container.append(panel);const $=s=>panel.querySelector(s),canvas=$("canvas"),ctx=canvas.getContext("2d"),pointers=new Map();let geometry=null,part=null,info=null,yaw=.6,pitch=-.45,zoom=1,show=true,frame=0,pinch=0;
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
 function draw(){if(panel.hidden||!geometry||!ctx)return;const r=canvas.getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.fillStyle="#172e3b";ctx.fillRect(0,0,w,h);const sizes=[part.width,part.height,part.depth],max=Math.max(...sizes),scale=Math.min(w,h)*.55*zoom/max,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);const transform=(a,b,c)=>{const x=a*cy+c*sy,z=-a*sy+c*cy;return [x,b*cp-z*sp,b*sp+z*cp];};const project=p=>[w/2+p[0]*scale,h/2-p[1]*scale,p[2]];
 const vs=geometry.positions,ns=geometry.normals,tri=[];for(let i=0;i<vs.length;i+=9){const pts=[];for(let j=0;j<9;j+=3)pts.push(project(transform(vs[i+j]*sizes[0],(vs[i+j+1]-.5)*sizes[1],vs[i+j+2]*sizes[2])));const n=transform(ns[i]/sizes[0],ns[i+1]/sizes[1],ns[i+2]/sizes[2]),l=Math.hypot(...n)||1,shade=.42+.46*Math.max(0,(n[0]*-.25+n[1]*.5+n[2]*.8)/l);tri.push({pts,z:pts.reduce((s,p)=>s+p[2],0),shade});}tri.sort((a,b)=>a.z-b.z);for(const t of tri){ctx.fillStyle="rgb("+[174,196,214].map(v=>Math.round(v*t.shade)).join(",")+")";ctx.beginPath();t.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.6;ctx.stroke();}
 if(show){ctx.fillStyle="#a9f3ff";ctx.font="12px monospace";ctx.fillText("X "+info.x.toFixed(2)+" / Y "+info.y.toFixed(2)+" / Z "+info.z.toFixed(2)+" mm",8,18);const axes=[[1,0,0],[0,0,-1],[0,1,0]];for(let i=0;i<3;i++){const v=transform(...axes[i]),x=25+v[0]*18,y=h-25-v[1]*18;ctx.strokeStyle=["#ff8580","#8aff95","#8bbaff"][i];ctx.beginPath();ctx.moveTo(25,h-25);ctx.lineTo(x,y);ctx.stroke();ctx.fillText("XYZ"[i],x,y);}}
 }
 function close(){panel.hidden=true;panel.style.display="none";geometry=part=info=null;pointers.clear();pinch=0;}
 function open(m){if(!canInspect(m))return false;try{part=m.previewPart();geometry=cadMeshGeometry(part.cadMesh);info=inspectionDimensions(m,part);}catch(e){return false;}yaw=.6;pitch=-.45;zoom=1;show=true;$("output").hidden=false;$("output").textContent="外形 X "+info.x.toFixed(2)+" × Y "+info.y.toFixed(2)+" × Z "+info.z.toFixed(2)+" mm\n残材 "+info.volume.toFixed(1)+" mm³ / 除去 "+info.removed.toFixed(1)+"% / 格子 "+info.resolutionLabel;panel.hidden=false;panel.style.display="flex";schedule();return true;}
 const distance=()=>{const [a,b]=pointers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=distance();};
 canvas.onpointermove=e=>{const p=pointers.get(e.pointerId);if(!p)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const d=distance();if(pinch>0&&d>0)zoom=Math.max(.3,Math.min(8,zoom*d/pinch));pinch=d;}else{yaw+=(e.clientX-p.x)*.012;pitch+=(e.clientY-p.y)*.012;}schedule();};
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>{pointers.delete(e.pointerId);pinch=distance();});
 canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(.3,Math.min(8,zoom*Math.exp(-e.deltaY*.001)));schedule();},{passive:false});
 panel.addEventListener("click",e=>{if(e.target.matches("[data-close]"))close();if(e.target.matches("[data-turn]"))yaw+=Math.PI/4;if(e.target.matches("[data-plus]"))zoom=Math.min(8,zoom*1.2);if(e.target.matches("[data-minus]"))zoom=Math.max(.3,zoom/1.2);if(e.target.matches("[data-reset]")){yaw=0;pitch=0;zoom=1;}if(e.target.matches("[data-dims]")){show=!show;$("output").hidden=!show;}schedule();});
 for(const ev of ["pointerdown","pointermove","pointerup","click","touchstart","touchmove","touchend","wheel","keydown"])panel.addEventListener(ev,e=>{e.stopPropagation();if(ev==="keydown"&&e.key==="Escape")close();});
 if(typeof ResizeObserver!=="undefined")new ResizeObserver(schedule).observe(canvas);
 return {open,close,get visible(){return !panel.hidden;}};
}
