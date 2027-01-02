// Additional contours in the V10 head frame. The left and right arches
// use the same smooth field on skull, soft tissues and expression targets.
// Distances are in millimetres, measured before posing the mandible.
const contours={
 oval:   {taper:4.7,drop:10.1,setback:3.1,arch:1.8,angle:2.7,point:3.4,masseter:1.2},
 heart:  {taper:7.0,drop:11.1,setback:3.6,arch:2.2,angle:2.7,point:4.2,masseter:.65},
 diamond:{taper:4.6,drop:9.5,setback:1.6,arch:2.7,angle:2.4,point:3.2,masseter:1.45},
 square: {taper:5.2,drop:8.4,setback:1.5,arch:1.9,angle:2.7,point:1.8,masseter:-1.8}
};
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const bell=(u,v=0)=>Math.exp(-u*u-v*v);

export function shapeCranium(p,x,h,z,eyeX,eyeY,mouthY,sculpt){
 const bone=Object.hasOwn(contours,sculpt?.cranium)&&contours[sculpt.cranium];
 if(!bone||h>=eyeY-9||z<=-.095)return;
 const side=Math.sign(x),a=Math.abs(x)*1000,d=z*1000;
 if(a<=26&&h>=-33)return;
 const lip=h-mouthY,lower=smooth((-h-33)/15),rear=smooth((d+95)/67);
 const outside=smooth((a-26)/35);
 const jawBand=bell((lip+25)/52);
 const contour=smooth((a-26)/28)*smooth((-h-14)/69);
 const chin=smooth((d-12)/82),under=smooth((-lip-7)/41);
 // Pull the mandibular line inward below the cheek plane. No scaling
 // across the labial seam or eye sockets.
 const narrowing=bone.taper*contour*jawBand*smooth((d+77)/65)*
  (1-smooth((d-62)/42));
 const jawAngle=rear*smooth((-h-2)/30)*bell((d-10)/43,(h+79)/34);
 const jawBody=bell((a-43)/31,(lip+33)/20)*smooth((d+7)/76)*lower;
 const masseter=bone.masseter*bell((h+50)/26,(d-23)/52)*outside*rear*smooth((eyeY-h-9)/16);
 p[0]-=.001*side*(narrowing+smooth(a/31)*bone.point*jawBody-masseter);
 // The lowest point is the pad forward of the throat. Pitch the
 // underside up toward the jaw hinge and blend the labiomental fold.
 const pad=bell(a/34,(lip+31)/24);
 const slope=smooth((-h-46)/44)*(1-chin)*rear;
 p[1]+=.001*(-bone.drop*lower*chin*(.38+.62*under)
  -bone.angle*outside*jawAngle+1.5*slope+.58*bone.point*smooth(a/38)*jawBody);
 p[2]-=.001*lower*smooth((d-58)/45)*
  (bone.setback*pad-.44*bell(a/32,(lip+13)/14));
 // Support the zygomatic eminence below the outer orbit, then hollow
 // the buccal side plane slightly as it descends to the masseter.
 const orbit=eyeY-h;
 const malar=bell((a-eyeX-13)/23,(orbit-29)/17);
 const sidePlane=bell((a-63)/26,(lip-9)/22);
 const mask=outside*smooth((d-4)/60)*smooth((orbit-9)/16);
 p[2]+=.001*mask*(bone.arch*malar-.38*sidePlane);
 p[0]+=.001*side*mask*(.44*malar+sidePlane);
}
