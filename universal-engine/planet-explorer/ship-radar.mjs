// Ship-local fictional sensor presentation. All positions come from the encounter
// system or actual surface conquest units, not decorative generated contacts.
export const RADAR_RANGES=Object.freeze([500,1500,5000]);
export const RADAR_RADIUS=.30;
export const SENSOR_IDS=Object.freeze(["radar","optical"]);
export const SENSOR_COLORS=Object.freeze({unknown:[1,.85,.25],hostile:[1,.52,.20],friendly:[.25,.77,1],neutral:[.32,1,.55],resource:[.95,.8,.25],locked:[1,.15,.19]});
export const normalizeRadarRange=n=>RADAR_RANGES.includes(Number(n))?Number(n):1500;
export function nextRadarRange(n){return RADAR_RANGES[(RADAR_RANGES.indexOf(normalizeRadarRange(n))+1)%RADAR_RANGES.length];}
export function radarPoint(relative,range=1500,radius=RADAR_RADIUS){
 const d=Array.isArray(relative)&&relative.length===3&&relative.every(Number.isFinite)?Math.hypot(...relative):Infinity;
 if(!Number.isFinite(d)||d>range||!(range>0)||!(radius>0))return null;
 return {distance:d,point:relative.map(n=>n*radius/range)};
}
export function opticalPoint(relative,yaw=0,pitch=0,fov=30){
 if(!Array.isArray(relative)||relative.length!==3||![...relative,yaw,pitch,fov].every(Number.isFinite)||fov<=0||fov>=180)return null;
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const f=[-sy*cp,sp,-cy*cp],r=[cy,0,-sy],u=[sy*sp,cp,cy*sp],dot=a=>a.reduce((n,v,k)=>n+v*relative[k],0);
 const depth=dot(f),scale=depth*Math.tan(fov*Math.PI/360);
 if(depth<=0)return null;
 const x=dot(r)/scale,y=-dot(u)/scale;
 return Math.abs(x)<=1&&Math.abs(y)<=1?{x,y,distance:Math.hypot(...relative)}:null;
}
// Triangulated narrow spherical latitude & longitude ribbons for true stereo.
export function radarGridGeometry(radius=RADAR_RADIUS){
 const g={positions:[],normals:[],colors:[],indices:[]},color=[.20,.66,.78];
 const add=(a,b,c)=>{const i=g.positions.length/3;for(const p of [a,b,c]){g.positions.push(...p);const d=Math.hypot(...p)||1;g.normals.push(...p.map(n=>n/d));g.colors.push(...color);}g.indices.push(i,i+1,i+2);};
 const point=(lat,lon)=>[radius*Math.cos(lat)*Math.cos(lon),radius*Math.sin(lat),radius*Math.cos(lat)*Math.sin(lon)];
 const width=.007,steps=64;
 for(const lat of [-60,-30,0,30,60].map(n=>n*Math.PI/180))for(let i=0;i<steps;i++){
  const a=i*2*Math.PI/steps,b=(i+1)*2*Math.PI/steps;
  const p=point(lat-width,a),q=point(lat+width,a),r=point(lat+width,b),s=point(lat-width,b);add(p,q,r);add(p,r,s);
 }
 for(let meridian=0;meridian<8;meridian++)for(let i=0;i<32;i++){
  const lon=meridian*Math.PI/4,a=-Math.PI/2+i*Math.PI/32,b=a+Math.PI/32;
  const p=point(a,lon-width),q=point(b,lon-width),r=point(b,lon+width),s=point(a,lon+width);add(p,q,r);add(p,r,s);
 }
 return g;
}
export function paintOpticalScope(ctx,width,height,contacts,online){
 if(!ctx)return;
 ctx.clearRect(0,0,width,height);ctx.fillStyle="#071a22";ctx.fillRect(0,0,width,height);
 ctx.save();ctx.translate(width/2,height/2);ctx.strokeStyle=online?"#75e7da":"#f07564";ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(-width*.45,0);ctx.lineTo(-9,0);ctx.moveTo(9,0);ctx.lineTo(width*.45,0);
 ctx.moveTo(0,-height*.43);ctx.lineTo(0,-9);ctx.moveTo(0,9);ctx.lineTo(0,height*.43);ctx.stroke();
 ctx.strokeRect(-8,-8,16,16);
 ctx.font="10px monospace";ctx.textAlign="center";ctx.fillStyle=ctx.strokeStyle;
 if(!online)ctx.fillText("OPTICAL OFFLINE",0,-height*.30);
 else for(const c of contacts){const x=c.x*width*.45,y=c.y*height*.43;ctx.strokeStyle="#ffc46d";ctx.strokeRect(x-4,y-4,8,8);ctx.fillStyle="#fff0c8";ctx.fillText(Math.round(c.distance)+"m",x,y-7);}
 ctx.restore();
}
