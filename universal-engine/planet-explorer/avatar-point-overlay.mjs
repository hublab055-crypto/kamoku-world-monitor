import {avatarPointAnchors} from "./avatar-point-anchors.mjs?v=points3";
import {pointLimits} from "./avatar-point-data.mjs?v=points3";

// Screen X = local X cos(yaw) - local Z sin(yaw). Paired offsets are
// stored as outward displacements; screen Y and model Y have opposite signs.
export function dragOffset({key,sign,angle,pixels},dx,dy){
 const [width,,depth]=pointLimits(key);
 const c=Math.cos(angle),s=Math.sin(angle);
 return [width&&c>.1?sign*c*dx/pixels:0,-dy/pixels,depth?-s*dx/pixels:0];
}
export function projectPoints(anchors,coords,first,width,height,angle,scale,focal){
 const positions=[];
 const cutoff=anchors[0]?.key.startsWith("contour") ? .22 : .65;
 const hideFar=Math.abs(angle)>cutoff;
 for(const {key,index,index2=index,t=0,sign} of anchors){
  if(hideFar&&sign&&sign!==Math.sign(angle))continue;
  const a=4*(index-first),b=4*(index2-first);
  const component=i=>coords[a+i]*(1-t)+coords[b+i]*t;
  const w=component(3);
  if(!(w>0)||Math.abs(component(2))>w)continue;
  const x=(1+component(0)/w)*width/2,y=(1-component(1)/w)*height/2;
  if(x>=0&&x<=width&&y>=0&&y<=height)
   positions.push({key,sign,x,y,angle,pixels:height*.5*focal*scale*.001/w});
 }
 return positions;
}

// Read just one range from the active face draw. Reusing the same VAO,
// uniforms and vertex program includes the fitted head, skin, jaw and lids.
function pointReader(){
 let gl,buffer,data;
 function dispose(){
  if(buffer)gl.deleteBuffer(buffer);
  gl=buffer=data=null;
 }
 function read(context,anchors){
  let first=Infinity,last=0;
  for(const a of anchors){first=Math.min(first,a.index);last=Math.max(last,a.index2??a.index);}
  const count=last-first+1;
  if(gl!==context){dispose();gl=context;buffer=gl.createBuffer();}
  const target=gl.TRANSFORM_FEEDBACK_BUFFER;
  gl.bindBuffer(target,buffer);
  try{
   if(!data||data.length<4*count){
    data=new Float32Array(4*count);
    gl.bufferData(target,data.byteLength,gl.DYNAMIC_READ);
   }
   gl.bindBufferBase(target,0,buffer);
   gl.enable(gl.RASTERIZER_DISCARD);
   try{
    gl.beginTransformFeedback(gl.POINTS);
    try{gl.drawArrays(gl.POINTS,first,count);}
    finally{gl.endTransformFeedback();}
   }finally{
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.bindBufferBase(target,0,null);
   }
   gl.bindBuffer(target,buffer);
   gl.getBufferSubData(target,0,data,0,4*count);
  }finally{gl.bindBuffer(target,null);}
  return {coords:data,first};
 }
 return {read,dispose};
}

export function createPointOverlay(canvas,{panel,freeze,redraw}){
 const ns="http://www.w3.org/2000/svg";
 const svg=document.createElementNS(ns,"svg");
 svg.classList.add("point-overlay");svg.setAttribute("aria-hidden","true");
 canvas.after(svg);
 const reader=pointReader(),dots=new Map();
 let positions=[],drag=null,found=false;
 function highlight(){
  const key=panel()?.pointSelection().key;
  for(const dot of dots.values()){
   const chosen=key===dot.dataset.key;
   dot.classList.toggle("chosen",chosen);
   dot.setAttribute("r",chosen?4.7:2.9);
   if(chosen)svg.append(dot);
  }
 }
 function paint(width,height){
  svg.setAttribute("viewBox","0 0 "+width+" "+height);
  svg.style.height=height+"px";
  const visible=new Set();
  for(const p of positions){
   const id=p.key+p.sign;
   visible.add(id);
   let dot=dots.get(id);
   if(!dot){
    dot=document.createElementNS(ns,"circle");
    dot.dataset.key=p.key;dot.dataset.sign=p.sign;
    dots.set(id,dot);svg.append(dot);
   }
   dot.setAttribute("cx",p.x);dot.setAttribute("cy",p.y);
  }
  for(const [id,dot] of dots)if(!visible.has(id)){dot.remove();dots.delete(id);}
  highlight();
 }
 function clear(){
  positions=[];dots.clear();svg.replaceChildren();
  canvas.style.removeProperty("cursor");
 }
 function capture(group,angle,scale,focal){
  found=false;
  const width=canvas.clientWidth,height=canvas.clientHeight;
  return (gl,source)=>{
   const anchors=avatarPointAnchors(source,group);
   if(!anchors.length||found)return;
   const {coords,first}=reader.read(gl,anchors);
   if(!(coords[3]>0))return;
   found=true;
   positions=projectPoints(anchors,coords,first,width,height,angle,scale,focal);
   paint(width,height);
  };
 }
 function nearest(e){
  const rect=canvas.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  let best=null,distance=e.pointerType==="touch"?16:10;
  const selected=panel()?.pointSelection().key;
  for(const p of positions){
   const d=Math.hypot(x-p.x,y-p.y);
   // When the eye is shut two lid stops coincide. Prefer the point
   // explicitly chosen in the list within the highlighted disk.
   if(p.key===selected&&d<3)return p;
   if(d<distance){
    best=p;distance=d;
   }
  }
  return best;
 }
 function stop(e){e.stopImmediatePropagation();e.preventDefault();}
 function end(e){
  if(!drag||e&&e.pointerId!==drag.id)return;
  if(e)stop(e);
  panel()?.endPoint();
  drag=null;freeze(false);canvas.style.removeProperty("cursor");
  redraw();
 }
 canvas.addEventListener("pointerdown",e=>{
  if(drag){stop(e);return;}
  if(e.button!==0||!e.isPrimary||!positions.length)return;
  const hit=nearest(e);
  if(!hit||!panel().beginPoint(hit.key))return;
  stop(e);
  canvas.setPointerCapture(e.pointerId);
  drag={...hit,id:e.pointerId,startX:e.clientX,startY:e.clientY,
   pixels:Math.max(e.pointerType==="touch"?6:2,hit.pixels)};
  freeze(true);highlight();canvas.style.cursor="grabbing";
 },true);
 canvas.addEventListener("pointermove",e=>{
  if(!drag){
   if(positions.length&&e.pointerType==="mouse"&&!e.buttons)
    canvas.style.cursor=nearest(e)?"move":"grab";
   return;
  }
  if(e.pointerId!==drag.id)return;
  stop(e);
  panel().movePoint(dragOffset(drag,e.clientX-drag.startX,e.clientY-drag.startY));
 },true);
 for(const name of ["pointerup","pointercancel","lostpointercapture"])
  canvas.addEventListener(name,end,true);
 return {element:svg,capture,clear,highlight,get found(){return found;},get dragging(){return !!drag;},
  dispose(){end();clear();reader.dispose();}};
}
