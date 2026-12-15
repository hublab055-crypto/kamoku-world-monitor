import {worldPartPoint} from "./assembly-pose.mjs";
import {assemblyFaceFacets,oppositeAssemblyAxis,pickAssemblyFeature} from "./assembly-spatial-ui.mjs?v=20261215-machined-pivots";
// In-place assembly editor. All edits go through the existing bench model;
// camera transforms never change physical part poses. Coordinates are metres.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const boxFaces=()=>{const v=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.5,1,-.5],[.5,1,-.5],[.5,1,.5],[-.5,1,.5]];return [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]].map(f=>f.map(i=>v[i]));};
function primitive(p){
 if(p.shape==="cube")return boxFaces();
 const n=24,levels=p.shape==="sphere"?Array.from({length:9},(_,i)=>[i/8,.5*Math.sin(Math.PI*i/8)]):p.shape==="cone"?[[0,.5],[1,0]]:[[0,.5],[1,.5]],ring=([y,r])=>Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),y,r*Math.sin(i*2*Math.PI/n)]),rings=levels.map(ring),faces=[rings[0],rings.at(-1)];
 for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){const k=(i+1)%n;faces.push([rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]]);}return faces;
}
export function assemblyProjection(width,height,station,{view="top",zoom=1,yaw=35,pitch=50,panX=0,panY=0}={}){
 const a=view==="top"?0:yaw*Math.PI/180,b=view==="top"?0:pitch*Math.PI/180,c=Math.cos(a),s=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),scale=Math.min(width/station.width,height/station.depth)*zoom;
 return {scale,project(x,y,z){const u=c*x-s*z,v=s*x+c*z;return [width/2+panX+u*scale,height/2+panY+(v*cb-y*sb)*scale,v*sb+y*cb];},groundDelta(dx,dy){const u=dx/scale,v=dy/(scale*cb);return {x:c*u+s*v,z:-s*u+c*v};}};
}
export function installAssemblyDrag(container,{getModel,enabled,save,refresh,report}){
 const section=document.createElement("details");section.open=true;
 section.innerHTML='<summary>組立作業盤・一致（平面／3D）</summary><div style="display:flex;flex-wrap:wrap;gap:3px"><button type="button" data-view="top">平面</button><button type="button" data-view="3d">3D</button><button type="button" data-pan>パン OFF</button><button type="button" data-turn>立体回転 OFF</button><button type="button" data-pick>1面目指示</button><button type="button" data-focus>選択へ拡大</button><button type="button" data-home>全体</button></div><label>ズーム <input data-zoom type="range" min="1" max="35" step=".2" value="1"></label><label>視点回転 <input data-yaw type="range" min="-180" max="180" value="35"></label><label>俯角 <input data-pitch type="range" min="15" max="75" value="50"></label><canvas aria-label="組立作業盤、部品ドラッグとカメラパン" width="420" height="360" style="width:100%;max-width:420px;touch-action:none;background:#102b39;border-radius:6px"></canvas><output data-board-info style="display:block"></output><label>浮上高さ mm <input data-height type="number" min="0" max="1400" step=".001" value="200"></label><label>部品回転 ° <input data-rotation type="number" step=".1" value="0"></label><button type="button" data-transform>高さ・回転反映</button><hr><label>基準部品<select data-base></select></label><button type="button" data-use-base>選択品を基準に</button><label>移動部品<select data-moving></select></label><label>一致方式<select data-match><option value="face">面と面（固定）</option><option value="bore">穴と穴（同軸固定）</option><option value="shaft">穴と軸（固定）</option><option value="revolute">回転拘束</option><option value="cylindrical">軸拘束（回転＋直動）</option><option value="slider">穴と軸（直動拘束）</option></select></label><label>基準面<select data-face><option value="y">上面 Y+</option><option value="-y">下面 Y−</option><option value="x">X+</option><option value="-x">X−</option><option value="z">Z+</option><option value="-z">Z−</option></select></label><label data-moving-face-label>移動面<select data-moving-face><option value="-y">下面 Y−</option><option value="y">上面 Y+</option><option value="x">X+</option><option value="-x">X−</option><option value="z">Z+</option><option value="-z">Z−</option></select></label><label>隙間／挿入深さ mm<input data-depth type="number" min="0" step=".001" value="0"></label><button type="button" data-mate>一致</button><button type="button" data-release>拘束解除</button><small>部品をタップしてスワイプ、空白ドラッグでパン。黄色＝基準面、水色＝移動面。外形端の実平面、立体回転、中心貫通穴に対応。偏心穴と任意のB-rep面は未対応。</small>';
 container.append(section);const $=q=>section.querySelector(q),canvas=$("canvas"),ctx=canvas.getContext("2d"),height=$("[data-height]"),rotation=$("[data-rotation]"),base=$("[data-base]"),moving=$("[data-moving]");
 let drag=null,view="top",pan=false,turn=false,pickStep=0,zoom=1,yaw=35,pitch=50,panX=0,panY=0,projection=null,hits=[],cache=new Map();
 function meshFaces(p){
  if(!p.cadMesh)return primitive(p);
  if(p.cadMesh.length/32>1400)return null;
  if(cache.has(p.cadMesh))return cache.get(p.cadMesh);
  try{const bytes=Uint8Array.from(atob(p.cadMesh),c=>c.charCodeAt(0)),d=new DataView(bytes.buffer),faces=[];for(let k=0;k<bytes.length;k+=24){const f=[];for(let j=0;j<4;j++){const n=k+j*6;f.push([d.getUint16(n,true)/65535-.5,d.getUint16(n+2,true)/65535,d.getUint16(n+4,true)/65535-.5]);}faces.push(f);}if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(p.cadMesh,faces);return faces;}catch{return null;}
 }
 function fill(el,items,value){const key=items.map(p=>p.id).join(",");if(el.dataset.ids!==key){el.dataset.ids=key;el.replaceChildren(new Option("選択",""),...items.map(p=>new Option("#"+p.id+" "+(p.workpiece?"工作品":p.fastener?"ねじ":p.shape),String(p.id))));}el.value=value??"";}
 function draw(){
  const m=getModel();section.hidden=!enabled();if(section.hidden||!ctx)return;
  const w=canvas.width,h=canvas.height;projection=assemblyProjection(w,h,m.station,{view,zoom,yaw,pitch,panX,panY});const P=projection.project;
  ctx.clearRect(0,0,w,h);ctx.fillStyle="#102b39";ctx.fillRect(0,0,w,h);
  const line=(a,b,color)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
  const W=m.station.width/2,D=m.station.depth/2;
  for(let x=-W;x<=W+.0001;x+=.05)line(P(x,0,-D),P(x,0,D),"#325364");
  for(let z=-D;z<=D+.0001;z+=.05)line(P(-W,0,z),P(W,0,z),"#325364");
  line(P(-W,0,0),P(W,0,0),"#b36d6a");line(P(0,0,-D),P(0,0,D),"#6eaa99");
  let polys=[],simple=0,budget=6000;hits=[];
  for(const p of m.parts){
   const map=([x,y,z])=>P(...worldPartPoint(p,[x*p.width,(y-.5)*p.height,z*p.depth]));
   let faces=meshFaces(p);if(!faces||faces.length>budget){faces=boxFaces();simple++;}budget-=Math.min(budget,faces.length);
   const all=boxFaces().flat().map(map),xs=all.map(v=>v[0]),ys=all.map(v=>v[1]),center=P(p.x,p.y+p.height/2,p.z);
   hits.push({p,center,lo:[Math.min(...xs)-5,Math.min(...ys)-5],hi:[Math.max(...xs)+5,Math.max(...ys)+5]});
   for(const f of faces){const points=f.map(map),depth=points.reduce((n,v)=>n+v[2],0)/points.length;polys.push({points,depth,p});}
  }
  const faceMode=$("[data-match]").value==="face";
  if(faceMode){
   for(const [part,axis,color] of [[m.parts.find(p=>String(p.id)===base.value),$("[data-face]").value,"#ffd36c"],[m.parts.find(p=>p.id===m.selected&&String(p.id)!==base.value),$("[data-moving-face]").value,"#65efff"]]){
    if(!part)continue;const c=Math.cos(part.rotation),s=Math.sin(part.rotation);
    for(const f of assemblyFaceFacets(part,axis)){
     const points=f.map(([u,v,w])=>P(...worldPartPoint(part,[(u-.5)*part.width,(v-.5)*part.height,(w-.5)*part.depth])));
     polys.push({points,depth:points.reduce((n,v)=>n+v[2],0)/points.length+1e-8,p:part,color});
    }
   }
  }
  polys.sort((a,b)=>a.depth-b.depth);
  for(const {points,p,color} of polys){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const v of points.slice(1))ctx.lineTo(v[0],v[1]);ctx.closePath();ctx.fillStyle=color??(faceMode?"#718899":p.id===m.selected?"#59b5d5":String(p.id)===base.value?"#c5a365":"#718899");ctx.fill();ctx.strokeStyle=color??"#415766";ctx.lineWidth=.6;ctx.stroke();}
  for(const {p,center} of hits){ctx.fillStyle="#fff";ctx.font="12px sans-serif";ctx.fillText("#"+p.id,center[0]+3,center[1]-3);}
  const p=m.parts.find(p=>p.id===m.selected);fill(base,m.parts,base.value);fill(moving,m.parts,p?String(p.id):"");
  if(document.activeElement!==height&&!drag&&p)height.value=String(Math.round(p.y*1e6)/1000);
  if(document.activeElement!==rotation&&!drag&&p)rotation.value=String(Math.round(p.rotation*180000/Math.PI)/1000);
  $("[data-board-info]").textContent=(p?"#"+p.id+" / "+(p.width*1000).toFixed(3)+" × "+(p.depth*1000).toFixed(3)+" × "+(p.height*1000).toFixed(3)+" mm"+(m.jointFor(p.id)?" / 拘束済":""):"部品を選択")+(simple?" / "+simple+"個は外形簡略表示":"")+" / グリッド50mm";
 }
 function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];}
 canvas.addEventListener("pointerdown",e=>{if(!enabled()||drag||e.button!==0)return;const m=getModel(),q=point(e);if(pickStep){const kind=$("[data-match]").value==="shaft"?"revolute":$("[data-match]").value,hit=pickAssemblyFeature({x:0,z:0,top:-.005},m.parts,v=>{const a=projection.project(...v);return {u:a[0]/canvas.width,v:a[1]/canvas.height,depth:10-a[2]/projection.scale,onScreen:true};},q[0]/canvas.width,q[1]/canvas.height,kind,pickStep===1?"base":"moving",pickStep===2?Number(base.value):null,[canvas.width,canvas.height]);if(!hit){report("面または中心を指示してください");return;}m.select(hit.id);if(pickStep===1){base.value=String(hit.id);$("[data-face]").value=hit.axis;pickStep=2;}else{$("[data-moving-face]").value=hit.axis;pickStep=0;}$("[data-pick]").textContent=pickStep===2?"2面目指示中":"1面目指示";refresh();e.preventDefault();return;}const hit=pan?null:hits.filter(h=>q.every((v,i)=>v>=h.lo[i]&&v<=h.hi[i])).sort((a,b)=>Math.hypot(q[0]-a.center[0],q[1]-a.center[1])-Math.hypot(q[0]-b.center[0],q[1]-b.center[1])||b.center[2]-a.center[2])[0],p=hit?.p;
  if(p){m.select(p.id);refresh();if(m.grip||m.jointFor(p.id)){report("拘束またはグリップを解除してください");return;}}
  drag={pointer:e.pointerId,m,id:p?.id??null,start:q,last:q,x:p?.x,z:p?.z,panX,panY,projection,before:m.snapshot(),next:m.next};canvas.setPointerCapture(e.pointerId);e.preventDefault();
 });
 canvas.addEventListener("pointermove",e=>{if(!drag||drag.pointer!==e.pointerId||!enabled()||getModel()!==drag.m)return;const d=drag,q=point(e),dx=q[0]-d.start[0],dy=q[1]-d.start[1];if(d.id===null){panX=d.panX+dx;panY=d.panY+dy;}else if(turn&&d.m.jointFor(d.id)&&!d.m.jointFor(d.id).fastenerId){const j=d.m.jointFor(d.id);if(j.b===d.id&&["revolute","cylindrical"].includes(j.type)){const result=d.m.driveJoint(d.id,j.value+(q[0]-d.last[0])*Math.PI/180);if(!result.ok)report(result.message);}else report("拘束方向の操作を選択");d.last=q;}else if(turn){const a=(view==="top"?0:yaw)*Math.PI/180,b=(view==="top"?0:pitch)*Math.PI/180;const r=d.m.rotateSpatial(d.id,q[0]-d.last[0],q[1]-d.last[1],[Math.cos(a),0,-Math.sin(a)],[-Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b)]);if(!r.ok)report(r.message);d.last=q;}else{const v=d.projection.groundDelta(dx,dy);d.m.select(d.id);d.m.update({x:d.x+v.x,z:d.z+v.z});}draw();});
 function end(e,cancel){if(!drag||drag.pointer!==e.pointerId)return;const d=drag;drag=null;if(d.id!==null&&(cancel||!save())){d.m.parts=d.before.parts;d.m.joints=d.before.joints;d.m.next=d.next;d.m.select(d.id);if(!cancel)report("保存失敗：位置を戻しました");}if(cancel&&d.id===null){panX=d.panX;panY=d.panY;}refresh();}
 canvas.addEventListener("pointerup",e=>end(e,false));canvas.addEventListener("pointercancel",e=>end(e,true));canvas.addEventListener("lostpointercapture",e=>end(e,true));
 function setZoom(n){zoom=clamp(n,1,35);$("[data-zoom]").value=String(zoom);draw();}
 canvas.addEventListener("wheel",e=>{if(!enabled()||drag)return;e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0015));},{passive:false});
 for(const [q,set] of [["[data-zoom]",v=>setZoom(v)],["[data-yaw]",v=>{yaw=v;view="3d";draw();}],["[data-pitch]",v=>{pitch=v;view="3d";draw();}]])$(q).addEventListener("input",e=>{if(!drag)set(Number(e.target.value));});
 moving.addEventListener("change",()=>{if(!enabled()||drag)return;getModel().select(Number(moving.value));refresh();});base.addEventListener("change",draw);$("[data-face]").addEventListener("change",()=>{$("[data-moving-face]").value=oppositeAssemblyAxis($("[data-face]").value);draw();});$("[data-moving-face]").addEventListener("change",draw);$("[data-match]").addEventListener("change",()=>{$("[data-moving-face-label]").hidden=$("[data-match]").value!=="face";pickStep=0;$("[data-pick]").textContent="1面目指示";draw();});
 section.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!enabled()||drag)return;const m=getModel(),p=m.parts.find(p=>p.id===m.selected);if(b.dataset.view){view=b.dataset.view;draw();return;}if(b.hasAttribute("data-pick")){pickStep=pickStep?0:1;b.textContent=pickStep?"1面目指示中":"1面目指示";return;}if(b.hasAttribute("data-turn")){turn=!turn;pan=false;b.textContent="立体回転 "+(turn?"ON":"OFF");$("[data-pan]").textContent="パン OFF";return;}if(b.hasAttribute("data-pan")){pan=!pan;b.textContent="パン "+(pan?"ON":"OFF");return;}if(b.hasAttribute("data-home")){panX=panY=0;setZoom(1);return;}if(b.hasAttribute("data-focus")){if(!p)return;panX=panY=0;setZoom(Math.min(35,.34/Math.max(p.width,p.depth,p.height)));const q=projection.project(p.x,p.y+p.height/2,p.z);panX=canvas.width/2-q[0];panY=canvas.height/2-q[1];draw();return;}if(b.hasAttribute("data-use-base")){if(p){base.value=String(p.id);draw();}return;}if(!p)return;
  const before=m.snapshot(),sel=m.selected,next=m.next;let r;
  try{if(b.hasAttribute("data-transform")){const y=Number(height.value)/1000,a=Number(rotation.value)*Math.PI/180;if(!height.value.trim()||!rotation.value.trim()||!Number.isFinite(y)||!Number.isFinite(a))throw Error("高さ・角度を指定");r=m.update({y,rotation:a});}
   else if(b.hasAttribute("data-release"))r=m.releaseJoint();
   else if(b.hasAttribute("data-mate")){const a=Number(base.value),kind=$("[data-match]").value,axis=$("[data-face]").value,depth=Number($("[data-depth]").value);if(!a||a===p.id||!$("[data-depth]").value.trim()||!Number.isFinite(depth)||depth<0)throw Error("別の基準部品・隙間または深さを指定");const other=$("[data-moving-face]").value;if(kind==="face"&&(!assemblyFaceFacets(m.parts.find(q=>q.id===a),axis).length||!assemblyFaceFacets(p,other).length))throw Error("指定方向に平面がありません");r=kind==="face"?m.fixFaces(a,p.id,axis,depth,other,true,true):kind==="bore"?m.alignHoles(a,p.id,axis,depth,true,other,true):m.createJoint(a,p.id,kind==="shaft"?"bolt":kind,{depth,alignRotation:true,pose3d:true,chain:true});}
   else return;
   if(!r.ok)throw Error(r.message);if(!save())throw Error("保存失敗：操作を取り消しました");report("組立作業盤に反映しました");
  }catch(err){m.parts=before.parts;m.joints=before.joints;m.selected=sel;m.next=next;report(err.message);}refresh();
 });
 for(const ev of ["pointerdown","pointermove","pointerup","touchstart","touchmove","touchend","wheel"])section.addEventListener(ev,e=>e.stopPropagation());
 return {draw,section};
}
