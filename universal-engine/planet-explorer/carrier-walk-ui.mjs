import {DECK_METRES} from "./carrier-city.mjs";
import {EYE_HEIGHT,roomAt,roomGeometry,visibleRooms,walkMap,spawnWalk,walkStep,liftStep} from "./carrier-walk.mjs";
import {ROOM_NAMES} from "./carrier-yard.mjs";
function makeRenderer(canvas){
 const gl=canvas.getContext("webgl",{alpha:false,antialias:true});if(!gl)throw Error("WebGLを利用できません");
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg);}return s;};
 const vs=shader(gl.VERTEX_SHADER,`attribute vec3 position;attribute vec3 color;uniform vec3 eye;uniform vec2 angle;uniform float aspect;varying vec3 shade;
 void main(){vec3 p=position-eye;float s=sin(angle.x),c=cos(angle.x);float x=p.x*c+p.z*s;float z=p.x*s-p.z*c;float cp=cos(angle.y),sp=sin(angle.y);float y=p.y*cp-z*sp;z=p.y*sp+z*cp;gl_Position=vec4(x*1.45/aspect,y*1.45,z*1.001-0.1,z);shade=color*clamp(1.1-z/95.0,0.35,1.0);}`);
 const fs=shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.0);}`);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw Error("3D描画を初期化できません");}
 const buffer=gl.createBuffer(),position=gl.getAttribLocation(program,"position"),color=gl.getAttribLocation(program,"color"),eye=gl.getUniformLocation(program,"eye"),angle=gl.getUniformLocation(program,"angle"),aspect=gl.getUniformLocation(program,"aspect");let count=0,last="";
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.06,.10,.14,1);
 function draw(map,p){
  const room=roomAt(map,p),key=[room.x,room.z,p.deck].join(",");
  if(key!==last){
   const data=[];
   for(const c of visibleRooms(map,p))for(const b of roomGeometry(map,c)){
    const v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(a=>[b.x+a[0]*b.w/2,b.y+a[1]*b.h/2,b.z+a[2]*b.d/2]);
    for(const [face,k] of [[[0,1,2,3],.85],[[4,5,6,7],.92],[[0,4,7,3],.75],[[1,5,6,2],.95],[[0,1,5,4],.65],[[3,2,6,7],1]])for(const i of [0,1,2,0,2,3])data.push(...v[face[i]],...b.color.map(c=>c*k));
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);count=data.length/6;last=key;
  }
  const dpr=Math.min(1.5,window.devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);
  gl.uniform3f(eye,p.x,p.deck*DECK_METRES+EYE_HEIGHT,p.z);gl.uniform2f(angle,p.yaw,p.pitch);gl.uniform1f(aspect,w/h);gl.drawArrays(gl.TRIANGLES,0,count);
 }
 return {draw,dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension("WEBGL_lose_context")?.loseContext();}};
}
export function openCarrierWalk(city,preferred,parent){
 const map=walkMap(city);let pose=spawnWalk(map,preferred);if(!pose)throw Error("先に構造体と内装区画を建造してください");
 const dialog=document.createElement("dialog");dialog.setAttribute("aria-label","母艦内歩行試験");dialog.style.cssText="width:min(760px,96vw);max-height:94dvh;overflow:auto;background:#11232f;color:#e6f2f7;border:1px solid #8fa6b2;border-radius:10px;padding:10px";
 dialog.innerHTML=`<style>.cw-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:5px 0}.cw-row button{min-width:44px;min-height:36px;touch-action:none;color:#fff;background:#284453;border:1px solid #8fa6b2;border-radius:5px;padding:4px 8px}.cw-row button:focus-visible{outline:2px solid white}</style>
 <div class="cw-row"><strong>母艦内・原寸歩行試験</strong><button data-act="close">造船所へ戻る</button></div>
 <canvas tabindex="0" aria-label="艦内3D視点・ドラッグで見回す" style="display:block;width:100%;height:min(45dvh,360px);touch-action:none;background:#101b24"></canvas>
 <output data-info role="status"></output>
 <div class="cw-row"><button data-hold="KeyW">▲ 前進</button><button data-hold="KeyS">▼ 後退</button><button data-hold="KeyA">◀ 左移動</button><button data-hold="KeyD">▶ 右移動</button><button data-hold="ArrowLeft">↶ 左旋回</button><button data-hold="ArrowRight">↷ 右旋回</button></div>
 <div class="cw-row"><button data-act="up">昇降機 ↑</button><button data-act="down">昇降機 ↓</button></div>
 <small>画面ドラッグで見回す。PCはWASD・左右矢印。昇降機の中央で上下移動。独立試験空間であり、実際の宇宙船・NPC・VRとは未接続です。</small>`;
 const canvas=dialog.querySelector("canvas"),info=dialog.querySelector("[data-info]"),held=new Map(),keys=new Set();let renderer,frame=0,last=0,drag=null,closed=false,message="";
 (parent||document.body).append(dialog);
 function cleanup(){if(closed)return;closed=true;cancelAnimationFrame(frame);window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",clear);renderer?.dispose();dialog.remove();}
 function clear(){held.clear();keys.clear();drag=null;last=0;}
 try{renderer=makeRenderer(canvas);dialog.showModal();canvas.focus();}catch(e){cleanup();throw e;}
 dialog.addEventListener("close",cleanup,{once:true});window.addEventListener("blur",clear);document.addEventListener("visibilitychange",clear);
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();cancelAnimationFrame(frame);clear();info.textContent="3D描画が停止しました。閉じて再度開いてください";});
 dialog.addEventListener("keydown",e=>{if(["KeyW","KeyA","KeyS","KeyD","ArrowLeft","ArrowRight"].includes(e.code)){e.preventDefault();e.stopPropagation();keys.add(e.code);}});
 dialog.addEventListener("keyup",e=>{if(keys.delete(e.code))e.stopPropagation();});
 dialog.addEventListener("focusout",e=>{if(!dialog.contains(e.relatedTarget))clear();});
 for(const b of dialog.querySelectorAll("[data-hold]")){
  b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.hold);});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>held.delete(e.pointerId));
 }
 canvas.addEventListener("pointerdown",e=>{if(drag)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
 canvas.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId)return;pose.yaw+=(e.clientX-drag.x)*.005;pose.pitch=Math.max(-1.15,Math.min(1.15,pose.pitch-(e.clientY-drag.y)*.005));drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
 dialog.addEventListener("click",e=>{const action=e.target.closest("[data-act]")?.dataset.act;if(action==="close"){dialog.close();return;}if(action==="up"||action==="down"){const next=liftStep(map,pose,action==="up"?1:-1);message=next===pose?"昇降機中央と接続先を確認":"甲板移動完了";pose=next;}});
 const active=k=>keys.has(k)||[...held.values()].includes(k);
 function tick(t){
  if(closed)return;
  const dt=last?Math.min(.05,(t-last)/1000):0;last=t;
  pose.yaw+=((active("ArrowRight")?1:0)-(active("ArrowLeft")?1:0))*1.7*dt;
  pose=walkStep(map,pose,Number(active("KeyW"))-Number(active("KeyS")),Number(active("KeyD"))-Number(active("KeyA")),dt);
  renderer.draw(map,pose);
  const c=roomAt(map,pose),line=(pose.deck+1)+"階 / "+ROOM_NAMES[c.room]+(c.tenant?" / "+c.tenant.id:"")+" / X "+pose.x.toFixed(1)+"m Z "+pose.z.toFixed(1)+"m"+(message?" / "+message:"");
  if(info.textContent!==line)info.textContent=line;
  frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
