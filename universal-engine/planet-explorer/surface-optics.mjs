// Cheap, bounded 3D lighting proxies for the existing metre-based WebGL renderer.
// No shadow-map framebuffer or extra per-object draw calls are required.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const n=v=>Math.hypot(...v);
const empty=()=>({positions:[],normals:[],colors:[],indices:[]});
export function shadowBudget(level=0){return level>=2?{trees:0,buildings:4,range:85}:level===1?{trees:18,buildings:8,range:110}:{trees:44,buildings:14,range:160};}
export function shadowOpacity(sun,clouds=0){
 return .56*clamp((sun[1]-.04)/.23)*(1-.68*clamp(clouds));
}
export function sceneryShadowCaster(item,species=null,building=false){
 if(!Number.isFinite(item?.localX)||!Number.isFinite(item?.localZ))return null;
 const common={x:item.localX,z:item.localZ,building,id:item.id||""};
 if(building){
  const large=["lodge","barn","stable","workshop","theater","music-school"].includes(item.type);
  const dimensions=item.type==="watchtower"?[11.5,3.1]:item.type==="well"?[3.7,1.8]:
    item.type==="market"?[3.6,3.4]:large?[6.3,6.0]:[4.8,4.0];
  return {...common,height:dimensions[0],width:dimensions[1]};
 }
 if(item.kind!=="wood"||item.type==="fallen-log"||item.type==="shrub")return null;
 const scale=clamp(Number.isFinite(item.scale)?item.scale:1,.1,4)*clamp(Number.isFinite(item.growth)?item.growth:1,.1,2);
 const height=(species?.height??(item.type==="large-oak"?7:item.type==="pine"?7.5:4.8))*scale;
 if(height<1.5)return null;
 return {...common,height,width:Math.max(.4,(species?.width??3.3)*scale*.45)};
}
export function selectShadowCasters(trees,buildings,focusX,focusZ,level,plantSpec){
 const {trees:treeLimit,buildings:buildingLimit,range}=shadowBudget(level);
 const near=(items,limit,isBuilding)=>{
  if(!limit)return [];
  return items.map(item=>({item,d:Math.hypot(item.localX-focusX,item.localZ-focusZ)}))
   .filter(x=>x.d<=range).sort((a,b)=>a.d-b.d).map(x=>sceneryShadowCaster(x.item,isBuilding?null:plantSpec?.(x.item.type),isBuilding)).filter(Boolean).slice(0,limit);
 };
 return [...near(buildings,buildingLimit,true),...near(trees,treeLimit,false)];
}
export function terrainTriangleHeight(patch,x,z){
 const r=patch?.radiusM,s=patch?.resolution,a=patch?.vertices;
 if(!a||!Number.isFinite(r)||r<=0||!Number.isInteger(s)||s<1||!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>r||Math.abs(z)>r)return null;
 const u=(x+r)*s/(2*r),v=(r-z)*s/(2*r),i=Math.min(s-1,Math.floor(u)),j=Math.min(s-1,Math.floor(v));
 const tx=u-i,tz=v-j,w=s+1,h=(ii,jj)=>a[(jj*w+ii)*3+1];
 // Exact split in geo.samplePatch: triangles (a,c,b) and (b,c,e).
 if(tx+tz<=1)return h(i,j)*(1-tx-tz)+h(i+1,j)*tx+h(i,j+1)*tz;
 return h(i+1,j)*(1-tz)+h(i,j+1)*(1-tx)+h(i+1,j+1)*(tx+tz-1);
}
export function shadowDimensions(caster,sun){
 if(!caster||sun[1]<=.04)return null;
 const horiz=Math.hypot(sun[0],sun[2]),dir=horiz>1e-6?[-sun[0]/horiz,-sun[2]/horiz]:[0,1];
 const length=Math.min(50,Math.max(0,caster.height*horiz/Math.max(.13,sun[1])));
 return {dir,length,width:clamp(caster.width,.25,12)};
}
export function projectedShadowMesh(casters,sun,groundHeight){
 const b=empty();
 for(const caster of casters){
  const d=shadowDimensions(caster,sun);if(!d)continue;
  const [dx,dz]=d.dir,rx=-dz,rz=dx;
  // Trees are soft elongated silhouettes; buildings retain broader squared sides.
  const center=d.length*.50,width=d.width,half=d.length*.50+width;
  const rows=Math.max(4,Math.min(14,Math.ceil(half*2/3))),cols=6;
  const vertices=[],valid=[];
  for(let i=0;i<=rows;i++){
   const t=i/rows*2-1,profile=caster.building?Math.min(1,Math.sqrt(Math.max(0,1-t*t))*1.5):Math.sqrt(Math.max(0,1-t*t));
   for(let j=0;j<=cols;j++){
    const v=j/cols*2-1,along=center+t*half,across=v*width*profile;
    const x=caster.x+dx*along+rx*across,z=caster.z+dz*along+rz*across;
    const y=groundHeight(x,z);
    // No decals on the sea/invalid terrain. Real waves are drawn separately.
    const ok=Number.isFinite(y)&&y>.025;valid.push(ok);
    const edge=clamp((1-Math.abs(v))*2.2)*clamp((1-Math.abs(t))*3.5);
    vertices.push([x,ok?y+.045:0,z,edge*(caster.building ? .93 : .75)]);
   }
  }
  const base=b.positions.length/3,w=cols+1;
  for(const [x,y,z,a] of vertices){b.positions.push(x,y,z);b.normals.push(0,1,0);b.colors.push(a,a,a);}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const a=i*w+j,c=a+w,d=c+1,e=a+1;
   for(const tri of [[a,c,e],[e,c,d]])if(tri.every(k=>valid[k]))b.indices.push(...tri.map(k=>k+base));
  }
 }
 return b;
}
export function waterFresnel(cosAngle){return .02+.98*Math.pow(1-clamp(cosAngle),5);}
export function shipLocalSun(sun,yaw=0){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 // Ground scene uses rotateY(-site.yaw) for parked ships.
 return [c*sun[0]-s*sun[2],sun[1],s*sun[0]+c*sun[2]];
}
export function frontWindowShaftGeometry(sun,deckY=0){
 const b=empty();
 if(!Array.isArray(sun)||sun.length!==3||!sun.every(Number.isFinite)||sun[1]<.055||sun[2]>-.16)return b;
 const inward=sun.map(v=>-v/Math.max(1e-8,n(sun)));
 // Two apertures in the actual unobstructed forward window, z=-13.08.
 // Each soft crossed plane stays inside the flight deck; no beam through hull or lower deck.
 for(const x of [-1.65,1.65]){
  for(const y of [1.85,2.45]){
   const start=[x,deckY+y,-12.84];
   const maxX=inward[0]>0?(3.5-x)/inward[0]:inward[0]<0?(-3.5-x)/inward[0]:Infinity;
   const length=Math.min(4.7,(y-.20)/(-inward[1]),5.1/inward[2],maxX);
   if(!(length>.30))continue;
   const end=start.map((v,i)=>v+inward[i]*length);
   // A soft sheet through the ray, with vanishing outer edges and a dim end.
   for(const axis of [[1,0,0],[0,1,0]]){
    const offset=axis.map(v=>v*.26),base=b.positions.length/3;
    for(const [point,brightness,mul] of [[start,0,-1],[start,.95,0],[start,0,1],[end,0,-1],[end,.15,0],[end,0,1]]){
     b.positions.push(...point.map((v,i)=>v+offset[i]*mul));b.normals.push(0,1,0);b.colors.push(brightness,brightness,brightness);
    }
    b.indices.push(base,base+3,base+1,base+1,base+3,base+4,base+1,base+4,base+2,base+2,base+4,base+5);
   }
  }
 }
 return b;
}

// Invert only the affine view transform's position; handles XR stage scale and rotation.
export function eyeFromViewMatrix(m){
 if(!m||m.length!==16||!Array.from(m).every(Number.isFinite))return null;
 const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10],x=-m[12],y=-m[13],z=-m[14];
 const det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);
 if(Math.abs(det)<1e-12)return null;
 return [(x*(e*i-f*h)-b*(y*i-f*z)+c*(y*h-e*z))/det,
  (a*(y*i-f*z)-x*(d*i-f*g)+c*(d*z-y*g))/det,
  (a*(e*z-y*h)-b*(d*z-y*g)+x*(d*h-e*g))/det];
}
