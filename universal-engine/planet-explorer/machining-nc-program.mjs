// Virtual machine NC subset. G54 XYZ is fixed at the measured orientation;
// B/C are machine rotary axes. No real controller output or TCP compensation.
const finite=Number.isFinite, rad=Math.PI/180;
const check=(v,m)=>{if(!v)throw Error(m);};
export function parseGCode(source){
 check(typeof source==="string"&&source.length<=32000,"Gコード容量上限");
 const blocks=[];let motion=0,absolute=true,feed=300,ended=false;
 for(const [i,raw] of source.split(/\r?\n/).entries()){
  const line=raw.replace(/\([^()]*\)/g,"").split(";")[0].trim().toUpperCase();
  if(!line||line==="%")continue;
  const fail=m=>{throw Error((i+1)+"行: "+m);};if(ended)fail("M30後に命令があります");
  let rest=line.replace(/\s+/g,""),words={};while(rest){const m=/^([A-Z])([+-]?(?:\d+(?:\.\d*)?|\.\d+))/.exec(rest);if(!m)fail("未対応の書式");const k=m[1],v=Number(m[2]);if(!finite(v))fail("数値不正");(words[k]??=[]).push(v);rest=rest.slice(m[0].length);}
  for(const k of Object.keys(words))if(!"NGMXYZBCIJF".includes(k)||k!=="G"&&words[k].length>1)fail("未対応または重複アドレス "+k);
  let moveSeen=false,absSeen=false;
  for(const g of words.G??[]){if([0,1,2,3].includes(g)){if(moveSeen)fail("移動Gコード重複");moveSeen=true;motion=g;}else if(g===90||g===91){if(absSeen)fail("座標モード重複");absSeen=true;absolute=g===90;}else if(![17,21,54,94].includes(g))fail("未対応 G"+g);}
  if(words.F){feed=words.F[0];if(feed<1||feed>6000)fail("送り1～6000");}
  const axes=Object.fromEntries([...("XYZBCIJ")].filter(k=>words[k]).map(k=>[k,words[k][0]]));
  if(words.M){if(words.M[0]!==30||Object.keys(axes).length)fail("M30単独終了のみ対応（主軸は自動制御）");ended=true;continue;}
  if(Object.keys(axes).length){if(![2,3].includes(motion)&&("I"in axes||"J"in axes))fail("I/Jは円弧のみ");blocks.push({motion,absolute,feed,axes,line:i+1});}
 }
 check(blocks.length&&blocks.length<=1000,"Gコード移動命令1～1000");return blocks;
}
export function pocketPath(o,r){
 const step=Number(o.stepover??r);check(finite(step)&&step>0&&step<=r,"径方向切込みは工具半径以下");
 const path=[],nominal=[];
 if(o.kind==="pocketRect"){
  const w=o.width,h=o.height;check(finite(w)&&finite(h)&&w>2*r&&h>2*r&&w<=600&&h<=400,"ポケット寸法は工具径より大きくストローク以内");
  const a=w/2-r,b=h/2-r,n=Math.ceil(2*b/step);check(n<=2000,"ポケット行数上限");
  nominal.push([-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2],[-w/2,-h/2]);
  for(let i=0;i<=n;i++){const y=-b+2*b*i/n;path.push([i%2?a:-a,y],[i%2?-a:a,y]);}
  path.push([-a,b],[-a,-b],[a,-b],[a,b],[-a,b]);
 }else{
  const R=o.radius;check(finite(R)&&R>r&&R<=300,"ポケット半径は工具半径より大きく300mm以下");const rr=R-r,n=Math.ceil(rr/step);check(n<=500,"ポケット周回数上限");
  path.push([0,0]);for(let i=1;i<=n;i++){const q=rr*i/n,count=Math.max(12,Math.ceil(2*Math.PI*q/.5),Math.ceil(2*Math.PI/Math.max(.001,2*Math.acos(Math.max(-1,1-.005/q)))));check(path.length+count<=20000,"ポケット点数上限");for(let j=0;j<=count;j++){const a=-2*Math.PI*j/count;path.push([q*Math.cos(a),q*Math.sin(a)]);}}
  for(let i=0;i<=120;i++)nominal.push([R*Math.cos(i*rad*3),R*Math.sin(i*rad*3)]);
 }return {path,nominal};
}
// Absolute machine axes are returned with C unwrapped. I/J offsets are always incremental.
export function expandGCode(blocks,initial){
 let pos=[...initial];const moves=[];
 const emit=(to,b)=>{check(to.every(finite),"座標不正");check(moves.length<30000,"NC点数上限");moves.push({to,feed:b.feed,rapid:b.motion===0,line:b.line});};
 for(const b of blocks){
  const to=[...pos];for(const [i,k] of [..."XYZBC"].entries())if(k in b.axes)to[i]=b.absolute?b.axes[k]:pos[i]+b.axes[k];
  if(b.motion===2||b.motion===3){
   check("I"in b.axes||"J"in b.axes,b.line+"行: I/J中心指定が必要");
   const x=pos[0]+(b.axes.I??0),y=pos[1]+(b.axes.J??0),r=Math.hypot(pos[0]-x,pos[1]-y);check(r>1e-6&&Math.abs(Math.hypot(to[0]-x,to[1]-y)-r)<=.01,b.line+"行: 円弧半径不一致");
   const a=Math.atan2(pos[1]-y,pos[0]-x),e=Math.atan2(to[1]-y,to[0]-x),dir=b.motion===2?-1:1,sweep=((dir*(e-a)%(2*Math.PI)+2*Math.PI)%(2*Math.PI))||2*Math.PI;
   const n=Math.max(2,Math.ceil(sweep*r/.5),Math.ceil(sweep/Math.max(.001,2*Math.acos(Math.max(-1,1-.005/r)))));check(n<=5000,"円弧点数上限");
   for(let i=1;i<=n;i++){const t=i/n,q=pos.map((v,k)=>v+(to[k]-v)*t);q[0]=x+r*Math.cos(a+dir*sweep*t);q[1]=y+r*Math.sin(a+dir*sweep*t);emit(i===n?to:q,b);}
  }else emit(to,b);
  pos=to;
 }return moves;
}
