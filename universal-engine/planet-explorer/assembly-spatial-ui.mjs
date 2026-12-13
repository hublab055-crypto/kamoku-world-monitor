import {localFaceFrame} from "./ship-modeling-bench.mjs?v=20261214-local-face-mate";
// Coplanar exterior mesh facets only; never fill a bore opening or a curved side.
const faceCache=new Map();
export function assemblyFaceFacets(p,axis){
 const k="xyz".indexOf(axis.at(-1)),side=axis.startsWith("-")?0:1;
 if(k<0)return [];
 const key=p.cadMesh&&p.cadMesh+":"+axis;
 if(key&&faceCache.has(key))return faceCache.get(key);
 let faces=[];
 if(p.cadMesh){
  try{const bytes=Uint8Array.from(atob(p.cadMesh),c=>c.charCodeAt(0)),d=new DataView(bytes.buffer);
   for(let i=0;i+24<=bytes.length;i+=24){const f=Array.from({length:4},(_,j)=>Array.from({length:3},(_,a)=>d.getUint16(i+j*6+a*2,true)/65535));if(f.every(v=>v[k]===side))faces.push(f);}
  }catch{return [];}
 }else if(p.shape==="cube"){
  const a=(k+1)%3,b=(k+2)%3;faces=[[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>{const q=[0,0,0];q[k]=side;q[a]=u;q[b]=v;return q;})];
 }else if(k===1&&(p.shape==="cylinder"||p.shape==="cone"&&side===0)){
  faces=[Array.from({length:32},(_,i)=>[.5+.5*Math.cos(i*Math.PI/16),side,.5+.5*Math.sin(i*Math.PI/16)])];
 }
 if(key){if(faceCache.size>=24)faceCache.delete(faceCache.keys().next().value);faceCache.set(key,faces);}
 return faces;
}
export function assemblyFacePolygons(station,p,axis){
 const c=Math.cos(p.rotation),s=Math.sin(p.rotation);
 return assemblyFaceFacets(p,axis).map(f=>f.map(([u,v,w])=>{const x=(u-.5)*p.width,z=(w-.5)*p.depth;return [station.x+p.x+c*x+s*z,station.top+.005+p.y+v*p.height,station.z+p.z-s*x+c*z];}));
}
// Screen-space handles anchored to actual ship-local 3D workpieces.
// Inverse projection uses local Jacobian on the constant-height work plane.
export function planeDrag(project,x,y,z,du,dv){
 const p=project([x,y,z]),a=project([x+.01,y,z]),b=project([x,y,z+.01]);if(!p||!a||!b)return null;
 const ax=(a.u-p.u)/.01,ay=(a.v-p.v)/.01,bx=(b.u-p.u)/.01,by=(b.v-p.v)/.01,det=ax*by-ay*bx;
 if(!Number.isFinite(det)||Math.abs(det)<1e-7)return null;
 return {x:(du*by-dv*bx)/det,z:(ax*dv-ay*du)/det};
}
// Recover a point on the assembly surface from screen coordinates. Iteration
// allows for perspective, unlike a single local Jacobian approximation.
export function benchScreenPoint(project,station,u,v){
 if(!project||![u,v].every(Number.isFinite))return null;
 let x=station.x,z=station.z;const y=station.top+.005;
 for(let i=0;i<12;i++){
  const p=project([x,y,z]);if(!p)return null;
  if(Math.hypot(p.u-u,p.v-v)<.0005)return Math.abs(x-station.x)<=station.width/2&&Math.abs(z-station.z)<=station.depth/2?{x,y,z}:null;
  const d=planeDrag(project,x,y,z,u-p.u,v-p.v);if(!d||!Number.isFinite(d.x+d.z))return null;
  x+=Math.max(-1,Math.min(1,d.x));z+=Math.max(-1,Math.min(1,d.z));
  if(Math.abs(x-station.x)>4||Math.abs(z-station.z)>4)return null;
 }
 return null;
}
// Mark the same world-axis envelope used by fixedFacePose. No arbitrary CAD topology is inferred.
export function oppositeAssemblyAxis(axis){return axis.startsWith("-")?axis.slice(1):"-"+axis;}
export function assemblyFeatureMarker(station,p,kind,axis,role,local=false){
 const y=station.top+.005+p.y,center=[station.x+p.x,y+p.height/2,station.z+p.z];
 if(kind==="face"){
  if(local){const f=localFaceFrame(p,axis);return {point:[f.point[0]+station.x,f.point[1]+station.top+.005,f.point[2]+station.z],label:axis.toUpperCase(),line:null,polygons:assemblyFacePolygons(station,p,axis)};}
  const c=Math.abs(Math.cos(p.rotation)),s=Math.abs(Math.sin(p.rotation)),ext=[(c*p.width+s*p.depth)/2,p.height/2,(s*p.width+c*p.depth)/2];
  const k="xyz".indexOf(axis.at(-1));if(k<0)return null;
  const point=[...center];point[k]+=(axis.startsWith("-")?-1:1)*ext[k];
  return {point,label:({"y":"上面","-y":"下面","x":"X+","-x":"X−","z":"Z+","-z":"Z−"})[axis],line:null};
 }
 // Current solver handles centre through-bores and axial insertion only.
 // Lathe stock is horizontal until the solver turns it upright.
 const shaft=role==="moving"&&kind!=="bore",horizontal=shaft&&p.workpiece?.kind==="lathe"&&!p.shaftUpright;
 const d=horizontal?[Math.cos(p.rotation)*p.width/2,0,-Math.sin(p.rotation)*p.width/2]:[0,p.height/2,0];
 const lo=center.map((v,i)=>v-d[i]),hi=center.map((v,i)=>v+d[i]);
 return {point:axis.startsWith("-")?lo:hi,label:shaft?"軸中心":"穴中心",line:[lo,hi]};
}
export function assemblyHandleLabel(part,index,name,showNames=false){
 const id=part?"#"+part.id:"棚"+(index+1);
 return showNames?id+(name?" "+name:""):"";
}
export function installSpatialAssembly({container,canvas,model,enabled,persist,refresh,report,shelf,importPart,storePart,openPopup}){
 const layer=document.createElement("div");layer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:3720";layer.hidden=true;container.append(layer);
 const hud=document.createElement("section");hud.style.cssText="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);max-width:95%;width:max-content;pointer-events:auto;background:#102c3be8;color:#fff;border:1px solid #75bacb;border-radius:6px;padding:4px;font:11px system-ui;display:flex;gap:3px;align-items:center;flex-wrap:wrap";hud.innerHTML='<button data-place>仮置き</button><button data-gesture aria-pressed="false">スワイプ：移動</button><button data-rotate>回転 +15°</button><button data-store>棚へ収納</button><button data-lift>浮上 +10mm</button><button data-base>基準指定</button><select data-kind><option value="face">面と面</option><option value="bore">穴と穴</option><option value="revolute">穴と軸</option><option value="slider">直動</option></select><select data-axis aria-label="基準面"><option value="y">基準 上面</option><option value="-y">下面</option><option value="x">X+</option><option value="-x">X−</option><option value="z">Z+</option><option value="-z">Z−</option></select><select data-moving-axis aria-label="移動面"><option value="-y">相手 下面</option><option value="y">相手 上面</option><option value="x">相手 X+</option><option value="-x">相手 X−</option><option value="z">相手 Z+</option><option value="-z">相手 Z−</option></select><input data-gap type="number" min="0" step=".001" value="0" aria-label="隙間または挿入深さ mm" style="width:46px"><button data-match>一致</button><button data-bolt>🔩 締結</button><select data-bolt-size aria-label="ボルト呼び径"><option value="2">M2</option><option value="3">M3</option><option value="4">M4</option><option value="5">M5</option><option value="6" selected>M6</option><option value="8">M8</option><option value="10">M10</option><option value="12">M12</option></select><input data-bolt-length type="number" min="1" max="300" step=".5" value="20" aria-label="ボルト首下長さ mm" style="width:45px"><button data-release>解除</button><button data-popup>詳細盤</button><button data-names aria-pressed="false">名称 OFF</button><output></output>';layer.append(hud);
 const $=q=>hud.querySelector(q),handles=new Map();let project=null,base=null,drag=null,selectedStock=null,showNames=false,rotateSwipe=false;
 const namesKey="ue-assembly-show-names-v1";try{showNames=localStorage.getItem(namesKey)==="1";}catch{}
 const namesButton=$("[data-names]");function paintNames(){namesButton.textContent=showNames?"名称 ON":"名称 OFF";namesButton.setAttribute("aria-pressed",String(showNames));}paintNames();
 const svgNS="http://www.w3.org/2000/svg",marks=document.createElementNS(svgNS,"svg");marks.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:1";layer.append(marks);hud.style.zIndex="2";
 function marker(role,color){
  const g=document.createElementNS(svgNS,"g"),surface=document.createElementNS(svgNS,"path"),line=document.createElementNS(svgNS,"line"),ring=document.createElementNS(svgNS,"circle"),cross=document.createElementNS(svgNS,"path"),label=document.createElementNS(svgNS,"text");
  for(const el of [line,ring,cross]){el.setAttribute("stroke",color);el.setAttribute("stroke-width","2");el.setAttribute("fill","none");}
  line.setAttribute("stroke-dasharray","4 3");ring.setAttribute("r","5");ring.setAttribute("fill","#102c3ba0");label.setAttribute("fill",color);label.setAttribute("font-size","11");label.setAttribute("font-family","system-ui");label.setAttribute("font-weight","bold");label.setAttribute("stroke","#102c3b");label.setAttribute("stroke-width","3");label.setAttribute("paint-order","stroke");
  surface.setAttribute("fill",color);surface.setAttribute("fill-opacity",".36");surface.setAttribute("stroke",color);surface.setAttribute("stroke-width",".8");g.append(surface,line,ring,cross,label);marks.append(g);return {g,surface,line,ring,cross,label,role};
 }
 const baseMark=marker("基準","#ffd36c"),movingMark=marker("移動","#65efff");
 function paintMarker(mark,feature,proj,screen,wrap,offset){
  const pos=point=>{const q=proj(point);return q&&Number.isFinite(q.u+q.v)?[screen.left-wrap.left+q.u*screen.width,screen.top-wrap.top+q.v*screen.height,q.onScreen]:null;};
  const p=feature&&pos(feature.point);mark.g.style.display=p?.[2]?"":"none";if(!p?.[2])return;
  const paths=(feature.polygons??[]).map(f=>f.map(pos)).filter(f=>f.every(q=>q&&q[2])).map(f=>"M "+f.map(q=>q.slice(0,2).join(" ")).join(" L ")+" Z");mark.surface.setAttribute("d",paths.join(" "));
  const [x,y]=p;mark.ring.setAttribute("cx",x);mark.ring.setAttribute("cy",y);mark.cross.setAttribute("d",`M ${x-7} ${y} h 14 M ${x} ${y-7} v 14`);mark.label.style.display=showNames?"":"none";mark.label.setAttribute("x",x+11);mark.label.setAttribute("y",y+offset);mark.label.textContent=mark.role+"："+feature.label;
  const a=feature.line&&pos(feature.line[0]),b=feature.line&&pos(feature.line[1]);mark.line.style.display=a&&b?"":"none";if(a&&b){mark.line.setAttribute("x1",a[0]);mark.line.setAttribute("y1",a[1]);mark.line.setAttribute("x2",b[0]);mark.line.setAttribute("y2",b[1]);}
 }
 function syncKind(){const kind=$("[data-kind]").value,axis=$("[data-axis]");for(const opt of axis.options)opt.disabled=kind!=="face"&&(kind==="bore"?!["y","-y"].includes(opt.value):opt.value!=="y");if(axis.selectedOptions[0]?.disabled)axis.value="y";axis.disabled=kind==="revolute"||kind==="slider";$("[data-moving-axis]").hidden=kind!=="face";}
 $("[data-kind]").addEventListener("change",syncKind);$("[data-axis]").addEventListener("change",()=>{$("[data-moving-axis]").value=oppositeAssemblyAxis($("[data-axis]").value);});syncKind();
 const ghost=document.createElement("span");ghost.style.cssText="position:absolute;transform:translate(-50%,-50%);pointer-events:none;border:1px dashed #c4f8ff;background:#1c738cca;color:white;padding:5px 9px;border-radius:5px;font:12px system-ui";ghost.hidden=true;layer.append(ghost);
 function commit(fn){const m=model(),before=m.snapshot(),sel=m.selected,next=m.next;try{const r=fn(m);if(!r?.ok)throw Error(r?.message||"操作不可");if(!persist())throw Error("保存失敗");refresh();}catch(e){m.parts=before.parts;m.joints=before.joints;m.selected=sel;m.next=next;report(e.message);refresh();}}
 function update(proj){project=proj;const visible=!!proj&&enabled();layer.hidden=!visible;if(!visible){if(drag)end(true);return;}const m=model(),screen=canvas.getBoundingClientRect(),wrap=container.getBoundingClientRect(),seen=new Set();hud.hidden=false;
 const add=(key,label,point,part)=>{const q=proj(point);if(!q?.onScreen)return;seen.add(key);let b=handles.get(key);if(!b){b=document.createElement("button");b.type="button";b.style.cssText="position:absolute;transform:translate(-50%,-50%);pointer-events:auto;touch-action:none;min-width:30px;padding:2px 5px;border-radius:6px;color:white;background:#284e60db;border:1px solid #78b8ce;font:11px system-ui";layer.append(b);handles.set(key,b);b.addEventListener("pointerdown",e=>{e.stopPropagation();if(drag||e.button!==0)return;const id=b.dataset.part;if(!id){const stock=b.dataset.stock;if(!stock)return;selectedStock=stock;drag={stock,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,moved:false};b.setPointerCapture(e.pointerId);e.preventDefault();return;}const m=model(),p=m.parts.find(p=>p.id===Number(id));if(!p)return;selectedStock=null;m.select(p.id);refresh();if(m.grip)return;drag={m,id:p.id,before:m.snapshot(),next:m.next,lastX:e.clientX,lastY:e.clientY,pointer:e.pointerId};b.setPointerCapture(e.pointerId);e.preventDefault();});b.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.pointer||!project)return;const d=drag;if(d.stock){d.moved=d.moved||Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>7;if(d.moved){const wrap=container.getBoundingClientRect();ghost.hidden=!showNames;ghost.textContent=showNames?b.textContent:"";ghost.style.left=(e.clientX-wrap.left)+"px";ghost.style.top=(e.clientY-wrap.top)+"px";}e.stopPropagation();return;}const p=d.m.parts.find(p=>p.id===d.id),s=d.m.station,rect=canvas.getBoundingClientRect();if(!p||!rect.width||!rect.height)return;const dx=e.clientX-d.lastX,dy=e.clientY-d.lastY;const v=rotateSwipe?{rotation:dx*Math.PI/180}:planeDrag(project,s.x+p.x,s.top+.005+p.y+p.height/2,s.z+p.z,dx/rect.width,dy/rect.height);d.lastX=e.clientX;d.lastY=e.clientY;if(v)d.m.movePhysical(p.id,v);e.stopPropagation();});b.addEventListener("pointerup",e=>{e.stopPropagation();if(drag?.pointer===e.pointerId)end(false,e);});b.addEventListener("pointercancel",()=>end(true));b.addEventListener("lostpointercapture",()=>{if(drag)end(true);});b.addEventListener("click",e=>{e.stopPropagation();});}
 b.textContent=showNames?label:"";b.setAttribute("aria-label",label);b.style.opacity=showNames?"1":"0";b.style.width=showNames?"auto":"32px";b.style.height=showNames?"auto":"32px";b.dataset.part=part?String(part.id):"";b.dataset.stock=part?"":key.slice(2);b.style.left=(screen.left-wrap.left+q.u*screen.width)+"px";b.style.top=(screen.top-wrap.top+q.v*screen.height)+"px";b.style.background=part?.id===m.selected||!part&&selectedStock===b.dataset.stock?"#1383a1":part?.id===base?"#956c2d":"#284e60db";};
 for(const p of m.parts){const s=m.station;add("p:"+p.id,assemblyHandleLabel(p,0,p.displayName??(p.fastener?.name||(p.workpiece?"加工品":p.shape)),true)+(m.jointFor(p.id)?" 🔒":""),[s.x+p.x,s.top+.005+p.y+p.height/2,s.z+p.z],p);}
 const stock=shelf();stock.forEach((item,index)=>add("s:"+item.id,assemblyHandleLabel(null,index,item.name,true),item.point,null));
 for(const [k,b] of handles)if(!seen.has(k)&&!(drag&&(k==="p:"+drag.id||k==="s:"+drag.stock))){b.remove();handles.delete(k);}
 if(selectedStock&&!stock.some(i=>i.id===selectedStock))selectedStock=null;const p=m.parts.find(p=>p.id===m.selected);if(base&&!m.parts.some(q=>q.id===base))base=null;
 const j=p&&m.jointFor(p.id),committed=j&&(!base||base===j.a)&&["fixed","revolute","slider","bolt","screw"].includes(j.type);
 const kind=committed?(j.type==="fixed"?(j.feature==="bore"?"bore":"face"):"revolute"):$("[data-kind]").value,axis=committed?(j.axis??"y"):$("[data-axis]").value;
 const a=committed?m.parts.find(q=>q.id===j.a):m.parts.find(q=>q.id===base),b=committed?m.parts.find(q=>q.id===j.b):p&&p.id!==base?p:null;
 // Before setting a reference, preview the selected workpiece as the reference.
 const preview=!a&&!selectedStock?p:null;
 const local=kind==="face"&&(!committed||!!j.movingAxis),movingAxis=committed?(j.movingAxis??oppositeAssemblyAxis(axis)):$("[data-moving-axis]").value;
 paintMarker(baseMark,(a||preview)&&assemblyFeatureMarker(m.station,a||preview,kind,axis,"base",local),proj,screen,wrap,-12);
 paintMarker(movingMark,a&&b&&assemblyFeatureMarker(m.station,b,kind,kind==="face"?movingAxis:oppositeAssemblyAxis(axis),"moving",local),proj,screen,wrap,20);
 $("output").textContent=(selectedStock?"棚：選択済・机へスワイプ":p?"#"+p.id:"選択なし")+" / 基準 "+(base??"未指定")+" / mm";
 }
 function end(cancel,event){if(!drag)return;const d=drag;drag=null;ghost.hidden=true;if(d.stock){if(!cancel&&d.moved&&event){const r=canvas.getBoundingClientRect(),point=benchScreenPoint(project,model().station,(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);if(point){if(importPart(d.stock,point))selectedStock=null;}else report("組み立て台の上までスワイプしてください");}return;}if(cancel||!persist()){d.m.parts=d.before.parts;d.m.joints=d.before.joints;d.m.selected=d.id;d.m.next=d.next;if(!cancel)report("保存失敗");}refresh();}
 hud.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||drag||!enabled())return;const m=model(),p=m.parts.find(p=>p.id===m.selected);if(b.hasAttribute("data-popup"))return openPopup();if(b.hasAttribute("data-names")){showNames=!showNames;paintNames();try{localStorage.setItem(namesKey,showNames?"1":"0");}catch{}if(project)update(project);return;}if(b.hasAttribute("data-gesture")){rotateSwipe=!rotateSwipe;b.textContent=rotateSwipe?"スワイプ：回転":"スワイプ：移動";b.setAttribute("aria-pressed",String(rotateSwipe));return;}if(!p)return report("部品を選択");if(b.hasAttribute("data-store")){storePart?.(p.id);return;}if(b.hasAttribute("data-base")){base=p.id;return;}if(b.hasAttribute("data-place"))commit(m=>m.movePhysical(p.id,{y:-Math.min(...m.boltedGroup(p.id).map(q=>q.y))}));if(b.hasAttribute("data-rotate"))commit(m=>m.movePhysical(p.id,{rotation:Math.PI/12}));if(b.hasAttribute("data-lift"))commit(m=>m.movePhysical(p.id,{y:.01}));if(b.hasAttribute("data-release")){commit(m=>m.releaseJoint());base=null;}if(b.hasAttribute("data-bolt")){if(!base||base===p.id)return report("基準タップ穴と通し穴部品を選択");commit(m=>m.fastenParts(base,p.id,Number($("[data-bolt-size]").value),Number($("[data-bolt-length]").value),"bolt"));return;}if(b.hasAttribute("data-match")){const axis=$("[data-axis]").value,kind=$("[data-kind]").value,depth=Number($("[data-gap]").value);if(!base||base===p.id||!Number.isFinite(depth)||depth<0)return report("別の基準部品と深さ／隙間を指定");const other=$("[data-moving-axis]").value,a=m.parts.find(q=>q.id===base);if(kind==="face"&&(!assemblyFaceFacets(a,axis).length||!assemblyFaceFacets(p,other).length))return report("指定方向に平面がありません");commit(m=>kind==="face"?m.fixFaces(base,p.id,axis,depth,other):kind==="bore"?m.alignHoles(base,p.id,axis,depth,true):m.createJoint(base,p.id,kind,{depth,alignRotation:true}));}});
 for(const ev of ["pointerdown","pointermove","pointerup","touchstart","touchmove","touchend","wheel","keydown"])hud.addEventListener(ev,e=>e.stopPropagation());
 return {update};
}
