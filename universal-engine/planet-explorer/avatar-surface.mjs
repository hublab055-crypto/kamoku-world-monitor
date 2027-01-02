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
// Map normalized rest coordinates to metres relative to the eye line.
// The head frame stays attached to each rig during expression and movement.
export function avatarHeadFrame({faceLandmarks:f,scale,center}){
 const frame=new Float32Array(4);
 if(!f||!center||!(scale>0&&f[0]>0))return frame;
 frame.set([1/(scale*f[0]),center[0]/f[0],center[1]/f[0]-f[1]-f[3],center[2]/f[0]]);
 if(!frame.every(Number.isFinite))frame.fill(0);
 return frame;
}
// Analytic microstructure is filtered in screen space. Far-field and grazing
// surfaces converge to their mean material instead of shimmering or moiré.
export const AVATAR_SURFACE_GLSL=`
uniform vec4 uSurfaceParams,uViewOrigin,uHeadFrame;
#ifdef UE_PORTRAIT
// Pigment density across the nose, lash contrast, and cheek warmth.
uniform vec3 uComplexion;
uniform bool uSoftPortrait,uSoftFringe,uHidePreviewHair;
#endif
uniform mat4 uAvatar;
in vec3 vSurfacePosition;
vec3 avatarSrgbToLinear(vec3 c){
 return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
}
float avatarBand(vec3 p,vec3 k){
 float v=dot(p,k);
 return sin(v)*(1.0-smoothstep(.55,2.6,fwidth(v)));
}
// Continuous rest-space pigment variation, filtered when a cell falls
// below the pixel footprint. Skin features stay anchored during gestures.
float skinHash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float skinGrain(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 float v=mix(mix(skinHash(i),skinHash(i+vec2(1.,0.)),u.x),
  mix(skinHash(i+vec2(0.,1.)),skinHash(i+1.),u.x),u.y);
 return (v-.5)*(1.-smoothstep(.38,1.6,length(fwidth(p))));
}
// Irregular soft pore pits. The radius never crosses the cell seam.
float skinPits(vec2 p){
 vec2 cell=floor(p);
 float seed=skinHash(cell);
 vec2 center=.29+.42*vec2(seed,skinHash(cell+vec2(9.7,25.3)));
 vec2 q=fract(p)-center;
 float extent=length(fwidth(p));
 float r=.125+.105*skinHash(cell+21.7);
 return (1.-smoothstep(.015,r+.04*min(extent,1.),length(q)))*
        (1.-smoothstep(.18,.97,extent))*(.55+.45*seed);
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
 vec3 hairAxis=vec3(0.);
 float strand=0.;
 float bridgeMask=0.,tipMask=0.;
 float skinZone=0.,tearLine=0.,wetEye=0.,lidLight=1.;
 float lipFilm=0.,lipEdge=0.,facialSkin=0.,occlusion=0.,oil=0.,lipArea=0.;
#ifdef UE_PORTRAIT
 if(vPortrait.z>.5){
  kind=floor(vPortrait.z+.5);
  rough=kind==6.?.19:kind==7.?.39:kind==8.?.32:.55;
  if(kind==6.&&uOral.x>0){
   vec2 q=vPortrait.xy*1.045;
   float r=length(q),aa=clamp(fwidth(r),.012,.35);
   float a=atan(q.y,q.x+.000001);
   float spokes=sin(29.*a+3.*r+sin(12.*a));
   float fiber=(sin(73.*a+2.4*spokes+sin(18.*r))+.47*sin(117.*a+9.*r))*exp(-310.*aa*aa);
   float ring=smoothstep(.73,.97,r-.017*spokes);
   float aperture=.395-.055*clamp(dot(L,V),0.,1.);
   float pupil=1.-smoothstep(aperture-aa,aperture+.026+aa,r);
   float amber=1.-smoothstep(.41,.71,r-.028*spokes);
   float web=skinGrain(q*vec2(19.,16.));
   // A broken collarette, radial crypts and a translucent limbal transition.
   float band=r-.55-.032*spokes;
   float collarette=exp(-band*band*448.)*(.6+.4*fiber);
   vec3 radial=base*(1.04+.29*fiber+.083*spokes-.74*ring-.43*q.y+.26*web+.32*collarette);
   vec3 iris=mix(radial*mix(vec3(1.),vec3(1.25,.92,.73),amber),vec3(.005,.004,.004),pupil);
   float corner=smoothstep(.52,1.,abs(vUv.x*2.-1.));
   float inner=rest.x<0.?vUv.x:1.-vUv.x;
   float duct=smoothstep(.83,.973,inner);
   float vessel=skinGrain(vec2(inner*8.,vUv.y*22.+inner*15.));
   vec3 white=mix(vec3(.462,.446,.423),vec3(.282,.189,.177),corner);
   white=mix(white,vec3(.35,.121,.101),duct);
   white*=1.+vec3(.08,-.065,-.095)*vessel*corner;
   base=mix(white,iris,1.-smoothstep(.934-aa,1.01+aa,r));
   float contact=smoothstep(.55,.95,vUv.y)*(.45+.55*smoothstep(.08,.32,1.-inner));
   float limbus=exp(-pow(abs((r-.956)/(.085+.4*aa)),2.));
   base*=1.-.42*contact-.21*limbus;
   float waterline=1.-smoothstep(.0,.18+aa*.15,vUv.y);
   base*=1.-vec3(.09,.15,.17)*waterline;
   float meniscus=1.-smoothstep(.0,.038+aa*.17,vUv.y);
   base=mix(base,white*vec3(.76,.51,.49),.28*meniscus);
   float gleam=exp(-pow(abs((vUv.x-.38)/.19),2.));
   tearLine=(.16+.36*duct+.53*gleam)*meniscus;
   // The upper lid shades both the iris and the clear tear film.
   lidLight=1.-.65*smoothstep(.55,.94,vUv.y);
   base*=lidLight*(1.-.13*smoothstep(.18,.89,q.y));
   if(uCharacter){
    // Eyelid contact shadow fades at the canthi. A little transmitted
    // light in the lower iris keeps dark irises legible in a dim cabin.
    float lash=smoothstep(.77,.98,vUv.y)*smoothstep(.04,.25,min(vUv.x,1.-vUv.x));
    base*=1.-.52*lash;
    base+=.22*radial*(1.-pupil)*(1.-ring)*smoothstep(.1,.75,-q.y);
   }
   if(uSoftPortrait){
    // A shallow tear meniscus follows the aperture as the actor blinks.
    float margin=clamp(1.-abs(2.*vUv.x-1.),0.,1.);
    float line=(vUv.y-.029)/(.029+.22*aa);
    float pool=smoothstep(.0,.21,margin)*exp(-line*line);
    tearLine+=pool*(.11+.5*gleam+.46*duct);
    // Let the stroma show through the limbal ring; soften the sclera.
    base=mix(base,base*vec3(.89,.79,.79),smoothstep(.87,1.02,r));
    base+=vec3(.027,.031,.029)*(1.-smoothstep(.76,1.05,r))*(1.-.91*pupil)*lidLight;
   }
   wetEye=1.-smoothstep(.93,1.32,r);
   rough=mix(.34,.20,wetEye);
  }else if(kind==1.&&uOral.x>0){
   float fw=clamp(fwidth(vPortrait.y),.005,.24);
   float t=clamp(vPortrait.x,0.,1.);
   float margin=sin(3.14159*t);
   float inner=rest.x<0.?t:1.-t;
   if(vPortrait.y<0.){
    float row=-vPortrait.y;
    // The crease is separate from the lash line and follows the eyelid.
    float crease=(row-.60-.072*sin(4.4*inner))/.091;
    float fold=exp(-crease*crease)*margin;
    float lash=(1.-smoothstep(.06,.27+fw,row))*smoothstep(.01,.13,min(t,1.-t));
    base*=1.-vec3(.43,.59,.62)*fold-vec3(.54,.61,.63)*lash;
    base*=1.-uComplexion.y*vec3(.58,.63,.66)*lash;
    rough=mix(.60,.46,margin);
   }else{
    float line=smoothstep(.76-fw,1.,vPortrait.y);
    // A thin waterline sits above the fold of the lower lid.
    float bed=exp(-45.*(vPortrait.y-.54)*(vPortrait.y-.54));
    base*=1.-vec3(.14,.22,.22)*bed*margin;
    base*=1.-vec3(.04,.17,.17)*line;
    tearLine=line*margin*(.13+.91*pow(abs(sin(5.1*t+.8+dot(V,L))),6.));
    if(uSoftPortrait){
     float bead=(vPortrait.y-.88)/(.102+fw*.48);
     float shimmer=pow(abs(sin(10.3*t+.5+dot(V,L))),8.);
     tearLine+=margin*exp(-bead*bead)*(.27+1.56*shimmer);
     base*=vec3(.96,.78,.82);
    }
   }
  }else if(kind==7.){
   if(abs(vPortrait.y)>.001&&uOral.x>0){
    float course=abs(vPortrait.y)-.01;
    lipArea=1.;
    float across=2.*vPortrait.x-1.;
    float bottom=1.-step(0.,vPortrait.y);
    float center=1.-smoothstep(.5,.99,abs(across));
    float furrow=skinGrain(vec2(across*49.+course*.85,course*2.2));
    float grain=skinGrain(rest.xy*1280.);
    float rim=smoothstep(.007,.5,course);
    lipEdge=(1.-rim)*(.46+.54*center);
    lipFilm=bottom*center*exp(-pow(abs(course-.57)*4.6,2.))*(.54+.46*furrow);
    // Surface pigmentation fades into the vermilion border, while the
    // oral lining and the teeth retain their own materials.
    vec3 tone=uFaceTone.x>0.?uFaceTone:vec3(1.);
    vec3 skin=vec3(.615,.31,.217)*tone;
    base=mix(base,skin,.79*lipEdge);
    // Preserve the variation in lip pigment even when the mouth is sealed.
    float red=skinGrain(vec2(across*8.,course*3.));
    base*=vec3(1.065,.905,.91)+vec3(.16,.10,.09)*red;
    base*=vec3(1.035,1.12,1.11);
    base*=(.84+.15*bottom+.046*furrow+.046*grain)*(1.-.32*smoothstep(.84,1.,course));
    base*=.60+.40*smoothstep(.0,.26,1.-abs(across));
    if(uSoftPortrait){
     // Fade pigment after applying the shadow at each corner, to prevent
     // a dark outline at the thin, irregular vermilion border.
     float fade=1.-smoothstep(.015,.56-.16*bottom,course+.048*grain+.036*red);
     lipEdge=fade*center*(1.-bottom*.4);
     float depth=1.-smoothstep(.0,.26,course);
     vec3 adjacent=vec3(.58,.287,.213)*tone*(1.-bottom*center*.22*depth);
     base=mix(base,adjacent,.68*fade);
     base*=1.+.45*smoothstep(.57,1.,abs(across))*(1.-fade);
     base=mix(base,base*vec3(1.03,1.09,1.05),bottom);
     lipFilm*=1.45;
     base+=vec3(.065,.012,.012)*bottom*fade;
    }
    rough=.45-.145*lipFilm;
    relief=.000031*furrow+.000012*grain;
   }
  }
 }
#endif
 if(kind==1.0){
  // Layered nonperiodic pigmentation replaces the repeating surface bands.
  vec2 skin=rest.xy+rest.z*vec2(.41,-.28);
  float warmth=skinGrain(skin*86.);
  float pigment=skinGrain(mat2(.82,.57,-.57,.82)*skin*242.);
  float pores=skinGrain(skin*648.);
  float fine=skinGrain(mat2(.67,-.74,.74,.67)*skin*1330.);
  base*=1.+vec3(.096,-.034,-.021)*warmth+vec3(.054,.078,.086)*pigment+.066*pores+.049*fine;
  relief=.000032*pores+.000020*fine;
  rough=clamp(rough+.08*pores+.058*warmth+.052*pigment+.063*age,.39,.78);
#ifdef UE_PORTRAIT
  if(uHeadFrame.x>0.){
   vec3 head=rest*uHeadFrame.x+uHeadFrame.yzw;
   vec2 mm=vec2(abs(head.x),head.y)*1000.;
   float front=smoothstep(.035,.088,head.z);
   facialSkin=front;
   vec2 cheek=(mm-vec2(54.,-32.))/vec2(31.,22.);
   vec2 nose=(mm-vec2(0.,-39.))/vec2(16.,24.);
   vec2 brow=(mm-vec2(0.,45.))/vec2(44.,32.);
   float blush=front*exp(-dot(cheek,cheek));
   // Occlusion from the fringe and side locks, in the head's rest frame.
   // The falloff follows the brow rather than the camera orientation.
   if(!uHidePreviewHair&&(uCharacter||uHairline)){
    float part=abs(head.x*1000.);
    float curve=73.-.0069*part*part;
    if(!uHairline)curve+=6.+clamp(head.x*280.,-14.,14.);
    float crown=smoothstep(-24.,3.,mm.y-curve+pigment*2.6+warmth*4.);
    float sides=smoothstep(46.,83.,part+.16*mm.y)*smoothstep(-86.,-21.,mm.y);
    occlusion=front*(.37*crown+.31*sides-.16*crown*sides);
    if(uSoftFringe&&mm.y>4.){
     // Diffuse occlusion below the fringe. Tie the falloff to the forehead.
     float sweep=head.x*1000.+.30*mm.y;
     float lock=sin(.19*sweep)+.42*sin(.54*sweep);
     occlusion+=front*(1.-occlusion)*smoothstep(8.,54.,mm.y+3.*lock)*(.33+.09*lock);
    }
   }
   if(uCharacter){
    vec2 socket=(mm-vec2(32.,4.))/vec2(22.,10.);
    float shade=front*exp(-dot(socket,socket));
    base*=1.-vec3(.15,.23,.25)*shade+vec3(.05,-.028,-.02)*blush;
    // Fine sun pigment is anchored to the mesh and filtered at distance.
    vec2 seed=(rest.xy+vec2(.10,.12)*rest.z)*263.+uFaceTone.xy*13.;
    float freckles=skinPits(seed)*smoothstep(.60,.90,skinHash(floor(seed)+.19));
    float sunBand=.65*blush+.35*front*exp(-.002*(mm.y+22.)*(mm.y+22.));
    base*=1.-vec3(.19,.28,.31)*freckles*sunBand;
    if(uComplexion.x>0.){
     // Broad, irregular groups over the bridge and upper cheeks. Use
     // signed rest coordinates to keep left and right patterns distinct.
     vec2 spot=vec2(head.x,head.y+.19*head.z)*181.+vec2(87.73,41.62);
     vec2 lane=(mm-vec2(37.,-23.))/vec2(43.,14.);
     float field=front*(.16+.84*exp(-dot(lane,lane)))*smoothstep(-88.,-44.,mm.y);
     float density=smoothstep(.14,.63,skinHash(floor(spot)+.13)+.56*warmth);
     float marks=skinPits(spot)*field*density*uComplexion.x;
     base*=1.-vec3(.445,.597,.667)*marks;
     base*=1.+(vec3(-.147,.061,.094)+vec3(.035,-.079,-.028)*uComplexion.z)*blush;
     base*=1.-vec3(.19,.29,.28)*shade*uComplexion.y;
    }
   }
   skinZone=front*min(1.,exp(-dot(nose,nose))+.63*exp(-dot(brow,brow)));
   // Soft occlusion is defined in the head frame so it follows the skin.
   // A smile compresses the outer eye and deepens the nasolabial fold.
   if(front>.01){
    float smile=uNuance.z;
    vec2 d=mm-vec2(35.,-10.);
    float lidRoll=d.y+.010*d.x*d.x;
    float fall=exp(-d.x*d.x/290.);
    float trough=exp(-.086*lidRoll*lidRoll)*fall;
    float roll=exp(-.22*(lidRoll-3.)*(lidRoll-3.))*fall;
    vec2 temple=(mm-vec2(52.,-.5))/vec2(16.,14.);
    float orbit=exp(-dot(temple,temple));
    float corner=mm.y+2.+.33*(mm.x-52.);
    float crease=orbit*exp(-.48*corner*corner)*smoothstep(50.,61.,mm.x);
    float y=-mm.y-52.;
    float line=mm.x-17.-.67*y+.006*y*y;
    float fold=exp(-line*line/11.-(y-16.)*(y-16.)/380.);
    vec2 underLip=(mm-vec2(0.,-101.))/vec2(20.,4.8);
    float sulcus=exp(-dot(underLip,underLip));
    vec2 bridge=(mm-vec2(11.,-17.))/vec2(7.,20.);
    float noseSide=exp(-dot(bridge,bridge));
    vec2 tip=(mm-vec2(0.,-51.))/vec2(16.,5.);
    float tipShade=exp(-dot(tip,tip));
    vec2 muzzle=(mm-vec2(0.,-61.))/vec2(3.8,8.);
    float philtrum=exp(-dot(muzzle,muzzle));
    vec2 inner=(mm-vec2(18.,2.))/vec2(9.,13.);
    float duct=exp(-dot(inner,inner));
    vec2 malar=(mm-vec2(49.,-18.))/vec2(20.,12.);
    oil=front*(.61*exp(-dot(malar,malar))+.76*skinZone);
    if(uSoftPortrait){
     // Broad side planes carry light down from the orbit. A separate
     // round lobe on the tip avoids one continuous strip of shine.
     vec2 dorsum=(mm-vec2(0.,-22.))/vec2(14.,24.);
     vec2 dome=(mm-vec2(0.,-44.))/vec2(9.,6.);
     bridgeMask=front*exp(-dot(dorsum,dorsum));
     tipMask=front*exp(-dot(dome,dome));
     // Soft reflected warmth at the nostril rim, without filling the cavity.
     vec2 wing=(mm-vec2(10.,-58.))/vec2(6.,3.6);
     float sill=front*exp(-dot(wing,wing));
     base=mix(base,vec3(.19,.056,.036)*uFaceTone,.29*sill);
     // Continue the lower lid's tint into the surrounding skin.
     vec2 lower=(mm-vec2(35.,-9.))/vec2(20.,6.);
     base*=1.-vec3(.097,.216,.173)*front*exp(-dot(lower,lower));
     noseSide*=.76;
     sulcus*=.56;
     base*=1.-vec3(.096,.125,.12)*bridgeMask+vec3(.056,.006,.008)*tipMask;
     rough=clamp(rough+.127*bridgeMask-.054*tipMask,.36,.8);
    }
    float shade=.17*trough+.116*orbit+.13*noseSide+.125*sulcus+.089*tipShade+
     .08*philtrum+.13*duct+
     (.048+.168*smile)*fold+.17*smile*crease;
    base*=1.-front*vec3(.83,1.,1.08)*shade+front*roll*.073;
    base*=1.+vec3(.035,-.048,-.021)*blush*smile;
    // Shade both the skin and its specular reflection under the hair.
    base*=1.-vec3(.89,1.,1.09)*occlusion;
    relief-=.00012*(.25+.75*smile)*fold+.000041*smile*crease;
   }
   vec2 irregular=vec2(pigment,pores)*.70;
   float pits=skinPits(mat2(.89,.46,-.46,.89)*skin*1230.+irregular);
   float mottling=skinGrain(skin*405.+pigment*.65);
   float melanin=smoothstep(.255,.48,mottling+.12*pores);
   base*=1.+vec3(.048,-.029,-.025)*(blush+.46*skinZone)
       -vec3(.061,.083,.082)*melanin*(.6+blush+age)-.084*pits;
   relief-=.000023*pits*(1.+age*.32);
   rough=clamp(rough-.093*skinZone-.013*blush+.051*mottling,.34,.79);
  }
  if(uHairline){
   vec2 mm=vUv*1000.;
   float x=abs(mm.x);
   float line=1671.5-.0064*x*x-1.6*exp(-x*x*.012)+.6*sin(mm.x*.29);
   float d=mm.y-line;
   float comb=mm.x-sign(mm.x)*(.5*d+.013*d*d);
   float roots=skinGrain(vec2(comb*.83,d*.057));
   float fringe=skinGrain(vec2(comb*.33,d*.08));
   float density=smoothstep(-5.,5.,d+3.35*roots+1.9*fringe);
   float edge=smoothstep(-11.,-2.,d);
   base=mix(base,vec3(.024,.013,.011),clamp(.85*density+.08*edge,0.,1.));
   rough=mix(rough,.66,density);
  }
#endif
 }else if(kind==10.){
  // The thin brow fibers scatter light more broadly than polished hair.
  rough=.74;
 }else if(kind==2.0){
  if(dot(N,V)<0.)N=-N;
  // Longitudinal fiber contrast; do not turn dark hair into glossy plastic.
  rough=max(.52,rough);
#ifdef UE_PORTRAIT
  // Recover the tangent of each combed lock from circular cross-section UVs.
  // Differentiating the pair avoids a highlight seam at the angular wrap.
  float width=length(vUv);
  if(width>.01&&vUv.x<3.&&vPortrait.z<.5){
   vec2 axis=vec2(-vUv.y,vUv.x)/max(.00001,width*width);
   vec2 grad=vec2(dot(axis,dFdx(vUv)),dot(axis,dFdy(vUv)));
   vec3 flow=grad.x*dFdy(vSurfacePosition)-grad.y*dFdx(vSurfacePosition);
   hairAxis=flow*inversesqrt(max(dot(flow,flow),1.e-18));
   float theta=atan(vUv.y,vUv.x+.000001);
   bool parted=width>1.1;
   float freq=parted?31.:width<.095?10.:width<.30?23.:width<.70?62.:78.;
   float phase=theta*freq+1.02*sin(5.*theta+rest.y*19.)+.54*sin(8.*theta-rest.z*15.);
   float slope=length(grad)*freq;
   float clump=skinGrain(vec2(phase*.36,rest.z*4.+rest.y*3.));
   float tone=skinGrain(vec2(phase*1.05,rest.y*6.));
   float fine=sin(3.*phase+1.12*sin(phase))*(1.-smoothstep(.48,1.33,slope));
   float fibers=skinGrain(vec2(phase*2.44,rest.y*6.-rest.z*3.));
   float tip=sin(phase*9.+.73*fine)*(1.-smoothstep(.16,.42,slope));
   strand=.53*tone+.85*fibers+.19*fine+.22*tip;
   // Low-frequency locks keep their value variation at normal head size.
   float lock=skinGrain(vec2(theta*freq*.144,rest.z*5.+rest.y*3.));
   base*=.96+.72*lock+.22*clump;
   base*=clamp(.96+.26*clump+strand,.32,1.84);
   relief=.000044*(fine+.6*tip+fibers);
   rough=clamp(.58+.11*clump+.09*tone+.053*fine,.42,.78);
   if(parted){
    float root=width-1.22+.004*sin(58.*theta)+.005*fine;
    base*=.79+.21*smoothstep(.0,.14,root);
    base+=vec3(.068,.030,.018)*(1.-smoothstep(.002,.018,root));
   }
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
  if(facialSkin>0.){
   // Directional key and bounce, preserving the hue in shadow.
   diffuse*=mix(1.,.71+.535*wrap,facialSkin);
   if(bridgeMask>0.)diffuse=mix(diffuse,base*(.69+.34*wrap),.48*bridgeMask);
   float scatter=exp(-10.*(dot(N,L)+.05)*(dot(N,L)+.05));
   diffuse+=base*vec3(.065,.019,.013)*scatter*facialSkin;
  }
  // Approximate warmer diffusion across the edge of a shadow.
  float redWrap=clamp((dot(N,L)+.43)/1.43,0.,1.);
  diffuse+=base*vec3(.43,.13,.07)*(redWrap-wrap);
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
#ifdef UE_PORTRAIT
 if(kind==1.&&facialSkin>0.){
  // A broad reflection from the key light over a narrower sebum lobe.
  float response=exp(-55.*(1.-nh));
  spec=(spec*(.79+.61*oil)+vec3(.046,.041,.038)*response*(.24+.76*oil))*(1.-.82*occlusion)*(1.-.36*uComplexion.z);
 }
 if(uSoftPortrait&&kind==1.){
  spec*=1.-.60*bridgeMask;
  spec+=vec3(.122,.101,.095)*tipMask*exp(-7.*(1.-nh));
 }
 if(kind==6.&&uOral.x>0){
  // A broad reflection and a compact highlight share the light/view half
  // vector. Filter the glint to avoid popping as the face recedes.
  // Reflect the broad source and its brighter inner catchlight.
  vec3 delta=N-H;
  vec3 core=N-normalize(H+1.42*V);
  float footprint=min(.15,length(fwidth(N)));
  float variance=.00112+.27*footprint*footprint;
  float key=exp(-dot(core,core)/variance)*(.00126/variance);
  float sheen=exp(-dot(delta,delta)*27.)+1.7*exp(-dot(delta,delta)*260.);
  float rim=pow(1.-nv,3.);
  vec3 fill=N-normalize(V-.34*(H-V));
  float softBox=exp(-dot(fill,fill)/(.00076+variance))*.00126/variance;
  vec3 film=vec3(.86,.94,1.)*(1.39*key+.135*sheen+.068*rim+.36*softBox);
  if(uCharacter){
   // Filter the reflection of a second, high window on the cornea.
   vec3 window=N-normalize(V+.26*L);
   float width=.00153+.18*footprint*footprint;
   film+=vec3(.95,.98,1.)*(.0036/width)*exp(-dot(window,window*vec3(.71,1.08,1.))/width);
  }
  if(uSoftPortrait){
   // A broad reflected opening and a smaller point of light move with
   // the view and the key, filtered to diminish at long distances.
   vec2 glint=vPortrait.xy-vWindow*vec2(1.04,.56);
   float spread=.009+.6*footprint*footprint;
   float pane=exp(-dot(glint,glint*vec2(.22,1.1))/spread)*.009/spread;
   float point=exp(-dot(glint,glint)/(.36*spread))*.009/spread;
   float skyLight=exp(-dot(core,core)*39.);
   film=.32*film+vec3(.84,.93,1.)*(1.16*pane+1.64*point+.022*skyLight);
  }
  spec=(.36*spec+film*(.22+.78*wetEye)*(.12+.88*nl))*lidLight;
 }
 if(kind==8.&&uOral.x>0){spec*=.29;diffuse*=vec3(1.03,.984,.944);}
 if(kind==7.&&uOral.x>0){
  float moisture=skinGrain(vec2(rest.x*520.,rest.y*975.));
  spec=spec*(.23+.38*lipFilm)+vec3(.136,.117,.109)*lipFilm*(.44+.56*nl)*(.92+.85*moisture);
  diffuse+=base*lipEdge*.145;
  spec+=vec3(.026,.021,.018)*lipArea*pow(nh,36.);
  spec+=vec3(.075,.060,.055)*lipFilm*uComplexion.z;
 }
 spec+=vec3(.22,.23,.24)*tearLine*(.64+.36*nl);
#endif
 if(kind==10.)spec*=.16;
 if(kind==2.0){
  vec3 axis=dot(hairAxis,hairAxis)>.2?hairAxis:normalize(mat3(uAvatar)*vec3(0.,1.,0.));
  float axial=dot(axis,H);
  // Two lobes represent a warm internal reflection and a tighter,
  // nearly neutral outer highlight, broken up by individual fibres.
  float lobe=abs(axial)+.065*strand;
  float sheen=exp(-lobe*lobe*19.);
  float offset=abs(lobe)-.103;
  float glint=exp(-122.*offset*offset);
  float grazing=pow(1.-nv,2.);
  vec3 tint=sqrt(max(vec3(.002),base));
  float grazingLobe=exp(-36.*(axial*.82+.12)*(axial*.82+.12));
  vec3 reflection=.079*tint*sheen+.012*glint+.018*tint*grazingLobe;
  float occluded=mix(.64,1.,smoothstep(-.16,.63,dot(N,L)));
  diffuse*=occluded;
  spec=spec*.26+reflection*(.22+.78*nl)*clamp(.95+strand*1.85,.07,2.22)+.025*tint*grazing;
 }
 float edge=pow(1.0-nv,3.0);
 vec3 bounce=base*edge*(kind==3.0?.085:.035)+F*edge*.028;
 return clamp(diffuse+spec+bounce,0.0,1.0);
}
`;
