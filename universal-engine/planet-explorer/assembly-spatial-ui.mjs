import {pivotSteps,pivotCandidates,pivotGhostAxis,pickPivotGhost,pivotSelection} from "./assembly-pivot-picking.mjs?v=20261215-pivot-ghost";
import {machinedPivots} from "./assembly-machined-pivots.mjs?v=20261215-pivot-ghost";
import {boltCandidates,boltGhostAxis,disassemblyTargets,verticalSwipe,zoomFactor,iconButton,assemblyIcon} from "./assembly-palette.mjs";
import {worldPartPoint,partBounds} from "./assembly-pose.mjs";
import {boreFeature,shaftFeature} from "./workshop-joints.mjs?v=20261205-fasteners";
import {localFaceFrame} from "./ship-modeling-bench.mjs?v=20261215-pivot-ghost";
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
 return assemblyFaceFacets(p,axis).map(f=>f.map(([u,v,w])=>{const q=worldPartPoint(p,[(u-.5)*p.width,(v-.5)*p.height,(w-.5)*p.depth]);return [station.x+q[0],station.top+.005+q[1],station.z+q[2]];}));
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
 const v=horizontal?[p.width/2,0,0]:[0,p.height/2,0],lo=worldPartPoint(p,v.map(x=>-x)),hi=worldPartPoint(p,v);for(const a of [lo,hi]){a[0]+=station.x;a[1]+=station.top+.005;a[2]+=station.z;}
 return {point:axis.startsWith("-")?lo:hi,label:shaft?"軸中心":"穴中心",line:[lo,hi]};
}
export function assemblyHandleLabel(part,index,name,showNames=false){
 const id=part?"#"+part.id:"棚"+(index+1);
 return showNames?id+(name?" "+name:""):"";
}
const pickAxes=["y","-y","x","-x","z","-z"];
// Perspective-correct depth at the tap; nearest projected facet wins.
function triangleDepth(a,b,c,u,v){
 if(!a||!b||!c)return null;
 const d=(b.v-c.v)*(a.u-c.u)+(c.u-b.u)*(a.v-c.v);if(Math.abs(d)<1e-12)return null;
 const x=((b.v-c.v)*(u-c.u)+(c.u-b.u)*(v-c.v))/d,y=((c.v-a.v)*(u-c.u)+(a.u-c.u)*(v-c.v))/d,z=1-x-y;
 if(Math.min(x,y,z)<-1e-7)return null;
 return 1/(x/(a.depth??1)+y/(b.depth??1)+z/(c.depth??1));
}
export function pickAssemblyFeature(station,parts,project,u,v,kind="face",role="base",exclude=null,pixels=[1,1]){
 let best=null;const take=(p,axis,depth)=>{if(Number.isFinite(depth)&&(!best||depth<best.depth))best={id:p.id,axis,depth};};
 for(const p of parts){
  if(p.id===exclude)continue;
  if(kind==="face"){
   for(const axis of pickAxes)for(const f of assemblyFacePolygons(station,p,axis)){
    const q=f.map(project);for(let i=1;i+1<q.length;i++){const d=triangleDepth(q[0],q[i],q[i+1],u,v);if(d!==null)take(p,axis,d);}
   }
  }else{
   try{if(kind==="fasten"&&role==="base"){if(!p.workpiece?.threadedHole)continue;}else if(role==="base"||kind==="bore"||kind==="fasten")boreFeature(p.workpiece);else shaftFeature(p);}catch{continue;}
   const shaft=role==="moving"&&kind!=="bore"&&kind!=="fasten",marker=assemblyFeatureMarker(station,p,kind==="fasten"?"bore":kind,"y",role),q=project(marker.point);
   if(!q)continue;
   const line=shaft&&marker.line?marker.line.map(project):null;
   let distance=Math.hypot((q.u-u)*pixels[0],(q.v-v)*pixels[1]);
   if(line?.every(Boolean)){const [a,b]=line,dx=(b.u-a.u)*pixels[0],dy=(b.v-a.v)*pixels[1],px=(u-a.u)*pixels[0],py=(v-a.v)*pixels[1],t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));distance=Math.hypot(px-t*dx,py-t*dy);}
   if(distance<=24)take(p,"y",q.depth??1);if(kind==="bore"){const other=project(marker.line[0]);if(other&&Math.hypot((other.u-u)*pixels[0],(other.v-v)*pixels[1])<=24)take(p,"-y",other.depth??1);}
  }
 }
 return best;
}
// Sample the actual table surface, not proximity alone.
export function assemblyBenchInView(project,station){
 if(typeof project!=="function"||!station)return false;
 for(const x of [-.48,-.24,0,.24,.48])for(const z of [-.48,-.24,0,.24,.48]){
  const p=project([station.x+x*station.width,station.top+.025,station.z+z*station.depth]);
  if(p?.onScreen&&Number.isFinite(p.u+p.v)&&p.u>=.025&&p.u<=.975&&p.v>=.025&&p.v<=.975)return true;
 }
 return false;
}
// Bound face picking to the projected work area rather than the full viewport.
export function assemblyPickBounds(project,station,parts,extra=[]){
 const points=[...extra];
 for(const x of [-.5,0,.5])for(const z of [-.5,0,.5])points.push([station.x+x*station.width,station.top+.025,station.z+z*station.depth]);
 for(const p of parts){const b=partBounds(p);for(const x of [b.lo[0],b.hi[0]])for(const y of [b.lo[1],b.hi[1]])for(const z of [b.lo[2],b.hi[2]])points.push([station.x+x,station.top+.005+y,station.z+z]);}
 const q=points.map(project).filter(p=>p&&Number.isFinite(p.u+p.v));if(!q.length)return null;
 const clamp=v=>Math.max(0,Math.min(1,v)),left=clamp(Math.min(...q.map(p=>p.u))-.025),right=clamp(Math.max(...q.map(p=>p.u))+.025),top=clamp(Math.min(...q.map(p=>p.v))-.025),bottom=clamp(Math.max(...q.map(p=>p.v))+.025);
 return right>left&&bottom>top?{left,right,top,bottom}:null;
}
export function pickBoltGhost(station,parts,project,u,v,role,pixels){
 let best=null;
 for(const p of parts){const g=boltGhostAxis(station,p,role),a=project(g.line[0]),b=project(g.line[1]);if(!a||!b)continue;
  const dx=(b.u-a.u)*pixels[0],dy=(b.v-a.v)*pixels[1],px=(u-a.u)*pixels[0],py=(v-a.v)*pixels[1],t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1))),distance=Math.hypot(px-t*dx,py-t*dy),depth=(a.depth??1)*(1-t)+(b.depth??1)*t;
  if(distance<=24&&(!best||distance<best.distance-1e-6||Math.abs(distance-best.distance)<1e-6&&depth<best.depth))best={id:p.id,axis:"y",distance,depth};
 }return best;
}
export function installSpatialAssembly({container,canvas,model,enabled,persist,refresh,report,shelf,importPart,storePart,openPopup}){
 const layer=document.createElement("div");layer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:3490";layer.hidden=true;layer.style.display="none";container.append(layer);
 const hud=document.createElement("section");hud.style.cssText="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);max-width:95%;width:max-content;pointer-events:auto;background:#102c3be8;color:#fff;border:1px solid #75bacb;border-radius:6px;padding:4px;font:11px system-ui;display:flex;gap:3px;align-items:center;flex-wrap:wrap";hud.innerHTML='<button data-fold aria-expanded="true" aria-label="組み立て操作を折り畳む">▾</button><div data-hud-body style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;justify-content:center;max-height:32vh;overflow:auto"><button data-gesture aria-pressed="false">スワイプ：移動</button><button data-store>棚へ収納</button><button data-lift>浮上 +10mm</button><button data-pick aria-pressed="false">1面目指示</button><button data-clear>選択取消</button><button data-base hidden>基準指定</button><select data-kind><option value="face">面と面</option><option value="bore">穴と穴</option><option value="revolute">穴と軸</option><option value="slider">直動</option><option value="fasten">ボルト締結</option></select><select data-axis hidden aria-label="基準面"><option value="y">基準 上面</option><option value="-y">下面</option><option value="x">X+</option><option value="-x">X−</option><option value="z">Z+</option><option value="-z">Z−</option></select><select data-moving-axis hidden aria-label="移動面"><option value="-y">相手 下面</option><option value="y">相手 上面</option><option value="x">相手 X+</option><option value="-x">相手 X−</option><option value="z">相手 Z+</option><option value="-z">相手 Z−</option></select><input data-gap type="number" min="0" step=".001" value="0" aria-label="隙間または挿入深さ mm" style="width:46px"><button data-match disabled>一致</button><button data-level>水平に戻す</button><button data-bolt>🔩 締結</button><select data-bolt-size aria-label="ボルト呼び径"><option value="2">M2</option><option value="3">M3</option><option value="4">M4</option><option value="5">M5</option><option value="6" selected>M6</option><option value="8">M8</option><option value="10">M10</option><option value="12">M12</option></select><input data-bolt-length type="number" min="1" max="300" step=".5" value="20" aria-label="ボルト首下長さ mm" style="width:45px"><button data-release>解除</button><button data-popup>詳細盤</button><button data-names aria-pressed="false">名称 OFF</button><output></output></div>';layer.append(hud);hud.style.justifyContent="center";hud.style.maxWidth="min(95%, 420px)";hud.style.gap="2px";
 const $=q=>hud.querySelector(q),handles=new Map();let project=null,base=null,drag=null,selectedStock=null,showNames=false,picks=[],picking=false,pickDown=null,collapsed=false,active=false,swipeMode="xy",zoom=1;
 const body=$("[data-hud-body]"),oldGesture=$("[data-gesture]"),kindSelect=$("[data-kind]");
 const modes=document.createElement("div");modes.style.cssText="display:flex;gap:2px;flex-wrap:wrap";modes.innerHTML=[["xy","xy","XY平面移動"],["z","z","Z上下移動"],["spin","spin","立体回転"]].map(([v,i,l])=>iconButton('data-mode="'+v+'"',i,l,'aria-pressed="'+(v==="xy")+'"')).join("");oldGesture.replaceWith(modes);
 const kinds=document.createElement("div");kinds.style.cssText="display:flex;gap:2px;flex-wrap:wrap";kinds.innerHTML=[["face","face","面と面一致"],["bore","bore","穴と穴一致"],["bolt","shaft","穴と軸一致（固定）"],["revolute","revolute","回転拘束"],["cylindrical","cylindrical","軸拘束（回転＋直動）"],["slider","slide","直動拘束"],["fasten","fasten","ボルト締結"],["unfasten","unfasten","ボルト分解"],["pivots","pick","加工穴支点・閉ループ"]].map(([v,i,l])=>iconButton('data-constraint="'+v+'"',i,l,'aria-pressed="'+(v==="face")+'"')).join("");kindSelect.insertAdjacentElement("beforebegin",kinds);kindSelect.append(new Option("ボルト分解","unfasten"),new Option("穴軸固定","bolt"),new Option("軸拘束","cylindrical"),new Option("加工穴支点","pivots"));kindSelect.hidden=true;kindSelect.style.display="none";
 const pivotControls=document.createElement("span");pivotControls.hidden=true;pivotControls.innerHTML='<select data-pivot-kind aria-label="機構形式"><option value="fourbar">4節</option><option value="slidercrank">クランク</option></select><select data-pivot-side aria-label="組立側"><option value="1">正側</option><option value="-1">反対</option></select><input data-pivot-offset hidden type="number" step=".1" value="0" aria-label="ガイドオフセット mm" style="width:48px"><button type="button" data-pivot-back aria-label="前の支点に戻る" title="前の支点に戻る">↶</button>';kinds.after(pivotControls);
 const pivotKind=()=> $("[data-pivot-kind]").value, requiredPicks=()=>kindSelect.value==="pivots"?pivotSteps(pivotKind()).length:kindSelect.value==="unfasten"?1:2;
 $("[data-pivot-kind]").addEventListener("change",()=>{clearPick();picking=true;syncPick();if(project)update(project);});
 const zoomBar=document.createElement("div");zoomBar.style.cssText="display:flex;align-items:center;gap:2px";zoomBar.innerHTML=iconButton('data-zoom="out"',"minus","縮小")+ '<small data-zoom-value>1×</small>'+iconButton('data-zoom="in"',"plus","拡大")+iconButton('data-zoom="reset"',"home","ズームリセット");modes.after(zoomBar);
 for(const [attr,ico,label] of [["pick","pick","対象指示"],["store","shelf","棚へ収納"],["clear","clear","選択取消"],["level","level","水平に戻す"],["match","check","一致・実行"],["popup","detail","詳細盤"],["names","names","名称表示"],["release","clear","拘束解除"]]){const el=$("[data-"+attr+"]");el.innerHTML=assemblyIcon(ico);el.title=label;el.setAttribute("aria-label",label);el.style.cssText="min-width:32px;min-height:32px;display:inline-flex;align-items:center;justify-content:center;padding:3px";}
 $("[data-lift]").remove();$("[data-bolt]").hidden=true;$("[data-bolt]").style.display="none";
 function setZoom(v){zoom=zoomFactor(v);$("[data-zoom-value]").textContent=zoom.toFixed(zoom%1?1:0)+"×";}
 function paintModes(){for(const b of modes.querySelectorAll("button")){const on=b.dataset.mode===swipeMode;b.setAttribute("aria-pressed",String(on));b.style.background=on?"#28788d":"";}for(const b of kinds.querySelectorAll("button")){const on=b.dataset.constraint===kindSelect.value;b.setAttribute("aria-pressed",String(on));b.style.background=on?"#28788d":"";}}
 paintModes();
 const namesKey="ue-assembly-show-names-v1";try{showNames=localStorage.getItem(namesKey)==="1";}catch{}
 const namesButton=$("[data-names]");function paintNames(){namesButton.style.background=showNames?"#28788d":"";namesButton.title=showNames?"名称 ON":"名称 OFF";namesButton.setAttribute("aria-label",namesButton.title);namesButton.setAttribute("aria-pressed",String(showNames));}paintNames();
 const svgNS="http://www.w3.org/2000/svg",marks=document.createElementNS(svgNS,"svg");marks.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:1";layer.append(marks);hud.style.zIndex="2";
 function marker(role,color){
  const g=document.createElementNS(svgNS,"g"),surface=document.createElementNS(svgNS,"path"),line=document.createElementNS(svgNS,"line"),ring=document.createElementNS(svgNS,"circle"),cross=document.createElementNS(svgNS,"path"),label=document.createElementNS(svgNS,"text");
  for(const el of [line,ring,cross]){el.setAttribute("stroke",color);el.setAttribute("stroke-width","2");el.setAttribute("fill","none");}
  line.setAttribute("stroke-dasharray","4 3");ring.setAttribute("r","5");ring.setAttribute("fill","#102c3ba0");label.setAttribute("fill",color);label.setAttribute("font-size","11");label.setAttribute("font-family","system-ui");label.setAttribute("font-weight","bold");label.setAttribute("stroke","#102c3b");label.setAttribute("stroke-width","3");label.setAttribute("paint-order","stroke");
  surface.setAttribute("fill",color);surface.setAttribute("fill-opacity",".36");surface.setAttribute("stroke",color);surface.setAttribute("stroke-width",".8");g.append(surface,line,ring,cross,label);marks.append(g);return {g,surface,line,ring,cross,label,role};
 }
 const baseMark=marker("基準","#ffd36c"),movingMark=marker("移動","#65efff");const ghosts=document.createElementNS(svgNS,"g");ghosts.setAttribute("pointer-events","none");marks.prepend(ghosts);
 function candidates(m,kind,role){return kind==="unfasten"?disassemblyTargets(m.parts,m.joints):boltCandidates(m.parts,m.joints,role,Number($("[data-bolt-size]").value),picks[0]?.id);}
 function paintGhosts(m,proj,screen,wrap){ghosts.replaceChildren();const kind=kindSelect.value;if(kind==="pivots"){const px=p=>screen.left-wrap.left+p.u*screen.width,py=p=>screen.top-wrap.top+p.v*screen.height;const draw=(g,chosen,i)=>{const a=proj(g.line[0]),b=proj(g.line[1]),q=proj(g.point);if(!a||!b||!q?.onScreen)return;const line=document.createElementNS(svgNS,"line"),circle=document.createElementNS(svgNS,"circle"),label=document.createElementNS(svgNS,"text"),color=chosen?"#ffd36c":"#65efff";for(const [k,v] of Object.entries({x1:px(a),y1:py(a),x2:px(b),y2:py(b),stroke:color,"stroke-width":2,"stroke-dasharray":"5 3"}))line.setAttribute(k,v);for(const [k,v] of Object.entries({cx:px(q),cy:py(q),r:chosen?8:6,stroke:color,fill:"none","stroke-width":2}))circle.setAttribute(k,v);for(const [k,v] of Object.entries({x:px(q)+9,y:py(q)-8,fill:color,stroke:"#102c3b","stroke-width":3,"paint-order":"stroke","font-size":11}))label.setAttribute(k,v);label.textContent=chosen?String(i+1):showNames?g.label:"";ghosts.append(line,circle,label);};if(picking)for(const c of pivotCandidates(m.parts,m.joints,pivotKind(),picks))draw(pivotGhostAxis(m.station,c.part,c.hole),false,0);picks.forEach((f,i)=>{const p=m.parts.find(q=>q.id===f.id);try{const h=machinedPivots(p?.workpiece).find(q=>q.id===f.holeId);if(p&&h)draw(pivotGhostAxis(m.station,p,h),true,i);}catch{}});return;}if(!["fasten","unfasten"].includes(kind)||picks.length===(kind==="unfasten"?1:2))return;const role=kind==="unfasten"?"bolt":picks.length?"moving":"base";for(const p of candidates(m,kind,role)){const g=boltGhostAxis(m.station,p,role),a=proj(g.line[0]),b=proj(g.line[1]),q=proj(g.point);if(!a||!b||!q?.onScreen)continue;const px=p=>screen.left-wrap.left+p.u*screen.width,py=p=>screen.top-wrap.top+p.v*screen.height,line=document.createElementNS(svgNS,"line"),circle=document.createElementNS(svgNS,"circle");line.setAttribute("x1",px(a));line.setAttribute("y1",py(a));line.setAttribute("x2",px(b));line.setAttribute("y2",py(b));line.setAttribute("stroke","#c6f6ff");line.setAttribute("stroke-opacity",".65");line.setAttribute("stroke-width","2");line.setAttribute("stroke-dasharray","5 4");circle.setAttribute("cx",px(q));circle.setAttribute("cy",py(q));circle.setAttribute("r","7");circle.setAttribute("stroke","#c6f6ff");circle.setAttribute("fill","none");circle.setAttribute("stroke-dasharray","3 3");ghosts.append(line,circle);}}
 const pickLayer=document.createElement("div");pickLayer.style.cssText="position:absolute;pointer-events:none;touch-action:none;z-index:1";pickLayer.hidden=true;layer.append(pickLayer);
 function syncPick(){const kind=$("[data-kind]").value,label=kind==="face"?"面":kind==="bore"||kind==="fasten"?"穴":kind==="unfasten"?"ボルト":"箇所",required=requiredPicks();pivotControls.hidden=kind!=="pivots";$("[data-pivot-offset]").hidden=pivotKind()!=="slidercrank";$("[data-pivot-back]").disabled=!picks.length;const pickButton=$("[data-pick]"),hint=kind==="pivots"?(pivotSteps(pivotKind())[picks.length]?.label??"支点指示完了"):kind==="unfasten"?"ボルト":(picks.length===1?"2":"1")+label;pickButton.innerHTML=assemblyIcon("pick")+'<small>'+ (picks.length===required?"↻":picks.length+1)+'</small>';pickButton.title=picking?hint+"指示中（停止）":hint+"指示";pickButton.setAttribute("aria-label",pickButton.title);$("[data-pick]").setAttribute("aria-pressed",String(picking));  $("[data-match]").disabled=picks.length!==required; $("[data-match]").title=kind==="pivots"?"閉ループを組立":kind==="unfasten"?"分解実行":kind==="fasten"?"締結実行":"一致実行";$("[data-match]").setAttribute("aria-label",$("[data-match]").title);$("[data-gap]").hidden=["fasten","unfasten","pivots"].includes(kind);for(const el of [$("[data-bolt-size]"),$("[data-bolt-length]")])el.hidden=kind!=="fasten";$("[data-bolt]").disabled=picks.length!==2||kind!=="fasten";pickLayer.hidden=!picking||collapsed||!active;pickLayer.style.pointerEvents=pickLayer.hidden?"none":"auto";}
 function cancelPickPointer(){const id=pickDown?.[2];pickDown=null;if(id!==undefined&&pickLayer.hasPointerCapture?.(id))pickLayer.releasePointerCapture(id);}
 function pausePicking(){cancelPickPointer();picking=false;syncPick();}
 function setCollapsed(value){collapsed=value;if(collapsed){if(drag)end(true);pausePicking();setZoom(1);if(hud.contains(document.activeElement))document.activeElement.blur();}const body=$("[data-hud-body]"),button=$("[data-fold]");body.hidden=collapsed;body.style.display=collapsed?"none":"flex";button.textContent=collapsed?"▸":"▾";button.setAttribute("aria-expanded",String(!collapsed));button.setAttribute("aria-label",collapsed?"組み立て操作を展開する":"組み立て操作を折り畳む");marks.style.display=collapsed?"none":"";for(const handle of handles.values()){handle.style.display=collapsed?"none":"";handle.style.pointerEvents=collapsed?"none":"auto";}if(project)update(project);}
 function clearPick(){cancelPickPointer();picks=[];picking=false;base=null;syncPick();}
 pickLayer.addEventListener("pointerdown",e=>{e.stopPropagation();e.preventDefault();if(!active||collapsed||!picking||e.button!==0)return;pickDown=[e.clientX,e.clientY,e.pointerId];pickLayer.setPointerCapture(e.pointerId);});
 pickLayer.addEventListener("pointermove",e=>e.stopPropagation());pickLayer.addEventListener("pointercancel",()=>{pickDown=null;});pickLayer.addEventListener("lostpointercapture",()=>{pickDown=null;});
 pickLayer.addEventListener("pointerup",e=>{e.stopPropagation();e.preventDefault();const down=pickDown;pickDown=null;if(!active||collapsed||!picking||!down||down[2]!==e.pointerId||Math.hypot(e.clientX-down[0],e.clientY-down[1])>9||!project)return;
  const m=model(),r=canvas.getBoundingClientRect(),kind=$("[data-kind]").value,hit=kind==="pivots"?pickPivotGhost(m.station,pivotCandidates(m.parts,m.joints,pivotKind(),picks),project,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,[r.width,r.height]):["fasten","unfasten"].includes(kind)?pickBoltGhost(m.station,candidates(m,kind,kind==="unfasten"?"bolt":picks.length?"moving":"base"),project,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,kind==="unfasten"?"bolt":picks.length?"moving":"base",[r.width,r.height]):pickAssemblyFeature(m.station,m.parts,project,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,kind,picks.length?"moving":"base",picks[0]?.id,[r.width,r.height]);
  if(!hit){report(kind==="face"?"平面をタップしてください":kind==="unfasten"?"ゴースト表示されたボルトをタップしてください":"穴または軸の中心をタップしてください");return;}
  if(kind==="pivots"){picks.push(hit);picking=picks.length<requiredPicks();m.select(hit.id);selectedStock=null;syncPick();refresh();if(project)update(project);return;}
  picks.push(hit);base=picks[0].id;$("[data-axis]").value=picks[0].axis;if(picks.length===(kind==="unfasten"?1:2)){$("[data-moving-axis]").value=hit.axis;picking=false;}
  m.select(hit.id);selectedStock=null;syncPick();refresh();if(project)update(project);
 });
 syncPick();
 function paintMarker(mark,feature,proj,screen,wrap,offset){
  const pos=point=>{const q=proj(point);return q&&Number.isFinite(q.u+q.v)?[screen.left-wrap.left+q.u*screen.width,screen.top-wrap.top+q.v*screen.height,q.onScreen]:null;};
  const p=feature&&pos(feature.point);mark.g.style.display=p?.[2]?"":"none";if(!p?.[2])return;
  const paths=(feature.polygons??[]).map(f=>f.map(pos)).filter(f=>f.every(q=>q&&q[2])).map(f=>"M "+f.map(q=>q.slice(0,2).join(" ")).join(" L ")+" Z");mark.surface.setAttribute("d",paths.join(" "));
  const [x,y]=p;mark.ring.setAttribute("cx",x);mark.ring.setAttribute("cy",y);mark.cross.setAttribute("d",`M ${x-7} ${y} h 14 M ${x} ${y-7} v 14`);mark.label.style.display=showNames?"":"none";mark.label.setAttribute("x",x+11);mark.label.setAttribute("y",y+offset);mark.label.textContent=mark.role+"："+feature.label;
  const a=feature.line&&pos(feature.line[0]),b=feature.line&&pos(feature.line[1]);mark.line.style.display=a&&b?"":"none";if(a&&b){mark.line.setAttribute("x1",a[0]);mark.line.setAttribute("y1",a[1]);mark.line.setAttribute("x2",b[0]);mark.line.setAttribute("y2",b[1]);}
 }
 function syncKind(){const kind=$("[data-kind]").value,axis=$("[data-axis]");for(const opt of axis.options)opt.disabled=kind!=="face"&&(kind==="bore"?!["y","-y"].includes(opt.value):opt.value!=="y");if(axis.selectedOptions[0]?.disabled)axis.value="y";axis.disabled=["revolute","slider","bolt","cylindrical"].includes(kind);$("[data-moving-axis]").hidden=true;}
 $("[data-kind]").addEventListener("change",()=>{syncKind();clearPick();paintModes();});$("[data-bolt-size]").addEventListener("change",()=>{clearPick();if(kindSelect.value==="fasten"){picking=true;syncPick();if(project)update(project);}});$("[data-axis]").addEventListener("change",()=>{$("[data-moving-axis]").value=oppositeAssemblyAxis($("[data-axis]").value);});syncKind();
 const ghost=document.createElement("span");ghost.style.cssText="position:absolute;transform:translate(-50%,-50%);pointer-events:none;border:1px dashed #c4f8ff;background:#1c738cca;color:white;padding:5px 9px;border-radius:5px;font:12px system-ui";ghost.hidden=true;layer.append(ghost);
 function commit(fn){const m=model(),before=m.snapshot(),sel=m.selected,next=m.next;try{const r=fn(m);if(!r?.ok)throw Error(r?.message||"操作不可");if(!persist())throw Error("保存失敗");refresh();return true;}catch(e){m.parts=before.parts;m.joints=before.joints;m.selected=sel;m.next=next;report(e.message);refresh();return false;}}
 function update(proj){project=proj;const visible=!!proj&&enabled()&&assemblyBenchInView(proj.baseProject??proj,model().station);const wasActive=active;active=visible;layer.hidden=!visible;layer.style.display=visible?"":"none";if(!visible){if(drag)end(true);if(wasActive||picking||pickDown)pausePicking();if(zoom!==1)setZoom(1);if(wasActive&&layer.contains(document.activeElement))document.activeElement.blur();return;}const m=model(),screen=canvas.getBoundingClientRect(),wrap=container.getBoundingClientRect(),seen=new Set();hud.hidden=false;
 // Ship UI has a higher stacking level, so movement/look pads win.
 let bottom=8;for(const el of container.querySelectorAll("#space-flight .flight-actions,#space-flight .flight-guide,#space-flight .flight-readout,#space-flight .flight-walk")){
  const r=el.getBoundingClientRect();if(r.width&&r.height&&r.top>=wrap.top+wrap.height*.5)bottom=Math.max(bottom,wrap.bottom-r.top+4);
 }
 hud.style.bottom=bottom+"px";
 if(collapsed){syncPick();return;}paintGhosts(m,proj,screen,wrap);
 if(picking){const k=kindSelect.value,role=k==="unfasten"?"bolt":picks.length?"moving":"base",extra=k==="pivots"?pivotCandidates(m.parts,m.joints,pivotKind(),picks).flatMap(c=>pivotGhostAxis(m.station,c.part,c.hole).line):["fasten","unfasten"].includes(k)?candidates(m,k,role).flatMap(p=>boltGhostAxis(m.station,p,role).line):[];const area=assemblyPickBounds(proj,m.station,m.parts,extra);if(area){Object.assign(pickLayer.style,{left:screen.left-wrap.left+area.left*screen.width+"px",top:screen.top-wrap.top+area.top*screen.height+"px",width:(area.right-area.left)*screen.width+"px",height:(area.bottom-area.top)*screen.height+"px"});syncPick();}else pausePicking();}

 const add=(key,label,point,part)=>{const q=proj(point);if(!q?.onScreen)return;seen.add(key);let b=handles.get(key);if(!b){b=document.createElement("button");b.type="button";b.style.cssText="position:absolute;transform:translate(-50%,-50%);pointer-events:auto;touch-action:none;min-width:30px;padding:2px 5px;border-radius:6px;color:white;background:#284e60db;border:1px solid #78b8ce;font:11px system-ui";layer.append(b);handles.set(key,b);b.addEventListener("pointerdown",e=>{e.stopPropagation();if(!active||collapsed||picking||drag||e.button!==0)return;const id=b.dataset.part;if(!id){const stock=b.dataset.stock;if(!stock)return;selectedStock=stock;drag={stock,target:b,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,moved:false};b.setPointerCapture(e.pointerId);e.preventDefault();return;}const m=model(),p=m.parts.find(p=>p.id===Number(id));if(!p)return;selectedStock=null;m.select(p.id);refresh();if(m.grip)return;drag={m,target:b,id:p.id,before:m.snapshot(),next:m.next,lastX:e.clientX,lastY:e.clientY,pointer:e.pointerId};b.setPointerCapture(e.pointerId);e.preventDefault();});b.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.pointer||!project)return;const d=drag;if(d.stock){d.moved=d.moved||Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>7;if(d.moved){const wrap=container.getBoundingClientRect();ghost.hidden=!showNames;ghost.textContent=showNames?b.textContent:"";ghost.style.left=(e.clientX-wrap.left)+"px";ghost.style.top=(e.clientY-wrap.top)+"px";}e.stopPropagation();return;}const p=d.m.parts.find(p=>p.id===d.id),s=d.m.station,rect=canvas.getBoundingClientRect();if(!p||!rect.width||!rect.height)return;const dx=e.clientX-d.lastX,dy=e.clientY-d.lastY;const joint=d.m.jointFor(p.id);if(joint&&["revolute","slider","cylindrical","loop"].includes(joint.type)){d.lastX=e.clientX;d.lastY=e.clientY;if(joint.b!==p.id){report("基準側は固定");e.stopPropagation();return;}let result;if(swipeMode==="spin"&&joint.type!=="slider")result=joint.type==="cylindrical"?d.m.driveAxis(p.id,joint.depth,joint.value+dx*Math.PI/180):d.m.driveJoint(p.id,joint.value+dx*Math.PI/180);else if(swipeMode==="z"&&!["revolute","loop"].includes(joint.type))result=joint.type==="cylindrical"?d.m.driveAxis(p.id,joint.depth+dy/rect.height*450,joint.value):d.m.driveJoint(p.id,joint.value+dy/rect.height*450);else report("拘束方向の操作を選択");if(result&&!result.ok)report(result.message);e.stopPropagation();return;}if(joint&&!joint.fastenerId&&joint.type!=="gear"){d.lastX=e.clientX;d.lastY=e.clientY;report("拘束解除後に移動");e.stopPropagation();return;}const v=swipeMode==="spin"?null:swipeMode==="z"?verticalSwipe(dy,rect.height):planeDrag(project,s.x+p.x,s.top+.005+p.y+p.height/2,s.z+p.z,dx/rect.width,dy/rect.height);d.lastX=e.clientX;d.lastY=e.clientY;if(swipeMode==="spin"){const result=d.m.boltedGroup(p.id).length>1?d.m.movePhysical(p.id,{rotation:dx*Math.PI/180}):d.m.rotateSpatial(p.id,dx,dy,project.right,project.up);if(!result.ok)report(result.message);}else if(v){const result=d.m.movePhysical(p.id,v);if(!result.ok)report(result.message);}e.stopPropagation();});b.addEventListener("pointerup",e=>{e.stopPropagation();if(drag?.pointer===e.pointerId)end(false,e);});b.addEventListener("pointercancel",()=>end(true));b.addEventListener("lostpointercapture",()=>{if(drag)end(true);});b.addEventListener("click",e=>{e.stopPropagation();});}
 b.textContent=showNames?label:"";b.setAttribute("aria-label",label);b.style.display="";b.style.pointerEvents=picking?"none":"auto";b.style.opacity=showNames?"1":"0";b.style.width=showNames?"auto":"32px";b.style.height=showNames?"auto":"32px";b.dataset.part=part?String(part.id):"";b.dataset.stock=part?"":key.slice(2);b.style.left=(screen.left-wrap.left+q.u*screen.width)+"px";b.style.top=(screen.top-wrap.top+q.v*screen.height)+"px";b.style.background=part?.id===m.selected||!part&&selectedStock===b.dataset.stock?"#1383a1":part?.id===base?"#956c2d":"#284e60db";};
 for(const p of m.parts){const s=m.station;add("p:"+p.id,assemblyHandleLabel(p,0,p.displayName??(p.fastener?.name||(p.workpiece?"加工品":p.shape)),true)+(m.jointFor(p.id)?" 🔒":""),[s.x+p.x,s.top+.005+p.y+p.height/2,s.z+p.z],p);}
 const stock=shelf();stock.forEach((item,index)=>add("s:"+item.id,assemblyHandleLabel(null,index,item.name,true),item.point,null));
 for(const [k,b] of handles)if(!seen.has(k)&&!(drag&&(k==="p:"+drag.id||k==="s:"+drag.stock))){b.remove();handles.delete(k);}
 if(selectedStock&&!stock.some(i=>i.id===selectedStock))selectedStock=null;const p=m.parts.find(p=>p.id===m.selected);if(base&&!m.parts.some(q=>q.id===base))base=null;
 if(picks.some(f=>!m.parts.some(q=>q.id===f.id)))clearPick();
 if(kindSelect.value==="pivots"){paintMarker(baseMark,null,proj,screen,wrap,0);paintMarker(movingMark,null,proj,screen,wrap,0);const step=pivotSteps(pivotKind())[picks.length];$("output").textContent=picks.length+"/"+requiredPicks()+" · "+(step?step.label+(picking?"":"（指示停止）"):"組立可");return;}
 const j=p&&m.jointFor(p.id),committed=!picks.length&&!picking&&j&&(!base||base===j.a)&&["fixed","revolute","slider","bolt","screw","cylindrical"].includes(j.type);
 const kind=committed?(j.type==="fixed"?(j.feature==="bore"?"bore":"face"):"revolute"):$("[data-kind]").value,axis=committed?(j.axis??"y"):$("[data-axis]").value;
 const a=committed?m.parts.find(q=>q.id===j.a):m.parts.find(q=>q.id===picks[0]?.id),b=committed?m.parts.find(q=>q.id===j.b):m.parts.find(q=>q.id===picks[1]?.id);
 // Before setting a reference, preview the selected workpiece as the reference.
 const preview=null;
 const local=kind==="face"&&(!committed||!!j.movingAxis),movingAxis=committed?(j.movingAxis??oppositeAssemblyAxis(axis)):picks[1]?.axis??$("[data-moving-axis]").value;
 paintMarker(baseMark,(a||preview)&&(["fasten","unfasten"].includes(kind)?boltGhostAxis(m.station,a||preview,kind==="unfasten"?"bolt":"base"):assemblyFeatureMarker(m.station,a||preview,kind,axis,"base",local)),proj,screen,wrap,-12);
 paintMarker(movingMark,a&&b&&(kind==="fasten"?boltGhostAxis(m.station,b,"moving"):assemblyFeatureMarker(m.station,b,kind,kind==="face"||kind==="bore"?movingAxis:oppositeAssemblyAxis(axis),"moving",local)),proj,screen,wrap,20);
 $("output").textContent=(selectedStock?"棚：選択済・机へスワイプ":p?"#"+p.id:"選択なし")+" · "+picks.length+"/"+(kind==="unfasten"?1:2)+(picking?" ◎":"");
 }
 function end(cancel,event){if(!drag)return;const d=drag;drag=null;if(d.target?.hasPointerCapture?.(d.pointer))d.target.releasePointerCapture(d.pointer);ghost.hidden=true;if(d.stock){if(!cancel&&d.moved&&event){const r=canvas.getBoundingClientRect(),point=benchScreenPoint(project,model().station,(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);if(point){if(importPart(d.stock,point))selectedStock=null;}else report("組み立て台の上までスワイプしてください");}return;}if(cancel||!persist()){d.m.parts=d.before.parts;d.m.joints=d.before.joints;d.m.selected=d.id;d.m.next=d.next;if(!cancel)report("保存失敗");}refresh();}
 hud.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!active||!enabled())return;if(b.hasAttribute("data-fold")){setCollapsed(!collapsed);return;}if(drag||collapsed)return;const m=model(),p=m.parts.find(p=>p.id===m.selected);if(b.dataset.mode){pausePicking();swipeMode=b.dataset.mode;paintModes();if(project)update(project);return;}if(b.dataset.zoom){setZoom(b.dataset.zoom==="reset"?1:zoom+(b.dataset.zoom==="in"?.5:-.5));return;}if(b.dataset.constraint){kindSelect.value=b.dataset.constraint;syncKind();clearPick();paintModes();picking=true;syncPick();if(project)update(project);return;}if(b.hasAttribute("data-pick")){if(picks.length===requiredPicks())clearPick();if(picking)pausePicking();else{picking=true;syncPick();}if(project)update(project);return;}if(b.hasAttribute("data-pivot-back")){picks.pop();picking=true;syncPick();if(project)update(project);return;}if(b.hasAttribute("data-clear")){clearPick();return;}if(b.hasAttribute("data-popup")){pausePicking();return openPopup();}if(b.hasAttribute("data-names")){showNames=!showNames;paintNames();try{localStorage.setItem(namesKey,showNames?"1":"0");}catch{}if(project)update(project);return;}if(b.hasAttribute("data-match")||b.hasAttribute("data-bolt")){const kind=kindSelect.value;if(kind==="pivots"){if(picks.length!==requiredPicks())return report("全支点を指示してください");if(commit(m=>{const sel=pivotSelection(m.parts,m.joints,pivotKind(),picks),offset=Number($("[data-pivot-offset]").value);if(pivotKind()==="slidercrank"&&(!$("[data-pivot-offset]").value||!Number.isFinite(offset)))throw Error("オフセットを確認");return m.createClosedLoop(sel.base,sel.crank,sel.rod,sel.output,{kind:pivotKind(),branch:Number($("[data-pivot-side]").value),offset,pivotIds:sel.pivotIds},0);})){clearPick();report("加工穴で閉ループを組み立てました");}return;}if(kind==="unfasten"){if(picks.length!==1)return report("分解するボルトを指示");if(commit(m=>m.disassembleBolt(picks[0].id))){clearPick();picking=true;syncPick();report("ボルトを分解しました");}return;}if(picks.length!==2)return report("先に2箇所を指示してください");const a=picks[0],b2=picks[1],depth=Number($("[data-gap]").value);if(!Number.isFinite(depth)||depth<0)return report("隙間／深さを確認");if(commit(m=>{const r=(b.hasAttribute("data-bolt")||kind==="fasten")?m.fastenParts(a.id,b2.id,Number($("[data-bolt-size]").value),Number($("[data-bolt-length]").value),"bolt"):kind==="face"?m.fixFaces(a.id,b2.id,a.axis,depth,b2.axis,true,true):kind==="bore"?m.alignHoles(a.id,b2.id,a.axis,depth,true,b2.axis,true):m.createJoint(a.id,b2.id,kind,{depth,alignRotation:true,pose3d:true,chain:true});return r;})){clearPick();if(kind==="fasten"){picking=true;syncPick();}report(kind==="fasten"?"締結しました":"一致しました");}return;}if(!p)return report("部品を選択");if(b.hasAttribute("data-level")){commit(m=>{if(m.jointFor(p.id))return {ok:false,message:"拘束を解除してください"};const q={...p,orientation:undefined,y:Math.max(0,p.y)};if(m.parts.some(o=>o!==p&&partBounds(q).lo.every((v,i)=>v<partBounds(o).hi[i]-1e-8&&partBounds(o).lo[i]<partBounds(q).hi[i]-1e-8)))return {ok:false,message:"別部品と干渉"};return m.update({orientation:null,y:q.y});});return;}if(b.hasAttribute("data-store")){storePart?.(p.id);return;}if(b.hasAttribute("data-base")){base=p.id;return;}if(b.hasAttribute("data-release")){commit(m=>m.releaseJoint());clearPick();}});
 for(const ev of ["pointerdown","pointermove","pointerup","touchstart","touchmove","touchend","wheel","keydown"])hud.addEventListener(ev,e=>e.stopPropagation());
 return {update,hide:()=>update(null),get zoom(){return active&&!collapsed?zoom:1;}};
}
