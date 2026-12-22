import {stockGrid} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {decodeStock} from "./workshop-parts.mjs?v=20261205-fasteners";
// Identify fully empty, enclosed XY components in the projection of a mill
// workpiece. A blind pocket has occupied columns and is never a candidate.
// Coordinates are relative to the packed mesh centre, game X/Z in mm.
const cache=new WeakMap(),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function machinedPivots(stock){
 if(!stock||stock.kind!=="mill"||stock.mode==="micron")return [];
 if(cache.has(stock))return cache.get(stock);
 const g=stockGrid(stock.mode),{columns}=decodeStock(stock,g,"mill"),n=g.n,mask=new Uint8Array(n*n);
 let minX=n,minY=n,maxX=-1,maxY=-1;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(columns[g.idx(x,y)].length){mask[g.idx(x,y)]=1;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const holes=[];
 if(maxX<0)return holes;
 const cx=(g.edge(minX)+g.edge(maxX+1))/2,cy=(g.edge(minY)+g.edge(maxY+1))/2;
 const queue=new Int32Array(n*n);
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
  const id=g.idx(x,y);if(mask[id])continue;
  let head=0,tail=1,exterior=false,lx=x,hx=x,ly=y,hy=y,area=0,mx=0,my=0,res=0;
  queue[0]=id;mask[id]=2;
  while(head<tail){
   const k=queue[head++],u=k%n,v=Math.floor(k/n),w=g.width(u)*g.width(v);
   area+=w;mx+=w*g.center(u);my+=w*g.center(v);res=Math.max(res,g.width(u),g.width(v));
   lx=Math.min(lx,u);hx=Math.max(hx,u);ly=Math.min(ly,v);hy=Math.max(hy,v);
   if(u===minX||u===maxX||v===minY||v===maxY)exterior=true;
   for(let dv=-1;dv<=1;dv++)for(let du=-1;du<=1;du++){
    if(!du&&!dv)continue;const a=u+du,b=v+dv;
    if(a<minX||a>maxX||b<minY||b>maxY)continue;
    const q=g.idx(a,b);if(!mask[q]){mask[q]=2;queue[tail++]=q;}
   }
  }
  if(exterior)continue;
  const w=g.edge(hx+1)-g.edge(lx),h=g.edge(hy+1)-g.edge(ly),fill=area/(w*h);
  // Reject small unresolved holes and obvious slots or rectangular pockets.
  if(Math.min(w,h)<4*res||w/h<.8||w/h>1.25||fill<.65||fill>.9)continue;
  const px=mx/area,py=my/area,r=Math.sqrt(area/Math.PI);
  let radialError=0,clear=Infinity;
  for(let i=0;i<tail;i++){
   const k=queue[i],u=k%n,v=Math.floor(k/n);
   for(const [du,dv] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const a=u+du,b=v+dv;if(a<0||a>=n||b<0||b>=n||!columns[g.idx(a,b)].length)continue;
    const X=du?g.edge(u+(du>0?1:0)):g.center(u),Y=dv?g.edge(v+(dv>0?1:0)):g.center(v);
    radialError=Math.max(radialError,Math.abs(Math.hypot(X-px,Y-py)-r));
    const dx=Math.max(0,g.edge(a)-px,px-g.edge(a+1)),dy=Math.max(0,g.edge(b)-py,py-g.edge(b+1));clear=Math.min(clear,Math.hypot(dx,dy));
   }
  }
  if(radialError>Math.max(1.5*res,.15*r)||!Number.isFinite(clear)||clear<=0)continue;
  holes.push({x:px-cx,z:cy-py,diameter:2*r,clearanceDiameter:2*clear,resolution:res});
 }
 holes.sort((a,b)=>a.x-b.x||a.z-b.z);
 const result=Object.freeze(holes.slice(0,64).map((h,i)=>Object.freeze({id:i+1,...h})));
 cache.set(stock,result);return result;
}
export function measuredLoopSpec(parts,j,spec){
 if(!spec.pivotIds)return spec;
 const ids=spec.pivotIds;
 const [base,crank,rod,out]=[j.a,j.b,j.rodId,j.outputId].map(id=>parts.find(p=>p.id===id));
 const select=(part,key)=>{const id=ids[key];if(!Number.isSafeInteger(id)||!part||part.shaftUpright)throw Error("加工穴を選択してください");const h=machinedPivots(part.workpiece).find(p=>p.id===id);if(!h)throw Error("指定の貫通穴が見つかりません");return [h.x,h.z];};
 const A=select(base,"baseA"),B0=select(crank,"crankA"),B1=select(crank,"crankB"),C0=select(rod,"rodB"),C1=select(rod,"rodC"),O1=select(out,"outputC");
 const four=spec.kind==="fourbar",D=four?select(base,"baseD"):null,O0=four?select(out,"outputD"):null;
 const anchors={A,D,B0,B1,C0,C1,O0,O1};
 return {...spec,crank:dist(B0,B1),rod:dist(C0,C1),...(four?{ground:dist(A,D),rocker:dist(O0,O1)}:{}),anchors};
}
