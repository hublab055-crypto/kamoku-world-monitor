import {GANTRY_STATIONS,sourceItems} from "./gantry-cargo.mjs?v=20261231-bridge-decisions";

// Keep only identity and marker coordinates. Re-read the live object at pickup.
export function transportTargets(model,ledger){
 const result=[];
 function add(station,p,y,group=null){
  const id=p.id,ids=group?.map(v=>v.id).sort(),key=JSON.stringify([station,id,ids]);
  const name=p.name||"部品",count=ids?.length??1;
  const label=GANTRY_STATIONS[station].label+" · "+name+(count>1?"（締結 "+count+"点）":"")+" #"+id.slice(-6);
  result.push({key,id,station,label,hookOnly:!!group,point:[p.x,y,p.z]});
 }
 const seen=new Set();
 for(const p of model.floor.parts){
  if(seen.has(p.id))continue;
  const group=model.floor.group(p.id);
  for(const member of group)seen.add(member.id);
  add("floor",p,p.y+p.h/2,p.stock&&group.length===1?null:group);
 }
 for(const station of ["service","assembly","machine","shelf"]){
  for(const p of sourceItems(model,ledger,station)){
   // Machine marker refers to the station. The receiver checks table state again.
   add(station,p,station==="machine"?1.05:station==="service"?p.y+.05:p.y);
  }
 }
 return result;
}
export function resolveTarget(model,ledger,key){
 return transportTargets(model,ledger).find(t=>t.key===key)??null;
}
export function installTargetMarkers(container,choose){
 const markers=new Map();
 return function draw(project,targets,selected){
  const visible=new Set();
  if(project)targets.forEach((target,i)=>{
   if(!target.point.every(Number.isFinite))return;
   const p=project(target.point);
   if(!p?.onScreen||![p.u,p.v].every(Number.isFinite))return;
   visible.add(target.key);
   let button=markers.get(target.key);
   if(!button){
    button=document.createElement("button");button.type="button";
    button.style.cssText="position:absolute;transform:translate(-50%,-50%);width:34px;height:34px;padding:0;border-radius:50%;border:2px solid white;touch-action:manipulation;pointer-events:auto;font-weight:bold";
    button.onpointerdown=e=>e.stopPropagation();
    button.onclick=e=>{e.stopPropagation();choose(target.key);};
    markers.set(target.key,button);container.append(button);
   }
   const active=target.key===selected;
   button.style.left=p.u*100+"%";button.style.top=p.v*100+"%";
   button.style.zIndex=active?"11":"10";
   button.style.background=active?"#ffce54":"#10354fee";button.style.color=active?"#142332":"white";
   button.setAttribute("aria-pressed",String(active));
   button.title=target.label;button.setAttribute("aria-label",target.label);
   const text=String(i+1);if(button.textContent!==text)button.textContent=text;
  });
  for(const [key,b] of markers)if(!visible.has(key)){b.remove();markers.delete(key);}
 };
}
