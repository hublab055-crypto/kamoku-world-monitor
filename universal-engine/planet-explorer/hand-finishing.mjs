export const HAND_TOOLS=Object.freeze({"saw":{"name":"金ノコ","width":1,"depth":5},"flat":{"name":"平やすり","width":8,"depth":0.5},"round":{"name":"丸やすり（上面溝）","width":3,"depth":0.5},"abrasive":{"name":"紙やすり","width":15,"depth":0.1}});
export function canHandFinish(m){return !!m&&m.kind==="mill"&&!m.empty&&!m.precision&&m.clamped&&!m.running&&!m.cRunning&&!m.automation&&!m.pendingHolder&&!m.inspectionGrip&&!m.waxHotplate&&m.count()>0;}
export function handStroke(m,{tool,start,end,width,depth,pressure=1}={}){
 if(!canHandFinish(m))throw Error("停止・固定済みの格子ワークが必要です");
 if(!Object.hasOwn(HAND_TOOLS,tool)||![start,end].every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))||![width,depth,pressure].every(Number.isFinite)||width<=0||width>40||depth<=0||depth>25||pressure<=0||pressure>1)throw Error("手工具・加工寸法・圧力を確認してください");
 const g=m.grid,half=g.size/2,rad=width/2,dx=end[0]-start[0],dy=end[1]-start[1],len2=dx*dx+dy*dy;
 if([...start,...end].some(v=>Math.abs(v)>half+40)||len2<1e-8)throw Error("素材上をドラッグしてください");
 const xmin=g.low(Math.min(start[0],end[0])-rad),xmax=g.high(Math.max(start[0],end[0])+rad),ymin=g.low(Math.min(start[1],end[1])-rad),ymax=g.high(Math.max(start[1],end[1])+rad);
 const before=m.volume();let removed=0;
 for(let y=ymin;y<ymax;y++)for(let x=xmin;x<xmax;x++){
  const px=g.center(x)-start[0],py=g.center(y)-start[1],t=Math.max(0,Math.min(1,(px*dx+py*dy)/len2)),d2=(px-t*dx)**2+(py-t*dy)**2;
  if(d2>rad*rad+1e-10)continue;
  const row=m.columns[g.idx(x,y)];if(!row.length)continue;
  const top=row.at(-1),shape=tool==="round"?Math.sqrt(Math.max(0,1-d2/(rad*rad))):1,limit=g.edge(top)-depth*pressure*shape;
  // Only remove complete cells; never round the requested depth up.
  let lo=0,hi=top;while(lo<hi){const mid=(lo+hi)>>1;if(g.edge(mid)<limit-1e-9)lo=mid+1;else hi=mid;}
  if(lo<top)removed+=m.remove(x,y,lo,top);
 }
 if(removed){m.threadedHole=null;m.workDatum=null;m.probeZResult=null;m.probeParallelResult=null;m.gauge=null;m.revision++;m.cutEvent={id:++m.cutSequence,point:[...m.lastCutPoint],removed:Math.max(0,before-m.volume()),zeroCut:false};}
 else m.cutEvent=null;
 return {cells:removed,volume:Math.max(0,before-m.volume())};
}
