// Independent G54 XY polylines. Raised line art is subtractive: mill background
// while leaving a band of original material around each sketched segment.
const check=(ok,m)=>{if(!ok)throw Error(m);},finite=Number.isFinite;
export function sketchStrokes(strokes){
 check(Array.isArray(strokes)&&strokes.length>=1&&strokes.length<=128,"スケッチは1～128本");
 let count=0;
 return strokes.map(line=>{
  check(Array.isArray(line)&&line.length>=2,"線は2点以上");
  const out=[];
  for(const p of line){check(Array.isArray(p)&&p.length===2&&p.every(v=>finite(v)&&Math.abs(v)<=300),"スケッチ座標不正");if(!out.length||Math.hypot(p[0]-out.at(-1)[0],p[1]-out.at(-1)[1])>1e-8)out.push([...p]);}
  count+=out.length;check(out.length>=2&&count<=4000,"スケッチ点数上限4000");return out;
 });
}
// Horizontal slice of a capsule: two endpoint discs and the central rectangle.
function capsuleSlice(a,b,y,r){
 const intervals=[];
 for(const p of [a,b]){const d=y-p[1];if(Math.abs(d)<=r){const w=Math.sqrt(Math.max(0,r*r-d*d));intervals.push([p[0]-w,p[0]+w]);}}
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
 if(len>1e-9){const nx=-dy*r/len,ny=dx*r/len,poly=[[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]],xs=[];
  for(let i=0;i<4;i++){const u=poly[i],v=poly[(i+1)%4];if(y<Math.min(u[1],v[1])||y>Math.max(u[1],v[1]))continue;if(Math.abs(u[1]-v[1])<1e-12)xs.push(u[0],v[0]);else xs.push(u[0]+(v[0]-u[0])*(y-u[1])/(v[1]-u[1]));}
  if(xs.length)intervals.push([Math.min(...xs),Math.max(...xs)]);
 }
 return intervals;
}
export function sketchPaths(o,r){
 const nominalPaths=sketchStrokes(o.strokes);
 if(o.kind==="sketchGroove")return {paths:nominalPaths,nominalPaths};
 const w=o.width,h=o.height,band=o.band,step=o.stepover;
 check([w,h,band,step,r].every(finite)&&w>2*r&&h>2*r&&w<=600&&h<=400&&band>0&&band<=Math.min(w,h)&&step>0&&step<=r,"浮彫り範囲・線幅・径方向切込みを確認");
 check(nominalPaths.every(line=>line.every(([x,y])=>Math.abs(x)+band/2<=w/2+1e-8&&Math.abs(y)+band/2<=h/2+1e-8)),"浮彫り線が加工範囲外");
 const xmin=-w/2+r,xmax=w/2-r,ymin=-h/2+r,ymax=h/2-r,n=Math.max(1,Math.ceil((ymax-ymin)/step)),clear=band/2+r+1e-6,paths=[];
 const segments=nominalPaths.flatMap(line=>line.slice(1).map((b,i)=>[line[i],b]));
 check(n<=1500&&(n+1)*segments.length<=1500000,"浮彫り計算量上限：加工範囲または点数を減らしてください");
 for(let i=0;i<=n;i++){
  const y=ymin+(ymax-ymin)*i/n,blocked=[];
  for(const [a,b] of segments){if(y<Math.min(a[1],b[1])-clear||y>Math.max(a[1],b[1])+clear)continue;for(const [l,h] of capsuleSlice(a,b,y,clear)){if(h>xmin&&l<xmax)blocked.push([Math.max(xmin,l),Math.min(xmax,h)]);}}
  blocked.sort((a,b)=>a[0]-b[0]);let cursor=xmin;const spans=[];
  for(const [l,h] of blocked){if(l>cursor+1e-7)spans.push([cursor,l]);cursor=Math.max(cursor,h);}
  if(cursor<xmax-1e-7)spans.push([cursor,xmax]);
  if(i%2)spans.reverse();
  for(const [l,h] of spans){paths.push(i%2?[[h,y],[l,y]]:[[l,y],[h,y]]);check(paths.length<=4000,"浮彫り経路数上限");}
 }
 check(paths.length,"工具が入る背景領域がありません");
 return {paths,nominalPaths};
}
