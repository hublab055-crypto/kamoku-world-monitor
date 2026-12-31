// Shared, engine-independent geometry/status for real company facility anchors.
// Coordinates for ground models are metres relative to the site's local centre.
export const FACILITY_CLEARANCE_M=42;
export const FACILITY_INTERACT_M=28;
export const validAnchor=p=>!!p&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180&&Number.isFinite(p.yaw);
export function restoreFacilityAnchor(p){return validAnchor(p)?{lat:p.lat,lon:p.lon,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw))}:null;}
export function facilityDistance(a,b,radius=6371000){
 if(!validAnchor(a)||!validAnchor(b)||!Number.isFinite(radius)||radius<=0)return Infinity;
 const d=Math.PI/180,lat1=a.lat*d,lat2=b.lat*d;
 const h=Math.sin((lat2-lat1)/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin((b.lon-a.lon)*d/2)**2;
 return 2*radius*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
export function facilitySiteClear(facilities,site,anchor,radius,ignore=null){
 return validAnchor(anchor)&&facilities.every(f=>f.id===ignore||f.site!==site||!f.anchor||facilityDistance(f.anchor,anchor,radius)>=FACILITY_CLEARANCE_M);
}
export function groundFacilities(industries,body){return (industries?.facilities||[]).filter(f=>f.type!=="solar"&&f.site===body&&validAnchor(f.anchor));}
export function solarOrbitAngle(f,days=0){
 const index=Number(f.id?.split("-").at(-1))||1;
 // Circular orbit with Kepler-like game period relative to a one-year orbit.
 return (index*2.399963229728653+2*Math.PI*days/(365.25*f.au**1.5))%(Math.PI*2);
}
export function solarFacilities(industries,star,days=0){
 return (industries?.facilities||[]).filter(f=>f.type==="solar"&&f.site===star).map(f=>({...f,angle:solarOrbitAngle(f,days)}));
}
const steel=[.39,.48,.53],dark=[.16,.22,.25],yellow=[.93,.64,.18],blue=[.12,.28,.43],green=[.21,.55,.28],glass=[.39,.75,.79],white=[.72,.79,.78];
export function facilityParts(f,time=0){
 const parts=[],add=(shape,x,y,z,w,h,d,color=steel,yaw=0,stage=2)=>parts.push({shape,x,y,z,w,h,d,color,yaw,stage});
 const box=(x,y,z,w,h,d,c,yaw=0,stage=2)=>add("cube",x,y,z,w,h,d,c,yaw,stage);
 const cyl=(x,y,z,w,h,d,c,stage=2)=>add("cylinder",x,y,z,w,h,d,c,0,stage);
 // Construction pad and footings, then structural frame, then installed machinery.
 if(f.type!=="solar"){
  box(0,.18,0,28,.36,24,dark,0,0);
  for(const x of [-12,12])for(const z of [-10,10])box(x,.6,z,2,1.2,2,steel,0,0);
  for(const x of [-13,13])for(const z of [-11,11])box(x,2,z,.4,4,.4,yellow,0,1);
 }
 if(f.type==="mine"){
  box(-7,2,0,9,3.5,8,steel,0,1);box(-7,4.2,0,9.6,.6,8.6,dark,0,1);
  for(const x of [2,10])for(const z of [-3,3])box(x,5,z,.6,10,.6,yellow,0,1);
  box(6,10,0,9,.7,7,dark,0,1);cyl(6,5,0,2.5,8,2.5,steel);
  for(let j=0;j<6;j++){const k=j+(f.phase==="working"?(time*.8)%1:0);box(-2+k*1.5,1.5,7,1,.55,2.6,yellow);}
  box(6,1.2,7,13,.8,3,dark);box(-9,1.3,7,5,2.3,4,steel);
 }else if(f.type==="farm"){
  box(0,.8,0,23,1.2,19,steel,0,1);
  for(const x of [-10,-5,0,5,10]){box(x,4,0,.25,5.5,18,glass,0,1);box(x,1.8,0,3.6,.5,15,dark);}
  for(const z of [-8,0,8])box(0,5,z,22,.3,.3,white,0,1);
  for(const x of [-8,-3,2,7])for(let z=-6;z<=6;z+=2){const h=.65+.1*Math.sin(time+x+z);box(x,2+h/2,z,1.8,h,1.4,green);}
  for(const x of [-12,12])cyl(x,3,8,2.6,4,2.6,blue);
 }else if(f.type==="refinery"||f.type==="factory"){
  box(-2,3.8,0,19,7.2,16,steel,0,1);box(-2,7.7,0,20,.7,17,dark,0,1);
  for(const x of [-9,-3,3])box(x,5,-8.15,3,2,.25,blue);
  box(-2,1.6,-8.2,5,3,.4,dark);box(9,2.2,0,6,4,8,steel);
  for(const z of [-5,5]){cyl(9,4.8,z,2.7,8.8,2.7,steel);cyl(9,9.4,z,3,.45,3,yellow);}
  for(const x of [-9,-6,-3,0,3,6])box(x,1,9,2.5,.8,2,dark);
  if(f.phase==="working")for(let j=0;j<5;j++){const x=-9+(j*3+time*2)%15;box(x,1.65,9,1.1,.5,1.4,yellow);}
 }else if(f.type==="solar"){
  // Two independently articulated wings in a dedicated inspection-scale model.
  box(0,0,0,6,6,11,white,0,0);cyl(0,-2,0,5,5,5,steel,1);
  for(const side of [-1,1]){box(side*12,0,0,20,.55,.55,steel,0,1);
   for(let k=0;k<4;k++)for(const z of [-4,4]){const x=side*(6+k*5.4);box(x,0,z,5,.4,7.6,blue);for(const q of [-1.6,0,1.6])box(x+q,.25,z,.07,.08,7.5,glass);}
   box(side*27,0,0,1,2,17,steel);
  }
  cyl(0,4,0,1,4,1,steel);add("sphere",0,6,0,3,1.1,3,white);
 }
 const progress=f.phase==="building"?Math.max(0,1-f.remaining/({mine:20,farm:25,refinery:30,factory:35,solar:45}[f.type]||45)):1;
 const stage=progress<.33?0:progress<.7?1:2;
 return parts.filter(p=>p.stage<=stage);
}
