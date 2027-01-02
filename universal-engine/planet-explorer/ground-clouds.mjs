/** Three decks share a wind field, a world grid and one ground mesh.
 * Dimensions are in metres above the local landing plane. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const fract=x=>x-Math.floor(x);
const hash=(x,z,seed)=>fract(Math.sin(x*127.1+z*311.7+seed*19.4)*43758.5453);
const coverage=c=>clamp(Number(c?.cloudCover)||0);
const raining=c=>c?.precipitation==="rain";
function convective(c){
 return raining(c)&&coverage(c)>=.72&&(c.precipitationIntensity??.5)>=.18;
}
// The renderer caches a mesh while only the drift/opacity need updating.
// A change of cloud family must invalidate the cache even at equal coverage.
export function cloudBand(c){
 const f=coverage(c);
 return f<.04?-1:Math.floor(f*6)+(convective(c)?30:raining(c)?20:c?.precipitation==="snow"?10:0);
}
export function cloudDescription(c){
 const f=coverage(c);
 if(f<.04)return "快晴";
 if(c?.precipitation==="snow")return "雪雲（乱層雲）";
 if(convective(c))return "積乱雲・積雲";
 if(raining(c))return "雨雲・積雲";
 return f<.29?"巻雲（ちぢれ雲）":f<.70?"積雲・巻雲":"積雲・高積雲";
}
export function cloudWind(climate={},latitude=0,timeDays=0){
 const cover=coverage(climate);
 const wet=climate.precipitation&&climate.precipitation!=="none";
 const speed=2.2+cover*5.8+(wet?3.5:0);
 const heading=Math.sin(latitude*.024+timeDays*.025)*.68+(latitude>=0 ? .42 : -.42);
 return {eastMps:Math.cos(heading)*speed,northMps:Math.sin(heading)*speed,
  opacity:clamp(.12+cover*.60+(wet ? .08 : 0),.04,.76),coverage:cover};
}

// Reuse the unit rings across cells. Single vertices at the poles avoid
// degenerate triangles, even on the coarsest horizon billows.
function shell(n,rings){
 const points=[[0,1,0]],indices=[];
 for(let j=1;j<=rings;j++){
  const y=Math.cos(Math.PI*j/(rings+1)),r=Math.sqrt(1-y*y);
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n;
   points.push([Math.cos(a)*r,y,Math.sin(a)*r]);
   const v=1+(j-1)*n+i,w=1+(j-1)*n+(i+1)%n;
   if(j===1)indices.push(0,w,v);
   else indices.push(v-n,w-n,v,w-n,w,v);
   if(j===rings)indices.push(v,w,n*rings+1);
  }
 }
 points.push([0,-1,0]);
 return {points,indices};
}
const shells=[shell(10,5),shell(8,3),shell(6,2)];
// The red channel stores albedo, green optical density and blue an
// aspect ratio, with separate ranges for ice and liquid clouds.
function puff(out,detail,x,y,z,rx,ry,rz,light,phase,density=1){
 const {points,indices}=shells[detail],first=out.positions.length/3;
 const twist=phase*6,aspect=clamp(ry*.85/Math.sqrt(rx*rz),.025,2);
 for(const [u,v,w] of points){
  const billow=.98+.1*Math.sin(5*u+3*v+twist)*Math.cos(6*w-2*v)+.065*Math.cos(8*v+4*w+twist);
  // Rising top, common flat condensation base.
  const h=v<0?ry*.61:ry;
  out.positions.push(x+u*rx*billow,y+v*h*billow,z+w*rz*billow);
  out.normals.push(u,v,w);
  out.colors.push(clamp(light*(.90+.10*v+.13*(billow-1))),density*(.85+.15*phase),.5+aspect*.25);
 }
 for(const i of indices)out.indices.push(first+i);
}

// Curled, wind-sheared ice filaments. Their taper, tip lift and horizontal
// hook read in profile and from overhead. All three cross-strip samples
// have distinct density, leaving a soft centre and feathered edges.
function cirrus(out,x,y,z,along,cross,rand,detail){
 const count=5-detail,steps=14-detail*3,length=2500+rand(3)*2500;
 const bend=(rand(4)-.5)*1350,lift=120+rand(5)*120;
 for(let k=0;k<count;k++){
  const first=out.positions.length/3,phase=rand(40+k);
  const offset=(k-(count-1)*.5)*(154+rand(50+k)*100);
  for(let j=0;j<=steps;j++){
   const t=j/steps,e=Math.sin(Math.PI*t),tail=t*t*t;
   const u=(t-.5)*length*(1-k*.065)+phase*550;
   const v=offset*(1+tail*.8)+bend*(tail-.28)+80*Math.sin(t*6+phase*.6);
   const h=y+(t-.52)*lift+64*Math.sin(t*4+phase*.6)+offset*.12;
   const width=(30+280*e)*(1-.5*t)*(.83+.42*phase);
   for(let i=-1;i<=1;i++){
    const d=v+i*width;
    out.positions.push(x+u*along-d*cross,h-i*i*26*e,z+u*cross+d*along);
    const a=i*.5;
    out.normals.push(-cross*a,Math.sqrt(1-a*a),along*a);
    out.colors.push(.97,i===0 ? .98*e : 0,.07+.34*phase);
   }
   if(j>0)for(let i=0;i<2;i++){
    const p=first+3*(j-1)+i;
    out.indices.push(p,p+1,p+3,p+1,p+4,p+3);
   }
  }
 }
}
function cumulus(out,x,y,z,rand,detail,f,wet,scale,mid){
 const span=scale*(.70+.47*f+.24*rand(3)),h=(mid?2:1)*(wet ? .89 : 1);
 const albedo=wet ? .74-.08*rand(5) : .99;
 const base=mid?y-95+120*rand(6):y+(wet?-126:-70)+80*rand(6);
 const bearing=rand(7)*Math.PI,cs=Math.cos(bearing),sn=Math.sin(bearing);
 const r=215*span;
 puff(out,detail,x,base,z,1.53*r,87*h,1.1*r,albedo*.94,rand(8),.85);
 for(let k=0;k<6-detail;k++){
  const a=k*2.4+bearing;
  const d=k===0?0:r*(.78+.38*rand(k+10));
  const u=d*Math.cos(a),v=d*.71*Math.sin(a);
  const size=k===0?1:.48+.45*rand(k+20);
  puff(out,detail,x+u*cs-v*sn,base+(k===0?74:24*size)*h,z+u*sn+v*cs,
    r*size,126*size*h,r*size*.83,albedo,rand(k+30));
 }
}
function anvil(out,x,y,z,rand,detail,cs,sn){
 const width=.96+rand(5)*.53,top=y+820+rand(9)*895;
 const lean=480+rand(80)*840;
 const base=y-1850;
 puff(out,detail,x,base,z,2070*width,410,1650*width,.53,rand(6));
 // Leaning towers feed a bright, flattened anvil swept downwind.
 for(let j=0;j<4;j++){
  const t=j/3,u=t*lean,light=.60+.37*t;
  const h=base+360+(top-base-740)*t;
  const r=width*(865+300*rand(50+j)+180*Math.sin(t*Math.PI));
  puff(out,detail,x+cs*u,h,z+sn*u,r,1040,r*.92,light,rand(10+j));
  for(let k=0;k<4-detail;k++){
   const a=rand(20+j)*Math.PI*2+k*1.62;
   puff(out,detail,x+cs*u+r*.79*Math.cos(a),h+rand(30+j+k)*510-190,
    z+sn*u+r*.79*Math.sin(a),r*.68,730,r*.56,light,rand(40+3*j+k));
  }
 }
 for(let k=0;k<4;k++){
  const u=lean+(k-1)*980;
  puff(out,detail,x+cs*u,top+k*42,z+sn*u,(1500-k*160)*width,565-k*102,(1430-k*150)*width,
   .99,rand(60+k),1-k*.12);
 }
}

const heights=[430,2450,5100];
function mesh(){return {positions:[],normals:[],colors:[],indices:[],cells:[]};}
function boundCell(out,level,start,offset){
 const p=out.positions;
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let i=start;i<p.length;i+=3){
  x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);
  y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1]);
  z0=Math.min(z0,p[i+2]);z1=Math.max(z1,p[i+2]);
 }
 out.cells.push({x0,x1,y0,y1,z0,z1,offset,count:out.indices.length-offset,level});
}
// Units and random offsets are stable world coordinates. Snap the *window*
// only, so regenerating after a long drift never teleports existing cells.
export function cloudDeck(options,level,out=mesh()){
 const {seed=77,cx=0,cz=0,radius=450,baseElevation=0,driftEast=0,driftNorth=0,
  latitude=0,timeDays=0,quality=0,precipitation="none",cloudCover=.55}=options;
 const f=clamp(cloudCover),wet=precipitation!=="none",tower=level===1&&convective(options);
 const wind=cloudWind(options,latitude,timeDays),heading=Math.atan2(wind.northMps,wind.eastMps);
 const height=heights[level],y=baseElevation+height,cores=[];
 const far=Math.min(32000,Math.max(7000,radius));
 const fraction=level===0 ? Math.min(.94,.035+.93*f) :
  level===2 ? (wet ? .22 : .76-.36*f) :
  tower ? .085+.14*f : .11+.59*f;
 const lod=clamp(Math.round(quality),0,2);
 function field(step,reach,inner,scale,salt){
  const mx=Math.round((cx-driftEast)/step),mz=Math.round((cz-driftNorth)/step);
  const cells=Math.ceil(reach/step);
  const localReach=Math.min(reach,[5000,13000,17400][level]);
  for(let iz=mz-cells;iz<=mz+cells;iz++)for(let ix=mx-cells;ix<=mx+cells;ix++){
   const rand=k=>hash(ix,iz,Number(seed)+salt+173*level+k*31);
   // Reserve one storm cell per 3 x 3 block so a reported thunderhead
   // remains in sight across a change of the window or seed.
   const anchor=tower&&(ix+(seed|0))%3===0&&(iz+(seed>>3))%3===0;
   if(!anchor&&rand(0)>fraction)continue;
   const dx=(ix-mx+.6*(rand(1)-.5))*step,dz=(iz-mz+.6*(rand(2)-.5))*step;
   const d=Math.hypot(dx,dz);
   if(d>=reach||d<inner)continue;
   const x=dx+mx*step-cx+driftEast,z=dz+mz*step-cz+driftNorth;
   const detail=inner?2:Math.min(2,lod+(d>localReach*.68?2:d>localReach*.34?1:0));
   // Safe even with pathological seeds and an extremely dense storm.
   const start=out.positions.length,offset=out.indices.length;
   if(start/3+1400>65535)return;
   const a=heading+(rand(86)-.5)*.38,cs=Math.cos(a),sn=Math.sin(a);
   if(level===2)cirrus(out,x,y,z,cs,sn,rand,detail);
   else if(tower)anvil(out,x,y,z,rand,detail,cs,sn);
   else cumulus(out,x,y,z,rand,detail,f,wet,scale,level===1);
   boundCell(out,level,start,offset);
   cores.push({x,z,r:tower?2100:level===2?1750:scale*(290+180*f)});
  }
 }
 if(level===0){
  field(1100,5000,0,1,0);
  if(far>8500)field(5200,far,5400,4.5,919);
 }else if(level===1){
  if(tower)field(6900,Math.max(15500,far),0,1,0);
  else field(3200,Math.max(11500,far*.7),0,3,0);
 }else field(4800,Math.max(18400,far),0,1,0);
 return {height,halfThickness:level===0?250:level===2?270:tower?2300:560,cores,
  opacity:wind.opacity*(level===2 ? .71 : level===1&&!tower ? .84 : 1),geometry:out};
}
export function groundCloudGeometry(options={}){
 const out=mesh();
 if((options.radius>9000&&!options.airborne)||options.pressure<.05||options.cloudCover<.04)return out;
 for(const layer of [2,1,0])cloudDeck(options,layer,out);
 return out;
}

// uHull 10 selects this lightweight volume approximation for the colour
// pass. The shadow pass continues to use the same geometry and transforms.
export const cloudFragment=`
 if(uHull>9.5 && uHull<10.5){
  vec3 n=normalize(vN),eye=normalize(vEye);
  bool ice=vC.b<.5;
  float aspect=max(.02,4.*(vC.b-.5));
  vec3 localEye=normalize(eye*vec3(aspect,1.,aspect));
  float facing=dot(n,localEye);
  if(!ice&&facing<0.)discard;
  float phase=vC.g*49.;
  vec2 uv=vec2(n.x+n.y*.6,n.z-n.y*.9)*3.+phase;
  float plume=ice ? .77 : soilNoise(uv)+.5*soilNoise(uv*2.7);
  float edge=ice?vC.g:vC.g*smoothstep(.16,.86,facing*facing+.48*(plume-.72));
  float alpha=min(.87,uAlpha*edge*(ice ? .92 : 1.24))*smoothstep(8.,94.,vDepth);
  float day=smoothstep(-.18,.26,uLight.y),light=max(0.,dot(n,uLight));
  float rim=pow(max(0.,dot(-eye,uLight)),9.)*(1.-smoothstep(.26,.95,abs(facing)));
  vec3 tint=mix(vec3(1.,.62,.40),vec3(1.,.98,.95),smoothstep(-.05,.43,uLight.y));
  vec3 sky=mix(vec3(.09,.13,.23),vec3(.71,.78,.91),day);
  vec3 col=vC.r*(sky*(.83+.084*plume)+tint*day*(.16+.24*light+.20*rim));
  float depth=clamp((vDepth-uFogParams.x)/max(1.,uFogParams.y-uFogParams.x),0.,1.);
  float haze=(1.-exp(-2.6*depth))*uFogParams.z;
  fragColor=vec4(mix(col,uFogColor,.68*haze),alpha);
  return;
 }`;
