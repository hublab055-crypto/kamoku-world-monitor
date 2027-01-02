import {updoHair} from "./avatar-updo.mjs?v=trio23-rin41c";
import {layeredCut} from "./avatar-layered-cuts.mjs?v=trio23";
import {attention,gestureFixation,propVisible} from "./avatar-acting.mjs?v=portrait20";
import {createMealProps} from "./avatar-meal-props.mjs?v=acting19";
import {baseJawMesh,jawTransform} from "./avatar-jaw.mjs?v=jaw18";
import {advanceExpression} from "./avatar-expression.mjs?v=portrait21";
import {loadBrowMask} from "./avatar-brows.mjs?v=groom15";
import {apertureStreams,eyeShells,fitSpheres} from "./avatar-cavities.mjs?v=portrait21";
import {portraitMeshes,hasPortraitGrid,centerPartHair,fineHair,hairlineWisps,restingExpression} from "./avatar-portrait.mjs?v=portrait21";
import {ORBIT_FINISH} from "./orbit-finish.mjs";
import {installWatch} from "./watch-case.mjs?v=orbitHD";
import {dialTexture} from "./watch-dial.mjs?v=orbitHD";
import {watchClockDisplay} from "./wrist-watch-time.mjs?v=20261122";
import {refineAvatarHands} from "./avatar-hand-detail.mjs?v=wrist4";
import {buildEyePalette,advanceEyeContact,cameraHeadLook,eyeCameraShifts,smoothEyeShifts,EYE_GAZE_GLSL} from "./avatar-eye-contact.mjs?v=portrait21";
import {refineAvatarFace,useAvatarFaceDetail} from "./avatar-detail.mjs?v=20270101-person-detail-merge";
import {actorPhase,humanBuild} from "./avatar-human-motion.mjs?v=wrist4";
import {avatarBaseModel,avatarModelScale,avatarMeshPalette,avatarModelProfile,juvenileAvatar,avatarSafeOutfit,avatarSafeAppearance} from "./avatar-model-profiles.mjs?v=trio23-rin24-rin41c";
import {avatarHeadFrame,avatarSurfaceParams,avatarViewOrigin,AVATAR_SURFACE_GLSL} from "./avatar-surface.mjs?v=trio23-rin41c-points2";
import {shipSeatOffset} from "./ship-seat-alignment.mjs?v=20261231-bridge-decisions";
import {deformAvatarV10Face} from "./avatar-v10-face.mjs?v=1";
import {deformAvatarReviewFace} from "./avatar-review-face.mjs?v=trio23-rin24-rin41c-points2";
import {reviewShaderParams,reviewHairPreset} from "./avatar-review-adapter.mjs?v=trio23-rin41c";
import {shaderBodyParams,shaderSwimParams,isBodySurface} from "./avatar-v10-body.mjs?v=20261114-body";
import {createAvatarV10BodyMesh,createAvatarV10FootMeshes} from "./avatar-v10-body-mesh.mjs?v=20261115-feet";
import {createAvatarV10ProceduralBody} from "./avatar-v10-procedural-body.mjs?v=20270101-bridge-five";
import {createAvatarV10InspectionMeshes} from "./avatar-v10-inspection-mesh.mjs?v=20270101-bridge-five";
import {parseFrontierRig,poseFrontierRig,matIdentity,matMultiply} from "./frontier-animated.mjs?v=m01-water7-trio23";
import {normalizeAvatarAnatomy} from "./avatar-anatomy-schema.mjs?v=20261118-obstetric";
import {currentXRMotionActorPose} from "./xr-motion-actor.mjs?v=20261118-vr-mocap";
import {isAvatarHandDetail,preserveAvatarSkinDetail} from "./avatar-v10-skin-detail.mjs?v=20270101-hands";
const EMPTY_HEAD_FRAME=new Float32Array(4);
function vertexShader(capture){
 const VS=`#version 300 es\nprecision highp float;\nprecision highp int;\nlayout(location=0) in vec3 aPos;\nlayout(location=1) in vec3 aNormal;\nlayout(location=2) in vec3 aColor;\nlayout(location=3) in vec2 aUv;\nlayout(location=4) in vec4 aJoints;\nlayout(location=5) in vec4 aWeights;\nlayout(location=6) in vec3 aMorph0;\nlayout(location=7) in vec3 aMorph1;\nuniform mat4 uVP,uAvatar,uNode;\nuniform sampler2D uBones;\nuniform bool uSkin;\nuniform vec2 uMorph;\nuniform vec3 uCenter;\nuniform float uScale;\nuniform bool uLinearShape;
uniform vec3 uBodyTop,uBodyMid,uBodyLow;
uniform vec3 uReviewA,uReviewB,uReviewC,uReviewD;
uniform vec3 uReviewVol,uReviewShape,uReviewFirm;
uniform vec2 uReviewHair;
uniform float uReviewMotion,uReviewHairMesh;
uniform vec4 uStudySculpt,uStudyLandmarks;
uniform vec3 uStudyLimbs,uStudyMotion;
uniform bool uAnatomy;
out vec3 vColor,vNormal;
uniform vec3 uFaceTone,uComplexion;
uniform vec2 uEyeStyle;
uniform bool uPortrait,uBrunettePalette,uHairline;
uniform vec2 uSpeech;
uniform vec4 uJaw;
uniform vec2 uMouth;
uniform float uNeckShade;
uniform vec4 uMuscles,uHeadFrame,uNuance;
uniform vec4 uLeftShell,uRightShell;
uniform vec2 uLipShape;
uniform highp ivec3 uOral;
out float vOrbitMask;
out vec2 vWindow;
uniform vec3 uLight;
uniform vec4 uViewOrigin;
uniform bool uSoftPortrait;
out vec3 vPortrait;\nout vec3 vSurfacePosition;\nout vec2 vUv;\nout vec3 vBodyCoord;
${capture?'out vec4 vPointClip;':''}
out vec3 vRestBodyCoord;\n${EYE_GAZE_GLSL}\nmat4 bone(int j){\n return mat4(texelFetch(uBones,ivec2(0,j),0),texelFetch(uBones,ivec2(1,j),0),texelFetch(uBones,ivec2(2,j),0),texelFetch(uBones,ivec2(3,j),0));\n}\nvoid main(){\n float closure=uMorph.x;
 if(uPortrait&&uOral.x>0){
  int id=gl_VertexID,cell=id%1050;
  if(id>=2100&&id<3045)closure=0.;
  bool lash=id>=3360&&id<3660;
  if(lash||(id<2100&&cell>=455&&cell<805)){
   bool left=lash?id<3510:id<1050;
   float lidPitch=left?uEyeShift.y:uEyeShift.w;
   float rest=lash||cell>=630?clamp(.155-.58*lidPitch,.025,.31):.075;
   float bias=(left?-1.:1.)*uNuance.w;
   // Lift the lower lid with the cheek. Both margins still meet at full blink.
   if(!lash&&cell<630)rest+=.105*uNuance.z;
   closure=clamp(mix(rest+bias,1.,closure),0.,1.);
  }
 }
 bool eyeCap=uPortrait&&uOral.x>0&&gl_VertexID<2100&&gl_VertexID%1050<455;
 vec4 p=vec4(eyeCap?aPos:aPos+aMorph0*closure+aMorph1*uMorph.y,1.0);\n vec3 normal=aNormal;
 if(uSpeech.x>0.){
  // Rotate the lower arch, tongue, chin and skin before skeletal posing.
  // The normal receives only the rotational part of the transform.
  mat2 arc=mat2(uJaw.x,uJaw.y,-uJaw.y,uJaw.x)*min(0.,aUv.x);
  p.yz+=arc*p.yz+min(0.,aUv.x)*uJaw.zw;
  normal.yz+=arc*normal.yz;
  p.y+=max(0.,aUv.x)*uSpeech.x;
 }
 float cornerLift=uMuscles.w+sign(aPos.x)*uNuance.y;
 p.y+=uHeadFrame.x>0.?.001*cornerLift*aUv.y:aUv.y*uSpeech.y;
 if(uPortrait&&uOral.x>0&&gl_VertexID>=3360&&gl_VertexID<3660){
  int k=gl_VertexID-3360,cluster=(k%150)/5;
  float s=k<150?-1.:1.,t=float(cluster)/29.;
  if(k<150)t=1.-t;
  float strand=float(k/5);
  float d=k%5==4?1.:k%5>=2?.55:0.;
  float variation=sin(strand*2.316)+.47*cos(strand*4.29);
  float fan=d*(.66+.30*variation)*smoothstep(0.,.38,t)*(1.+1.62*uComplexion.y);
  p.x+=.0023*s*fan*(t+.58*sin(strand*2.18));
  p.y+=.0015*fan*(1.-1.55*closure);
  p.z+=.00076*fan;
 }
 if(uPortrait&&uOral.x>0&&gl_VertexID<2100){
  int row=(gl_VertexID%1050)/35;
  if(row>=20&&row<=22)p.z-=.0031*smoothstep(19.,22.,float(row))*(1.-closure);
 }
 // A linear blink or smile chord cuts through a spherical eye. Project
 // the moving rim and lash roots after both morphs, before bone rotation.
 if(uPortrait&&uOral.x>0){
  int i=gl_VertexID;
  bool fringe=i>=3360&&i<3660;
  if(fringe||(i<2100&&i%1050>=455&&i%1050<805)){
   vec4 shell=(fringe?i<3510:i<1050)?uLeftShell:uRightShell;
   vec2 delta=p.xy-shell.xy;
   float dome2=shell.w*shell.w-dot(delta,delta);
   if(dome2>0.){
    float outer=shell.z+sqrt(dome2)+shell.w*(fringe?.017:.014);
    p.z=max(p.z,outer);
   }
  }
 }
 // A continuous brow arc. Both sides share the same inner-to-outer basis.
 if(uPortrait&&gl_VertexID<2100&&gl_VertexID%1050>=805){
  float archPos=float(gl_VertexID%35)/34.;
  if(gl_VertexID<1050)archPos=1.-archPos;
  float liftMM=mix(uMuscles.x,uMuscles.y,smoothstep(.02,.82,archPos))+sign(aPos.x)*uNuance.x;
  liftMM*=1.-.36*smoothstep(.72,1.,archPos);
  p.y+=.001*liftMM;
  p.z+=.00026*abs(liftMM);
 }
 if(uHeadFrame.x>0.&&uMuscles.z>0.){
  vec3 localHead=(aPos-uCenter)*uScale*uHeadFrame.x+uHeadFrame.yzw;
  vec2 cheekDelta=(vec2(abs(localHead.x),localHead.y)-vec2(.047,-.042))/vec2(.027,.024);
  float cheekMask=exp(-dot(cheekDelta,cheekDelta))*smoothstep(.038,.075,localHead.z)*smoothstep(-.071,-.046,localHead.y);
  p.yz+=vec2(.0031,.0021)*cheekMask*uMuscles.z;
 }
 bool lip=gl_VertexID>=2100&&gl_VertexID<3045;
 bool lining=uOral.x>0&&gl_VertexID>=uOral.x&&gl_VertexID<uOral.y-1;
 if(uPortrait&&(lip||lining)){
  int column=lip?(gl_VertexID-2100)%35:(gl_VertexID-uOral.x)%35;
  float edge=abs(float(column)-17.)/17.;
  float liningDepth=lip?1.:1.-float((gl_VertexID-uOral.x)/70)*.25;
  // The authored smile separates both lips, even at low weights.
  // Retain a soft seal at rest, releasing for speech or a broad smile.
  if(lip&&uOral.x>0){
   float lipRow=float((gl_VertexID-2100)/35);
   float seam=clamp(min(lipRow,26.-lipRow)/8.,0.,1.);
   float seal=uMorph.y*(1.-smoothstep(.675,.80,uMorph.y))*(1.-smoothstep(.0,.12,uSpeech.x));
   p.y+=(lipRow<9.?1.:-1.)*.00174*seal*seam*(1.-edge*edge);
   // Avoid a V-shaped smile. Keep both corners and the lip borders fixed.
   float grin=smoothstep(.44,.93,uMorph.y);
   p.y+=.00172*grin*(1.-edge)*(1.-edge)*seam;
  }
  // Carry the corner into the inner lip rather than exposing a gap.
  float lipEdge=smoothstep(.12,1.,edge);
  p.y+=.001*cornerLift*lipEdge*liningDepth;
 }
 // Apply one field across the lip, the adjoining cheek and the lining.
 // Using rest coordinates keeps the lower border attached as the jaw opens.
 if((uLipShape.x>0.||uLipShape.y>0.)&&(uOral.x==0||lip||lining)){
  vec3 local=vec3(aPos.x,aPos.y-uMouth.x,aPos.z)*uMouth.y;
  float band=(1.-smoothstep(.010,.028,abs(local.y)))*(1.-smoothstep(.032,.068,abs(local.x)));
  float weight=band*smoothstep(.060,.094,local.z);
  p.x*=1.+weight*(.11*uLipShape.y-.39*uLipShape.x);
  p.z+=weight*(.0046*uLipShape.x-.0007*uLipShape.y);
 }
 mat4 m=uNode;\n if(uSkin){\n  float w=aWeights.x+aWeights.y+aWeights.z+aWeights.w;\n  m=w>.001?bone(int(aJoints.x))*aWeights.x+\n             bone(int(aJoints.y))*aWeights.y+\n             bone(int(aJoints.z))*aWeights.z+\n             bone(int(aJoints.w))*aWeights.w:mat4(1.0);\n }\n vec4 posed=m*p;\n vec3 v=(posed.xyz-uCenter)*uScale;
 float y=v.y;
 float shapeY=uLinearShape?(aPos.y-uCenter.y)*uScale:y;
 float shoulders=exp(-pow(abs(shapeY-1.42)/.20,2.));
 float chest=exp(-pow(abs(shapeY-1.22)/.20,2.));
 float waist=exp(-pow(abs(shapeY-.99)/.20,2.));
 float hips=exp(-pow(abs(shapeY-.83)/.18,2.));
 float arms=smoothstep(.27,.49,abs(uLinearShape?(aPos.x-uCenter.x)*uScale:v.x))*smoothstep(.67,.91,shapeY)*(1.0-smoothstep(1.57,1.72,shapeY));
 float hands=smoothstep(.52,.75,abs(uLinearShape?(aPos.x-uCenter.x)*uScale:v.x))*smoothstep(.65,.81,shapeY)*(1.0-smoothstep(1.24,1.44,shapeY));
 float legs=1.0-smoothstep(.65,.89,shapeY);
 float feet=1.0-smoothstep(.07,.22,shapeY);
 float xWidth=1.0+uBodyTop.y*.19*shoulders+uBodyTop.z*.12*chest+
   uBodyMid.x*.16*waist+uBodyMid.y*.17*hips+uBodyMid.z*.13*arms+
   uBodyLow.x*.14*hands+uBodyLow.y*.14*legs+uBodyLow.z*.15*feet;
 float zWidth=1.0+uBodyTop.z*.14*chest+uBodyMid.x*.10*waist+
   uBodyMid.y*.12*hips+uBodyMid.z*.10*arms+uBodyLow.y*.10*legs;
 vBodyCoord=v;
 vRestBodyCoord=(aPos-uCenter)*uScale;
 if(uLinearShape){
  // Skin the rest-space offset with the joint, so reaching forward does
  // not stretch an arm or pull the hand away from a held object.
  vec3 offset=vec3(vRestBodyCoord.x*(xWidth-1.0),0.,vRestBodyCoord.z*(zWidth-1.0));
  v+=mat3(m)*offset*(1.0-hands);
 }else{v.x*=xWidth;v.z*=zWidth;}
 v.y*=1.0+uBodyTop.x*.16;
 // Original Avatar Review percent scales: head, torso, arms, legs, hands, feet.
 float ay=abs(v.x);
 float head=smoothstep(1.45,1.62,y);
 float torso=smoothstep(.69,.89,y)*(1.0-smoothstep(1.43,1.58,y))*(1.0-smoothstep(.29,.52,ay));
 float arm=smoothstep(.24,.45,ay)*smoothstep(.66,.93,y)*(1.0-smoothstep(1.47,1.62,y));
 float hand=smoothstep(.53,.73,ay)*smoothstep(.65,.81,y)*(1.0-smoothstep(1.16,1.39,y));
 float leg=(1.0-smoothstep(.70,.94,y))*(1.0-smoothstep(.15,.28,y));
 float foot=(1.0-smoothstep(.07,.25,y));
 arm*=1.0-hand;
 leg*=1.0-foot;
 float wX=1.0+uReviewA.y*head+uReviewB.x*torso+
  uReviewB.z*arm+uReviewC.y*leg+uReviewD.x*hand+uReviewD.z*foot;
 float wZ=1.0+uReviewA.y*head+uReviewB.x*torso+
  uReviewB.z*arm+uReviewC.y*leg+uReviewD.x*hand+uReviewD.z*foot;
 v.x*=wX;v.z*=wZ;
 v.y+=uReviewC.x*clamp(y-.13,0.0,.67)+
  uReviewA.z*clamp(y-.80,0.0,.68)+uReviewA.x*clamp(y-1.48,0.0,.26);
 v.x+=sign(v.x)*(uReviewB.y*.13*arm+uReviewC.z*.11*hand);
 v.y+=uReviewB.y*.075*arm+uReviewC.z*.045*hand+uReviewD.y*.028*foot;
 // Original localized volume sculpt (avatar-deformation.js), adapted from
 // head-relative metres to the 1.8m compact avatar.
 float h=y-.84,ax=ay;
 float front=smoothstep(.018,.089,vBodyCoord.z);
 float back=smoothstep(.021,.084,-vBodyCoord.z);
 float lateral=1.0-smoothstep(.181,.247,ax);
 float reviewChest=exp(-pow((ax-.085)/.092,2.)-pow((h-.326)/.078,2.));
 float abdomen=exp(-pow(ax/.116,2.)-pow((h-.141)/.106,2.));
 float glutes=exp(-pow((ax-.076)/.093,2.)-pow((h+.035)/.108,2.));
 float breastBias=clamp((.326-h)/.083,-1.,1.);
 float bellyBias=clamp((.170-h)/.11,-1.,1.);
 float seatBias=clamp((h+.051)/.102,-1.,1.);
 float bumpX=v.x*lateral*(.14*uReviewVol.x*reviewChest*front+
  .19*uReviewVol.y*abdomen*front+
  glutes*back*(.22*uReviewVol.z+.073*uReviewShape.z));
 float bumpY=lateral*(-.018*reviewChest*front*uReviewShape.x-
  .014*abdomen*front*uReviewShape.y+.017*glutes*back*uReviewShape.z);
 float bumpZ=lateral*(front*(reviewChest*(.057*uReviewVol.x+
  .029*uReviewShape.x*(.40+.77*breastBias))+
  abdomen*(.073*uReviewVol.y+.032*uReviewShape.y*(.50+.64*bellyBias)))-
  back*glutes*(.068*uReviewVol.z+.038*uReviewShape.z*(.48+.62*seatBias)));
 v+=vec3(bumpX,bumpY,bumpZ);
 // Subtle adult torso surface relief follows the same normalized rest coordinates
 // as the color detail, and only affects the unlocked base study surface.
 if(uAnatomy){
  float axSkin=abs(vBodyCoord.x);
  float frontSkin=smoothstep(.055,.14,vBodyCoord.z);
  float pecRelief=exp(-pow((axSkin-uStudyLandmarks.z)/.081,2.)-pow((y-uStudyLandmarks.x)/.069,2.));
  float rectusRelief=exp(-pow((axSkin-.064)/.055,2.))*
   (exp(-pow((y-uStudyLandmarks.y-.075)/.028,2.))+
    exp(-pow((y-uStudyLandmarks.y-.016)/.028,2.))+
    exp(-pow((y-uStudyLandmarks.y+.047)/.028,2.)));
  float navelDimple=exp(-pow(axSkin/.016,2.)-pow((y-uStudyLandmarks.y)/.019,2.));
  v.z+=frontSkin*(.012*pecRelief+.0055*rectusRelief-.006*navelDimple+
   .009*uStudySculpt.x*pecRelief+.007*uStudySculpt.y*rectusRelief-
   .008*uStudySculpt.z*navelDimple);
  float backSkin=smoothstep(.04,.13,-vBodyCoord.z);
  float buttockRelief=exp(-pow((axSkin-.094)/.10,2.)-pow((y-.79)/.14,2.));
  v.z-=backSkin*.012*uStudySculpt.w*buttockRelief;
  float upperArmRelief=exp(-pow((axSkin-.36)/.125,2.)-pow((y-1.22)/.21,2.));
  float thighRelief=exp(-pow((axSkin-.145)/.12,2.)-pow((y-.53)/.26,2.));
  v.x+=sign(v.x)*(.012*uStudyLimbs.x*upperArmRelief+
    .014*uStudyLimbs.y*thighRelief);
 }
 // Three.js editor uses additional skinned soft-bones. The WebGL renderer
 // approximates their motion without changing the shared rig topology.
 float motion=sin(uReviewMotion*13.0)*smoothstep(.01,.16,uReviewMotion);
 float softness=dot(vec3(reviewChest*front,abdomen*front,glutes*back),
  (1.0-uReviewFirm)*.0035)*lateral*motion;
 // Optional inertia lag for soft tissue, conservative to prevent clothing clipping.
 float studyLag=sin(uReviewMotion*9.2-.52)*smoothstep(.01,.18,uReviewMotion);
 float studySoft=lateral*studyLag*.010*(uStudyMotion.x*reviewChest*front+
   uStudyMotion.y*abdomen*front+uStudyMotion.z*glutes*back);
 v.z+=(softness+(uAnatomy?studySoft:0.0))*sign(v.z);
 if(uReviewHairMesh>.5){
  // Hair length and volume are authored in the rest frame. In a deep bow
  // the crown must not be treated as loose ends or scaled away from the skull.
  float ends=1.0-smoothstep(1.48,1.66,vRestBodyCoord.y);
  vec3 groom=vRestBodyCoord*uReviewHair.y*(.32+.44*ends);
  groom.y=uReviewHair.x*ends*(uReviewHairMesh>1.5?-.14:.22);
  groom.x+=ends*ends*.004*sin(uReviewMotion*6.5-ends*1.9)*smoothstep(.01,.22,uReviewMotion);
  v+=mat3(m)*groom;
 }
 gl_Position=uVP*uAvatar*vec4(v,1.0);
 ${capture?'vPointClip=gl_Position; gl_PointSize=1.0;':''}\n vSurfacePosition=mat3(uAvatar)*v;\n vNormal=normalize(mat3(uAvatar)*mat3(m)*normal);\n vColor=avatarEyeColor(aColor);
 // Soft occlusion from the chin, limited to the six neck rings.
 if(uNeckShade>0.&&gl_VertexID<240){
  vec3 neck=vec3(aPos.x,aPos.y-uMouth.x,aPos.z)*uMouth.y;
  float occlusion=smoothstep(-.134,-.045,neck.y+uNeckShade-.37*abs(neck.x));
  vColor*=1.-vec3(.65,.71,.74)*occlusion*smoothstep(-.074,.011,neck.z);
 }
 vOrbitMask=0.;
 vWindow=vec2(0.);
 vPortrait=vec3(0.);
 if(uPortrait){
  int id=gl_VertexID,cell=id%1050;
  if(uOral.x>0&&id>=uOral.x)vPortrait.z=id>=uOral.z?7.:id>=uOral.y?8.:7.;
  else if(id>=3660){vPortrait.z=6.;vOrbitMask=1.;}
  else if(id>=3360){
   // Short, tapered lash tips. The base is the same point as the moving lid.
   int k=(id-3360)%5;
   vPortrait=vec3(k==4?0.:k%2==0?-1.:1.,k==4?1.:k>=2?.53:0.,9.);
   vColor*=.57;
  }
  else if(id>=2100){
   vPortrait.z=aColor.g>aColor.r*.76?8.:7.;
   if(id<3045&&uOral.x>0){
    int r=(id-2100)/35;
    // Signed lip coordinates run from the skin border to the mouth seam.
    vPortrait.x=float((id-2100)%35)/34.;
    vPortrait.y=r<9?-(.01+float(r)/8.):.01+float(26-r)/8.;
   }
   if(uBrunettePalette&&vPortrait.z==7.)vColor*=vec3(1.05,.74,.78);
  }
  else if(cell>=455){
   vPortrait.z=cell>=805?2.:1.;
   if(cell>=805&&uOral.x>0){
    float col=float(cell%35)/34.;
    vPortrait=vec3(id<1050?1.-col:col,(float(cell/35-23)/6.+(id<1050?0.:1.))*.5,10.);
   }
   // Track the actual lower lid, including its closed morph.
   if(cell<630)vPortrait.xy=vec2(float(cell%35)/34.,float(cell/35-13)*.25);
   else if(cell<805&&uOral.x>0){
    // As the crease unfolds, keep the shadow close to the lash roots.
    float unfolding=smoothstep(.18,.95,closure);
    float row=float(cell/35-18);
    vPortrait.xy=vec2(float(cell%35)/34.,-.001-row*.249);
    vColor*=1.+unfolding*(row<.5?.46:row<1.5?1.06:row<2.5?.28:.035);
    vec3 closedNormal=normalize(vec3(aNormal.x,-.13+.09*row,.94));
    vNormal=normalize(mat3(uAvatar)*mat3(m)*mix(aNormal,closedNormal,unfolding*.82));
   }
  }
  else{
   vec2 shift=id<1050?uEyeShift.xy:uEyeShift.zw;
   if(uOral.x>0){
    // Rotate the optical frame on the fitted sphere. The eyelids clip
    // the iris naturally at the edge of the aperture.
    float yaw=(id<1050?-.155:.155)+shift.x*1.44;
    float pitch=.015+shift.y*.56;
    vec3 right=vec3(cos(yaw),0.,-sin(yaw));
    vec3 up=vec3(-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch));
    // Only scale the pigment on the globe. The lid contact stays fixed.
    vPortrait=vec3(vec2(dot(aNormal,right),dot(aNormal,up))/(.319*uEyeStyle.x),6.);
    // Add optical curvature only to the normal, preserving the spherical
    // eye geometry and the lid seam. Track the actual gaze of each eye.
    if(uSoftPortrait){
     // Project the key reflection onto the moving optical frame, so the
     // reflected window moves separately from the pupil as gaze shifts.
     vec3 view=normalize(uViewOrigin.xyz-vSurfacePosition*uViewOrigin.w+vec3(.000001));
     vec3 halfDir=normalize(view+normalize(uLight)+vec3(.000001));
     mat3 pose=mat3(uAvatar)*mat3(m);
     vWindow=vec2(dot(halfDir,normalize(pose*right)),dot(halfDir,normalize(pose*up)));
    }
    vec3 tangent=right*vPortrait.x+up*vPortrait.y;
    float dome=1.-smoothstep(.69,1.24,length(vPortrait.xy));
    vec3 cornea=aNormal+dome*(.19*tangent+vec3(id<1050?.13:-.13,0.,0.));
    vNormal=normalize(mat3(uAvatar)*mat3(m)*cornea);
    vColor=aColor*(uBrunettePalette?vec3(.34,.27,.32):vec3(1.));
   }else{
    vec2 q=vec2(float(cell%35)/34.,float(cell/35)/12.);
    vPortrait=vec3((q-shift-.5)*vec2(5.3,1.62),6.);
   }
   float shut=smoothstep(.78,.98,uMorph.x);
   vColor=mix(vColor,vec3(.11,.046,.027),shut);
   if(shut>.92)vPortrait.z=2.;
  }
  if(uFaceTone.x>0.){
   if(id<2100&&cell>=455&&cell<805)vColor*=uFaceTone;
   else if(id<2100&&cell>=805)vColor*=uFaceTone;
   else if(id>=2100&&id<3045&&vPortrait.z==7.)vColor*=mix(vec3(1.),uFaceTone,.7);
   else if(vPortrait.z==6.&&uBrunettePalette)vColor=vec3(.108,.054,.025);
  }
 }\n vUv=uHairline?aPos.xy:aUv;
 if(uReviewHairMesh>.5&&gl_VertexID>=3521&&gl_VertexID<5445&&(abs(length(aUv)-.52)<.002||abs(length(aUv)-.88)<.002))
  vPortrait.x=1.-min(1.,float((gl_VertexID-3521)/52)/3.);
 if(eyeCap){
  int c=gl_VertexID%1050;
  bool leftEye=gl_VertexID<1050;
  float tilt=leftEye?uEyeShift.y:uEyeShift.w;
  float offset=(leftEye?-1.:1.)*uNuance.w;
  float lower=clamp(mix(.075+.105*uNuance.z+offset,1.,closure),0.,1.);
  float upper=clamp(mix(clamp(.155-.58*tilt,.025,.31)+offset,1.,closure),0.,1.);
  float lo=dot(aMorph0,vec3(1.,lower,uMorph.y));
  float hi=dot(aMorph1,vec3(1.,upper,uMorph.y));
  // Clip the exposed globe below and above the moving wet margins.
  vUv=vec2(float(c%35)/34.,(aPos.y-lo)/max(.00025,hi-lo));
  if(hi<=lo)vUv.y=-2.;
 }\n}`;
 return VS;
}
const FS=`#version 300 es\nprecision highp float;\nin vec3 vColor,vNormal;
#define UE_PORTRAIT
in float vOrbitMask;
in vec2 vWindow;
in vec3 vPortrait;\nin vec2 vUv;\nin vec3 vBodyCoord;
in vec3 vRestBodyCoord;\nuniform vec3 uLight;\nuniform sampler2D uColorTexture;\nuniform bool uTextured,uLinearColor,uGloves;\nuniform vec3 uGloveColor;\nuniform bool uSwimBody,uSwimFabric;\nuniform int uSwimStyle;\nuniform vec3 uSwimColor;
uniform bool uAnatomy;\nuniform vec3 uStudyLimbs;\nuniform vec4 uStudyLandmarks;\nuniform float uOpacity;
uniform highp ivec3 uOral;
uniform bool uHairline,uCharacter;
uniform vec4 uMuscles,uNuance;
uniform vec3 uProfileTint,uFaceTone;
uniform vec2 uEyeStyle;
uniform vec4 uProfileHair; uniform bool uDial,uCase;\nout vec4 fragColor;\n${AVATAR_SURFACE_GLSL}\n${ORBIT_FINISH}\nvoid main(){\n vec4 texel=uTextured?texture(uColorTexture,vUv):vec4(1.0);\n // Skin covers the globe beyond its palpebral aperture.
 if(texel.a<.1||vOrbitMask>.015)discard;
 if(vPortrait.z==6.&&uOral.x>0&&(vUv.y<-.045||vUv.y>1.045))discard; if(uCase||uDial){
  vec3 V=normalize(uViewOrigin.xyz-vSurfacePosition*uViewOrigin.w+vec3(.000001));
  fragColor=vec4(orbitFinish(uDial?texel.rgb:vColor,normalize(vNormal),V,normalize(uLight),uDial,vUv),uOpacity);return;
 }\n float sun=max(dot(normalize(vNormal),normalize(uLight)),0.0);\n vec3 sampleColor=uSurfaceParams.x>.5&&uTextured?avatarSrgbToLinear(texel.rgb):texel.rgb;\n vec3 color=(uGloves?uGloveColor:vColor)*sampleColor*(.6+.4*sun);
 if(vPortrait.z<.5&&vPortrait.x>0.&&uSurfaceParams.x==2.){
  float along=atan(vUv.y,vUv.x+.00001)*117.;
  float taper=.27+.15*sin(along)+.56*skinGrain(vec2(along*2.78,vPortrait.x*.6));
  if(1.-vPortrait.x<taper)discard;
 }
 float coverage=1.;
 // Only feather the overlapping lip rings. Keep the mouth lining opaque.
 if(uSoftPortrait&&vPortrait.z==7.&&uOral.x>0&&abs(vPortrait.y)>.001){
  float edge=abs(vPortrait.y)-.01;
  float corner=smoothstep(.62,.97,abs(2.*vPortrait.x-1.));
  coverage=mix(.10,1.,smoothstep(0.,.18,edge))*(1.-.39*corner*(1.-smoothstep(.18,.92,edge)));
 }
 // Feather the outer skin strip into the socket; keep the wet margins opaque.
 if(vPortrait.z==1.&&uOral.x>0){
  float tissue=vPortrait.y<0.?-vPortrait.y:1.-vPortrait.y;
  coverage=(1.-smoothstep(.36,.99,tissue))*smoothstep(0.,.067,min(vPortrait.x,1.-vPortrait.x));
 }
 if(vPortrait.z==9.){
  float w=max(.15,fwidth(vPortrait.x));
  coverage=(1.-smoothstep(.34,.94+w,abs(vPortrait.x)))*(.87-.57*vPortrait.y);
 }
 if(vPortrait.z>9.5){
  vec2 uv=vPortrait.xy;
  float t=uv.x,h=fract(uv.y*2.);
  float bulk=smoothstep(0.,.23,t)*(1.-smoothstep(.71,1.,t))*smoothstep(0.,.34,min(h,1.-h));
  float hairs=texture(uColorTexture,uv).r;
  coverage=clamp(.32*bulk+.85*hairs,0.,.965)*smoothstep(0.,.17,min(h,1.-h));
  coverage*=1.-uEyeStyle.y*(1.-smoothstep(.08,.54,t));
  if(coverage<.008)discard;
  color=(vec3(.042,.023,.014)+.33*uProfileHair.rgb)*(.6+.4*sun);
  // Brow shafts are less reflective than the lightest strands on the crown.
  color*=1.-.46*uComplexion.y*smoothstep(.25,.46,uProfileHair.r);
 }
 color*=uProfileTint;
 color=mix(color,uProfileHair.rgb*(.60+.40*sun)*(.65+.35*dot(texel.rgb,vec3(.299,.587,.114))),uProfileHair.a);
 if(uProfileHair.a>0.&&uSurfaceParams.x==2.&&vUv.x>=3.&&vUv.y>=0.&&vPortrait.z<.5){
  vec3 tone=uFaceTone.x>0.?uFaceTone:vec3(1.);
  color=mix(color,vec3(.49,.235,.157)*tone,smoothstep(3.53,4.,vUv.x)*(.49+.37*vUv.y));
 }
 // Procedural skin-fitting swimwear: works for every V10 body without
 // hiding the body mesh or showing the unrelated casual outfit.
 if(uSwimFabric)color=mix(color,uSwimColor*(.7+.3*sun),.92);\n if(uSwimBody){
  float y=vBodyCoord.y,x=abs(vBodyCoord.x);
  float torso=1.0-smoothstep(.30,.45,x);
  float hip=1.0-smoothstep(.30,.49,x);
  float upper=smoothstep(1.07,1.15,y)*(1.0-smoothstep(1.34,1.43,y))*torso;
  float lower=smoothstep(.68,.74,y)*(1.0-smoothstep(.90,.97,y))*hip;
  float onepiece=smoothstep(.72,.82,y)*(1.0-smoothstep(1.35,1.44,y))*torso;
  float coverage=uSwimStyle==1?max(onepiece,lower):(uSwimStyle==2?max(upper,lower):lower);
  color=mix(color,uSwimColor*(.7+.3*sun),clamp(coverage,0.0,1.0));
 }
 // Soft anatomical landmarks in rest-pose coordinates: pectorals, linea alba,
 // three paired rectus abdominis segments and a recessed umbilicus.
 // They respond to the body's pose, remain subtle and never appear on clothing.
 if(uAnatomy){
  float anatomyY=vRestBodyCoord.y,anatomyX=abs(vRestBodyCoord.x);
  float chestY=uStudyLandmarks.x,navelY=uStudyLandmarks.y;
  float anatomyFront=smoothstep(.065,.17,vRestBodyCoord.z)*
   smoothstep(.02,.60,normalize(vNormal).z);
  float pec=exp(-pow((anatomyX-uStudyLandmarks.z)/.082,2.)-pow((anatomyY-chestY)/.070,2.));
  float pecUnderline=exp(-pow((anatomyY-chestY+.070)/.016,2.))*
   (1.0-smoothstep(.125,.20,anatomyX));
  float sternum=exp(-pow(anatomyX/.022,2.))*
   smoothstep(chestY-.12,chestY-.06,anatomyY)*(1.0-smoothstep(chestY+.07,chestY+.11,anatomyY));
  float absColumn=exp(-pow((anatomyX-.066)/.057,2.));
  float absTop=exp(-pow((anatomyY-navelY-.081)/.031,2.));
  float absMid=exp(-pow((anatomyY-navelY-.021)/.030,2.));
  float absLow=exp(-pow((anatomyY-navelY+.046)/.032,2.));
  float abLines=exp(-pow((anatomyY-navelY-.055)/.011,2.))+
   exp(-pow((anatomyY-navelY+.012)/.011,2.));
  float alba=exp(-pow(anatomyX/.013,2.))*
   smoothstep(navelY-.055,navelY-.012,anatomyY)*(1.0-smoothstep(chestY-.105,chestY-.075,anatomyY));
  float navel=exp(-pow(anatomyX/.012,2.)-pow((anatomyY-navelY)/.015,2.));
  float navelRim=exp(-pow(anatomyX/.024,2.)-pow((anatomyY-navelY-.003)/.023,2.));
  float sculpt=.036*pec-.055*pecUnderline-.028*sternum+
   .029*absColumn*(absTop+absMid+absLow)-.038*absColumn*abLines-
   .045*alba+.023*navelRim-.11*navel;
  color*=1.0+anatomyFront*sculpt;
  if(uStudyLimbs.z>.5){
   // Simple muscle location shading, NOT a clinical dissection model.
   float groupShape=exp(-pow((anatomyX-.1)/.095,2.)-pow((anatomyY-1.24)/.11,2.))+
    exp(-pow((anatomyX-.07)/.06,2.)-pow((anatomyY-1.00)/.17,2.));
   color=mix(color,color*vec3(1.07,.90,.88),clamp(anatomyFront*groupShape*.18,0.0,.18));
  }
 }
 // Nonsexual adult body landmarks for future infant-feeding positioning.
 // Rest-pose coordinates keep the areola fixed to the chest during movement.
 // Only the unlocked base study body enables this, never clothing or swimwear.
 if(uAnatomy){
  float ax=abs(vRestBodyCoord.x);
  float d=length(vec2((ax-uStudyLandmarks.z)/.031,(vRestBodyCoord.y-uStudyLandmarks.x)/.032));
  float front=smoothstep(.08,.15,vRestBodyCoord.z)*
   smoothstep(.06,.42,normalize(vNormal).z);
  float areola=1.0-smoothstep(.75,.94,d);
  float tip=1.0-smoothstep(.12,.26,d);
  color=mix(color,color*vec3(.81,.63,.62),.56*front*areola);
  color=mix(color,color*vec3(.78,.59,.60),.37*front*tip);
  float navelMark=length(vec2(vRestBodyCoord.x/.014,(vRestBodyCoord.y-uStudyLandmarks.y)/.016));
  color=mix(color,color*vec3(.61,.52,.49),.63*front*(1.0-smoothstep(.65,.84,navelMark)));
 }
 if(uSurfaceParams.x>.5||(uOral.x>0&&vPortrait.z==6.))color=avatarSurfaceLighting(color/(.6+.4*sun),vNormal,vRestBodyCoord,uLight);\n if(uLinearColor)color=mix(color*12.92,1.055*pow(color,vec3(1.0/2.4))-.055,step(vec3(.0031308),color));
 fragColor=vec4(color,clamp(uOpacity*coverage,0.0,1.0));\n}`;
function compile(gl,type,src){
 const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
  const reason=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error("GLB shader: "+reason);
 }
 return shader;
}
function createProgram(gl,capture=false){
 const vert=compile(gl,gl.VERTEX_SHADER,vertexShader(capture)),frag=compile(gl,gl.FRAGMENT_SHADER,FS);
 const program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);
 if(capture)gl.transformFeedbackVaryings(program,["vPointClip"],gl.INTERLEAVED_ATTRIBS);
 gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  const reason=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error("GLB program: "+reason);
 }
 return program;
}
function mesh(gl,prim){
 const vao=gl.createVertexArray(),buffers=[];
 gl.bindVertexArray(vao);
 const streams=apertureStreams(prim,prim.arrays);
 for(const [name,at,size] of [["positions",0,3],["normals",1,3],["colors",2,3],["uv",3,2],
  ["joints",4,4],["weights",5,4],["morph0",6,3],["morph1",7,3]]){
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,streams[name],gl.STATIC_DRAW);
  gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,0,0);
  buffers.push(b);
 }
 const indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,prim.indices,gl.STATIC_DRAW);
 gl.bindVertexArray(null);
 return {vao,buffers,indices,count:prim.indices.length,source:prim};
}
// WebGL2 supports mipmaps even for non-power-of-two GLB images.
function refineAvatarTexture(gl,enabled){
 if(!enabled)return;
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const ext=gl.getExtension("EXT_texture_filter_anisotropic");
 if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}
function loadEyePalette(gl,primitive){
 const data=buildEyePalette(primitive);if(!data)return null;
 const tex=gl.createTexture();
 if(!tex)return null;
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,data.width,data.rows,0,gl.RGBA,gl.UNSIGNED_BYTE,data.pixels);
 gl.activeTexture(gl.TEXTURE1);
 return {...data,tex};
}
function loadTexture(gl,image,owner){
 if(!image?.bytes)return null;
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 const result={tex,ready:false};
 if(typeof createImageBitmap==="function"){
  void createImageBitmap(new Blob([image.bytes],{type:image.mimeType})).then(bitmap=>{
   if(owner.disposed){bitmap.close?.();return;}
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
   refineAvatarTexture(gl,owner.rig.isV10);
   result.ready=true;bitmap.close?.();
  }).catch(e=>console.warn("GLB texture decode:",e));
 }else if(typeof Image!=="undefined"){
  const url=URL.createObjectURL(new Blob([image.bytes],{type:image.mimeType})),im=new Image();
  im.onload=()=>{
   if(!owner.disposed){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);refineAvatarTexture(gl,owner.rig.isV10);result.ready=true;}
   URL.revokeObjectURL(url);
  };
  im.onerror=()=>URL.revokeObjectURL(url);im.src=url;
 }
 return result;
}
const asFloat=m=>new Float32Array(m);
export class SkinnedFrontierAsset{
 constructor(gl,raw,{model=null,pointCapture=false}={}){
  this.gl=gl;this.rig=parseFrontierRig(raw);this.disposed=false;this.instances=new Map();
  refineAvatarHands(this.rig);
  installWatch(this.rig);
  this.detailTriangleDelta=0;this.eyeGazeStates=new Map();this.eyePalette=null;
  // The legacy clothed-silhouette fallback stays selectable, but is no
  // longer the default body in the study/swim base-body modes.
  this.rig.studyModelBust=["lyra","mina","sera"].includes(model);
  // Build the anatomical mesh lazily. The default work/casual roster must
  // not pay the voxelization cost on every avatar at game startup.
  this.proceduralBody=null;this.proceduralAttempted=false;this.inspectionMeshes=null;
  const body=createAvatarV10BodyMesh(this.rig);
  if(body)this.rig.primitives.push(body);
  this.rig.primitives.push(...createAvatarV10FootMeshes(this.rig),...createMealProps(this.rig));
  this.meshes=[];this.textures=new Map();this.boneTexture=null;this.program=null;
  try{
   // Only the independent editor context needs post-skinning positions.
   if(pointCapture){
    try{this.program=createProgram(gl,true);this.captureEnabled=true;}
    catch{this.captureEnabled=false;} // Still allow the 2D chart on limited GPUs.
   }
   this.program??=createProgram(gl);
   this.rig.images.forEach((img,i)=>{if(img)this.textures.set(i,loadTexture(gl,img,this));});
   const portraits=portraitMeshes(this.rig);
   this.meshes=this.rig.primitives.map(pr=>{
    const base=baseJawMesh(pr,portraits.get(pr),this.rig.faceLandmarks);
    return {...mesh(gl,base),texture:this.textures.get(pr.textureImage)||null};
   });
   // Keep source primitive indices for the latest facial and motion tracks.
   // Only the near-detail variant uses the denser VAO, sharing the rig/texture.
   if(this.rig.isV10)for(const [i,part] of this.meshes.entries()){
    part.eyePalette=loadEyePalette(gl,part.source);
    if(part.eyePalette)this.eyePalette??=part.eyePalette;
    const dense=refineAvatarFace(portraits.get(this.rig.primitives[i])??part.source);
    if(dense===part.source)continue;
    part.detail={...mesh(gl,dense),texture:part.texture};
    this.detailTriangleDelta+=(dense.indices.length-part.source.indices.length)/3;
   }
   this.boneTexture=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.boneTexture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   this.u=Object.fromEntries(["uVP","uAvatar","uNode","uBones","uSkin","uMorph","uMuscles","uNuance","uLeftShell","uRightShell","uScale","uCenter","uLight","uColorTexture","uTextured","uLinearColor","uGloves","uGloveColor","uLinearShape","uBodyTop","uBodyMid","uBodyLow","uReviewA","uReviewB","uReviewC","uReviewD","uReviewVol","uReviewShape","uReviewFirm","uReviewHair","uReviewMotion","uReviewHairMesh","uStudySculpt","uStudyLimbs","uStudyMotion","uStudyLandmarks","uOpacity","uProfileTint","uProfileHair","uLipShape","uMouth","uNeckShade","uJaw","uSpeech","uOral","uPortrait","uFaceTone","uBrunettePalette","uHairline","uCharacter","uSoftFringe","uHidePreviewHair","uSoftPortrait","uComplexion","uEyeStyle","uDial","uCase","uSurfaceParams","uHeadFrame","uViewOrigin","uEyePalette","uEyeGrid","uEyeShift","uSwimBody","uSwimFabric","uSwimStyle","uSwimColor","uAnatomy"].map(k=>[k,gl.getUniformLocation(this.program,k)]));
  }catch(error){this.destroy();throw error;}
 }
 get triangles(){return this.rig.triangles+this.detailTriangleDelta;}
 ensureAnatomicalBody(){
  if(this.proceduralAttempted||this.disposed||!this.rig.isV10)return this.proceduralBody;
  this.proceduralAttempted=true;
  const mobile=typeof window!=="undefined"&&Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
  const body=createAvatarV10ProceduralBody(this.rig,{resolution:mobile?.048:.036});
  if(!body){
   console.warn("V10 anatomical body: rig skin joints unavailable; legacy base retained");
   return null;
  }
  this.proceduralBody=body;
  this.rig.primitives.push(body);
  this.meshes.push({...mesh(this.gl,body),texture:null});
  return body;
 }
 ensureInspectionMeshes(){
  if(this.inspectionMeshes||!this.proceduralBody)return this.inspectionMeshes||[];
  this.inspectionMeshes=createAvatarV10InspectionMeshes(this.rig);
  for(const part of this.inspectionMeshes){
   this.rig.primitives.push(part);
   this.meshes.push({...mesh(this.gl,part),texture:null});
  }
  return this.inspectionMeshes;
 }
 pose(id,dt,{viseme=null,moving=false,motion="idle",talking=false,giving=false,motionProgress=null,variant="overhead",hand="right",time=null,gesture=null,lookAt=null,shipSeatTop,seatBlend}={}){
  let state=this.instances.get(id);
  if(!state){state={elapsed:0,face:0,kind:"idle",previous:null,fade:0};this.instances.set(id,state);}
  const kind=Number.isFinite(shipSeatTop)?"Seated":giving?"gift":motion!=="idle"?motion:moving?"walk":talking?"talk":"idle";
  if(kind!==state.kind){state.kind=kind;state.elapsed=0;state.fade=.12;}
  const step=Math.min(.12,Math.max(0,dt));state.elapsed+=step;state.face+=step;
  const body=gesture&&!Number.isFinite(shipSeatTop)?"idle":kind;
  const options={motionProgress,variant,hand,moving};
  if(this.rig.isV10){
   options.humanMotion=true;
   options.phase=actorPhase(id);
  }
  if(Number.isFinite(shipSeatTop)){options.shipSeatPose=true;options.seatBlend=seatBlend;}
  if(lookAt)options.lookAt=lookAt;
  if(gesture)options.gesture=gesture;
  if(!Number.isFinite(shipSeatTop)&&(id==="player"||id==="editor")){
   const actor=currentXRMotionActorPose(typeof performance!=="undefined"?performance.now():Date.now());
   if(actor)options.motionActor=actor;
  }
  const pose=poseFrontierRig(this.rig,body,time??state.elapsed,talking||giving?"faceTalking":"faceIdle",state.face+(this.rig.isV10?options.phase:0),options);
  if(time!==null)state.fade=0;
  if(time===null&&state.fade>0&&state.previous){
   const blend=Math.max(0,Math.min(1,1-state.fade/.12));
   pose.world=pose.world.map((matrix,i)=>matrix.map((value,j)=>(state.previous.world?.[i]?.[j]??value)*(1-blend)+value*blend));
   state.fade=Math.max(0,state.fade-step);
  }
  // Keep expression independent from dialogue. A text bubble can outlive TTS.
  const phase=state.face+(options.phase||0);
  if(viseme)state.voiced=true;
  if(!talking&&!viseme)state.voiced=false;
  // Let unvoiced dialogue close between syllables, too.
  const fallback=talking&&!state.voiced?
   Math.max(0,.23+.27*Math.sin(phase*14+.64*Math.sin(phase*4))+.10*Math.sin(phase*7)):0;
  const target=viseme||[fallback,fallback*.4,0,0];
  const alpha=1-Math.exp(-step*29);
  state.lips=target.map((x,k)=>{
   const prev=state.lips?.[k]||0;
   return prev+(x-prev)*alpha;
  });
  pose.speech=state.lips;
  state.previous=pose;
  return pose;
 }
 applyFace(mesh,fit){
  const rig=this.rig,shape=fit?.appearance||fit?.face;
  if(fit?.preserveOriginal){
   // Face morphs update GPU buffers in place. Switching back to the original
   // must also restore those buffers, not merely disable new deformation.
   if(mesh.appliedFace){
    const attrs=["positions","normals","colors","uv","joints","weights","morph0","morph1"];
    const streams=apertureStreams(mesh.source,mesh.source.arrays);
    for(let i=0;i<attrs.length;i++){
     this.gl.bindBuffer(this.gl.ARRAY_BUFFER,mesh.buffers[i]);
     this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,streams[attrs[i]]);
    }
    mesh.appliedFace=null;mesh.eyeShells=null;
   }
   return;
  }
  if(!rig.isV10||!shape||!rig.faceLandmarks||(mesh.appliedFace===shape&&mesh.appliedProfile===fit.model&&mesh.appliedPoints===fit.points))return;
  const female=["lyra","mina","sera"].includes(avatarBaseModel(fit?.model));
  const data=fit?.appearance?deformAvatarReviewFace(mesh.source,shape,rig.faceLandmarks,female,!(mesh.source.cavities||mesh.source.jaw),avatarModelProfile(fit.model)?.sculpt,fit.points):
   deformAvatarV10Face(mesh.source,shape,rig.faceLandmarks);
  if(!data)return;
  fitSpheres(mesh.source,data);
  if(mesh.source.cavities)mesh.eyeShells=eyeShells(mesh.source,data);
  const attributes=["positions","normals","colors","uv","joints","weights","morph0","morph1"];
  for(const [attribute,values] of Object.entries(apertureStreams(mesh.source,data))){
   this.gl.bindBuffer(this.gl.ARRAY_BUFFER,mesh.buffers[attributes.indexOf(attribute)]);
   this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,values);
  }
  mesh.appliedFace=shape;mesh.appliedProfile=fit.model;mesh.appliedPoints=fit.points;
 }
 draw(vp,avatar,light,id,dt,opts={}){
  const juvenile=juvenileAvatar(opts.fit?.model);
  if(juvenile){
   const outfit=avatarSafeOutfit(opts.fit.model,opts.fit.outfit||"casual");
   opts={...opts,fit:{...opts.fit,outfit,appearance:avatarSafeAppearance(opts.fit.model,opts.fit.appearance),anatomy:undefined}};
  }
  const scale=avatarModelScale(opts.fit?.model);
  const requestedStudy=normalizeAvatarAnatomy(opts.fit?.anatomy);
  if(["base","swim"].includes(opts.fit?.outfit)&&requestedStudy.source!=="legacy")
   this.ensureAnatomicalBody();
  if(opts.fit?.outfit==="base"&&requestedStudy.layer!=="skin"&&requestedStudy.source!=="legacy")
   this.ensureInspectionMeshes();
  const gl=this.gl,rig=this.rig;
  const requested=opts.cameraLook?1:attention(opts.gesture);
  const eyeContext=requested===null?opts.eyeContact:{...opts.eyeContact,direct:requested};
  const gazeView=matrix=>{
   const camera=eyeContext?.camera;
   return Array.isArray(camera)&&camera.length===3&&camera.every(Number.isFinite)?
    [...camera.map((v,i)=>v-matrix[12+i]),1]:avatarViewOrigin(vp,matrix);
  };
  let gazeState=this.eyeGazeStates.get(id),contact=0;
  if(rig.isV10&&this.eyePalette&&(eyeContext||gazeState)){
   if(!gazeState){gazeState={clock:0,contact:0,shifts:[0,0,0,0]};this.eyeGazeStates.set(id,gazeState);}
   contact=advanceEyeContact(gazeState,id,dt,eyeContext);
   // Authored hand/seat motions are preserved; only head look offsets blend.
   const seated=Number.isFinite(opts.shipSeatTop)||["sit","Seated"].includes(opts.motion);
   const height=seated?(Number.isFinite(opts.shipSeatTop)?opts.shipSeatTop+.73:1.14):1.62*scale;
   const worldHeight=height*Math.hypot(avatar[4],avatar[5],avatar[6]);
   if(eyeContext&&gazeState.headContact>.01)opts={...opts,lookAt:cameraHeadLook(gazeView(avatar),avatar,worldHeight,gazeState.headContact,opts.lookAt,eyeContext.busy)};
  }
  if(opts.gesture?.grip){
   const actorScale=scale*Math.hypot(avatar[4],avatar[5],avatar[6]);
   opts={...opts,gesture:{...opts.gesture,actorScale}};
  }
  const pose=this.pose(id,dt,opts);
  gl.useProgram(this.program);
  gl.uniformMatrix4fv(this.u.uVP,false,asFloat(vp));
  if(Number.isFinite(opts.shipSeatTop)){
   const offset=shipSeatOffset({...rig,scale:rig.scale*scale},pose,opts.shipSeatTop),t=matIdentity();
   const blend=opts.seatBlend??1;
   t[12]=offset[0]*blend;t[13]=(offset[1]-.12*(1-scale))*blend;t[14]=offset[2]*blend;
   avatar=matMultiply(avatar,t);
  }
  if(scale!==1){const sm=matIdentity();sm[0]=sm[5]=sm[10]=scale;avatar=matMultiply(avatar,sm);}
  const instance=this.instances.get(id);
  instance.avatarScale=scale;
  const viewOrigin=avatarViewOrigin(vp,avatar);
  const faceDetail=rig.isV10&&!opts.fit?.preserveOriginal&&useAvatarFaceDetail(viewOrigin,instance.faceDetail);
  instance.faceDetail=faceDetail;
  gl.uniformMatrix4fv(this.u.uAvatar,false,asFloat(avatar));
  gl.uniform4fv(this.u.uViewOrigin,asFloat(viewOrigin));
  // A seek or pointer hold must display exactly the requested pose, including
  // the first frame after changing expression or scrubbing backwards.
  const pointReview=id==="editor"&&opts.pointPreview;
  if(pointReview)pose.speech=opts.viseme||[0,0,0,0];
  const clock=pointReview?0:instance.face+actorPhase(id);
  const rest=restingExpression(clock);
  const relaxed=!pointReview&&faceDetail&&!opts.talking&&!opts.viseme&&!opts.giving&&!opts.gesture&&
   (!opts.motion||["idle","sit","Seated"].includes(opts.motion))&&!opts.moving;
  const mood=rig.isV10?advanceExpression(pointReview?{}:instance,opts,dt,clock,rest):null;
  if(pointReview&&mood&&opts.previewOpen!=null)mood.jaw=opts.previewOpen;
  const opening=Math.min(1,Math.max(0,pose.speech?.[0]||0,mood?.jaw||0));
  const landmarks=rig.faceLandmarks;
  const hasMouth=rig.isV10&&landmarks?.length>=6&&landmarks[0]>0;
  if(hasMouth)gl.uniform2f(this.u.uMouth,(landmarks[1]+landmarks[5])*landmarks[0],1/landmarks[0]);
  gl.uniform4fv(this.u.uJaw,asFloat(jawTransform(rig.faceLandmarks,opening)));
  gl.uniform4fv(this.u.uMuscles,mood?asFloat(mood.muscles):EMPTY_HEAD_FRAME);
  gl.uniform4fv(this.u.uNuance,mood?asFloat(mood.nuance):EMPTY_HEAD_FRAME);
  const shifts=id==="editor"&&opts.previewGaze&&requested===null&&this.eyePalette?
   this.eyePalette.signs.flatMap(([sx,sy])=>[sx*opts.previewGaze[0]*.15,sy*opts.previewGaze[1]*.20]):
   gazeState?smoothEyeShifts(gazeState,eyeCameraShifts(gazeView(avatar),avatar,rig,pose,this.eyePalette,contact),dt).slice():[0,0,0,0];
  if(relaxed&&requested===null&&!(id==="editor"&&opts.previewGaze?.some(Boolean))){
   for(const j of [0,2]){shifts[j]+=rest.x;shifts[j+1]+=rest.y;}
  }
  // Never feed idle drift or a hand fixation back into the camera tracker.
  if(requested===0&&this.eyePalette&&!opts.cameraLook&&!opts.previewGaze?.some(Boolean)){
   const fix=gestureFixation(opts.gesture);
   if(fix)for(const [i,[sx,sy]] of this.eyePalette.signs.entries()){
    shifts[2*i]+=sx*fix[0];
    shifts[2*i+1]+=sy*fix[1];
   }
  }
  gl.uniform4fv(this.u.uEyeShift,asFloat(shifts));
  gl.uniform1i(this.u.uEyePalette,2);
  gl.uniform1f(this.u.uScale,rig.scale);
  gl.uniform3fv(this.u.uCenter,asFloat(rig.center));
  gl.uniform3fv(this.u.uLight,asFloat(light));
  gl.uniform1i(this.u.uBones,0);gl.uniform1i(this.u.uColorTexture,1);
  gl.uniform1i(this.u.uLinearColor,rig.isV10?1:0);
  const identity=rig.isV10&&avatarModelProfile(opts.fit?.model)?.sculpt;
  const character=Boolean(identity);
  gl.uniform2f(this.u.uEyeStyle,identity?.irisScale??1,identity?.browFade??0);
  gl.uniform3f(this.u.uComplexion,identity?.freckles||0,identity?.lash||0,identity?.rose||0);
  gl.uniform1i(this.u.uCharacter,character?1:0);
  gl.uniform1i(this.u.uSoftPortrait,identity?.softPortrait&&!opts.fit.preserveOriginal?1:0);
  const body=rig.isV10&&!opts.fit?.appearance?shaderBodyParams(opts.fit?.body):Array(9).fill(0);
  // Keep edited proportions. Vary the shoulder/waist taper of the six
  // underlying rigs, staying within the original body slider range.
  const tailored=Boolean(rig.isV10&&opts.fit?.appearance&&!opts.fit.preserveOriginal&&!juvenile&&["work","space","casual"].includes(opts.fit.outfit));
  gl.uniform1i(this.u.uLinearShape,tailored?1:0);
  if(tailored){
   const build=humanBuild(avatarBaseModel(opts.fit.model));
   body[1]=build[0];body[3]=build[1];body[4]=build[2];body[5]=build[3];body[7]=build[4];
  }
  gl.uniform3fv(this.u.uBodyTop,asFloat(body.slice(0,3)));
  gl.uniform3fv(this.u.uBodyMid,asFloat(body.slice(3,6)));
  gl.uniform3fv(this.u.uBodyLow,asFloat(body.slice(6,9)));
  const review=reviewShaderParams(rig.isV10&&!opts.fit?.preserveOriginal?opts.fit?.appearance:null);
  const a=review.ratios;
  gl.uniform3fv(this.u.uReviewA,asFloat(a.slice(0,3)));
  gl.uniform3fv(this.u.uReviewB,asFloat(a.slice(3,6)));
  gl.uniform3fv(this.u.uReviewC,asFloat(a.slice(6,9)));
  gl.uniform3fv(this.u.uReviewD,asFloat(a.slice(9,12)));
  gl.uniform3fv(this.u.uReviewVol,asFloat(review.volume));
  gl.uniform3fv(this.u.uReviewShape,asFloat(review.shape));
  gl.uniform3fv(this.u.uReviewFirm,asFloat(review.firmness));
  const model=opts.fit?.model;
  const hidePreviewHair=id==="editor"&&opts.hidePreviewHair===true;
  gl.uniform1i(this.u.uHidePreviewHair,hidePreviewHair?1:0);
  const signatureCut=identity?.cut&&!opts.fit?.preserveOriginal&&review.appearance.hairStyle==="original";
  gl.uniform1i(this.u.uSoftFringe,signatureCut&&identity.wispy&&!review.hideHair&&!opts.firstPerson?1:0);
  const centerStyle=!hidePreviewHair&&["type19","type26","type32","type34"].includes(opts.fit?.model)&&review.appearance.hairStyle==="long";
  const preset=opts.fit?.preserveOriginal?[1,1]:reviewHairPreset(review.appearance.hairStyle);
  gl.uniform2fv(this.u.uReviewHair,asFloat([
   (preset[0]-1)+review.hair[0],(preset[1]-1)+review.hair[1]
  ]));
  const motion=opts.moving||["walk","run","crouch","sit"].includes(opts.motion);
  gl.uniform1f(this.u.uReviewMotion,!opts.fit?.preserveOriginal&&motion?(this.instances.get(id)?.elapsed||0):0);
  const study=normalizeAvatarAnatomy(opts.fit?.anatomy);
  const studyEnabled=Boolean(rig.isV10&&!opts.fit?.preserveOriginal);
  const ratio=(key)=>studyEnabled?study[key]/100:0;
  gl.uniform4fv(this.u.uStudySculpt,asFloat([ratio("pecDefinition"),ratio("abdomenDefinition"),
   ratio("navelDepth"),ratio("gluteDefinition")]));
  gl.uniform3fv(this.u.uStudyLimbs,asFloat([ratio("armDefinition"),ratio("legDefinition"),
   studyEnabled&&study.layer==="muscle"?1:0]));
  gl.uniform3fv(this.u.uStudyMotion,asFloat([ratio("chestJiggle"),ratio("abdomenJiggle"),ratio("gluteJiggle")]));
  const anchors=rig.studyLandmarks||{};
  gl.uniform4fv(this.u.uStudyLandmarks,asFloat([anchors.chestY??1.27,anchors.navelY??1.04,anchors.nippleX??.094,anchors.hipY??.95]));
  const swim=shaderSwimParams(opts.fit);
  gl.uniform1i(this.u.uSwimStyle,swim.style);
  gl.uniform3fv(this.u.uSwimColor,asFloat(swim.color));
  const palettes=rig.skins.map(skin=>{
   const palette=new Float32Array(skin.joints.length*16);
   skin.joints.forEach((joint,j)=>palette.set(matMultiply(pose.world[joint]||matIdentity(),skin.inverseBind?.[j]||matIdentity()),j*16));
   return palette;
  });
  let boundSkin=null;
  const outfit=opts.fit?.outfit||"work";
  const headFrame=this.headFrame??=avatarHeadFrame(rig);
  const surfaceAge=avatarModelProfile(opts.fit?.model)?.age||"adult";
  const hasDedicatedSwim=this.meshes.some(m=>m.source.wardrobe?.includes("swim")&&
   !m.source.wardrobe?.includes("base")&&/(?:swim|suit|trunk)/i.test(m.source.name||""));
  const useOriginalSwim=outfit==="swim"&&swim.style===0&&hasDedicatedSwim;
  const renderedOutfit=outfit==="swim"&&!useOriginalSwim?"base":outfit;
  const anatomy=requestedStudy;
  const anatomicalBase=outfit==="base"||outfit==="swim"&&!useOriginalSwim;
  const useProcedural=anatomicalBase&&anatomy.source!=="legacy"&&Boolean(this.proceduralBody);
  const inspection=outfit==="base"&&useProcedural&&anatomy.layer!=="skin"&&Boolean(this.inspectionMeshes?.length);
  const inspectVisible=layer=>{
   if(layer==="bones")return ["bones","xray","obstetric"].includes(anatomy.layer);
   if(layer==="muscles")return ["muscle","xray"].includes(anatomy.layer);
   if(layer==="organs")return ["organs","xray"].includes(anatomy.layer);
   if(layer==="organs-obstetric")return anatomy.layer==="obstetric"&&anatomy.preset==="uterine";
   if(layer==="organs-uterine"||layer==="organs-testicular")
    return ["organs","xray"].includes(anatomy.layer)&&anatomy.preset===layer.slice(7);
   return false;
  };
  const priorBlend=gl.isEnabled(gl.BLEND),priorCull=gl.isEnabled(gl.CULL_FACE);
  const priorDepth=gl.getParameter(gl.DEPTH_WRITEMASK);
  const priorBlendFactors=[gl.getParameter(gl.BLEND_SRC_RGB),gl.getParameter(gl.BLEND_DST_RGB),
   gl.getParameter(gl.BLEND_SRC_ALPHA),gl.getParameter(gl.BLEND_DST_ALPHA)];
  for(const pass of (inspection?["inside","outside"]:["outside"])){
  for(let i=0;i<this.meshes.length;i++){
   const part=this.meshes[i];
   let m=faceDetail&&part.detail?part.detail:part;
   if(signatureCut&&!review.hideHair&&!opts.firstPerson&&part.source.name==="Layered hair"){
    // Different identities can share one rig and alternate on successive draws.
    const cache=part.cuts??=new Map(),key=model+(faceDetail?":near":":far");
    if(!cache.has(key)){
     const hair=identity.cut==="updo"?updoHair(part.source,faceDetail,identity.wispy):layeredCut(part.source,model,faceDetail);
     cache.set(key,{...mesh(gl,hair),texture:part.texture});
    }
    m=cache.get(key);
   }else if(part.source.name==="Layered hair"&&centerStyle){
    if(!part.center){
     const hair=centerPartHair((part.detail||part).source);
     if(hair)part.center={...mesh(gl,hair),texture:part.texture};
    }
    if(part.center){
     const key=character?"portraitFibers":"fibers";
     if(faceDetail&&!part[key])part[key]={...mesh(gl,hairlineWisps(fineHair(part.center.source),character)),texture:part.texture};
     m=faceDetail?part[key]:part.center;
    }
   }
   if(faceDetail&&part.source.name==="Layered hair"&&m===part.detail){
    const key=character?"portraitWisps":"wisps";
    part[key]??={...mesh(gl,hairlineWisps(m.source,character)),texture:part.texture};
    m=part[key];
   }
   const source=m.source;
   if(source.mealProp&&!propVisible(source.mealProp,opts.gesture))continue;
   if(source.watchSide){
    if(opts.hideWatch||source.watchSide!==(opts.watchHand==="right"?"R":"L"))continue;
    if(viewOrigin[3]&&Math.hypot(...viewOrigin.slice(0,3))>9)continue;
   }
   if(source.inspectLayer){
    if(pass!=="inside"||!inspectVisible(source.inspectLayer))continue;
   }else if(pass==="inside")continue;
   const ghost=inspection&&source.proceduralAnatomy;
   if(ghost){
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
   }else{
    gl.depthMask(priorDepth);
    if(!priorBlend)gl.disable(gl.BLEND);
    if(!priorCull)gl.disable(gl.CULL_FACE);
   }
   gl.uniform1f(this.u.uOpacity,ghost?anatomy.opacity/100:1);
   // First-person cabin view keeps the fitted body/arms/legs, not the
   // wearer’s face and hair in front of the headset cameras.
   if(opts.firstPerson&&/(?:head|face|hair|eyebrow|eyelash|eye|nose|mouth|ear|neck)/i.test(source.name||""))continue;
   if((review.hideHair||hidePreviewHair)&&/hair/i.test(source.name||""))continue;
   // Neutral base-body mannequin excludes removable wardrobe geometry.
   if(source.wardrobe&&!source.wardrobe.includes(renderedOutfit)&&
     !(useProcedural&&isAvatarHandDetail(source)))continue;
   if(source.proceduralAnatomy&&!useProcedural)continue;
   if(useProcedural&&source.wardrobe?.includes("base")&&!source.proceduralAnatomy&&
     !preserveAvatarSkinDetail(source))continue;
   const surface=rig.isV10&&isBodySurface(source.name,source.wardrobe);
   gl.uniform1i(this.u.uSwimBody,Boolean(outfit==="swim"&&!useOriginalSwim&&surface&&(source.proceduralAnatomy||source.name==="V10 generated full body skin"))?1:0);
   gl.uniform1i(this.u.uSwimFabric,Boolean(useOriginalSwim&&source.wardrobe?.includes("swim")&&/(?:suit|swim|trunk)/i.test(source.name||""))?1:0);
   gl.uniform1i(this.u.uAnatomy,Boolean(outfit==="base"&&source.wardrobe?.includes("base")&&surface&&/(?:body|torso|trunk|chest)/i.test(source.name||""))?1:0);
   gl.uniform1f(this.u.uReviewHairMesh,source.name==="Layered hair"?(signatureCut||m===part.center||m===part.fibers||m===part.portraitFibers?2:1):0);
   const palette=avatarMeshPalette(opts.fit?.model,source.name);
   gl.uniform3fv(this.u.uProfileTint,asFloat(palette.tint));
   const brows=faceDetail&&source.cavities&&hasPortraitGrid(part.source);
   const hairColor=brows?avatarModelProfile(opts.fit?.model)?.hair:null;
   gl.uniform4fv(this.u.uProfileHair,asFloat(hairColor?[...hairColor,0]:palette.hair?[...palette.hair,signatureCut||m===part.center||m===part.fibers||m===part.portraitFibers ? .97:.90]:[0,0,0,0]));
   this.applyFace(m,opts.fit);
   const glove=outfit==="space"&&source.gloveColor;
   gl.uniform4fv(this.u.uHeadFrame,source.jaw?headFrame:EMPTY_HEAD_FRAME);
   gl.uniform4fv(this.u.uSurfaceParams,asFloat(avatarSurfaceParams(source,{isV10:rig.isV10,outfit,age:surfaceAge,glove:!!glove})));
   gl.uniform1i(this.u.uGloves,glove?1:0);
   if(glove)gl.uniform3fv(this.u.uGloveColor,asFloat(glove));
   gl.uniformMatrix4fv(this.u.uNode,false,asFloat(pose.world[source.node]||matIdentity()));
   const face=pose.morphs[i]||[0,0];
   const oral=source.cavities;
   const shapeLips=oral||source.jaw||source.baseJaw;
   const neck=hasMouth&&source.name==="Neck and ears"&&source.arrays.positions.length===1160*3;
   gl.uniform1f(this.u.uNeckShade,neck ? .004+.014*opening : 0);
   gl.uniform2f(this.u.uLipShape,shapeLips?Math.max(pose.speech[2],mood?.round||0):0,shapeLips?pose.speech[3]:0);
   if(oral){
    const shells=m.eyeShells??=eyeShells(source);
    gl.uniform4fv(this.u.uLeftShell,shells[0]);
    gl.uniform4fv(this.u.uRightShell,shells[1]);
   }
   gl.uniform3i(this.u.uOral,oral?.mouthStart||0,oral?.teeth[0].first||0,oral?.tongue||0);
   if(shapeLips)gl.uniform2f(this.u.uSpeech,opening,oral?pose.speech[1]:0);
   else gl.uniform2f(this.u.uSpeech,0,0);
   const indexes=source.names.map(n=>n.toLowerCase());
   const ey=indexes.findIndex(n=>n.includes("eye")||n==="blink"),mouth=indexes.findIndex(n=>n.includes("mouth")||n==="smile");
   const portrait=mood&&(oral||source.jaw||source.name==="Eyes, brows and lips"||source.name==="Face and skull");
   const lid=pointReview&&portrait?opts.previewBlink:portrait&&pose.faceName==="procedural"?mood.blink:face[0];
   const blink=portrait?lid+(1-lid)*(oral?mood.lids:Math.max(0,mood.lids)):lid;
   // The original and detailed grids use the same jaw during speech.
   const expression=portrait&&(!opts.talking&&!opts.viseme||shapeLips)?mood.smile:face[1];
   gl.uniform2fv(this.u.uMorph,asFloat(indexes.map((_,j)=>j===ey?blink:j===mouth?expression:0).concat([0,0]).slice(0,2)));
   const skin=Number.isInteger(source.skin)?rig.skins[source.skin]:null;
   if(skin?.joints?.length){
    if(boundSkin!==source.skin){
     boundSkin=source.skin;
     gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.boneTexture);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,4,skin.joints.length,0,gl.RGBA,gl.FLOAT,palettes[source.skin]);
    }
    gl.uniform1i(this.u.uSkin,1);
   }else gl.uniform1i(this.u.uSkin,0);
   let texture=m.texture;
   if(source.watchType==="dial"){
    if(!opts.watchDisplay&&!this.previewClock)this.previewClock=watchClockDisplay();
    texture=dialTexture(gl,this,opts.watchDisplay||this.previewClock);
   }
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture?.tex||null);
   gl.uniform1i(this.u.uTextured,texture?.ready?1:0);
   gl.uniform3fv(this.u.uFaceTone,character||/^type(2[4-9]|3[0-3])$/.test(model)?avatarModelProfile(model).skin:[0,0,0]);
   gl.uniform1i(this.u.uHairline,source.jaw&&centerStyle?1:0);
   gl.uniform1i(this.u.uBrunettePalette,["type19","type23","type24","type26","type27","type29","type30","type31","type33"].includes(opts.fit?.model)?1:0);
   gl.uniform1i(this.u.uPortrait,faceDetail&&hasPortraitGrid(part.source)?1:0);
   gl.uniform1i(this.u.uCase,source.watchType==="body"?1:0);
   gl.uniform1i(this.u.uDial,source.watchType==="dial"&&texture?.ready?1:0);
   const eyePalette=part.eyePalette;
   if(eyePalette){
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,eyePalette.tex);
    gl.uniform4i(this.u.uEyeGrid,eyePalette.columns,eyePalette.rows,...eyePalette.starts);
    gl.activeTexture(gl.TEXTURE1);
   }else gl.uniform4i(this.u.uEyeGrid,0,0,0,0);
   if(brows){
    // Slot 1 is idle on the untextured V10 feature mesh. The skull has
    // already drawn, so soft brow coverage reveals the matching skin.
    this.browMask??=loadBrowMask(gl);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,this.browMask);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   }
   gl.bindVertexArray(m.vao);
   gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0);
   if(pointReview&&this.captureEnabled&&(source.cavities||source.nares))opts.capturePoints?.(gl,source);
   if(brows){
    gl.blendFuncSeparate(...priorBlendFactors);
    if(!priorBlend)gl.disable(gl.BLEND);
   }
  }
  }
  gl.depthMask(priorDepth);
  gl.blendFuncSeparate(...priorBlendFactors);
  if(!priorBlend)gl.disable(gl.BLEND);
  if(!priorCull)gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(null);
 }
 destroy(){
  this.disposed=true;const gl=this.gl;
  for(const part of this.meshes||[])for(const m of [part,part.detail,part.center,part.fibers,part.wisps,part.portraitFibers,part.portraitWisps,...(part.cuts?.values()||[])].filter(Boolean)){
   for(const b of m.buffers)gl.deleteBuffer(b);
   gl.deleteBuffer(m.indices);gl.deleteVertexArray(m.vao);
   if(m.eyePalette?.tex)gl.deleteTexture(m.eyePalette.tex);
  }
  for(const t of this.textures?.values()||[])gl.deleteTexture(t.tex);
  if(this.dial?.tex)gl.deleteTexture(this.dial.tex);
  if(this.browMask)gl.deleteTexture(this.browMask);
  if(this.boneTexture)gl.deleteTexture(this.boneTexture);
  if(this.program)gl.deleteProgram(this.program);
  this.meshes=[];this.instances?.clear();this.eyeGazeStates?.clear();this.eyePalette=null;
 }
}


