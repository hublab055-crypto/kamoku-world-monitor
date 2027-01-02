/** Adapted from uploaded avator-mod.zip/avatar-deformation.js.
 * Retains the original masks, landmarks, ratios and displacements. Compact
 * GLB face nodes store head position as normalized height, so subtract 1.60
 * from that coordinate when using the original head-relative equations.
 */
import {shapeAuricle,earPalette} from "./avatar-auricle.mjs?v=trio23";
import {shapeVault} from "./avatar-vault.mjs?v=structure22-rin41";
import {fitNasalCartilage,smoothNasalEdges} from "./avatar-nasal-structure.mjs?v=structure22-rin24-rin41b";
import {shapeCranium} from "./avatar-cranium.mjs?v=structure22-rin41b";
import {deformPortraitPoints} from "./avatar-point-deform.mjs?v=points2";
import {normalizeAppearance} from "./avatar-review-parameters.mjs?v=trio23-rin41c";
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const gaussian=(x,y)=>Math.exp(-x*x-y*y);
const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
function point(x,y,z,shape,female,earMesh,detail){
 const size=name=>(shape[name+"Size"]-100)/100;
 const delta=name=>(shape[name]-50)/50;
 const side=Math.sign(x),ax=Math.abs(x);
 let dx=0,dy=0,dz=0;
 if(earMesh){
  const mask=smooth((ax-.063)/.030)*(1-smooth((Math.abs(y-.017)-.032)/.017));
  const e=y-.017,ear=size("ear"),round=delta("earShape");
  dx+=mask*side*(.014*delta("earSpread")+.85*ear*(ax-(female?.097:.104))-
   .012*round*smooth(e/.032));
  dy+=mask*(e*ear+.014*delta("earPosition")-.007*round*smooth(e/.032));
  dz+=mask*ear*(z+.016);
  return [x+dx,y+dy,z+dz];
 }
 const front=smooth((z-.040)/.065);
 if(!front)return [x,y,z];
 const lateral=ax-(female?.046:.048);
 const eyeMask=gaussian(lateral/.036,(y-.048)/.016);
 const browMask=gaussian((lateral-.002)/.034,(y-.072)/.0105);
 const bridge=gaussian(ax/.016,(y-.031)/.036);
 const tip=gaussian(ax/.023,(y-.001)/.019);
 const lips=gaussian(ax/.043,(y+.040)/.017);
 dx+=front*(side*(eyeMask*(1.22*lateral*size("eye")+.011*delta("eyeSpacing"))+
  browMask*lateral*size("brow")*1.18+
  .64*tip*ax*(size("nose")+.62*delta("noseShape")))+lips*x*size("mouth")*1.28);
 dy+=front*(eyeMask*(size("eye")*(y-.048)*1.58+.010*delta("eyePosition")+
  .22*lateral*delta("eyeShape"))+
  browMask*(size("brow")*(y-.072)*1.6+delta("browShape")*
  (.004-.007*Math.min(1,(lateral/.026)**2)))+
  (.66*tip+.34*bridge)*.013*delta("nosePosition")+
  lips*(.011*delta("mouthPosition")+(y+.040)*(size("mouth")+.57*delta("mouthShape"))));
 dz+=front*(bridge*(.020*delta("noseHeight")+.004*size("nose"))+
  tip*(.011*size("nose")+.007*delta("noseShape")+.006*delta("noseHeight"))+
  lips*.0028*delta("mouthShape"));
 if(detail){
  // Metres in the head-local frame. Apply the same field to eyes, lips
  // and their morph targets so that expressions follow the new contour.
  const cheekbone=gaussian((ax-.059)/.032,(y-.016)/.023);
  const chin=gaussian(ax/.036,(y+.082)/.022);
  const hollow=gaussian((ax-.066)/.029,(y+.032)/.028);
  dz+=front*(.0035*cheekbone+.003*chin-.0018*hollow-.002*eyeMask+
    .0022*browMask+.002*bridge+.0016*tip+.001*lips);
  dx+=front*side*(.0016*cheekbone-.0012*hollow);
 }
 const fw=(shape.faceWidth-100)/100,fl=(shape.faceLength-100)/100,fs=(shape.faceShape-50)/50;
 const faceMask=front*(1-smooth((y-.095)/.09));
 const jaw=gaussian((ax-.069)/.066,(y+.071)/.059);
 const cheek=gaussian((ax-.068)/.059,(y+.011)/.044);
 dx+=x*faceMask*(.91*fw+fs*(.19*jaw+.056*cheek));
 dy+=faceMask*(.57*fl*y-.0068*fs*jaw);
 dz+=faceMask*(fs*(.007*cheek-.004*jaw)+.025*fw*cheek);
 return [x+dx,y+dy,z+dz];
}
function normalRebuild(position,indices,normals){
 normals.fill(0);
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const ux=position[b]-position[a],uy=position[b+1]-position[a+1],uz=position[b+2]-position[a+2];
  const vx=position[c]-position[a],vy=position[c+1]-position[a+1],vz=position[c+2]-position[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  for(const k of [a,b,c]){normals[k]+=x;normals[k+1]+=y;normals[k+2]+=z;}
 }
 for(let i=0;i<normals.length;i+=3){
  const l=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;
  normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l;
 }
}
// Millimetres relative to the head. The same continuous field acts on the
// six nostril rings, their subdivided edges and the surrounding tissue.
function sculptProfile(p,x,y,z,d,eyeX,eyeY,mouthY){
 if(z<.045)return;
 const front=smooth((z-.045)/.049),ax=Math.abs(x)*1000,side=Math.sign(x);
 const h=y*1000,lip=h-mouthY;
 let dx=0,dy=0,dz=0;
 if(h>eyeY-65&&h<eyeY+63){
  const ex=ax-eyeX,ey=h-eyeY;
  dz+=5*d.cheekDepth*gaussian((ex-14)/29,(ey+28)/20);
  dz+=4*d.browRidge*gaussian(ex/29,(ey-24)/11);
  dz-=3.9*d.eyeDepth*gaussian((ex/32)**2,(ey/20)**2);
 }
 if(ax<50&&h<68&&h>-95){
  const root=gaussian(ax/14,(h-29)/15),ridge=gaussian(ax/12,(h-10)/14);
  const tip=gaussian(ax/13,(h+8)/11),wing=gaussian((ax-15)/9,(h+21)/8);
  const post=gaussian(ax/4.8,(h+24)/6);
  dz+=5.5*d.noseRoot*root+5*d.bridgeCurve*ridge+5*d.tipDepth*tip;
  dx+=ax*(.24*d.rootWidth*root+.21*d.bridgeWidth*ridge);
  dy+=4*d.tipTilt*tip-2.1*d.columnLength*post;
  dz+=2.2*d.columnDepth*post+2.6*d.alaThickness*wing;
  dx+=ax*(.18*d.alaWidth*wing+.12*d.alaFlare*gaussian((ax-18)/7,(h+24)/5));
  dz-=1.65*d.alaFlare*wing;
  // Keep the editor's width, tilt and spacing field on the lowered rim.
  const u=ax-9.25,v=h+25.8+.17*u;
  const hole=gaussian((u/6.8)**2,(v/4.6)**2)*smooth(ax/5);
  dx+=hole*(1.35*d.nostrilSpacing+.22*u*d.nostrilWidth);
  dy+=hole*(.28*v*d.nostrilHeight+.19*u*d.nostrilTilt);
  const upper=gaussian(ax/15,(lip-14)/8),mouth=gaussian(ax/30,lip/15);
  dy-=2.6*d.philtrumLength*gaussian(ax/25,lip/17);
  dz+=2.3*d.philtrumAngle*upper+3.4*d.lipDepth*mouth;
 }
 p[0]+=front*side*dx*.001;p[1]+=front*dy*.001;p[2]+=front*dz*.001;
}
// Model-specific relief in millimetres. Use the same smooth displacement
// for the skin, lip rings, lids and their expression endpoints.
function shapeCharacter(p,x,h,z,eyeX,eyeY,mouthY,sculpt){
 // Soften the gonial angle in the side view as well as the frontal shell.
 // Let the cheek turn naturally into the masseter and taper into the chin.
 const lateralMask=smooth((z+.098)/.078)*smooth((Math.abs(x)-.020)/.06);
 if(lateralMask){
  const cheekPlane=gaussian((h+13)/43,0);
  const mandible=gaussian((h+47)/45,0);
  p[0]*=1-lateralMask*(.105*cheekPlane+.045*mandible);
  // The side plane turns gradually around the angle of the jaw.
  // Continue the malar volume around the cheek, above the masseter.
  const roll=gaussian((h+36)/42,(z-.014)/.082);
  const jowl=gaussian((h+48)/25,(z-.009)/.06);
  p[0]+=.001*Math.sign(x)*lateralMask*((sculpt.arc??3)*roll-2.45*jowl);
  p[1]+=.002*lateralMask*mandible;
 }
 // The underside slopes up from the chin to the neck. This offset
 // also applies to the back of the jaw when opening the mouth.
 const submental=gaussian((h+104)/29,(z-.039)/.053);
 p[1]+=.006*submental;
 const front=smooth((z+.006)/.097);
 if(!front)return;
 const side=Math.sign(x),ax=Math.abs(x)*1000,ex=ax-eyeX,ey=h-eyeY,lip=h-mouthY;
 const cheek=gaussian((ax-55)/32,(ey+30)/20);
 const socket=gaussian(ex/30,(ey+1)/17);
 const temple=smooth((ax-49)/36)*gaussian((ey+20)/45,0);
 const canthus=gaussian((ax-74)/17,(ey+1)/20);
 const corner=gaussian((ax-28)/12,lip/11);
 const jaw=smooth((ax-16)/23)*gaussian((ax-58)/38,(lip+23)/23);
 const chin=gaussian(ax/25,(lip+34)/16);
 const brow=gaussian(ex/24,(ey-23)/10);
 const lowerLid=gaussian(ex/21,(ey+11)/4);
 const noseFold=gaussian((ax-19+.43*(lip-18))/5,(lip-14)/12);
 // Fade the signed lateral offset across the nose and lip midline.
 const lateral=side*smooth(ax/12),lean=sculpt.tilt*lateral;
 p[0]+=.001*lateral*front*((sculpt.jaw-2)*jaw-3*temple-3.35*socket-1.5*brow-3.6*cheek+1.4*canthus);
 p[1]+=.001*front*(lean*(.6*socket+brow)+(.15+.4*lean)*corner-.3*chin-.7*jaw);
 p[2]+=.001*front*((sculpt.cheek-7.5)*cheek+2.4*canthus+sculpt.chin*chin+1.1*brow-1.25*socket+
  .52*lowerLid-1.05*noseFold-1.45*corner-1.65*gaussian(ax/18,(lip+15)/5));
 // Retain a convex chin pad over the mandible and depress the
 // mandibular plane behind it instead of lifting the mouth corners.
 const hollow=gaussian((ax-63)/23,(h+33)/23);
 const mental=gaussian((ax-33)/16,(lip+28)/16);
 // Restore the midface projection between the nose and zygomatic
 // arch, tapering off before the eyelid margin and the oral seal.
 const pad=gaussian((ax-57)/27,(ey+35)/21)*smooth((-ey-11)/13);
 const buccal=gaussian((ax-51)/25,(h+25)/26);
 const fossa=gaussian((ax-34)/13,(lip-9)/13);
 const maxilla=gaussian(ax/23,(lip-14)/10);
 const underLip=gaussian(ax/18,(lip+17)/5.8);
 const angular=gaussian((ax-56)/23,(lip+7)/20);
 p[2]+=.001*front*(3.05*pad+3*buccal-.6*fossa+1.1*maxilla-
  1.26*underLip-.6*mental-1.0*angular-1.12*hollow);
 p[0]+=.001*lateral*front*(1.35*buccal+.65*mental-.35*angular);
 p[1]+=.001*front*(1.1*mental+1.0*angular);
 p[1]+=.001*front*smooth(ax/44)*.55*gaussian((h+82)/28,0);

 // Adjust the corners of the eye around the pupil and grade the change
 // into the brow. The same field follows the lids and lashes during a blink.
 if(sculpt.cant!=null){
  const canthalAxis=Math.max(-1,Math.min(1,(ex+4)/18));
  const orbit=gaussian((ex/26)**2,ey/16);
  const arch=gaussian((ex/27)**2,(ey-24)/8);
  // Spread the corners around the pupil without enlarging the globe.
  // This field is shared by the socket, the lid morphs and their lashes.
  if(sculpt.eyeSpan&&Math.abs(ey)<42&&ax<90){
   const u=ex+8;
   const rim=gaussian((u/30)**2,ey/15);
   p[0]+=.001*lateral*front*sculpt.eyeSpan*u*rim;
   const upper=gaussian((u+4)/12,(ey-7)/6),outerLid=gaussian((u-11)/11,(ey-5)/6);
   p[1]+=.001*front*sculpt.eyeSpan*rim*(.41*ey+6*outerLid-12*upper);
  }
  // Flatten the inner arch and carry its peak into the outer third.
  // Moving the skin with the brow keeps individual hairs on the surface.
  if(sculpt.browShift&&Math.abs(ey-24)<36&&ax<96){
   const medial=gaussian((ex+15)/14,(ey-25)/12);
   const outerArch=gaussian((ex-11)/13,(ey-23)/11);
   p[1]+=.001*front*sculpt.browShift*(.58*outerArch-medial+.52*gaussian((ex+25)/6,(ey-22)/12));
  }
  const vermilion=gaussian((ax/31)**2,(lip/13)**2);
  const cheekSide=gaussian((ax-64)/27,(lip-15)/31);
  const outer=smooth((ax-6)/24)*gaussian((ax-29)/19,lip/15);
  p[0]+=.001*lateral*front*(sculpt.buccal*cheekSide+1.18*canthalAxis*orbit);
  p[1]+=.001*front*(sculpt.cant*canthalAxis*(orbit+.87*arch)-1.65*arch+
    sculpt.lipPad*lip*vermilion+sculpt.corner*outer+2.1*gaussian(ax/37,lip/17));
  p[2]+=.001*front*(1.56*vermilion+sculpt.buccal*.46*cheekSide-1.98*cheek);
 }

 // Round the tip and the two alar wings independently, keeping the
 // moving sill, columella and all six nostril loops on the same field.
 if(ax<44&&h<57&&h>-52){
  const tip=gaussian(ax/11.2,(h+12.7)/14.5);
  const bridge=gaussian(ax/9.5,(h-22)/19);
  const wing=gaussian((ax-15.3)/6,(h+19)/8.4);
  const cartilage=gaussian((ax-7)/5,(h+11)/8);
  const crease=gaussian((ax-22)/4,(h+20)/7);
  const center=gaussian(ax/5.7,(h+25)/7);
  const sidewall=gaussian((ax-9.7)/6.5,(h-14)/20);
  // The nasal root dips under the brow. Keep the tip ahead of the
  // lateral cartilage, with a recessed crease at the alar insertion.
  const radix=gaussian(ax/16,(h-34)/16)*smooth((56-h)/9);
  const dorsum=gaussian(ax/11,(h-2)/14);
  const lowerPeak=gaussian(ax/10,(h+16.7)/7.5);
  const vestibule=gaussian((ax-10.8)/7.8,(h+24.7)/7.6);
  const septum=gaussian(ax/4.75,(h+24.6)/7.8);
  const sill=gaussian((ax-9.8)/6.75,(h+28.5)/9.2);
  const u=ax-9.25,aperture=gaussian((u/7.1)**2,((h+25.8+.17*u)/5.4)**2);
  p[0]+=.001*lateral*front*(1.65*cartilage+1.28*wing+.215*u*aperture);
  p[2]+=.001*front*((sculpt.tip??0)*tip-3.8*bridge+4.4*wing+4.1*cartilage-.7*crease+
   1.9*center+2.5*sidewall);
  p[2]+=.001*front*(2.15*dorsum-4.18*radix+1.65*lowerPeak-(sculpt.inset??3)*vestibule-.75*crease+1.2*septum-1.65*sill);
  p[1]+=.001*front*(-2.08*tip-2.55*septum+.58*sill-1.4*center+aperture*(.16*(h+25.8)-.096*u));
 }
}
// Extremely thin triangles on the shared medial edge can flip the
// highlights between the two nostrils. Blend the outer skin normals
// toward the rounded columella and alae, leaving the inner walls alone.
function softenNasalRim(source,n,scale,lift,rounding=0){
 const {positions:p,colors}=source.arrays;
 const pigment=Math.max(.001,colors[3*(25*80+3)]);
 for(let j=0;j<p.length;j+=3){
  if(p[j+2]<scale*.079||Math.abs(p[j])>scale*.026)continue;
  const h=(p[j+1]/scale-lift-1.6)*1000;
  if(h<-42||h>-5)continue;
  const x=p[j]*1000/scale,ax=Math.abs(x);
  const w=gaussian((ax/20.5)**2,((h+24.7)/10.8)**2)*smooth((colors[j]/pigment-.58)/.14);
  const center=gaussian(ax/4,0),wing=gaussian((ax-15)/6,0);
  // Smooth the small transition between the nasal tip and each wing.
  // Keep the darker vestibule and its inward-facing normals intact.
  if(rounding){
   const pad=rounding*.73*gaussian(ax/15.8,(h+14)/6.2)*smooth((colors[j]/pigment-.72)/.13);
   n[j]+=(x*.046-n[j])*pad;
   n[j+1]+=((h+10)*.051-n[j+1])*pad;
   n[j+2]+=(.89-n[j+2])*pad;
  }
  const blend=w*(.54+.425*center+.19*wing);
  const dx=Math.sign(x)*(.43*center*ax/4+.39*wing*(ax-13)/6+.25*(1-center));
  const dy=-.50*gaussian((h+25)/8,0);
  const a=n[j]*(1-blend)+blend*dx,b=n[j+1]*(1-blend)+blend*dy,c=n[j+2]*(1-blend)+blend*.82;
  const d=Math.hypot(a,b,c)||1;
  n[j]=a/d;n[j+1]=b/d;n[j+2]=c/d;
 }
}
function characterPalette(source,scale,lift,eyeX,eyeY,mouthY,sculpt){
 const {positions,colors}=source.arrays;
 // Several profiles share a GPU mesh. Restore original colors when switching back.
 if(!sculpt)return colors;
 const out=colors.slice();
 // Reference pigment beside the nose remains stable through subdivision.
 const skin=source.nares?3*(25*80+3):0;
 for(let j=0;j<out.length;j+=3){
  const i=j/3;
  if(source.cavities){
   if(i<2100&&i%1050<455){out.set(sculpt.iris,j);continue;}
   if(i>=2100&&i<3045){
    for(let c=0;c<3;c++)out[j+c]*=sculpt.lip[c];
    continue;
   }
   if(i>=2100||i%1050>=805)continue;
  }
  const front=smooth((positions[j+2]/scale-.044)/.052);
  if(!front)continue;
  const x=Math.abs(positions[j]/scale)*1000,h=(positions[j+1]/scale-lift-1.6)*1000;
  const ex=x-eyeX,ey=h-eyeY;
  const crease=gaussian(ex/24,(ey-9)/5);
  const trough=gaussian((ex+4)/19,(ey+13)/4);
  const sides=gaussian((x-14)/7,(ey+32)/24);
  const lip=h-mouthY;
  const earSide=smooth((x-58)/42);
  const fold=gaussian((x-18+.45*(lip-21))/4.2,(lip-15)/13);
  const alarGroove=gaussian((x-20.5)/4.2,(h+21)/7.5);
  // The nose already has occlusion in the cavity rings. Keep a light
  // band on the intervening columella and along the alar rim.
  const sill=gaussian(x/20,(h+22)/7.4);
  const baseShade=gaussian((x-10)/8,(h+30)/4.8);
  const column=gaussian(x/4.5,(h+24)/6);
  if(skin&&x<27&&h>-39&&h<-8){
   const tissue=colors[j]/Math.max(.001,colors[skin]);
   const w=gaussian((x/20)**2,((h+23.8)/10.5)**2);
   // Blend out the baked seam on the midline, retaining darker
   // occlusion on the inside of the alar rims.
   // A rolled sill catches a little light before the cavity falls into shadow.
   const roll=sculpt.alarRoll??0;
   const exposed=smooth((tissue-.56+.115*roll)/(.14+.23*roll));
   for(let k=0;k<3;k++)out[j+k]+=w*(exposed*colors[skin+k]+(1-exposed)*.40*colors[j+k]-out[j+k]);
  }
  const philtrum=gaussian(x/3.8,(lip-14)/7);
  const dimples=gaussian((x-27)/5.5,(lip+2)/5.5);
  const shadow=front*(.22*crease+.08*trough+.11*sides+.19*gaussian(x/19,(lip+12)/5)+
   .06*fold+.10*alarGroove-.15*sill-.055*column+.16*baseShade+.08*philtrum+.13*dimples+.08*earSide);
  const flush=front*gaussian((x-57)/23,(ey+27)/19);
  out[j]*=1-.77*shadow-.016*flush;
  out[j+1]*=1-shadow+.07*flush;
  out[j+2]*=1-.91*shadow+.035*flush;
 }
 return out;
}
export function deformAvatarReviewFace(source,settings,landmarks,female=false,detail=false,sculpt=null,points=null){
 if(!["Face and skull","Eyes, brows and lips","Neck and ears"].includes(source?.name))return null;
 if(!landmarks?.length)return null;
 const shape=normalizeAppearance(settings);
 const a=source.arrays,scale=landmarks[0],lift=landmarks[1];
 if(!(scale>0))return null;
 if(landmarks.length<6)sculpt=null;
 const deltas={};
 for(const key of Object.keys(shape))deltas[key]=(shape[key]-50)/50;
 const eyeX=landmarks[2]*1000,eyeY=landmarks[3]*1000-1600,mouthY=landmarks[5]*1000-1600;
 const remap=(x,y,z,index)=>{
  // Original face sculpt uses head-local Y and world-space Z. V10 compact
  // coordinates have a 1.60m body-height offset.
  const hx=x/scale,hy=y/scale-lift-1.60,hz=z/scale;
  const ear=source.name==="Neck and ears"&&index>=240;
  const p=point(hx,hy,hz,shape,female,ear,detail);
  if(!ear&&landmarks.length>=6)sculptProfile(p,hx,hy,hz,deltas,eyeX,eyeY,mouthY);
  if(sculpt&&ear&&a.positions.length===1160*3)shapeAuricle(p,hx*1000,hy*1000,hz*1000,female,index,sculpt);
  if(sculpt&&source.name!=="Neck and ears"){
   shapeCharacter(p,hx,hy*1000,hz,eyeX,eyeY,mouthY,sculpt);
   shapeCranium(p,hx,hy*1000,hz,eyeX,eyeY,mouthY,sculpt);
   shapeVault(p,hx,hy*1000,hz,sculpt);
  }
  // Extend contour editing to the lateral jaw beyond the frontal mask.
  if(source.jaw){
   const side=smooth((Math.abs(hx)-.027)/.034)*smooth((hz+.038)/.06);
   const taper=gaussian((hy+.048)/.062,0);
   // Reduce the sharp mental point while tapering the mandibular angles.
   const chin=gaussian(hx/.030,(hy+.11)/.022);
   const angle=smooth((Math.abs(hx)-.038)/.04)*gaussian((hy+.074)/.038,0);
   p[1]+=.0028*chin+.006*angle+.005*smooth(Math.abs(hx)/.060)*gaussian((hy+.106)/.032,0);
   p[0]-=hx*angle*(female?.025:.08);
   p[0]+=hx*side*taper*(-.025+.085*(shape.faceShape-50)/50+.6*(shape.faceWidth-100)/100);
  }
  // Change the aperture, not globe radius. Use the same field on the
  // moving lids and attached lashes so closed margins remain continuous.
  if(source.cavities&&((index<2100&&index%1050<805)||(index>=3360&&index<3660))){
   const aperture=(shape.eyeSize-100)/100;
   // Compensate for face length stretching the same grid vertically.
   const correction=-.082+.17*deltas.eyeOpening+.66*aperture+.68*(aperture-.02)-.63*(shape.faceLength-101)/100;
   p[1]+=Math.max(-.27,Math.min(.33,correction))*(hy-(landmarks[3]-1.60));
  }
  return [p[0]*scale,(p[1]+1.60+lift)*scale,p[2]*scale];
 };
 const positions=new Float32Array(a.positions.length),normals=new Float32Array(a.normals.length);
 const morphs=["morph0","morph1"].slice(0,source.names.length);
 const out={positions,normals};
 if(source.name==="Neck and ears"&&positions.length===1160*3)out.colors=earPalette(source,scale,lift,female,sculpt);
 if(source.cavities||source.jaw)out.colors=characterPalette(source,scale,lift,eyeX,eyeY,mouthY,sculpt);
 if(source.cavities)Object.defineProperty(out,"radiusScale",{value:1+.06*deltas.globeSize});
 morphs.forEach(k=>out[k]=new Float32Array(positions.length));
 for(let i=0;i<positions.length;i+=3){
  const base=remap(a.positions[i],a.positions[i+1],a.positions[i+2],i/3);
  positions.set(base,i);
  for(const key of morphs){
   const delta=a[key];
   // Most skull vertices do not move on either expression endpoint.
   if(delta[i]===0&&delta[i+1]===0&&delta[i+2]===0)continue;
   const altered=remap(a.positions[i]+delta[i],a.positions[i+1]+delta[i+1],a.positions[i+2]+delta[i+2],i/3);
   for(let axis=0;axis<3;axis++)out[key][i+axis]=altered[axis]-base[axis];
  }
 }
 if(source.nares&&sculpt)fitNasalCartilage(source,positions,scale,sculpt,deltas);
 if(points)deformPortraitPoints(source,out,points,scale*.001);
 normalRebuild(positions,source.indices,normals);
 if(sculpt&&source.nares){
  softenNasalRim(source,normals,scale,lift,sculpt.alarRoll);
  if(sculpt.cranium)smoothNasalEdges(source,normals);
 }
 return out;
}
