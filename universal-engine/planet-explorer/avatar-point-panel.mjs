import {pointLimits} from "./avatar-point-data.mjs?v=points3";

// Schematic front views in a 340-unit drawing. Enlarge crowded areas such
// as the nose and the lip seam. The exported values are always mm offsets.
// A fourth and fifth field mark a detail point between two legacy controls.
const guides={
 eye:{label:"目",first:"eyeUpper",scale:7,height:158,points:{
  eyeInner:["目頭",31,104],eyeUpperA:["上・目頭寄り",66,62,"eyeInner","eyeUpperIn"],
  eyeUpperIn:["上まぶた・内",101,36],eyeUpperB:["上・中央の内側",136,26,"eyeUpperIn","eyeUpper"],
  eyeUpper:["上まぶた・中央",171,25],eyeUpperC:["上・中央の外側",206,30,"eyeUpper","eyeUpperOut"],
  eyeUpperOut:["上まぶた・外",241,41],eyeUpperD:["上・目尻寄り",276,60,"eyeUpperOut","eyeOuter"],
  eyeOuter:["目尻",309,83],eyeLowerD:["下・目尻寄り",276,105,"eyeLowerOut","eyeOuter"],
  eyeLowerOut:["下まぶた・外",241,120],eyeLowerC:["下・中央の外側",206,129,"eyeLower","eyeLowerOut"],
  eyeLower:["下まぶた・中央",171,132],eyeLowerB:["下・中央の内側",136,130,"eyeLowerIn","eyeLower"],
  eyeLowerIn:["下まぶた・内",101,123],eyeLowerA:["下・目頭寄り",66,113,"eyeInner","eyeLowerIn"]
 }},
 nose:{label:"鼻",first:"noseTip",paired:true,scale:4,height:220,points:{
  noseRoot:["鼻根",170,21],noseUpper:["鼻筋・上",170,49],noseBridge:["鼻筋・中央",170,78],
  noseLower:["鼻筋・下",170,107],noseTip:["鼻先",170,141],noseSide:["鼻筋の側面",208,84],
  noseAlar:["小鼻・上",248,123],noseWing:["小鼻・外",268,165],nostrilOuter:["鼻孔・外",245,185],
  nostrilTop:["鼻孔・上",222,165],nostrilInner:["鼻孔・内",197,183],noseBase:["鼻柱の下",170,199]
 }},
 lip:{label:"唇",first:"lipBow",paired:true,scale:4,height:176,points:{
  lipCenterTop:["上唇・中央",170,39],lipTopIn:["上唇・山の内側",193,31,"lipCenterTop","lipBow"],
  lipBow:["上唇の山",216,24],lipTopOut:["上唇・山の外側",240,32,"lipBow","lipUpperSide"],
  lipUpperSide:["上唇・外",268,51],lipEdge:["上唇・口角寄り",292,73,"lipUpperSide","lipCorner"],
  lipCorner:["口角",316,95],lipLowerOut:["下唇・口角寄り",290,117,"lipLowerSide","lipCorner"],
  lipLowerSide:["下唇・外",259,136],lipLowerIn:["下唇・内",217,149,"lipBottom","lipLowerSide"],
  lipBottom:["下唇・中央",170,152],lipSeam:["唇の合わせ目",170,95],
  lipSeamSide:["合わせ目・外",236,88,"lipSeam","lipCorner"]
 }},
 contour:{label:"輪郭",first:"contourAngle",paired:true,scale:1.4,height:226,points:{
  contourForehead:["額の横",256,19],contourTemple:["こめかみ",263,53],contourZygoma:["頬骨の外側",262,89],
  contourMid:["頬の輪郭",254,115],contourJaw:["あご・上部",244,139],contourAngle:["エラ",230,162],
  contourLower:["あご・下部",215,181],contourChinSide:["あご先の横",201,195],
  contourChinCurve:["あご先の丸み",186,203],contourChin:["あご先",170,206]
 }},
 cheek:{label:"頬",first:"cheekApple",scale:2.6,height:222,points:{
  cheekHigh:["頬骨・上",171,56],cheekOuter:["頬骨・外",242,61],cheekInner:["頬・内側",120,79],
  cheekApple:["頬のふくらみ",171,103],cheekSide:["頬・外側",246,125],cheekHollow:["頬のくぼみ",205,151],
  cheekLower:["頬・下部",182,201],cheekMouth:["口元の頬",151,177]
 }},
 brow:{label:"眉",first:"browArch",scale:6,height:154,points:{
  browInner:["眉頭・上",32,59],browUpperIn:["眉の上辺・内",101,44],browUpper:["眉の上辺・中央",170,33],
  browArch:["眉山",234,32],browTail:["眉尻",308,88],browLowerOut:["眉の下辺・外",233,72],
  browLower:["眉の下辺・中央",170,84],browLowerIn:["眉の下辺・内",102,99],browLowerStart:["眉頭・下",35,101]
 }}
};
const css=`
.ue-point-panel{display:grid;gap:6px;min-width:0;line-height:1.4;color:#d9f4fa;font-size:12px}
.ue-point-panel .pp-tabs,.ue-point-panel .pp-tools,.ue-point-panel .pp-axis{display:grid;align-items:center;gap:5px}
.ue-point-panel .pp-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}
.ue-point-panel .pp-tools{grid-template-columns:36px minmax(0,1fr) 36px auto auto}
.ue-point-panel .pp-tabs button[data-edited]{box-shadow:inset 0 -2px #74d8c6}
.ue-point-panel .pp-chart:focus-visible{outline:2px solid #85e4d5}
.ue-point-panel .pp-axis{grid-template-columns:2.3em 32px minmax(40px,1fr) 32px 3.3em}
.ue-point-panel .pp-axis[hidden]{display:none}
.ue-point-panel .pp-chart{display:block;width:100%;height:auto;max-height:220px;touch-action:none;user-select:none;border-radius:9px;background:#091f2d;box-shadow:inset 0 0 0 1px #345465;cursor:crosshair}
.ue-point-panel .pp-chart[hidden]{display:none}
.ue-point-panel .pp-caption{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;align-items:center}
.ue-point-panel .pp-hint{margin:0;color:#b5d4dc;font-size:11px;white-space:pre-line}
.ue-point-panel .pp-hint::first-line{font-weight:600;color:#e2f7fb}
.ue-point-panel .pp-axis span:last-child{color:#9df2de;text-align:right;font-variant-numeric:tabular-nums}
#avatar-v10-dialog .ue-point-panel :is(button,select){min-width:0;max-width:none;min-height:34px;line-height:1.1;padding:4px 6px;font-size:12px;background:#19384b;border:1px solid #42657b;touch-action:manipulation}
#avatar-v10-dialog .ue-point-panel button[aria-pressed=true]{background:#1c5c62;border-color:#75dccc;color:#e4fff8;font-weight:700}
#avatar-v10-dialog .ue-point-panel button:disabled{opacity:.46}
#avatar-v10-dialog .ue-point-panel .pp-axis button{font-size:18px;padding:0;line-height:1}
#avatar-v10-dialog .ue-point-panel input[type=range]{width:100%;min-width:0;height:30px;margin:0;cursor:pointer;accent-color:#6dd8c8}
#avatar-v10-dialog .ue-point-panel .pp-step{font-size:22px;padding:0}
@media(max-width:540px){
 #avatar-v10-dialog .ue-point-panel select{font-size:16px}
 .ue-point-panel .pp-tools{grid-template-columns:32px minmax(0,1fr) 32px auto auto;gap:3px}
 #avatar-v10-dialog .ue-point-panel .pp-tools button:not(.pp-step){padding:4px;font-size:11px}
}
@media(max-width:359px){
 .ue-point-panel .pp-tools{grid-template-columns:36px 1fr 1fr 36px}
 .ue-point-panel .pp-tools select{grid-column:2/4}
 .ue-point-panel .pp-tools button:nth-of-type(3){grid-column:1/3}
 .ue-point-panel .pp-tools button:last-child{grid-column:3/-1}
}
`;

// Open cubic splines have independent tangents at the eye and lip corners.
function curve(coords){
 let d="M"+coords[0];
 for(let i=1;i<coords.length;i++){
  const a=coords[i-2]||coords[i-1],b=coords[i-1],c=coords[i],e=coords[i+1]||c;
  const p=b.map((v,k)=>v+(c[k]-a[k])/6),q=c.map((v,k)=>v-(e[k]-b[k])/6);
  d+=" C"+p+" "+q+" "+c;
 }
 return d;
}
function outline(group,at){
 const line=(...names)=>curve(names.map(k=>at(k)));
 const paired=(...names)=>curve([...names.slice(1).reverse().map(k=>at(k,-1)),...names.map(k=>at(k))]);
 const keys=Object.keys(guides[group].points);
 if(group==="eye")return line(...keys.slice(0,9))+line(...keys.slice(8),keys[0]);
 if(group==="lip")return paired(...keys.slice(0,7))+paired(...keys.slice(6,11).reverse())+
  paired("lipSeam","lipSeamSide","lipCorner");
 if(group==="contour")return paired(...keys.reverse());
 if(group==="brow")return line(...keys.slice(0,5))+line(...keys.slice(4))+" L"+at("browInner");
 if(group==="cheek")return line("cheekInner","cheekHigh","cheekOuter","cheekSide","cheekHollow","cheekLower")+
  line("cheekInner","cheekApple","cheekSide")+line("cheekHigh","cheekApple","cheekHollow","cheekMouth","cheekLower");
 return line("noseRoot","noseUpper","noseBridge","noseLower","noseTip","noseBase")+[-1,1].map(s=>{
  const wing=at("noseWing",s),outer=at("nostrilOuter",s),inner=at("nostrilInner",s),tip=at("noseTip");
  const shift=(p,x,y)=>[p[0]+s*x,p[1]+y];
  return curve([shift(at("noseRoot"),48,0),shift(at("noseUpper"),36,0),at("noseSide",s),at("noseAlar",s),wing,outer])+
   curve([shift(tip,37,-9),shift(tip,22,4),tip])+curve([outer,at("nostrilTop",s),inner])+
   " Q"+shift(inner,20,11)+" "+outer+" M"+inner+" Q"+shift(at("noseBase"),19,0)+" "+at("noseBase");
 }).join(" ");
}

// Landmarks that are not edited on this tab provide orientation.
function context(group,draw){
 const ghost=d=>draw("path",{d,fill:"none",stroke:"#376176","stroke-width":1.8,"stroke-linecap":"round"});
 const iris=(cx,cy,r)=>{
  draw("circle",{cx,cy,r,fill:"#1b4852",stroke:"#326471"});
  draw("circle",{cx,cy,r:r*.43,fill:"#081823"});
  draw("circle",{cx:cx-r*.31,cy:cy-r*.31,r:r*.12,fill:"#8cc2c8"});
 };
 if(group==="eye")iris(171,79,35);
 if(group==="brow")ghost("M63 144 Q139 81 240 137");
 if(group==="contour"){
  for(const sign of [-1,1]){
   const x=n=>170+n*sign;
   ghost("M"+x(16)+" 52 Q"+x(40)+" 41 "+x(62)+" 52 M"+x(18)+" 74 Q"+x(39)+" 56 "+x(58)+" 72 Q"+x(38)+" 84 "+x(18)+" 74");
   iris(x(38),71,6);
  }
  ghost("M166 88 L158 117 Q170 127 182 117 M144 146 Q170 142 196 146 Q170 162 144 146");
 }
 if(group==="cheek"){
  ghost("M86 25 Q146 -14 202 20 Q139 57 86 25 M69 40 Q63 90 92 112 Q100 141 51 138 M55 168 Q94 164 126 175 Q91 197 56 190 M288 11 Q297 156 208 216");
  iris(144,18,15);
 }
}
const axes=["左右","上下","奥行"];
const zero=[0,0,0];
const labels=new Map(Object.values(guides).flatMap(part=>Object.entries(part.points).map(([k,[name]])=>[k,name])));
let nextChart=0;
export function createPointPanel({points={},onChange,onGroup,onSelect,group="eye",direct=false}){
 if(!Object.hasOwn(guides,group))group="eye";
 let state={...points},key=guides[group].first,drag=null,markers=[];
 let selected=key,expanded=!direct;
 const histories=Object.fromEntries(Object.keys(guides).map(id=>[id,[]]));
 const panel=document.createElement("section");
 panel.className="ue-point-panel";
 panel.setAttribute("aria-label","顔の輪郭点");
 function element(tag,parent,cls,label){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(label)e.textContent=label;
  parent.append(e);
  return e;
 }
 function button(parent,text,action){
  const e=element("button",parent,"",text);
  e.type="button";e.addEventListener("click",action);return e;
 }
 element("style",panel,"",css);
 const tabs=element("div",panel,"pp-tabs"),groups={};
 for(const [id,guide] of Object.entries(guides)){
  groups[id]=button(tabs,guide.label,()=>{
   group=id;key=guide.first;switchPart();onGroup?.(id);
  });
 }
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("class","pp-chart");svg.setAttribute("role","img");svg.setAttribute("tabindex","0");
 svg.id="avatar-point-chart-"+(++nextChart);
 panel.append(svg);
 function draw(tag,attrs){
  const item=document.createElementNS(svg.namespaceURI,tag);
  for(const [name,value] of Object.entries(attrs))item.setAttribute(name,value);
  svg.append(item);return item;
 }
 const caption=element("div",panel,"pp-caption");
 const hint=element("p",caption,"pp-hint");
 const toggle=button(caption,"",()=>setChart(!expanded));
 toggle.setAttribute("aria-controls",svg.id);
 function setChart(show){
  expanded=show;
  svg.toggleAttribute("hidden",!expanded);
  toggle.setAttribute("aria-expanded",String(expanded));
  toggle.textContent=expanded?"模式図を閉じる":"模式図を開く";
  refresh();
 }
 const tools=element("div",panel,"pp-tools");
 function stepPoint(delta){
  const names=keys();
  drag=null;key=names[(names.indexOf(key)+delta+names.length)%names.length];refresh();
 }
 function stepButton(label,direction){
  const b=button(tools,direction>0?"›":"‹",()=>stepPoint(direction));
  b.setAttribute("aria-label",label);b.className="pp-step";
 }
 stepButton("前の点",-1);
 const picker=element("select",tools);picker.setAttribute("aria-label","編集する点");
 picker.addEventListener("change",()=>{drag=null;key=picker.value;refresh();});
 stepButton("次の点",1);
 const undo=button(tools,"元に戻す",()=>{
  const previous=histories[group].pop();
  if(!previous)return;
  for(const k of keys())delete state[k];
  Object.assign(state,previous);notify();
 });
 const reset=button(tools,"部位リセット",()=>{
  remember();for(const k of keys())delete state[k];notify();
 });
 const rows=axes.map((label,axis)=>{
  const row=element("div",panel,"pp-axis");
  element("span",row,"",label);
  const move=step=>{remember();adjust(axis,step);};
  const minus=button(row,"−",()=>move(-.1));
  const input=element("input",row);
  input.type="range";input.step=".1";input.setAttribute("aria-label",label+"の変位（mm）");
  let changed=false;
  input.addEventListener("input",()=>{
   if(!changed)remember();
   changed=true;
   adjust(axis,input.valueAsNumber-(state[key]||zero)[axis]);
  });
  const finish=()=>{changed=false};
  input.addEventListener("change",finish);
  input.addEventListener("blur",finish);
  const plus=button(row,"＋",()=>move(.1));
  minus.setAttribute("aria-label",label+" −0.1 mm");plus.setAttribute("aria-label",label+" ＋0.1 mm");
  return {row,input,minus,plus,value:element("span",row)};
 });
 function keys(){return Object.keys(guides[group].points)}
 function remember(){
  const h=histories[group];
  h.push(Object.fromEntries(keys().filter(k=>state[k]).map(k=>[k,state[k]])));
  if(h.length>40)h.shift();
 }
 function notify(){refresh();onChange({...state})}
 function adjust(axis,step){
  const v=[...(state[key]||zero)];
  v[axis]+=step;commit(v);
 }
 function commit(next,gesture){
  const v=pointLimits(key).map((limit,i)=>Math.max(-limit,Math.min(limit,Math.round(next[i]*10)/10))||0);
  if(v.every((n,i)=>n===(state[key]||zero)[i]))return false;
  if(gesture&&!gesture.changed){remember();gesture.changed=true;}
  if(v.some(Boolean))state[key]=v;else delete state[key];
  notify();
  return true;
 }
 // Both views share the same sparse offsets, selection and per-part history.
 // Direct dragging is relative to the pressed point, even after a limit is hit.
 panel.pointSelection=()=>({key,label:labels.get(key),group});
 panel.pointLabel=k=>labels.get(k)||"";
 panel.beginPoint=k=>{
  if(drag||!Object.hasOwn(guides[group].points,k))return false;
  key=k;
  drag={direct:true,base:state[key]||zero,changed:false};
  refresh();
  return true;
 };
 panel.movePoint=delta=>{
  if(!drag?.direct||delta?.length!==3||!axes.every((_,i)=>Number.isFinite(delta[i])))return false;
  return commit(drag.base.map((n,i)=>n+delta[i]),drag);
 };
 panel.endPoint=()=>{if(drag?.direct)drag=null;};
 panel.showChart=()=>{if(!expanded)setChart(true);};
 function position(k,sign=1,neutral=false){
  const {scale,points:map}=guides[group], [,x,y,a,b]=map[k];
  let [dx,dy]=neutral?zero:(state[k]||zero);
  // A new midpoint follows its adjacent anchors in the actual mesh.
  if(a&&!neutral){
   const left=state[a]||zero,right=state[b]||zero;
   dx+=(left[0]+right[0])*.5;dy+=(left[1]+right[1])*.5;
  }
  return [170+sign*(x-170+scale*dx),y-scale*dy];
 }
 function refresh(){
  picker.value=key;
  const label=guides[group].points[key][0];
  const help=expanded?"模式図の点をドラッグ":direct?"顔の点をドラッグ":"点を選んで調整";
  hint.textContent=(picker.selectedIndex+1)+"/"+picker.length+"　"+label+"\n"+help+"・左右連動 / mm";
  svg.setAttribute("aria-label",guides[group].label+"の模式図、"+label+"を選択中。矢印キーで調整");
  for(const [id,b] of Object.entries(groups))
   b.toggleAttribute("data-edited",Object.keys(guides[id].points).some(k=>state[k]));
  undo.disabled=!histories[group].length;
  reset.disabled=!keys().some(k=>state[k]);
  const limits=pointLimits(key);
  rows.forEach(({row,input,minus,plus,value},axis)=>{
   const limit=limits[axis],n=(state[key]||zero)[axis];
   row.hidden=!limit;
   if(!limit)return;
   input.min=-limit;input.max=limit;input.value=n;
   value.textContent=(n>0?"+":"")+n.toFixed(1);
   minus.disabled=n<=-limit;plus.disabled=n>=limit;
  });
  if(key!==selected){selected=key;onSelect?.(panel.pointSelection());}
  if(!expanded)return;
  svg.replaceChildren();markers=[];
  const {height}=guides[group];
  let grid="";
  for(let x=10;x<=340;x+=20)grid+="M"+x+" 0V"+height;
  for(let y=10;y<=height;y+=20)grid+="M0 "+y+"H340";
  draw("path",{d:grid,stroke:"#173647"});
  if(guides[group].paired)draw("path",{d:"M170 0V"+height,stroke:"#426577","stroke-dasharray":"4 4"});
  context(group,draw);
  draw("path",{d:outline(group,(k,s)=>position(k,s,true)),fill:"none",stroke:"#608397","stroke-dasharray":"3 4","stroke-width":1.5});
  draw("path",{d:outline(group,position),fill:"none",stroke:"#87dfd7","stroke-width":2,"stroke-linecap":"round"});
  for(const k of [...keys().filter(k=>k!==key),key]){
   const mirrored=guides[group].paired&&guides[group].points[k][1]!==170;
   for(const sign of mirrored?[-1,1]:[1]){
    const [x,y]=position(k,sign),active=k===key;
    markers.push({k,x,y,sign});
    if(active)draw("circle",{cx:x,cy:y,r:13,fill:"#ffd38830",stroke:"#ffcf86"});
    draw("circle",{"data-point":k,cx:x,cy:y,r:active?7:5.2,stroke:active?"#fff0cb":"#8be9dd","stroke-width":2,
     fill:active?"#ffbd69":state[k]?"#4ac6be":"#102b3c"});
   }
  }
 }
 function switchPart(){
  drag=null;
  const guide=guides[group];
  for(const [id,b] of Object.entries(groups))b.setAttribute("aria-pressed",String(id===group));
  svg.setAttribute("viewBox","0 0 340 "+guide.height);
  picker.replaceChildren();
  for(const k of keys())picker.add(new Option(guide.points[k][0],k));
  setChart(expanded);
 }
 function local(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
 svg.addEventListener("keydown",e=>{
  const arrows={ArrowRight:[0,.1],ArrowLeft:[0,-.1],ArrowUp:[1,.1],ArrowDown:[1,-.1]};
  if(!Object.hasOwn(arrows,e.key))return;
  e.preventDefault();
  const [axis,step]=arrows[e.key];
  const v=[...(state[key]||zero)];
  v[axis]+=step;commit(v,{changed:false});
 });
 svg.addEventListener("pointerdown",e=>{
  if(drag||e.button!==0)return;
  const p=local(e);
  let best,dist=21/svg.getScreenCTM().a;
  for(const marker of markers){
   const d=Math.hypot(marker.x-p.x,marker.y-p.y);
   if(d<dist){dist=d;best=marker;}
  }
  if(!best)return;
  e.preventDefault();key=best.k;
  svg.setPointerCapture(e.pointerId);
  drag={p,id:e.pointerId,sign:best.sign,base:state[key]||zero,changed:false};
  refresh();
 });
 svg.addEventListener("pointermove",e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const p=local(e),scale=guides[group].scale;
  const [x,y,z]=drag.base;
  commit([x+drag.sign*(p.x-drag.p.x)/scale,y-(p.y-drag.p.y)/scale,z],drag);
 });
 for(const event of ["pointerup","pointercancel","lostpointercapture"])svg.addEventListener(event,e=>{
  if(drag?.id===e.pointerId)drag=null;
 });
 switchPart();
 return panel;
}
