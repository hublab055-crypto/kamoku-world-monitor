// Closed polygon profile compensation, in G54 mm. Reject inaccessible corners
// and overlapping contours instead of silently gouging a nominal part.
const eps=1e-8,check=(v,m)=>{if(!v)throw Error(m);};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],dist=(a,b)=>Math.hypot(...sub(a,b));
const area=p=>p.reduce((s,a,i)=>s+cross(a,p[(i+1)%p.length]),0)/2;
const edges=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
function pointSeg(p,a,b){const v=sub(b,a),d=dot(v,v),t=d?Math.max(0,Math.min(1,dot(sub(p,a),v)/d)):0;return Math.hypot(p[0]-a[0]-t*v[0],p[1]-a[1]-t*v[1]);}
function boxesApart(a,b,c,d,r=0){return Math.max(a[0],b[0])+r<Math.min(c[0],d[0])||Math.max(c[0],d[0])+r<Math.min(a[0],b[0])||Math.max(a[1],b[1])+r<Math.min(c[1],d[1])||Math.max(c[1],d[1])+r<Math.min(a[1],b[1]);}
function intersect(a,b,c,d){if(boxesApart(a,b,c,d,eps))return false;const ab=sub(b,a),cd=sub(d,c),u=cross(ab,sub(c,a)),v=cross(ab,sub(d,a)),w=cross(cd,sub(a,c)),z=cross(cd,sub(b,c));return (u*v<0&&w*z<0)||pointSeg(a,c,d)<eps||pointSeg(b,c,d)<eps||pointSeg(c,a,b)<eps||pointSeg(d,a,b)<eps;}
function gap(a,b,c,d){if(intersect(a,b,c,d))return 0;return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));}
function contains(p,q){let hit=false;for(const [a,b] of edges(p)){if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function simple(p){const es=edges(p),n=es.length;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(intersect(...es[i],...es[j]))return false;}return true;}
function closed(line){check(line.length>=4&&dist(line[0],line.at(-1))<1e-5,"輪郭加工は閉じた線のみ（円・矩形・部品輪郭）");const p=line.slice(0,-1);check(p.length>=3&&Math.abs(area(p))>eps&&simple(p),"輪郭の自己交差・面積を確認");return p;}
function offset(p,r,outside){
 const sign=Math.sign(area(p))*(outside?1:-1),n=p.length,normal=(a,b)=>{const [x,y]=sub(b,a),l=Math.hypot(x,y);check(l>eps,"輪郭に短すぎる線分");return [sign*y/l,-sign*x/l];};
 const out=p.map((b,i)=>{const a=p[(i+n-1)%n],c=p[(i+1)%n],u=normal(a,b),v=normal(b,c),den=1+dot(u,v);check(den>1e-5,"輪郭の折返しを確認");const q=[b[0]+r*(u[0]+v[0])/den,b[1]+r*(u[1]+v[1])/den];check(dist(q,b)<=12*r&&q.every(x=>Number.isFinite(x)&&Math.abs(x)<=300),"鋭角または工具径が大きすぎます");return q;});
 check(simple(out)&&Math.sign(area(out))===Math.sign(area(p)),"工具が入らない輪郭：小径工具を使用してください");
 check(out.every(q=>contains(p,q)!==outside),"工具補正が反転：小径工具を使用してください");
 return out;
}
let lastKey="",lastResult=null;
export function compensatedProfiles(lines,r,mode="auto"){
 check(Number.isFinite(r)&&r>0&&["auto","outside","inside"].includes(mode),"工具径補正指定不正");
 const key=JSON.stringify([lines,r,mode]);if(key===lastKey&&lastResult)return lastResult;
 const count=lines.reduce((s,p)=>s+p.length,0);check(count<=3000,"輪郭補正点数上限3000");
 const polys=lines.map(closed),original=polys.map(edges);
 for(let i=0;i<polys.length;i++)for(let j=i+1;j<polys.length;j++)for(const e of original[i])for(const f of original[j])check(!intersect(...e,...f),"輪郭同士が接触または交差");
 const order=polys.map((p,i)=>({p,i,depth:polys.reduce((s,q,j)=>s+(i!==j&&contains(q,p[0])?1:0),0)})).sort((a,b)=>b.depth-a.depth);
 const paths=[];
 for(const {p,i,depth} of order){const outside=mode==="auto"?depth%2===0:mode==="outside",q=offset(p,r,outside);
  for(const e of edges(q))for(const es of original)for(const f of es)check(boxesApart(...e,...f,r)||gap(...e,...f)>=r-1e-6,"工具が歯底・隣接輪郭に干渉：工具径を小さくしてください");
  paths.push([...q,[...q[0]]]);
 }
 lastKey=key;lastResult={paths,nominalPaths:lines};return lastResult;
}
