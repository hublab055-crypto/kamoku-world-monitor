// Fixed radial stylus along machine +Y, in the C-local cross section.
// Intersect the rotating ray with actual half-open stock grid runs.
const TAU=Math.PI*2,EPS=1e-10;
function slab(lo,hi,o,d){if(Math.abs(d)<EPS)return o>=lo-EPS&&o<=hi+EPS?[-Infinity,Infinity]:null;const a=(lo-o)/d,b=(hi-o)/d;return [Math.min(a,b),Math.max(a,b)];}
export function radialContact(m,axial,angle){
 if(!m?.grid||m.precision||m.empty||![axial,angle].every(Number.isFinite))return null;
 const g=m.grid,x=g.cell(axial);if(x<0)return null;const a=angle*TAU/360,dy=Math.cos(a),dz=-Math.sin(a),[oy,oz]=(m.stockOffset??[0,0]).map(v=>-v);let max=-Infinity;
 for(let y=0;y<g.n;y++){const ys=slab(g.edge(y),g.edge(y+1),oy,dy);if(!ys)continue;const row=m.columns[g.idx(x,y)]??[];for(let i=0;i<row.length;i+=2){const zs=slab(g.edge(row[i]),g.edge(row[i+1]),oz,dz);if(!zs)continue;const lo=Math.max(0,ys[0],zs[0]),hi=Math.min(ys[1],zs[1]);if(hi>=lo-EPS&&Number.isFinite(hi)&&hi>max)max=hi;}}
 return Number.isFinite(max)?max:null;
}
export function recordRunout(g,angle,reading){const bin=((Math.round(angle/5)%72)+72)%72;const s=g.samples[bin];g.samples[bin]=s?[Math.min(s[0],reading),Math.max(s[1],reading)]:[reading,reading];}
export function runoutSummary(g){const samples=Object.values(g.samples),coverage=samples.length,min=coverage?Math.min(...samples.map(s=>s[0])):null,max=coverage?Math.max(...samples.map(s=>s[1])):null;return {reading:g.reading===null?null:g.reading-g.zero,min:min===null?null:min-g.zero,max:max===null?null:max-g.zero,tir:min===null?null:max-min,coverage,complete:coverage===72};}
