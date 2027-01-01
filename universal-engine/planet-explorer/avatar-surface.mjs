// Original, procedural surface finish for the V10 human rigs. No external
// textures, extra draw calls or per-avatar geometry are required.
const style=(kind,roughness,metallic=0)=>Object.freeze({kind,roughness,metallic});
export const AVATAR_SURFACES=Object.freeze({
 legacy:style(0,1), skin:style(1,.54), hair:style(2,.39), cloth:style(3,.82),
 leather:style(4,.58), metal:style(5,.33,.76), eye:style(6,.19),
 lip:style(7,.48), tooth:style(8,.32), polymer:style(9,.54), features:style(6,.38),
});
export function avatarSurfaceMaterial(primitive){
 const label=v=>String(v||"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/[_-]+/g," ").toLowerCase();
 const name=label(primitive?.name),mat=label(primitive?.material);
 const s=name+" "+mat;
 // Authored V10 meshes share broad material labels such as "Matte cloth and skin".
 // Exact mesh identities take precedence so exposed hands cannot become fabric,
 // and the combined face-feature mesh does not receive the hair shader.
 if(name==="eyes, brows and lips")return AVATAR_SURFACES.features;
 if(/^(?:face and skull|neck and ears)$/.test(name))return AVATAR_SURFACES.skin;
 if(/^(?:palm |thumb |finger |knuckle |bare hand |bare foot )/.test(name))return AVATAR_SURFACES.skin;
 if(/^nail /.test(name))return AVATAR_SURFACES.lip;
 if(/^boot lace eye /.test(name))return AVATAR_SURFACES.metal;
 // Test small facial parts before generic face/head labels. Protective gear
 // takes precedence over anatomical names (e.g. helmet, glove, armored hand).
 if(/(?:eyelash|lash|eyebrow|\bbrow)/.test(s))return AVATAR_SURFACES.hair;
 if(/(?:eyeball|\beye[s]?\b|iris|pupil|cornea|sclera)/.test(s))return AVATAR_SURFACES.eye;
 if(/(?:teeth|tooth|enamel)/.test(s))return AVATAR_SURFACES.tooth;
 if(/(?:lip[s]?\b|mouth|tongue)/.test(s))return AVATAR_SURFACES.lip;
 if(/(?:metal|steel|aluminium|aluminum|titanium|buckle|zipper|button|fastener|rivet|hinge|hardware)/.test(s))return AVATAR_SURFACES.metal;
 if(/(?:boot|shoe|sole|leather|belt|holster|glove)/.test(s))return AVATAR_SURFACES.leather;
 if(/(?:helmet|visor|goggle|armor|armour|hard.shell|polymer|plastic|rubber)/.test(s))return AVATAR_SURFACES.polymer;
 if(/(?:hair|beard|moustache|mustache|stubble)/.test(s))return AVATAR_SURFACES.hair;
 if(/(?:cloth|fabric|cotton|denim|jacket|shirt|trouser|pants|cargo|sleeve|collar|pocket|uniform|workwear|coverall|suit|coat|dress|skirt|vest|sock|seam)/.test(s))return AVATAR_SURFACES.cloth;
 if(/(?:face|skull|\bhead\b|neck|ear[s]?\b|nose|cheek|skin|bare|palm|thumb|finger|knuckle|\bhand[s]?\b)/.test(s))return AVATAR_SURFACES.skin;
 return AVATAR_SURFACES.cloth;
}
export function avatarSurfaceParams(primitive,{isV10=false,outfit="work",age="adult",glove=false}={}){
 // Preserve the non-V10 renderer and the existing body-study/swim appearance.
 if(!isV10||!["work","casual","space"].includes(outfit)||primitive?.inspectLayer)
  return [0,1,0,0];
 const m=glove?AVATAR_SURFACES.leather:avatarSurfaceMaterial(primitive);
 const aging=age==="senior"?1:age==="middle"?.42:0;
 return [m.kind,m.roughness,m.metallic,m.kind===1?aging:0];
}
// Recover camera position from a column-major view-projection matrix by
// intersecting its clip-X=0, clip-Y=0 and clip-W=0 planes. Orthographic
// cameras use the screen-plane normal instead of a finite eye position.
// Returning an avatar-relative eye avoids cancellation at large coordinates.
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function avatarViewOrigin(vp,avatar){
 const a=[vp[0],vp[4],vp[8]],b=[vp[1],vp[5],vp[9]],c=[vp[3],vp[7],vp[11]];
 const ab=cross(a,b),bc=cross(b,c),ca=cross(c,a),d=dot(a,bc);
 if(Number.isFinite(d)&&Math.abs(d)>1e-12*Math.max(1,Math.hypot(...a)*Math.hypot(...b)*Math.hypot(...c))){
  const p=ab.map((v,i)=>(-vp[12]*bc[i]-vp[13]*ca[i]-vp[15]*v)/d-(avatar[12+i]||0));
  if(p.every(Number.isFinite))return [...p,1];
 }
 const len=Math.hypot(...ab);
 return len>1e-12&&Number.isFinite(len)?[...ab.map(x=>x/len),0]:[0,0,1,0];
}
// Analytic microstructure is filtered in screen space. Far-field and grazing
// surfaces converge to their mean material instead of shimmering or moiré.
export const AVATAR_SURFACE_GLSL=`
uniform vec4 uSurfaceParams,uViewOrigin;
uniform mat4 uAvatar;
in vec3 vSurfacePosition;
vec3 avatarSrgbToLinear(vec3 c){
 return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
}
float avatarBand(vec3 p,vec3 k){
 float v=dot(p,k);
 return sin(v)*(1.0-smoothstep(.55,2.6,fwidth(v)));
}
float portraitNoise(vec2 p){
 vec2 cell=floor(p),d=fract(p);
 d=d*d*(3.-2.*d);
 vec4 x=cell.x+vec4(0.,1.,0.,1.);
 vec4 y=cell.y+vec4(0.,0.,1.,1.);
 vec4 seed=fract(x*.1031+y*.11369);
 seed*=seed+33.33;
 vec4 value=fract(seed*(seed+seed));
 return mix(mix(value.x,value.y,d.x),mix(value.z,value.w,d.x),d.y);
}
vec3 avatarPerturbNormal(vec3 n,vec3 p,float height){
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 r1=cross(dy,n),r2=cross(n,dx);
 float det=dot(dx,r1);
 float hx=dFdx(height),hy=dFdy(height);
 if(abs(det)<1e-12)return n;
 vec3 grad=sign(det)*(hx*r1+hy*r2);
 return normalize(abs(det)*n-grad);
}
vec3 avatarSurfaceLighting(vec3 base,vec3 rawNormal,vec3 rest,vec3 light){
 float kind=uSurfaceParams.x,rough=uSurfaceParams.y,metal=uSurfaceParams.z,age=uSurfaceParams.w;
 vec3 N=normalize(rawNormal);
 if(!gl_FrontFacing)N=-N;
 vec3 L=normalize(light);
 vec3 V=normalize(uViewOrigin.xyz-vSurfacePosition*uViewOrigin.w+vec3(0.000001));
 float micro=0.0,detail=0.0,relief=0.0;
#ifdef UE_PORTRAIT
 if(vPortrait.z>.5){
  kind=floor(vPortrait.z+.5);
  rough=kind==6.?.19:kind==7.?.39:kind==8.?.32:kind==2.?.55:.56;
  if(kind==6.){
   vec2 q=vPortrait.xy;
   float r=length(q),aa=max(.012,fwidth(r));
   float closeUp=1.-smoothstep(.08,.32,aa);
   float a=atan(q.y,q.x+.000001);
   float fiber=(sin(51.*a+sin(17.*r))+.45*sin(83.*a+6.*r))*exp(-100.*aa*aa);
   float ring=exp(-pow(abs(r-.94)*13.,2.));
   float pupil=1.-smoothstep(.42-aa,.42+aa,r);
   float catchlight=1.-smoothstep(.071,.071+aa,length(q-vec2(-.28,.32)));
   vec3 iris=mix(base*(1.+.16*fiber-.53*ring),vec3(.012,.009,.008),pupil*.87);
   base=mix(base,iris,closeUp*(1.-smoothstep(1.,1.14,r)));
   base*=1.-.24*smoothstep(.14,.81,q.y);
   base+=vec3(.64,.76,.81)*catchlight*closeUp;
  }else if(kind==7.){
   float grooves=avatarBand(rest,vec3(2080.,60.,-110.));
   relief=grooves*.000023;
   base*=1.+grooves*.034;
  }
 }
#endif
 if(kind==1.0){
  // Subtle pigment mottling and fine, image-stable pores.
  detail=(avatarBand(rest,vec3(28.,57.,39.))+avatarBand(rest,vec3(77.,-39.,103.)))*.5;
  micro=(avatarBand(rest,vec3(2880.,4310.,1930.))+avatarBand(rest,vec3(-4730.,2830.,3160.)))*.5;
  relief=micro*(.000018+.000009*age);
  base*=1.0+detail*(.025+.015*age)+micro*.018;
  rough=clamp(rough+detail*.055+age*.07,.32,.85);
#ifdef UE_PORTRAIT
  vec2 skinUV=rest.xy+rest.z*vec2(.63,-.42);
  float nearSkin=1.-smoothstep(.00065,.0028,length(fwidth(skinUV)));
  float pore=portraitNoise(skinUV*1040.);
  float pigment=portraitNoise(skinUV*310.);
  float freckle=smoothstep(.81,.96,pigment)*smoothstep(.55,.9,portraitNoise(skinUV*49.));
  base*=1.+nearSkin*(.072*(pore-.5)+.07*(pigment-.5)-.26*freckle);
  relief+=nearSkin*(pore-.5)*.00007;
#endif
 }else if(kind==2.0){
  // Longitudinal fiber contrast; do not turn dark hair into glossy plastic.
  micro=(avatarBand(rest,vec3(1420.,43.,1720.))+avatarBand(rest,vec3(2170.,-67.,-1350.)))*.5;
  detail=avatarBand(rest,vec3(160.,14.,-143.));
  relief=micro*.000019;
  float strandGroup=avatarBand(rest+vec3(.002*detail,0.,0.),vec3(890.,-28.,509.));
  base*=1.0+.08*detail+.11*micro+.048*strandGroup;
  rough+=micro*.055;
#ifdef UE_PORTRAIT
  float width=length(vUv);
  float strandPhase=atan(vUv.y,vUv.x+.000001);
  float f=10.*(width<.095?7.:width<.30?12.:width<.70?52.:88.);
  float phase=strandPhase*f;
  float direction=sin(phase+1.7*sin(strandPhase*13.)+.47*sin(strandPhase*41.));
  float fiber=sin(strandPhase*f*2.+2.*direction);
  float visibility=1.-smoothstep(.35,2.5,fwidth(strandPhase)*f);
  if(width>.01){
   float streak=sin(strandPhase*round(f*.24)+2.8*sin(strandPhase*9.)+.52*direction);
   float lock=sin(strandPhase*round(f*.09)+sin(7.*strandPhase));
   base*=.76+.078*streak+.064*lock+visibility*(.18*direction+.096*fiber);
   relief+=.000085*visibility*direction;
   rough=clamp(.4+.075*streak,.28,.55);
  }
#endif
 }else if(kind==3.0){
  // Interlaced threads with mild dye variation and fabric sheen.
  float warp=avatarBand(rest,vec3(920.,30.,650.));
  float weft=avatarBand(rest,vec3(-18.,1010.,-120.));
  micro=warp*weft;
  detail=avatarBand(rest,vec3(37.,71.,43.));
  relief=micro*.000045;
  base*=1.0+.035*detail+.075*micro;
 }else if(kind==4.0||kind==9.0){
  micro=(avatarBand(rest,vec3(1250.,1570.,640.))+avatarBand(rest,vec3(-1620.,790.,1030.)))*.5;
  relief=micro*.000027;
  base*=1.0+.035*micro;
 }else if(kind==5.0){
  micro=avatarBand(rest,vec3(1530.,31.,810.));
  relief=micro*.000007;
  rough+=micro*.045;
 }
 // Derivatives are evaluated uniformly across each primitive.
 N=avatarPerturbNormal(N,vSurfacePosition,relief);
 rough=clamp(rough,.15,.95);
 float nl=max(dot(N,L),0.0),nv=max(dot(N,V),.025);
 vec3 H=normalize(L+V+vec3(0.000001));
 float nh=max(dot(N,H),0.0),vh=max(dot(V,H),0.0);
 float wrap=kind==1.0?clamp((dot(N,L)+.19)/1.19,0.0,1.0):nl;
 float sky=clamp(dot(N,normalize(vec3(.10,1.,.18)))*.5+.5,0.0,1.0);
 vec3 diffuse=base*(.38+.15*sky+.66*wrap)*(1.0-metal*.67);
 if(kind==1.0){
  float transmission=max(wrap-nl,0.0);
  diffuse+=base*vec3(.14,.045,.018)*transmission;
  diffuse*=.87+.14*wrap;
 }
 // GGX-like dielectric/metal highlights, bounded to retain detail in eyes.
 float a=rough*rough,a2=a*a;
 float den=nh*nh*(a2-1.0)+1.0;
 float D=a2/(3.14159265*den*den+.0001);
 float k=(rough+1.0)*(rough+1.0)*.125;
 float G=nl/(nl*(1.0-k)+k)*nv/(nv*(1.0-k)+k);
 vec3 f0=mix(vec3(kind==6.0?.055:kind==3.0?.025:.04),clamp(base,0.0,1.0),metal);
 vec3 F=f0+(1.0-f0)*pow(1.0-vh,5.0);
 vec3 spec=min(vec3(kind==6.0?.48:.27),D*G*F*nl/max(4.0*nl*nv,.02));
 if(kind==2.0){
  vec3 strand=normalize(mat3(uAvatar)*vec3(0.,1.,0.));
  float anisotropy=pow(clamp(1.0-abs(dot(strand,H)),0.0,1.0),7.0);
  spec+=vec3(.045)*anisotropy*nl;
 }
 float edge=pow(1.0-nv,3.0);
 vec3 bounce=base*edge*(kind==3.0?.085:.035)+F*edge*.028;
 return clamp(diffuse+spec+bounce,0.0,1.0);
}
`;
