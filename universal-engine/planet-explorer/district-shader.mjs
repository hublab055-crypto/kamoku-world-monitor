// Metres in the local east/north frame of a real settlement. The caller
// provides lit ground and masks out water. No atlas or extra draw calls.
export const districtGLSL=`
float parcelHash(vec2 cell){
 vec3 p=fract(cell.xyx*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float streetCoverage(float d,float width,float px){
 float fringe=max(.35,px*.63);
 return (1.-smoothstep(width-fringe,width+fringe,d))*min(1.,(width*2.+1.)/fringe);
}
vec3 district(vec3 base,vec2 localM,float townRadiusM,float pixelM,float daylight){
 float reach=townRadiusM*8.9;
 float d=length(localM);
 if(d>reach+340.||pixelM>820.)return base;
 float sun=mix(.17,1.,daylight);
 // Curved lanes follow the two axes out of the settlement, then branch
 // into belts of fields with independently offset parcel boundaries.
 vec2 q=localM+vec2(66.,43.)*sin(localM.yx*vec2(.0037,.0051))*
        smoothstep(townRadiusM,reach,abs(localM.yx));
 float roadDist=min(abs(q.x),abs(q.y));
 vec2 u=mat2(.949,.315,-.315,.949)*q;
 float strip=floor(u.y/227.);
 float phase=parcelHash(vec2(strip,5.));
 vec2 span=vec2(224.+302.*phase,227.);
 vec2 grid=vec2(u.x+1321.*phase,u.y)/span;
 vec2 key=floor(grid);
 float kind=parcelHash(key),margin=parcelHash(key+73.);
 vec2 border=abs(fract(grid)-.5);
 float hedgeDist=min((.5-border.x)*span.x,(.5-border.y)*span.y);
 float boundary=reach*(.63+.35*margin+.08*sin(strip*1.71));
 float outskirts=length(u*vec2(.93,1.16));
 outskirts+=.14*u.x*sin(u.y*.0034)-.09*u.y;
 float fields=1.-smoothstep(boundary-200.,boundary+130.,outskirts);
 fields=max(fields,.92*(1.-smoothstep(63.,318.,roadDist)));
 fields*=mix(.12,1.,smoothstep(.035,.24,kind))*(1.-smoothstep(reach-110.,reach+265.,d));
 vec3 crop=mix(vec3(.33,.48,.21),vec3(.80,.66,.35),kind);
 crop=mix(crop,vec3(.49,.32,.20),.56*step(.76,margin));
 // Below the parcel scale, integrate thin hedgerows, furrows and dirt lanes.
 crop*=1.-.32*streetCoverage(hedgeDist,5.,pixelM);
 crop*=1.+.067*sin((kind<.5?u.x:u.y)*.34)*(1.-smoothstep(5.,19.,pixelM));
 float broad=1.-smoothstep(90.,405.,pixelM);
 crop=mix(vec3(.53,.51,.28),crop,.36+.64*broad);
 vec3 ground=mix(base,crop*sun,.90*fields);
 float arterials=streetCoverage(roadDist,13.,pixelM)*(1.-smoothstep(reach*.66,reach+260.,d));
 ground=mix(ground,vec3(.83,.74,.56)*sun,.87*arterials);
 // Block-scale roof colours give way to the average urban footprint as
 // the view pulls back. Streets still emit warm light after sunset.
 vec2 block=q/vec2(67.,54.);
 float roof=parcelHash(floor(block));
 vec2 local=abs(fract(block)-.5);
 float street=streetCoverage(min(.5-local.x,.5-local.y)*55.,4.,pixelM);
 vec3 buildings=mix(vec3(.58,.30,.19),vec3(.82,.81,.70),roof);
 buildings=mix(buildings,vec3(.36,.35,.32),street);
 float centre=1.-smoothstep(.72*townRadiusM,1.79*townRadiusM+pixelM*.35,d);
 vec3 urban=mix(vec3(.71,.61,.50),buildings,1.-smoothstep(19.,96.,pixelM));
 ground=mix(ground,urban*sun,.95*centre);
 ground+=vec3(1.,.63,.31)*(1.-daylight)*(.27*arterials+centre*(.23+.42*street+.23*roof));
 return mix(base,ground,1.-smoothstep(390.,820.,pixelM));
}
`;
