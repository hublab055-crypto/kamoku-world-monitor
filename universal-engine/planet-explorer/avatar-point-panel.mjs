import {pointLimits} from "./avatar-point-data.mjs?v=points1";

// Front-view guides in mm. Store deltas only so existing face proportions
// and expressions stay independent of the guide's neutral shape.
const guides={
 eye:{label:"目",first:"eyeUpper",scale:7,origin:[-96,84],height:158,points:{
  eyeInner:["目頭",18,-4],eyeUpperIn:["上まぶた・内",30,8],eyeUpper:["上まぶた・中央",40,8],
  eyeUpperOut:["上まぶた・外",50,5],eyeOuter:["目尻",58,0],eyeLowerOut:["下まぶた・外",48,-5],
  eyeLower:["下まぶた・中央",38,-6],eyeLowerIn:["下まぶた・内",29,-6]
 }},
 nose:{label:"鼻",first:"noseTip",scale:2.8,origin:[170,21],height:216,points:{
  noseRoot:["鼻根",0,0],noseBridge:["鼻筋",0,-22],noseTip:["鼻先",0,-44],noseWing:["小鼻",22,-51],
  nostrilOuter:["鼻孔・外",14,-58],nostrilInner:["鼻孔・内",6,-56],noseBase:["鼻柱の下",0,-62]
 }},
 lip:{label:"唇",first:"lipBow",scale:5,origin:[170,78],height:174,points:{
  lipCenterTop:["上唇・中央",0,7],lipBow:["上唇の山",6,10],lipUpperSide:["上唇・外",16,3],
  lipCorner:["口角",26,-5],lipLowerSide:["下唇・外",16,-9],lipBottom:["下唇・中央",0,-14],lipSeam:["唇の合わせ目",0,0]
 }}
};
const css=`
.ue-point-panel{display:grid;gap:6px;min-width:0;line-height:1.4;color:#d9f4fa;font-size:12px}
.ue-point-panel .pp-tabs,.ue-point-panel .pp-tools,.ue-point-panel .pp-axis{display:grid;align-items:center;gap:5px}
.ue-point-panel .pp-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}
.ue-point-panel .pp-tools{grid-template-columns:minmax(0,1fr) auto auto}
.ue-point-panel .pp-axis{grid-template-columns:2.3em 32px minmax(40px,1fr) 32px 3.3em}
.ue-point-panel .pp-axis[hidden]{display:none}
.ue-point-panel .pp-chart{display:block;width:100%;height:auto;max-height:220px;touch-action:none;user-select:none;border-radius:9px;background:#091f2d;box-shadow:inset 0 0 0 1px #345465;cursor:crosshair}
.ue-point-panel .pp-hint{margin:0;color:#b5d4dc;font-size:11px;text-align:center}
.ue-point-panel .pp-axis span:last-child{color:#9df2de;text-align:right;font-variant-numeric:tabular-nums}
#avatar-v10-dialog .ue-point-panel :is(button,select){min-width:0;max-width:none;min-height:34px;line-height:1.1;padding:4px 6px;font-size:12px;background:#19384b;border:1px solid #42657b;touch-action:manipulation}
#avatar-v10-dialog .ue-point-panel button[aria-pressed=true]{background:#1c5c62;border-color:#75dccc;color:#e4fff8;font-weight:700}
#avatar-v10-dialog .ue-point-panel button:disabled{opacity:.46}
#avatar-v10-dialog .ue-point-panel .pp-axis button{font-size:18px;padding:0;line-height:1}
#avatar-v10-dialog .ue-point-panel input[type=range]{width:100%;min-width:0;height:30px;margin:0;cursor:pointer;accent-color:#6dd8c8}
@media(max-width:540px){#avatar-v10-dialog .ue-point-panel select{font-size:16px}}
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
 if(group==="eye")return curve(["eyeInner","eyeUpperIn","eyeUpper","eyeUpperOut","eyeOuter"].map(k=>at(k)))+
  curve(["eyeInner","eyeLowerIn","eyeLower","eyeLowerOut","eyeOuter"].map(k=>at(k)));
 const sides=fn=>[-1,1].map(fn).join(" ");
 if(group==="lip"){
  const paired=(a,b,c)=>curve([at(c,-1),at(b,-1),at(a),at(b),at(c)]);
  return curve([at("lipCorner",-1),at("lipUpperSide",-1),at("lipBow",-1),at("lipCenterTop"),
   at("lipBow"),at("lipUpperSide"),at("lipCorner")])+paired("lipBottom","lipLowerSide","lipCorner")+
   curve([at("lipCorner",-1),at("lipSeam"),at("lipCorner")]);
 }
 const root=at("noseRoot"),bridge=at("noseBridge"),tip=at("noseTip"),base=at("noseBase");
 return curve([root,bridge,tip,base])+sides(s=>{
  const wing=at("noseWing",s),outer=at("nostrilOuter",s),inner=at("nostrilInner",s);
  const shift=(p,x,y)=>[p[0]+s*x,p[1]+y];
  return curve([shift(root,32,-1),shift(bridge,20,0),shift(tip,34,-9),shift(wing,-8,-17),wing,shift(outer,9,5),outer])+
   curve([shift(tip,21,-5),shift(tip,13,3),tip])+
   " M"+outer+" C"+shift(outer,0,-12)+" "+shift(inner,3,-10)+" "+inner+
   " Q"+shift(inner,4,6)+" "+outer+" M"+inner+" Q"+shift(base,9,2)+" "+base;
 });
}
const axes=["左右","上下","奥行"];
const zero=[0,0,0];
export function createPointPanel({points={},onChange,onGroup,group="eye"}){
 if(!Object.hasOwn(guides,group))group="eye";
 let state={...points},key=guides[group].first,drag=null,markers=[];
 const histories={eye:[],nose:[],lip:[]};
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
 svg.setAttribute("class","pp-chart");svg.setAttribute("role","img");
 panel.append(svg);
 function draw(tag,attrs){
  const item=document.createElementNS(svg.namespaceURI,tag);
  for(const [name,value] of Object.entries(attrs))item.setAttribute(name,value);
  svg.append(item);return item;
 }
 element("p",panel,"pp-hint","輪郭の模式図 · 点をドラッグ／左右連動 · 単位 mm");
 const tools=element("div",panel,"pp-tools");
 const picker=element("select",tools);picker.setAttribute("aria-label","編集する点");
 picker.addEventListener("change",()=>{key=picker.value;refresh();});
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
  const v=pointLimits(key).map((limit,i)=>Math.max(-limit,Math.min(limit,Math.round(next[i]*10)/10)));
  if(v.every((n,i)=>n===(state[key]||zero)[i]))return;
  if(gesture&&!gesture.changed){remember();gesture.changed=true;}
  if(v.some(Boolean))state[key]=v;else delete state[key];
  notify();
 }
 function position(k,sign=1,neutral=false){
  const {origin,scale,points:map}=guides[group], [,x,y]=map[k];
  const [dx,dy]=neutral?zero:(state[k]||zero);
  return [origin[0]+sign*scale*(x+dx),origin[1]-scale*(y+dy)];
 }
 function refresh(){
  picker.value=key;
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
  svg.replaceChildren();markers=[];
  const {height}=guides[group];
  let grid="";
  for(let x=10;x<=340;x+=20)grid+="M"+x+" 0V"+height;
  for(let y=10;y<=height;y+=20)grid+="M0 "+y+"H340";
  draw("path",{d:grid,stroke:"#173647"});
  draw("path",{d:"M170 0V"+height,stroke:"#426577","stroke-dasharray":"4 4"});
  if(group==="eye"){
   draw("circle",{cx:170,cy:84,r:35,fill:"#1b4852",stroke:"#326471"});
   draw("circle",{cx:170,cy:84,r:15,fill:"#081823"});
   draw("circle",{cx:159,cy:70,r:4,fill:"#8cc2c8"});
  }
  draw("path",{d:outline(group,(k,s)=>position(k,s,true)),fill:"none",stroke:"#608397","stroke-dasharray":"3 4","stroke-width":1.5});
  draw("path",{d:outline(group,position),fill:"none",stroke:"#87dfd7","stroke-width":2,"stroke-linecap":"round"});
  for(const k of keys()){
   const mirrored=group!=="eye"&&guides[group].points[k][1]!==0;
   for(const sign of mirrored?[-1,1]:[1]){
    const [x,y]=position(k,sign),active=k===key;
    markers.push({k,x,y,sign});
    if(active)draw("circle",{cx:x,cy:y,r:13,fill:"#ffd38830",stroke:"#ffcf86"});
    draw("circle",{cx:x,cy:y,r:active?7:5.6,stroke:active?"#fff0cb":"#8be9dd","stroke-width":2,
     fill:active?"#ffbd69":state[k]?"#4ac6be":"#102b3c"});
   }
  }
 }
 function switchPart(){
  drag=null;
  const guide=guides[group];
  for(const [id,b] of Object.entries(groups))b.setAttribute("aria-pressed",String(id===group));
  svg.setAttribute("viewBox","0 0 340 "+guide.height);
  svg.setAttribute("aria-label",guide.label+"の輪郭図");
  picker.replaceChildren();
  for(const k of keys())picker.add(new Option(guide.points[k][0],k));
  refresh();
 }
 function local(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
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
