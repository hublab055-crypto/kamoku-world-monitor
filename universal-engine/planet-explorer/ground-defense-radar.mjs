// Local game sensor: only actual world contacts are eligible. A contact is
// discovered by a rotating sweep, not spawned by the radar.
const TAU=Math.PI*2;
const wrap=n=>(n%TAU+TAU)%TAU;
export const GROUND_RADAR_RANGE=500;
export const RADAR_SWEEP_RATE=1.45;
export class GroundDefenseRadar{
 constructor(){this.angle=0;this.tracks=new Map();this.alert="";this.active=false;this.operational=false;}
 advance(dt,candidates=[],enabled=true){
  const step=Math.max(0,Math.min(.12,Number.isFinite(dt)?dt:0));
  this.operational=!!enabled;
  if(!enabled){this.tracks.clear();this.alert="";this.active=false;return [];}
  const previous=this.angle,arc=step*RADAR_SWEEP_RATE;
  this.angle=wrap(previous+arc);
  const eligible=new Map(candidates.filter(q=>q?.hp>0&&q.id!=null&&Array.isArray(q.relative)&&q.relative.length===3&&q.relative.every(Number.isFinite)&&Math.hypot(q.relative[0],q.relative[2])<=GROUND_RADAR_RANGE).map(q=>[q.id,q]));
  for(const [id] of this.tracks)if(!eligible.has(id))this.tracks.delete(id);
  const found=[];
  for(const [id,q] of eligible){
   const bearing=wrap(Math.atan2(-q.relative[0],-q.relative[2]));
   const swept=step>0&&(wrap(bearing-previous)<=arc+.10||wrap(previous-bearing)<.10);
   if(!swept)continue;
   const old=this.tracks.get(id);this.tracks.set(id,{...q,relative:[...q.relative]});
   if((q.faction==="unknown"||q.faction==="hostile")&&(!old||old.faction!==q.faction))found.push(q);
  }
  const threats=this.contacts.filter(q=>q.faction==="unknown"||q.faction==="hostile");
  this.active=threats.length>0;
  this.alert=this.active?(threats.some(q=>q.faction==="hostile")?"艦内警報：敵対勢力を探知":"艦内警報：未識別勢力を探知"):"";
  return found;
 }
 get contacts(){return [...this.tracks.values()];}
}
// Top-down display aligned with the ship: bow points upward.
export function paintGroundRadar(ctx,width,height,radar,range=GROUND_RADAR_RANGE){
 if(!ctx)return;
 const r=Math.min(width,height)*.43,x=width/2,y=height/2;
 ctx.clearRect(0,0,width,height);ctx.fillStyle="#061920";ctx.fillRect(0,0,width,height);
 ctx.strokeStyle=radar?.operational?"#427f87":"#a2574c";ctx.lineWidth=1;
 for(const factor of [.25,.5,.75,1]){ctx.beginPath();ctx.arc(x,y,r*factor,0,TAU);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.stroke();
 ctx.fillStyle="#6de1ef";ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+5,y+5);ctx.lineTo(x-5,y+5);ctx.closePath();ctx.fill();
 if(radar?.operational){
  ctx.strokeStyle="#83ffba";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.sin(radar.angle)*r,y-Math.cos(radar.angle)*r);ctx.stroke();
  for(const q of radar.contacts){const [a,,b]=q.relative;if(Math.hypot(a,b)>range)continue;ctx.fillStyle=q.faction==="unknown"?"#ffe36a":q.faction==="hostile"?"#ff7057":"#8ce5fa";ctx.beginPath();ctx.arc(x+a/range*r,y+b/range*r,3.5,0,TAU);ctx.fill();}
 }
 ctx.font="10px system-ui";ctx.fillStyle="#cee9f0";ctx.fillText(radar?.operational?"対地 "+range+" m":"対地レーダー停止",5,12);
}
