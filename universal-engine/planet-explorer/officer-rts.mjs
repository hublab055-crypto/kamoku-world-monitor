// The overview contains only live entities from the current voyage. Coordinates
// are ship-local metres; orders go back to the existing command controls.
export const RTS_MODES=[["upper","2F 船内"],["lower","1F 格納庫"],["roof","上部甲板"],["ground","地表"],["space","宇宙"],["conquest","コンクエスト"]];
const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
export function officerBriefing(s,question){
 if(!s)return "艦長、指示をお待ちしています。";
 switch(question){
  case "duties":return "現在の担当を報告します。\n"+(s.duties||[]).map(d=>d.name+"： "+d.status).join("\n");
  case "condition":return (s.inspection||"点検記録はまだありません。")+(s.warnings?.length?"\n警報："+s.warnings.join("／"):"");
  case "conquest":return s.conquestText||"現在、攻略任務はありません。";
  case "navigation":return (s.navigation||"航行情報を確認中です。")+"\n"+(s.lastLog||"航行日誌はまだありません。");
  case "priority":
   if(s.warnings?.length)return "艦長、まず "+s.warnings[0]+" への対応を推奨します。機関士と装備の状況をご確認ください。";
   if(s.alert)return "対地警戒中です。保安班の配置と防衛状況を確認してください。";
   if(s.activeConquest)return "攻略圏内の防衛と継続滞在を優先してください。";
   if(s.miningActive)return "採掘班は作業中です。車両の進行と帰庫経路をご確認ください。";
   return s.landed?"現在は着陸中です。採掘、整備、警戒任務を割り振れます。":"操艦と航行監視を継続します。必要に応じて火器管制を指示してください。";
  default:return "艦長、お待ちしていました。"+(s.navigation?"\n"+s.navigation:"")+"\n任務の割り振り、RTS指揮、業務報告を選択してください。";
 }
}
export function mapView(s,mode){
 const ground=mode==="ground"||mode==="conquest",space=mode==="space";
 const available=ground?!!s?.landed:space?!s?.landed&&!!s?.spaceAvailable:!!s;
 const hull=s?.hull;
 let points=(available?s?.entities||[]:[]).filter(p=>finite(p)&&(ground?p.map==="ground"||mode==="conquest"&&p.map==="conquest":space?p.map==="space":p.map===mode));
 const range=ground?(mode==="conquest"?Math.max(150,Math.min(800,s?.conquestRange||150)):150):space?5000:Math.max(Math.abs(hull?.front||0),Math.abs(hull?.rear||0),20)+2;
 const bounds=ground||space?{minX:-range,maxX:range,minZ:-range,maxZ:range}:{minX:-Math.max(hull?.halfWidth||11,12),maxX:Math.max(hull?.halfWidth||11,12),minZ:(hull?.front||-13)-2,maxZ:(hull?.rear||20)+3};
 points=points.filter(p=>p.x>=bounds.minX&&p.x<=bounds.maxX&&p.z>=bounds.minZ&&p.z<=bounds.maxZ);
 return {available,points,bounds,hull:!space?hull:null,range,message:!available?(space?"宇宙航行中に表示できます。":"自艦で惑星に着陸すると表示できます。"):space?"自艦中心・レーダー範囲 5 km":ground?"自艦中心・半径 "+range+" m（検出済み接触）":"艦首 ↑ ｜ 現在の乗員・設備位置"};
}
export function markerActions(p){
 switch(p?.role){
  case "companion":return [["follow","艦長に追従"],["fire","火器管制を任せる"],["standby","持ち場待機"]];
  case "engineer":return [["engine-on","自動補給・整備"],["engine-off","自動整備停止"],["power","主電源切替"],["engine","機関切替"]];
  case "security":return [["deploy","保安班を警戒配置"],["auto","自動警戒"],["recall","保安班を帰艦"],["inner","船尾内ハッチ"],["outer","船尾外ハッチ"]];
  case "navigator":return [["nav-on","航法・通信を再開"],["nav-off","航法・通信を待機"],["report","所属勢力に報告"]];
  case "miner":return [["mine-start","自動採掘・出庫"],["mine-recall","帰庫指示"],["mine-pause","一時停止"]];
  case "resource":return [["mine-target","この鉱床を優先採掘"]];
  case "conquest":case "hostile":return [["deploy","保安班を警戒配置"],["auto","自動警戒"],["fire","火器管制を任せる"],["follow","同行者を追従戦闘へ"]];
  case "space-hostile":return [["fire","火器管制を任せる"],["standby","火器管制停止・待機"]];
  default:return [];
 }
}
export function makeMapTransform(bounds,w,h){
 const scale=Math.min((w-36)/(bounds.maxX-bounds.minX),(h-36)/(bounds.maxZ-bounds.minZ));
 const cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2;
 return p=>({x:w/2+(p.x-cx)*scale,y:h/2+(p.z-cz)*scale});
}
const colors={crew:"#75dbc6",captain:"#f6e6a4",station:"#7298ad",vehicle:"#86b5ff",resource:"#d1ad72",hostile:"#ff837f",contact:"#99bacb",conquest:"#d29cff",ship:"#73c1e8"};
function draw(canvas,view,selected){
 const g=canvas.getContext("2d");if(!g)return [];
 const w=canvas.width,h=canvas.height,t=makeMapTransform(view.bounds,w,h);
 g.clearRect(0,0,w,h);g.fillStyle="#091923";g.fillRect(0,0,w,h);
 g.strokeStyle="#1d3643";g.lineWidth=1;
 for(let x=0;x<w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
 for(let y=0;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
 if(view.hull&&view.available){
  const {halfWidth,front,rear}=view.hull,pts=[{x:0,z:front},{x:halfWidth,z:front+4},{x:halfWidth,z:rear},{x:-halfWidth,z:rear},{x:-halfWidth,z:front+4}].map(t);
  g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))g.lineTo(p.x,p.y);g.closePath();g.fillStyle="#163749";g.fill();g.strokeStyle="#6690a2";g.stroke();
 }
 const hits=[];
 for(const p of view.points){
  const at=t(p),chosen=p.id===selected,r=p.kind==="station"?4:p.kind==="resource"?5:7;
  g.fillStyle=colors[p.kind]||colors.contact;g.beginPath();g.arc(at.x,at.y,r,0,2*Math.PI);g.fill();
  if(chosen){g.strokeStyle="#fff";g.lineWidth=2;g.beginPath();g.arc(at.x,at.y,r+5,0,2*Math.PI);g.stroke();}
  if(chosen||!["resource","station"].includes(p.kind)){
   g.fillStyle="#e8f7ff";g.font=chosen?"bold 13px system-ui":"12px system-ui";g.fillText(p.short||p.name,Math.min(w-100,at.x+9),Math.max(13,at.y-7),96);
  }
  hits.push({...at,id:p.id});
 }
 return hits;
}
// Accessible list and touch-selectable map share a stable selection. All order
// buttons revalidate current entities before invoking the original action path.
export function installOfficerRTS({root,getState,runOrder}){
 const doc=root.ownerDocument;
 root.innerHTML='<div data-modes></div><p data-map-status></p><canvas width="640" height="400" aria-label="自艦周辺の俯瞰指揮マップ"></canvas><div data-units aria-label="指揮対象"></div><p data-selected></p><div data-actions></div>';
 const q=s=>root.querySelector("[data-"+s+"]"),canvas=root.querySelector("canvas"),modeBar=q("modes"),units=q("units"),actions=q("actions");
 let mode="upper",selection=null,hits=[],view=null,last=0,lastKey="",unitButtons=new Map(),actionKey="";
 const button=(label,fn)=>{const b=doc.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",fn);return b;};
 const tabs=RTS_MODES.map(([id,label])=>{const b=button(label,()=>{mode=id;selection=null;refresh(true);});modeBar.append(b);return [id,b];});
 function select(id){selection=id;refresh(true);}
 canvas.addEventListener("click",e=>{
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*canvas.width/b.width,y=(e.clientY-b.top)*canvas.height/b.height;
  const p=hits.reduce((best,h)=>{const d=Math.hypot(x-h.x,y-h.y);return d<18&&(!best||d<best.d)?{id:h.id,d}:best;},null);
  if(p)select(p.id);
 });
 function refresh(force=false){
  if(!force&&Date.now()-last<250)return;last=Date.now();
  const s=getState(mode);view=mapView(s,mode);for(const [id,b] of tabs)b.setAttribute("aria-pressed",String(id===mode));
  q("map-status").textContent=view.message;canvas.hidden=!view.available;
  if(!view.points.some(p=>p.id===selection))selection=null;
  hits=view.available?draw(canvas,view,selection):[];
  const key=view.points.map(p=>p.id).join("|");
  if(key!==lastKey){lastKey=key;units.replaceChildren();unitButtons=new Map();
   for(const p of view.points){const b=button(p.name,()=>select(p.id));units.append(b);unitButtons.set(p.id,b);}
  }
  for(const p of view.points){const b=unitButtons.get(p.id);if(b){b.textContent=p.name+(p.status?"｜"+p.status:"");b.setAttribute("aria-pressed",String(p.id===selection));}}
  const selected=view.points.find(p=>p.id===selection);
  q("selected").textContent=selected?selected.name+"："+(selected.status||"選択中"):"マップまたは一覧から指揮対象を選んでください。";
  const opts=markerActions(selected),ak=selection+"|"+opts.map(a=>a[0]).join("|");
  if(ak!==actionKey){actionKey=ak;actions.replaceChildren();for(const [id,label] of opts)actions.append(button(label,()=>{
   const current=mapView(getState(mode),mode).points.find(p=>p.id===selection);
   if(current&&markerActions(current).some(a=>a[0]===id))runOrder(id,current);
   refresh(true);
  }));}
 }
 return {refresh,reset(){mode="upper";selection=null;last=0;lastKey="";actionKey="";units.replaceChildren();actions.replaceChildren();unitButtons=new Map();}};
}
