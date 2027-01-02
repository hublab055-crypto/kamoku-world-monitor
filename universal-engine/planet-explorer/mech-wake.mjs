// Keep positions on the observer, never send particle buffers over multiplayer.
export function wakeKind(p){
 if(!p||p.space||p.freeSpace||p.inWater||!(p.airDensity>0))return 0;
 if(p.plasma>.035)return 2;
 return p.airDensity>.0001&&p.y>=7000&&(p.thrust||p.diving&&p.boost)&&Math.hypot(p.vx,p.vy,p.vz)>=155?1:0;
}
export function wakeMesh(){
 const positions=[],indices=[],normals=[],colors=[];
 for(let j=0;j<=8;j++)for(let i=0;i<=12;i++){
  const angle=i*Math.PI/6,x=Math.cos(angle),y=Math.sin(angle);
  const r=.86+.14*Math.sin(j*2.15+angle*3);
  positions.push(x*r,y*r,j/8-.5);normals.push(x,y,0);colors.push(1,1,1);
  if(i&&j){const n=j*13+i;indices.push(n-14,n-13,n,n-14,n,n-1);}
 }
 return {positions,indices,normals,colors};
}
export const wakeShader=`
vec4 wakeFx(vec3 p,vec3 eye,vec3 params){
 float age=params.x,hot=params.z-8.,angle=atan(p.y,p.x);
 float stream=(.5-p.z)*mix(21.,82.,hot)+age*5.;
 float billow=sin(stream+sin(angle*3.+stream*.7))+sin(2.31*stream+angle*4.)*.45;
 float cloud=hot*(.38+.16*billow);
 float core=1.-smoothstep(.21+cloud*.38,.48+cloud,length(p.xy));
 float fine=.67+.18*billow+.15*sin(15.*p.z+4.*angle+age*2.);
 float edge=abs(dot(normalize(p.xy),normalize(eye.xy+vec2(.0001))));
 float fade=pow(max(0.,1.-age/12.),1.35);
 vec3 tint=mix(vec3(.65,.82,1.),vec3(1.,.4,.12),hot*exp(-age*.55));
 float smoke=hot*smoothstep(.15,.76,cloud);
 return vec4(tint*params.y*fade*fine*(.025+.28*edge*edge+.18*smoke+.06*core),0.);
}`;
export function wakeSegment(a,b,dist=0){
 const fire=a.kind===2,far=dist>1300;
 const radius=Math.max(fire?2.45+a.age*4.5:.16+a.age*.28,dist*(fire?.0031:.0023));
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,length=Math.hypot(dx,dy,dz);
 if(!Number.isFinite(length)||length<.001||b.breakBefore||a.age>=12)return [];
 return (fire||far?[0]:[-1,1]).map(k=>{
  const x=dx+k*(b.dx-a.dx),z=dz+k*(b.dz-a.dz);
  return {shape:"wake",x:(a.x+b.x+k*(a.dx+b.dx))/2,y:(a.y+b.y)/2,z:(a.z+b.z+k*(a.dz+b.dz))/2,
   w:radius,h:radius,d:Math.hypot(x,dy,z)*1.012,ry:Math.atan2(x,z),rx:Math.atan2(-dy,Math.hypot(x,z)),
   jet:[a.age,far?2.1:fire?.85:.64,fire?9:8],color:[1,1,1]};
 });
}
export function remoteWakes(history,contacts,body,now,project,eye){
 const details=[];
 for(const {nav:n,id} of contacts){
  const m=n.mech;
  if(n.body!==body||!n.ground||!m?.wake||m.space)continue;
  const key=body+":"+id;
  const path=history.get(key)??[],last=path.at(-1);
  if(last&&now-last.time<.25)continue;
  if(last&&last.lat===n.ground.lat&&last.lon===n.ground.lon&&last.y===m.y+2.7)continue;
  path.push({body,lat:n.ground.lat,lon:n.ground.lon,y:m.y+2.7,time:now,kind:m.wake,yaw:m.yaw});
  history.set(key,path.slice(-48));
 }
 for(const [key,path] of history){
  while(path.length&&now-path[0].time>=12)path.shift();
  if(!path.length||path[0].body!==body){history.delete(key);continue;}
  let a;
  for(const point of path){
   const [x,y,z]=project(point),age=now-point.time;
   const b={x,y,z,age,dx:Math.cos(point.yaw),dz:Math.sin(point.yaw),kind:point.kind};
   if(a&&a.age-age<1.2){
    const dist=Math.hypot(x-eye[0],y-eye[1],z-eye[2]);
    if(dist<60000&&Math.hypot(x-a.x,y-a.y,z-a.z)<10000)details.push(...wakeSegment(a,b,dist));
   }
   a=b;
  }
 }
 return details;
}
