/** Lightweight original low-poly meshes (no external model or texture dependency). */
const mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function tri(m,a,b,c,color){
 const n=cross(sub(b,a),sub(c,a)),len=Math.hypot(...n)||1,k=m.positions.length/3;
 m.positions.push(...a,...b,...c);for(let i=0;i<3;i++){m.normals.push(...n.map(v=>v/len));m.colors.push(...color);}
 m.indices.push(k,k+1,k+2);
}
function quad(m,a,b,c,d,color){tri(m,a,b,c,color);tri(m,a,c,d,color);}
function cube(m,x,y,z,w,h,d,color){
 const a=[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y+h,z-d/2],[x-w/2,y+h,z-d/2],
  [x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y+h,z+d/2],[x-w/2,y+h,z+d/2]];
 for(const [i,j,k,l]of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[1,2,6,5],[4,7,3,0]])
  quad(m,a[i],a[j],a[k],a[l],color);
}
function spike(m,x,y,z,h,r,c,n=6){
 for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
  tri(m,[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x,y+h,z],c);
 }
}
// Rounded anatomy with indexed smooth normals. A single mesh remains
// compatible with the engine's existing WebGL2 fauna/horse tack pipeline.
function ellipsoid(m,center,radius,color,{tilt=0,detail=12,texture=0}={}){
 const k=m.positions.length/3,n=detail,r=Math.max(6,Math.floor(n*.7)),c=Math.cos(tilt),s=Math.sin(tilt);
 for(let i=0;i<=r;i++){
  const phi=Math.PI*i/r;
  for(let j=0;j<=n;j++){
   const theta=2*Math.PI*j/n,x=Math.sin(phi)*Math.cos(theta),y=Math.cos(phi),z=Math.sin(phi)*Math.sin(theta);
   m.positions.push(center[0]+x*radius[0],center[1]+y*radius[1]*c-z*radius[2]*s,center[2]+y*radius[1]*s+z*radius[2]*c);
   const nx=x/radius[0],ny=y/radius[1],nz=z/radius[2],len=Math.hypot(nx,ny,nz)||1;
   m.normals.push(nx/len,(ny*c-nz*s)/len,(ny*s+nz*c)/len);
   const grain=texture*(.57*Math.sin(theta*7+phi*8)+.43*Math.cos(theta*13-phi*5));
   m.colors.push(...color.map(v=>Math.max(0,Math.min(1,v*(1+grain+.08*y)))));
  }
 }
 for(let i=0;i<r;i++)for(let j=0;j<n;j++){const a=k+i*(n+1)+j,b=a+n+1;m.indices.push(a,a+1,b,b,a+1,b+1);}
}
function limb(m,a,b,rx,rz,color,detail=10){
 const dy=b[1]-a[1],dz=b[2]-a[2],dx=b[0]-a[0];
 ellipsoid(m,a.map((v,i)=>(v+b[i])*.5),[rx,Math.hypot(dx,dy,dz)*.58,rz],color,{tilt:Math.atan2(dz,dy),detail});
}
export function faunaGeometry(kind,gear={},pose={}){
 if(Object.hasOwn(herdCoats,kind))return herdGeometry(kind,pose);
 const m=mesh(),coat={
  horse:[.53,.37,.22],cattle:[.38,.24,.17],sheep:[.77,.70,.57],goat:[.57,.46,.33],
  chicken:[.66,.31,.16],dog:[.47,.50,.49],cat:[.53,.50,.38]
 }[kind]||[.6,.5,.4],dark=[.17,.135,.105],pale=[.83,.75,.60],fur=kind==="sheep"?.2:.1;
 const oval=(pos,rad,col=coat,opts={})=>ellipsoid(m,pos,rad,col,{texture:fur,...opts});
 const phase=pose.moving?(pose.phase||0):0,run=pose.gait==="gallop";
 if(kind==="chicken"){
  oval([0,.43,-.03],[.22,.23,.33]);oval([0,.66,.21],[.13,.20,.14],coat);
  oval([0,.79,.29],[.115,.115,.13]);oval([0,.83,.405],[.07,.045,.10],[.91,.72,.25]);
  for(const x of [-.09,.09]){
   oval([x,.80,.34],[.028,.028,.028],dark,{detail:8});
   oval([x*1.75,.44,-.07],[.08,.15,.25],dark,{tilt:-.25});
   const z=.1*Math.sin(phase+(x<0?0:Math.PI));limb(m,[x,.32,0],[x,.035,z],.023,.023,[.75,.53,.24]);
   oval([x,.035,z+.045],[.045,.021,.085],[.75,.53,.24]);
  }
  for(let j=0;j<4;j++)oval([(j-1.5)*.035,.88,.29],[.032,.07,.045],[.8,.10,.07],{detail:8});
  for(let j=0;j<5;j++)oval([(j-2)*.033,.56,-.32],[.045,.21,.075],dark,{tilt:-.75,detail:8});
  return m;
 }
 const small=kind==="cat",wolf=kind==="dog",horse=kind==="horse",cow=kind==="cattle",sheep=kind==="sheep",goat=kind==="goat";
 const scale=small?.48:wolf?.76:sheep?.92:goat?.95:cow?1.35:1.18;
 const h=cow?1.35:horse?1.47:sheep?.94:goat?1.07:small?.53:.85;
 const d=horse?1.55:cow?1.56:1.18*scale,w=scale*(cow?.44:sheep?.43:.34);
 oval([0,h*.72,-.07],[w,h*.34,d*.55],coat,{detail:18});
 oval([0,h*.76,d*.30],[w*.89,h*.30,d*.27],coat,{detail:14});
 oval([0,h*.74,-d*.39],[w*.96,h*.29,d*.23],coat);
 for(const x of [-w*.72,w*.72])for(const z of [-d*.38,d*.36]){
  const ph=phase+((x>0)===(z>0)?0:Math.PI),swing=pose.moving?Math.sin(ph)*h*(run?.38:.20):0,lift=pose.moving?Math.max(0,Math.cos(ph))*h*(run?.22:.10):0;
  const hip=[x,h*.67,z],knee=[x,h*.33+lift*.3,z+swing*.38],foot=[x,.055+lift,z+swing];
  limb(m,hip,knee,w*.27,w*.31,coat);limb(m,knee,foot,w*.15,w*.17,horse||cow?dark:coat);
  oval(foot,[w*.23,.07*scale,w*.28],dark,{detail:8});
 }
 const drop=pose.grazing?h*.61:0,z0=d*.48,head=[0,h*1.08-drop,z0+scale*.18+(pose.grazing?scale*.21:0)];
 limb(m,[0,h*.72,z0-.10],head,w*.56,w*.63,coat,14);
 oval(head,[w*.55,h*.15,scale*.28],coat,{detail:14});
 const muzzle=[0,head[1]-.065*scale,head[2]+scale*(wolf||horse?.25:.17)];
 oval(muzzle,[w*.40,h*.10,scale*.19],wolf||small?dark:pale,{detail:12});
 for(const side of [-1,1]){
  const x=side*w*.43;
  oval([x,head[1]+h*.05,head[2]+scale*.09],[scale*.047,scale*.047,scale*.044],dark,{detail:10});
  oval([x*1.02,head[1]+h*.065,head[2]+scale*.11],[scale*.014,scale*.014,scale*.014],[.96,.92,.82],{detail:8});
  oval([side*w*.55,head[1]+h*.16,head[2]-scale*.09],[scale*.09,h*.12,scale*.055],coat,{tilt:-.25,detail:10});
  if(cow||goat||sheep){
   const root=[side*w*.52,head[1]+h*.13,head[2]-.09],tip=[side*w*1.02,head[1]+h*.39,head[2]-scale*.12];
   limb(m,root,tip,scale*.06,scale*.07,pale);
   oval(tip,[scale*.028,scale*.056,scale*.028],pale,{detail:8});
  }
 }
 const tailRoot=[0,h*.78,-d*.55],tailEnd=[0,h*.29,-d*.77];
 limb(m,tailRoot,tailEnd,scale*.065,scale*.065,horse?dark:coat);
 if(horse){for(let j=0;j<7;j++)oval([0,h*(.93+j*.023)-drop*j/8,z0-.22+j*.065],[scale*.095,h*.13,scale*.14],dark,{detail:10});
  if(gear.bit)cube(m,0,muzzle[1],muzzle[2]+scale*.12,w*.87,.045,.045,[.77,.78,.76]);
  if(gear.reins)for(const side of [-1,1])limb(m,[side*w*.42,h*.96,0],[side*w*.40,muzzle[1],muzzle[2]],.019,.019,dark);
  if(gear.saddle){oval([0,h*1.03,-.17],[w*.88,.09,.38],[.24,.17,.13]);oval([0,h*.97,-.17],[w*.99,.035,.43],pale);}
  if(gear.horseshoes)for(const x of [-w*.72,w*.72])for(const z of [-d*.38,d*.36])oval([x,.018,z],[w*.24,.02,w*.29],[.70,.74,.78],{detail:8});
 }
 if(sheep)for(const x of [-w*.5,0,w*.5])for(let i=0;i<6;i++)oval([x,h*.82+Math.sin(i*3)*.03,-d*.45+i*d*.17],[w*.61,h*.22,d*.16],pale,{detail:10});
 if(goat)oval([0,muzzle[1]-.09,muzzle[2]-.03],[w*.14,h*.15,w*.16],dark,{detail:10});
 return m;
}

// Tapered segments follow all three axes, including the forked antlers. Shared
// rings keep a complete animated animal below the WebGL 16-bit index limit.
function tine(m,a,b,r0,r1,color){
 const axis=sub(b,a),n=Math.hypot(...axis);
 if(!n)return;
 const t=axis.map(v=>v/n),perp=cross(t,Math.abs(t[0])<.9?[1,0,0]:[0,0,1]);
 const u=perp.map(v=>v/Math.hypot(...perp)),v=cross(t,u),k=m.positions.length/3;
 for(let i=0;i<6;i++){
  const theta=i*Math.PI/3,normal=u.map((q,j)=>q*Math.cos(theta)+v[j]*Math.sin(theta));
  m.positions.push(...a.map((q,j)=>q+r0*normal[j]),...b.map((q,j)=>q+r1*normal[j]));
  m.normals.push(...normal,...normal);m.colors.push(...color,...color);
  const l=k+i*2,h=k+(i+1)%6*2;
  m.indices.push(l,h,l+1,h,h+1,l+1);
 }
}

const herdCoats={
 stag:[.63,.32,.14],ibex:[.43,.37,.29],oryx:[.84,.77,.60],lumen:[.15,.38,.48]
};
function herdGeometry(kind,pose){
 const m=mesh(),coat=herdCoats[kind],deer=kind==="stag",goat=kind==="ibex",alien=kind==="lumen";
 const pale=alien?[.54,.93,.82]:[.94,.87,.71],dark=alien?[.075,.15,.27]:[.145,.10,.08];
 const horn=deer?[.65,.50,.31]:dark,glow=[.33,1,.82];
 const h=goat?.92:alien?1.3:1.10,w=goat?.27:.225;
 const oval=(p,r,color=coat,tilt=0,detail=8)=>ellipsoid(m,p,r,color,{tilt,detail,texture:.08});
 const phase=pose.moving?(pose.phase||0):0,gallop=pose.gait==="gallop";
 oval([0,h,-.035],[w,.27,.68],coat,0,14);
 // Light undercoat blended on the same surface, avoiding coplanar triangles.
 for(let i=0;i<m.positions.length;i+=3){
  const fade=Math.min(.83,Math.max(0,(h-.035-m.positions[i+1])*4.7));
  for(let j=0;j<3;j++)m.colors[i+j]+=(pale[j]-m.colors[i+j])*fade;
 }
 oval([0,h+.035,-.45],[w*1.03,.245,.28],coat,0,10);
 oval([0,h+.06,-.665],[w*.68,.16,.077],pale);
 oval([0,h+.08,-.755],[.064,.13,.048],alien?glow:coat,.31);
 if(alien){
  for(let i=0;i<6;i++)oval([0,h+.205,.32-i*.144],[.029,.25-i*.022,.09],glow,-.47);
 }
 for(const sign of [-1,1]){
  if(deer||alien)for(let i=0;i<7;i++){
   const z=i*.122-.45,y=.07+.047*(i%2);
   const x=w*Math.sqrt(Math.max(0,1-(y/.27)**2-((z+.035)/.68)**2));
   oval([sign*x,h+y,z],[.02,.027,.035],pale,0,6);
  }
  for(const fore of [false,true]){
   const phi=phase+(gallop?(fore?0:2.1)+sign*.43:((sign===1)===fore?0:Math.PI));
   const stride=pose.moving?Math.sin(phi)*(gallop?.40:.19):0;
   const lift=pose.moving?Math.max(0,Math.cos(phi))*(gallop?.20:.106):0;
   const x=sign*w*.64,z=fore?.38:-.425;
   const hip=[x,h+.07,z],joint=[x,h*.65+lift*.20,z+(fore?-.05:.126)+stride*.32];
   const knee=[x,h*.39+lift*.55,z+(fore?.055:-.08)+stride*.7];
   const hoof=[x,lift+.051,z+stride];
   limb(m,hip,joint,.095,fore?.11:.132,coat,8);
   tine(m,joint,knee,.052,.035,coat);tine(m,knee,hoof,.037,.024,dark);
   oval(hoof,[.047,.05,.076],dark,0,6);
  }
 }
 // Rotate the entire face and horns about the head when grazing, keeping
 // the muzzle just above the ground and the antlers clear of the soil.
 const nod=pose.grazing?1.16:.18,c=Math.cos(nod),s=Math.sin(nod);
 const y=pose.grazing?.395:h+.516,z=pose.grazing?.86:.637;
 const at=(x,up,forward)=>[x,y+c*up-s*forward,z+s*up+c*forward];
 limb(m,[0,h+.03,.36],[0,y,z],goat?.157:.126,.151,coat,12);
 oval(at(0,0,.035),[.13,.148,.219],coat,nod,12);
 oval(at(0,-.056,.202),[.097,.085,.13],pale,nod+.12);
 oval(at(0,-.044,.32),[.075,.055,.045],dark,nod);
 for(const side of [-1,1]){
  const pt=(x,u,f)=>at(x*side,u,f);
  oval(pt(.133,.134,-.059),[.069,.115,.039],coat,nod-.36);
  oval(pt(.136,.14,-.032),[.045,.079,.019],pale,nod-.36,6);
  if(kind==="oryx")tine(m,pt(.114,.029,.109),pt(.075,-.04,.288),.025,.015,dark);
  oval(pt(.116,.031,.106),[.032,.036,.035],alien?glow:dark);
  if(deer)oval(pt(.102,.069,.101),[.023,.01,.048],pale,nod+.18,6);
  oval(pt(.134,.043,.122),[.01,.011,.012],[1,1,.95],0,6);
  const root=pt(.079,.11,-.025);
  if(deer){
   const elbow=pt(.206,.334,-.162),tip=pt(.287,.626,.011);
   tine(m,root,elbow,.037,.023,horn);tine(m,elbow,tip,.024,.002,horn);
   tine(m,pt(.14,.216,-.093),pt(.159,.357,.127),.021,.002,horn);
   tine(m,elbow,pt(.309,.526,-.23),.019,.002,horn);
   tine(m,pt(.24,.45,-.095),pt(.206,.562,.141),.017,.002,horn);
  }else if(goat){
   let previous=root;
   for(let i=1;i<=8;i++){
    const theta=i*.303,end=pt(.079+i*.011,.11+.35*Math.sin(theta),-.025-.34*(1-Math.cos(theta)));
    tine(m,previous,end,.073-i*.006,.065-i*.008,i%2?[.36,.29,.22]:[.46,.39,.29]);
    previous=end;
   }
  }else if(alien){
   const tip=pt(.32,.414,-.285);
   tine(m,root,tip,.026,.01,glow);oval(tip,[.041,.055,.041],glow);
   oval(pt(.158,-.04,-.024),[.03,.105,.159],glow,nod-.42);
  }else tine(m,root,pt(.20,.917,-.617),.036,.003,horn);
 }
 return m;
}
