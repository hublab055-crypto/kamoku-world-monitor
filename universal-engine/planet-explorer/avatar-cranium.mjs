// Additional contours in the V10 head frame. The left and right arches
// use the same smooth field on skull, soft tissues and expression targets.
// Distances are in millimetres, measured before posing the mandible.
const contours={
 tapered:{taper:6.25,drop:10.3,setback:3.55,arch:1.98,angle:3.45,point:1.2,masseter:-.7},
 oval:   {taper:4.7,drop:10.1,setback:3.1,arch:1.8,angle:2.7,point:3.4,masseter:1.2},
 heart:  {taper:7.0,drop:11.1,setback:3.6,arch:2.2,angle:2.7,point:4.2,masseter:.65},
 diamond:{taper:4.6,drop:9.5,setback:1.6,arch:2.7,angle:2.4,point:3.2,masseter:1.45},
 square: {taper:5.2,drop:8.4,setback:1.5,arch:1.9,angle:2.7,point:1.8,masseter:-1.8}
};
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const bell=(u,v=0)=>Math.exp(-u*u-v*v);

// Build a shallower orbital rim and a short oval jaw on the shared rig.
// Use rest coordinates for the skull, soft tissue and expression endpoints.
function taperedFace(p,x,h,z,eyeY,mouthY){
 const a=Math.abs(x)*1000,front=smooth((z-.025)/.062),side=Math.sign(x);
 if(h>100||h< -148)return;
 const socket=bell((a-37)/31,(h-eyeY)/20);
 const brow=bell((a-40)/32,(h-eyeY-24)/13);
 const arch=bell((a-66)/23,(h+1)/29);
 const cheek=bell((a-45)/23,(h+23)/29);
 const chin=bell(a/33,(h+96)/24);
 const jaw=bell((a-49)/23,(h+64)/32);
 const lip=h-mouthY;
 const maxilla=bell((a/44)**3,(lip/24)**2);
 const midline=smooth(a/14);
 p[0]+=.001*side*midline*smooth((z+.036)/.087)*(-4.6*arch+4.5*jaw+3.1*cheek);
 p[1]+=.001*front*(3.4*bell((a/25)**2,(h+23)/22)+.3*chin+1.6*jaw-3.55*brow-1.2*bell(a/6,(h+23)/8));
 p[2]+=.001*front*(-2.45*socket-1.8*brow-1.15*arch+2.75*cheek-2.35*chin+1.4*maxilla);
 // Shift both lids and their targets together; lift the upper arc off centre.
 const orbit=h-eyeY;
 p[0]+=.001*front*side*midline*1.75*bell(((a-33)/25)**2,orbit/17);
 p[1]+=.001*front*(1.6*bell((a-35)/13,(orbit-6)/6)-1.8*bell((a-19)/7,orbit/9)
   +.35*bell((a-54)/14,(orbit-26)/9)-.95*bell((a-30)/18,(orbit-24)/10));
 // Carry the mouth corners, oral lining and moving seam in the same field.
 p[0]-=.17*p[0]*smooth((z-.063)/.038)*maxilla;
 p[1]+=.001*front*maxilla*(2.65*bell(a/11,lip/7)-4.35*bell((a-32)/13,lip/13)-1.75*bell((a-10)/10,(lip+9)/5)+1.6*bell((a-23)/6,(lip+6)/4));
 // Blend the lower lateral cartilages into a rounded tip and narrow bridge.
 p[2]+=.001*front*(1.35*bell(a/11,(h+16)/9)-1.05*bell((a-12)/7,(h-6)/19));
}

export function shapeCranium(p,x,h,z,eyeX,eyeY,mouthY,sculpt){
 if(sculpt?.cranium==="tapered")taperedFace(p,x,h,z,eyeY,mouthY);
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
