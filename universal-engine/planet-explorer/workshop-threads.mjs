// Metric coarse thread metadata. Mill, vertical centered holes only.
export const THREADS=Object.freeze([[2,.4,1.6],[3,.5,2.5],[4,.7,3.3],[5,.8,4.2],[6,1,5],[8,1.25,6.8],[10,1.5,8.5],[12,1.75,10.2]].map(([diameter,pitch,minor])=>Object.freeze({name:"M"+diameter,diameter,pitch,minor})));
export const threadSpec=d=>THREADS.find(t=>Math.abs(t.diameter-d)<1e-8);
export function validThread(t){const s=threadSpec(t?.diameter);return !!s&&t.name===s.name&&t.pitch===s.pitch&&Number.isFinite(t.top)&&Number.isFinite(t.depth)&&t.depth>=s.pitch&&t.depth<=60&&t.top-t.depth>=-60-1e-8&&t.top<=60+1e-8;}
export function threadFitsStock(t,g,columns){
 if(!validThread(t)||g.analytic||t.top>g.size/2+1e-8||t.top-t.depth< -g.size/2-1e-8)return false;
 const s=threadSpec(t.diameter),radius=s.minor/2,margin=g.pitch*.75;
 if(radius<=margin)return false;
 const occupied=(x,y,z)=>{const row=columns[g.idx(x,y)]??[];return row.some((v,i)=>i%2===0&&v<=z&&row[i+1]>z);};
 const z0=g.low(t.top-t.depth),z1=g.high(t.top);
 if(z0>=z1)return false;
 // Require a clear core and four intact wall columns along the recorded length.
 for(let y=g.low(-radius);y<g.high(radius);y++)for(let x=g.low(-radius);x<g.high(radius);x++){
  if(Math.hypot(g.center(x),g.center(y))>radius-margin)continue;
  const row=columns[g.idx(x,y)]??[];if(row.some((v,i)=>i%2===0&&v<z1&&row[i+1]>z0))return false;
 }
 const wall=s.diameter/2+g.pitch,mid=g.cell(0);
 for(const [x,y] of [[g.cell(wall),mid],[g.cell(-wall),mid],[mid,g.cell(wall)],[mid,g.cell(-wall)]]){
  if(x<0||y<0)return false;const row=columns[g.idx(x,y)]??[];if(!row.some((v,i)=>i%2===0&&v<=z0&&row[i+1]>=z1))return false;
 }
 return true;
}
export function recordCenteredTap(machine,a,b,axis){
 if(machine.kind!=="mill"||machine.tool!=="tap"||machine.precision||axis!==2||Math.abs(machine.angle)>1e-8||Math.hypot(b[0],b[1])>1e-8||b[2]>=a[2])return false;
 const s=threadSpec(machine.diameter);if(!s)return false;
 const g=machine.grid,wall=s.diameter/2+g.pitch,x=g.cell(wall),y=g.cell(0),row=x>=0&&y>=0?machine.columns[g.idx(x,y)]:null;if(!row?.length)return false;
 const top=g.edge(row.at(-1)),depth=Math.min(60,top-Math.max(b[2],-g.size/2));
 const t={name:s.name,diameter:s.diameter,pitch:s.pitch,top,depth};
 if(!threadFitsStock(t,g,machine.columns))return false;
 const old=machine.threadedHole;if(old&&old.name===t.name&&old.top===t.top&&old.depth>t.depth&&threadFitsStock(old,g,machine.columns))return true;
 machine.threadedHole=t;return true;
}
