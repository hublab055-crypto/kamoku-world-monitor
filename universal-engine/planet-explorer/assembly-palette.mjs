import {boreFeature} from "./workshop-joints.mjs?v=20261222-walk-clearance";
import {worldPartPoint} from "./assembly-pose.mjs";
import {threadSpec} from "./workshop-threads.mjs?v=20261205-fasteners";
const boreCache=new WeakMap();
function cachedBore(stock){if(!stock)return null;if(!boreCache.has(stock)){let value=null;try{value=boreFeature(stock);}catch{}boreCache.set(stock,value);}return boreCache.get(stock);}
export function boltCandidates(parts,joints,role,diameter,exclude=null){
 const spec=threadSpec(diameter);if(!spec)return [];
 return parts.filter(p=>{
  if(p.id===exclude||p.orientation||p.shaftUpright||p.workpiece?.kind!=="mill"||joints.some(j=>j.fastenerId&&[j.a,j.b,j.fastenerId].includes(p.id)))return false;
  if(role==="base")return p.workpiece.threadedHole?.name===spec.name;
  const hole=cachedBore(p.workpiece);return !!hole&&hole.diameter>diameter&&hole.diameter<diameter*1.7*Math.cos(Math.PI/6)&&Math.abs(hole.length-p.height*1000)<1e-5;
 });
}
export function boltGhostAxis(station,p,role){
 const depth=role==="base"?Math.min(p.height,(p.workpiece?.threadedHole?.depth??p.height*1000)/1000):p.height;
 const tip=p.height/2,extension=Math.max(.012,Math.min(.045,p.height*.35));
 const point=y=>{const a=worldPartPoint(p,[0,y,0]);return [a[0]+station.x,a[1]+station.top+.005,a[2]+station.z];};
 return {id:p.id,line:[point(tip-depth-extension),point(tip+extension)],point:point(tip),label:role==="base"?"タップ穴":role==="moving"?"通し穴":"ボルト"};
}
export function disassemblyTargets(parts,joints){return parts.filter(p=>p.fastener&&joints.some(j=>j.fastenerId===p.id));}
export function verticalSwipe(dy,height){return Number.isFinite(dy)&&height>0?{y:-dy/height*.45}:null;}
export function zoomFactor(value){return Math.max(1,Math.min(4,Number.isFinite(value)?value:1));}
const paths={
 revolute:'<ellipse cx="12" cy="12" rx="4" ry="8"/><path d="M1 12h22M5 5a9 9 0 0 1 13 0m-4 0h4V1"/>',
 cylindrical:'<ellipse cx="12" cy="12" rx="4" ry="8"/><path d="M1 12h22M5 9l-4 3 4 3m14-6 4 3-4 3M8 4a7 7 0 0 1 8 0"/>',
 pick:'<circle cx="12" cy="12" r="6"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
 xy:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
 z:'<path d="M12 2v20M8 6l4-4 4 4M8 18l4 4 4-4"/><path d="M3 12h3m12 0h3"/>',
 spin:'<path d="M20 9a8 8 0 1 0 0 6M20 3v6h-6"/>',
 face:'<path d="m2 5 8 3v12l-8-3zM14 8l8-3v12l-8 3zM10 14h4"/>',
 bore:'<ellipse cx="7" cy="12" rx="4" ry="6"/><ellipse cx="17" cy="12" rx="4" ry="6"/><path d="M1 12h22" stroke-dasharray="2 2"/>',
 shaft:'<ellipse cx="6" cy="12" rx="4" ry="6"/><path d="M11 9h11v6H11M1 12h21" stroke-dasharray="2 2"/>',
 fasten:'<path d="m8 3 8 0 3 4-3 4H8L5 7zM10 11v10h4V11M10 14l4 2m-4 1 4 2"/>',
 unfasten:'<path d="M6 3h8l3 4-3 4H6L3 7zM8 11v9h4v-9M18 15h5m-3-3 3 3-3 3"/>',
 slide:'<path d="M3 9h18v6H3zM6 5 2 9m16 10 4-4"/>',
 plus:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
 minus:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/>',
 home:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 clear:'<path d="m5 5 14 14M19 5 5 19"/>',
 shelf:'<path d="M3 3h18v18H3zM3 12h18M8 7h8m-4 9v3"/>',
 level:'<path d="M3 17h18M6 13l6-7 6 7z"/>',
 detail:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
 names:'<path d="M3 6h18v12H3zM7 15l3-6 3 6m-5-2h4m3-2h3"/>'
};
export function assemblyIcon(name){return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]??paths.detail)+'</svg>';}
export function iconButton(attr,icon,label,extra=""){return '<button type="button" '+attr+' title="'+label+'" aria-label="'+label+'" '+extra+' style="min-width:32px;min-height:32px;display:inline-flex;align-items:center;justify-content:center;padding:3px">'+assemblyIcon(icon)+'</button>';}
