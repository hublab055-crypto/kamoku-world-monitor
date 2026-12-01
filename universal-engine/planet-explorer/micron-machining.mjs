// Micron-coordinate machining model. Integer micrometres, no dense 120000^3 grid.
// Turning: exact piecewise cylindrical profile. Milling: height field, 0.5 mm XY,
// integer micron Z. Render mesh is derived, not the dimensional authority.
const H=60000,P=500,N=240,MM=1000,MAX=10000;
const um=v=>Math.round(v*MM),mm=v=>v/MM,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const merge=(a,b)=>{if(a>=b)return [];return [a,b];};
const combine=r=>{const out=[];for(let i=0;i<r.length;i+=2){if(r[i+1]<=r[i])continue;if(out.length&&r[i]<=out.at(-1))out[out.length-1]=Math.max(out.at(-1),r[i+1]);else out.push(r[i],r[i+1]);}return out;};
export class MicronStock{
 constructor(kind){this.kind=kind;this.segments=[{a:-H,b:H,d:2*H}];this.top=new Int32Array(N*N).fill(H);this.initial=this.volume();}
 get label(){return this.kind==="lathe"?"0.001 mm（旋削・解析形状）":"Z 0.001 mm／XY 0.5 mm（平面加工）";}
 get resolution(){return .001;}
 get count(){return this.kind==="lathe"?this.segments.some(s=>s.d>0)?1:0:this.top.some(z=>z>-H)?1:0;}
 volume(){if(this.kind==="lathe")return this.segments.reduce((v,s)=>v+Math.PI*(s.d/2)**2*(s.b-s.a),0)/1e9;let sum=0;for(const z of this.top)sum+=z+H;return sum*P*P/1e9;}
 sweep(a,b,axis,diameter){
  const A=a.map(um),B=b.map(um),r=um(diameter)/2;let changed=false;
  if(this.kind==="lathe"){
   const q=[...B];if(axis!==0)q[axis]=clamp(0,Math.min(A[axis],B[axis]),Math.max(A[axis],B[axis]));
   const d=Math.round(2*Math.hypot(q[1],q[2])),l=Math.max(-H,Math.round(Math.min(A[0],B[0])-r)),h=Math.min(H,Math.round(Math.max(A[0],B[0])+r));
   if(l>=h||d>=2*H)return false;
   const next=[];const add=(a,b,d)=>{if(a>=b)return;const last=next.at(-1);if(last&&last.b===a&&last.d===d)last.b=b;else next.push({a,b,d});};
   for(const s of this.segments){if(s.b<=l||s.a>=h||s.d<=d){add(s.a,s.b,s.d);continue;}changed=true;add(s.a,Math.max(s.a,l),s.d);add(Math.max(s.a,l),Math.min(s.b,h),d);add(Math.min(s.b,h),s.b,s.d);}
   if(changed)this.segments=next;return changed;
  }
  // Vertical end mill, cutting from tool tip upward; 25 mm flute. A cut
  // disconnected from the current upper surface would form an undercut,
  // which this height-field model does not support, so skip that column.
  const low=Math.min(A[2],B[2]),high=Math.max(A[2],B[2])+25000,target=clamp(low,-H,H);
  if(low>=H||high<=-H)return false;
  const range=(i)=>[Math.max(0,Math.floor((Math.min(A[i],B[i])-r+H)/P)),Math.min(N-1,Math.floor((Math.max(A[i],B[i])+r+H)/P))];
  const [x0,x1]=range(0),[y0,y1]=range(1);
  for(let y=y0;y<=y1;y++){const Y=-H+(y+.5)*P,dy=Y-clamp(Y,Math.min(A[1],B[1]),Math.max(A[1],B[1]));for(let x=x0;x<=x1;x++){const X=-H+(x+.5)*P,dx=X-clamp(X,Math.min(A[0],B[0]),Math.max(A[0],B[0])),i=x+N*y;if(dx*dx+dy*dy<=r*r&&this.top[i]>target&&high>=this.top[i]){this.top[i]=target;changed=true;}}}return changed;
 }
 line(axis,point){
  const p=point.map(um);
  if(this.kind==="lathe"){
   if(axis===0)return combine(this.segments.filter(s=>s.d>0&&Math.hypot(p[1],p[2])<=s.d/2).flatMap(s=>[s.a,s.b])).map(mm);
   const s=this.segments.find(s=>p[0]>=s.a&&p[0]<s.b);if(!s||s.d<=0)return [];
   const other=p[axis===1?2:1],r2=(s.d/2)**2-other**2;if(r2<=0)return [];const r=Math.sqrt(r2);return [-r/MM,r/MM];
  }
  const cell=v=>Math.floor((v+H)/P),x=cell(p[0]),y=cell(p[1]),good=v=>v>=0&&v<N;
  if(axis===2){if(!good(x)||!good(y))return [];return merge(-H,this.top[x+N*y]).map(mm);}
  const other=axis===0?y:x;if(!good(other)||p[2]<-H||p[2]>=H)return [];let a=[];for(let i=0;i<N;i++){const z=this.top[axis===0?i+N*other:other+N*i];if(p[2]<z)a.push(-H+i*P,-H+(i+1)*P);}return combine(a).map(mm);
 }
 measureAt(position){
  if(this.kind==="lathe"){const x=um(position[0]),s=this.segments.find(s=>x>=s.a&&x<s.b);return s?{diameter:s.d/MM}:null;}
  const a=this.line(2,position);return {thickness:a.length?a[1]-a[0]:0,top:a.length?a[1]:null};
 }
 faces(){
  const faces=[],emit=v=>{if(faces.length>=MAX)throw Error("精密モデル表示面数上限（形状は保持）");faces.push({vertices:v.map(p=>p.map(mm))});};
  if(this.kind==="lathe"){
   const sides=96,ring=(x,d,i)=>{const a=(i%sides)*2*Math.PI/sides;return [x,d/2*Math.cos(a),d/2*Math.sin(a)];};
   for(const s of this.segments)if(s.d>0)for(let i=0;i<sides;i++)emit([ring(s.a,s.d,i),ring(s.a,s.d,i+1),ring(s.b,s.d,i+1),ring(s.b,s.d,i)]);
   // Annular shoulders, including end caps; no internal duplicate faces.
   for(let k=0;k<=this.segments.length;k++){const left=this.segments[k-1],right=this.segments[k],x=right?.a??left.b,d0=left?.d??0,d1=right?.d??0;if(d0===d1)continue;const outer=Math.max(d0,d1),inner=Math.min(d0,d1);for(let i=0;i<sides;i++){const v=[ring(x,outer,i),ring(x,outer,i+1),ring(x,inner,i+1),ring(x,inner,i)];if(d0<d1)v.reverse();emit(v);}}
   return faces;
  }
  const at=(x,y)=>x>=0&&x<N&&y>=0&&y<N?this.top[x+N*y]:-H,edge=i=>-H+i*P;
  // Merge coplanar top and bottom runs into rectangles.
  for(const bottom of [false,true]){let open=new Map();for(let y=0;y<=N;y++){const next=new Map();for(let x=0;y<N&&x<N;){const z=at(x,y),level=bottom&&z>-H?-H:z;if(z<=-H){x++;continue;}let j=x+1;while(j<N&&at(j,y)>-H&&(bottom||at(j,y)===z))j++;const key=[x,j,level].join(":");next.set(key,open.get(key)??{x,j,y,z:level});x=j;}for(const [key,a] of open)if(!next.has(key)){const v=[[edge(a.x),edge(a.y),a.z],[edge(a.j),edge(a.y),a.z],[edge(a.j),edge(y),a.z],[edge(a.x),edge(y),a.z]];if(bottom)v.reverse();emit(v);}open=next;}}
  // Boundary and step walls, merged along each grid line.
  for(let axis=0;axis<2;axis++)for(let i=0;i<=N;i++){let active=null;const flush=j=>{if(!active)return;const {start,a,b}=active,p=edge(i),l=Math.min(a,b),h=Math.max(a,b),v=axis===0?[[p,edge(start),l],[p,edge(j),l],[p,edge(j),h],[p,edge(start),h]]:[[edge(start),p,l],[edge(start),p,h],[edge(j),p,h],[edge(j),p,l]];if(a<b)v.reverse();emit(v);};for(let j=0;j<=N;j++){const a=j===N?-H:axis===0?at(i-1,j):at(j,i-1),b=j===N?-H:axis===0?at(i,j):at(j,i);if(active&&(active.a!==a||active.b!==b)){flush(j);active=null;}if(a!==b&&!active)active={start:j,a,b};}}
  return faces;
 }
}
