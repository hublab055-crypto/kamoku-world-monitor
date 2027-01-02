import {habitatAt} from "./surface-ecology.mjs";
import {cloudWind,cloudDescription} from "./ground-clouds.mjs?v=weather2";
import {plantSpec} from "./plant-catalog.mjs?v=ecology1";
import {FAUNA_CATALOG} from "./fauna.mjs?v=ecology1";

const compass=["北","北東","東","南東","南","南西","西","北西"];
const direction=(x,z)=>compass[(Math.round(Math.atan2(x,z)*4/Math.PI)+8)%8];
export function skyName(c,air=1){
 if(air<.05)return air===0?"真空":"希薄大気";
 const heavy=c.precipitationIntensity>.55;
 if(c.precipitation==="rain")return heavy?"強い雨":"雨";
 if(c.precipitation==="snow")return heavy?"強い雪":"雪";
 return c.cloudCover<.2?"快晴":c.cloudCover<.5?"晴れ":c.cloudCover<.7?"薄曇り":"曇り";
}

export function forecast(planet,weather,site,air){
 return [0,1,3,6].map(hours=>{
  const c=weather.sample(site.latitude,site.longitude,site.elevationM,planet.timeDays+hours/24);
  return {hours,sky:skyName(c,air),temperature:Math.round(c.temperatureC),cover:c.cloudCover};
 });
}

// Condense the visible, post-harvest objects to one nearest point per kind.
// The survey never generates a second set of resources or mutates the scene.
export function observations(actor,resources,animals,radius=180){
 const hits=new Map();
 function add(node,key,name,group){
  const x=node.x-actor.x,z=node.z-actor.z,d=x*x+z*z;
  if(!(d<=radius*radius)||hits.get(key)?.d<=d)return;
  hits.set(key,{x,z,d,name,group,distance:Math.round(Math.sqrt(d)),bearing:direction(x,z)});
 }
 for(const node of resources){
  if(node.kind==="stone")add(node,node.type,node.name,"鉱物");
  else if(plantSpec(node.type))add(node,node.type,node.name,"植物");
 }
 for(const a of animals){
  const spec=FAUNA_CATALOG[a.kind];
  if(spec&&!a.tame)add(a,a.kind,spec.name,"動物");
 }
 return [...hits.values()].sort((a,b)=>a.d-b.d);
}

const groups=["鉱物","植物","動物"];
const colors=["#ffcc81","#8cf4bd","#a8ccff"];
const radius=180;
function drawMap(canvas,actor,renderer,hits){
 const ctx=canvas.getContext("2d"),p=renderer.groundPatchData;
 if(!ctx||!p?.vertices)return;
 const width=canvas.width,height=canvas.height,w=p.resolution+1;
 const scale=height/(2*radius),step=2*p.radiusM/p.resolution;
 const left=(renderer.cx-actor.x-p.radiusM)*scale+width/2;
 const top=(actor.z-renderer.cz-p.radiusM)*scale+height/2;
 ctx.fillStyle="#132b34";ctx.fillRect(0,0,width,height);
 for(let j=0;j<p.resolution;j++)for(let i=0;i<p.resolution;i++){
  const x=left+i*step*scale,y=top+j*step*scale;
  if(x>width||y>height||x< -step*scale||y< -step*scale)continue;
  const t=3*(j*w+i),c=p.colors;
  const h=Math.floor(p.vertices[t+1]/5);
  const contour=h!==Math.floor(p.vertices[t+4]/5)||h!==Math.floor(p.vertices[t+3*w+1]/5);
  const k=contour?95:142;
  ctx.fillStyle="rgb("+[c[t]*k+3,c[t+1]*k+14,c[t+2]*k+19].join(",")+")";
  ctx.fillRect(x,y,step*scale+1,step*scale+1);
 }
 ctx.save();ctx.translate(width/2,height/2);
 ctx.strokeStyle="#eefbff4a";ctx.lineWidth=1.5;
 for(const r of [60,120,180]){
  ctx.beginPath();ctx.arc(0,0,r*scale,0,2*Math.PI);ctx.stroke();
 }
 ctx.font="bold 21px system-ui";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText("N",0,25-height/2);
 for(const h of hits){
  ctx.beginPath();ctx.arc(h.x*scale,-h.z*scale,7,0,2*Math.PI);
  ctx.strokeStyle="#092030";ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle=colors[groups.indexOf(h.group)];ctx.fill();
 }
 ctx.rotate(actor.yaw||0);ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(-10,11);
 ctx.lineTo(0,7);ctx.lineTo(10,11);ctx.closePath();
 ctx.fillStyle="white";ctx.strokeStyle="#081c2a";ctx.lineWidth=3;ctx.stroke();ctx.fill();ctx.restore();
}
export function refreshSurvey(dialog,{planet,site,weather,climate,controller,renderer,fauna,air}){
 const get=k=>dialog.querySelector("[data-"+k+"]");
 const habitat=habitatAt(site,planet.id,planet.seed);
 get("region").textContent=planet.name+"　/　"+habitat.name;
 get("alt").textContent="標高 "+Math.round(site.elevationM)+" m";
 const wind=cloudWind(climate,controller.lat,planet.timeDays);
 get("sky").textContent=skyName(climate,air)+"　"+climate.temperatureC.toFixed(1)+" °C";
 get("wind").textContent=air<.05?"降水なし":cloudDescription(climate)+"　雲量 "+Math.round(climate.cloudCover*100)+"%　"+
  direction(wind.eastMps,wind.northMps)+"へ "+Math.hypot(wind.eastMps,wind.northMps).toFixed(1)+" m/s";
 forecast(planet,weather,site,air).forEach((f,i)=>{
  const tile=get("forecast").children[i];
  tile.querySelector("b").textContent=f.sky;tile.querySelector("span").textContent=f.temperature+"°";
  tile.style.setProperty("--cover",Math.round(f.cover*100)+"%");
 });
 const ready=controller.nearGround&&renderer.groundPatchData&&!renderer.shipVoyage?.active;
 get("local").hidden=!ready;get("orbit").hidden=!!ready;
 if(!ready)return;
 const hits=observations(controller,renderer.resourceNodes,fauna?.animals||[],radius);
 drawMap(get("map"),controller,renderer,hits);
 groups.forEach((group,i)=>{
  const list=hits.filter(h=>h.group===group);
  const section=get("finds").children[i];
  section.querySelector("strong").textContent=group+"　"+list.length+"種";
  const text=list.map(h=>h.name+"　"+h.bearing+" "+h.distance+" m").join("\n")||"この範囲に反応なし";
  const result=section.querySelector("div");
  if(result.textContent!==text)result.textContent=text;
 });
}
