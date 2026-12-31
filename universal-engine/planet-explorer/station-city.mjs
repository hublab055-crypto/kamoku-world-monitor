import {INVESTOR_ID,INVESTOR_NAME} from "./station-enterprises.mjs?v=20261231-starway-business";
import {cityGreeneryLayout} from "./station-greenery-layout.mjs?v=20261228-station-greenery";
import {TERRACE_BANDS} from "./station-terraces.mjs?v=20261228-terraces";
// ASTRA-01 pressurised habitat. Coordinates share the dock's walk/world frame.
export const CITY_ENTRY_Z=-173;
export const CITY_MIN_Z=-647;
export const CITY_HALF_WIDTH=62;
export const CITY_DOOR_HALF=5;
const rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const building=(id,name,side,z,kind,color)=>({id,name,side,z,kind,color,x:side*33,halfX:16,halfZ:15});
export const CITY_BUILDINGS=Object.freeze([
 building("market","生活用品店",-1,-209,"shop",[.36,.61,.58]),
 building("cafe","星見カフェ",1,-209,"shop",[.72,.47,.28]),
 building("hardware","資材・部品商",-1,-253,"shop",[.33,.54,.72]),
 building("book","書籍・雑貨店",1,-253,"shop",[.58,.43,.67]),
 building("clinic","医療・生活相談所",-1,-330,"public",[.62,.72,.78]),
 building("habitat-east","東住宅棟",1,-330,"home",[.52,.60,.63]),
 building("habitat-west","西住宅棟",-1,-363,"home",[.49,.57,.67]),
 building("office","管理事務所",1,-363,"public",[.35,.49,.61]),
 building("bakery","軌道ベーカリー",-1,-405,"shop",[.73,.53,.30]),
 building("garden-shop","園芸・水耕用品店",1,-405,"shop",[.38,.62,.42]),
 building("electronics","電子機器店",-1,-449,"shop",[.35,.50,.72]),
 building("diner","セレス食堂",1,-449,"shop",[.69,.42,.36]),
 building("housing-north","北住宅棟",-1,-493,"home",[.50,.60,.68]),
 building("school","軌道学校",1,-493,"public",[.61,.67,.76]),
 building("engineering","技術者ギルド",-1,-537,"public",[.38,.52,.62]),
 building("hotel","オービタルホテル",1,-537,"home",[.66,.57,.49]),
 building("housing-garden","庭園住宅棟",-1,-581,"home",[.42,.62,.53]),
 building("logistics","スターウェイ社・本社連絡ロビー",1,-581,"public",[.63,.57,.43]),
 building("cultural","文化・交流センター",-1,-625,"public",[.57,.47,.67]),
 building("housing-south","南住宅棟",1,-625,"home",[.53,.59,.72])
]);
export const CITY_GREENERY=Object.freeze(cityGreeneryLayout(CITY_BUILDINGS,TERRACE_BANDS));
export const CITY_SHOPS=Object.freeze(CITY_BUILDINGS.filter(b=>b.kind==="shop").map(b=>({id:"city-shop-"+b.id,shop:b.id,name:b.name,x:b.side*29,z:b.z})));
export const CITY_PLAZA={x:0,z:-293};
export const isCity=p=>!!p&&p.z<CITY_ENTRY_Z;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wall=(x0,x1,z0,z1)=>rect(x0,x1,z0,z1);
export function cityWalls({greenery=true}={}){
 const list=[wall(-64,-62,CITY_MIN_Z,CITY_ENTRY_Z),wall(62,64,CITY_MIN_Z,CITY_ENTRY_Z),wall(-64,64,CITY_MIN_Z-2,CITY_MIN_Z),
 wall(-64,-CITY_DOOR_HALF,CITY_ENTRY_Z-.8,CITY_ENTRY_Z+.8),wall(CITY_DOOR_HALF,64,CITY_ENTRY_Z-.8,CITY_ENTRY_Z+.8)];
 for(const b of CITY_BUILDINGS){
  const outer=b.side*(33+16),inner=b.side*(33-16),x0=b.x-16,x1=b.x+16,z0=b.z-15,z1=b.z+15;
  list.push(wall(outer-.45,outer+.45,z0,z1),wall(x0,x1,z0-.45,z0+.45),wall(x0,x1,z1-.45,z1+.45));
  list.push(wall(inner-.45,inner+.45,z0,b.z-3.2),wall(inner-.45,inner+.45,b.z+3.2,z1));
  // Shared counters, furniture and apartment banks. All remain out of the door passage.
  list.push(wall(b.side>0?37:-47,b.side>0?47:-37,b.z-10,b.z+10));
 }
 // Planters in the plaza, leaving a clear central pedestrian boulevard.
 if(greenery)for(const b of CITY_GREENERY)list.push(wall(b.x-b.rx,b.x+b.rx,b.z-b.rz,b.z+b.rz));
 return list;
}
const WALLS=cityWalls();
export function cityCanWalk(x,z,r=.36){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>CITY_HALF_WIDTH-r||z<CITY_MIN_Z+r||z>CITY_ENTRY_Z+1.5)return false;
 return !WALLS.some(w=>x>w.x0-r&&x<w.x1+r&&z>w.z0-r&&z<w.z1+r);
}
export function cityLineOfSight(a,b){
 const d=gap(a,b),steps=Math.ceil(d/.8);
 for(let i=1;i<steps;i++){const f=i/steps;if(!cityCanWalk(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f,.05))return false;}
 return true;
}
export function cityDistrict(p){
 const b=CITY_BUILDINGS.find(b=>Math.abs(p.x-b.x)<b.halfX&&Math.abs(p.z-b.z)<b.halfZ);
 if(b)return b.name;
 if(p.z>-185)return "港湾連絡通路";
 if(p.z>-276)return "商店街";
 if(p.z>-312)return "中央広場";
 if(p.z>-388)return "居住・公共区";
 if(p.z>-470)return "新商業区";
 if(p.z>-560)return "教育・技術区";
 return "新居住・交流区";
}
const resident=(id,name,role,color,skin,side,z,workX,workZ,homeX,homeZ,offset)=>({id,name,role,color,skin,side,z,workX,workZ,homeX,homeZ,offset});
const clerk=(id,name,role,shop,color,skin)=>{const b=CITY_BUILDINGS.find(b=>b.id===shop);return {id,name,role,shop,color,skin,fixed:true,x:b.side*34,z:b.z};};
const extraResident=(id,name,role,homeId,workId,i)=>{
 const home=CITY_BUILDINGS.find(b=>b.id===homeId),work=CITY_BUILDINGS.find(b=>b.id===workId);
 const colors=[[.33,.54,.69],[.63,.47,.34],[.36,.65,.47],[.66,.48,.57],[.53,.56,.66],[.74,.64,.37]];
 const skins=[[.87,.71,.56],[.70,.52,.38],[.54,.36,.24],[.82,.65,.49]];
 const x=24+(i%4)*2.2,z=(i%3-1)*.8;
 return {...resident(id,name,role,colors[i%colors.length],skins[i%skins.length],work.side,work.z,work.side*x,work.z+z,home.side*(25+(i%4)*2),home.z-z,35+i*37),lane:[-5,-2,2,5][i%4]};
};
const expandedResidents=[
 ["aki","アキ","パン職人","housing-north","bakery"],["sora","ソラ","水耕農園技師","housing-garden","garden-shop"],
 ["mei","メイ","電子機器技師","housing-north","electronics"],["ivan","イヴァン","調理担当","housing-south","diner"],
 ["nina","ニナ","教師","habitat-east","school"],["rui","ルイ","学生","housing-north","school"],
 ["dario","ダリオ","造船技師","housing-south","engineering"],["mara","マーラ","設計士","housing-garden","engineering"],
 ["hugo","ヒューゴ","ホテル従業員","housing-south","hotel"],["emi","エミ","旅行者","hotel","diner"],
 ["tariq","タリク","物流担当","housing-garden","logistics"],["eva","エヴァ","物流管理員","housing-south","logistics"],
 ["jun","ジュン","文化交流員","housing-north","cultural"],["maya","マヤ","芸術家","housing-garden","cultural"],
 ["liam","リアム","植物管理員","housing-south","garden-shop"],["aoi","アオイ","買い物客","housing-north","market"],
 ["sara","サラ","医療スタッフ","housing-garden","clinic"],["ken","ケン","貨物船乗員","hotel","logistics"],
 ["iris","アイリス","研究員","housing-south","engineering"],["tomo","トモ","ステーション住民","housing-garden","bakery"]
].map((a,i)=>extraResident(...a,i));
export const CITY_NPCS=Object.freeze([
 clerk("mio","ミオ","生活用品店員","market",[.28,.58,.55],[.85,.70,.55]),
 clerk("leo","レオ","カフェ店主","cafe",[.72,.42,.22],[.62,.43,.30]),
 clerk("aya","アヤ","資材商","hardware",[.24,.43,.65],[.87,.70,.56]),
 clerk("noah","ノア","書店員","book",[.53,.40,.65],[.74,.55,.42]),
 resident("yuki","ユキ","造船技師",[.34,.48,.68],[.87,.71,.57],-1,-250,-30,-253,-28,-363,0),
 resident("samir","サミール","整備士",[.40,.59,.51],[.55,.37,.25],1,-220,28,-209,28,-330,28),
 resident("elena","エレナ","医療スタッフ",[.72,.73,.80],[.83,.66,.51],-1,-320,-29,-330,-30,-363,70),
 resident("ren","レン","学生",[.55,.43,.72],[.77,.60,.44],1,-260,28,-253,29,-330,105),
 resident("hana","ハナ","ステーション住民",[.74,.52,.48],[.87,.71,.59],-1,-200,-29,-209,-29,-363,133),
 resident("kai","カイ","管理職員",[.28,.48,.59],[.65,.45,.33],1,-360,29,-363,28,-330,160),
 resident("lina","リナ","植物管理員",[.37,.66,.39],[.76,.56,.40],-1,-293,5,-293,-29,-363,195),
 resident("omar","オマル","貨物船乗員",[.58,.49,.36],[.60,.42,.30],1,-200,29,-209,28,-330,238),
 clerk("bella","ベラ","ベーカリー店員","bakery",[.78,.60,.40],[.83,.65,.51]),
 clerk("haru","ハル","園芸用品店員","garden-shop",[.34,.62,.43],[.88,.71,.57]),
 clerk("nik","ニク","電子機器店員","electronics",[.38,.52,.68],[.66,.49,.35]),
 clerk("rosa","ローザ","食堂店主","diner",[.67,.40,.37],[.73,.54,.41]),
 ...expandedResidents,
 {id:"starway-dispatch",name:"エヴァ・ローレン",role:"スターウェイ社 運輸部門担当",color:[.22,.37,.50],skin:[.82,.66,.52],fixed:true,x:33,z:-578},
 {id:INVESTOR_ID,name:INVESTOR_NAME,role:"投資の神様・企業取締役",color:[.18,.22,.30],skin:[.84,.70,.59],fixed:true,x:34,z:-363}
]);
const waypoint=(x,z,wait=0,activity="移動中")=>({x,z,wait,activity});
function routine(n){
 // Doors face the central boulevard. Routes follow door centerlines and cross streets.
 const homeSide=Math.sign(n.homeX),workSide=Math.sign(n.workX);
 const lane=n.lane??5;
 const plaza=waypoint(3,-294,24,"広場で休憩中");
 const home=waypoint(n.homeX,n.homeZ,48,"自宅で休憩中");
 const work=waypoint(n.workX,n.workZ,62,"仕事・用事中");
 return [home,waypoint(lane,n.homeZ),waypoint(lane,n.workZ),work,
 waypoint(lane,n.workZ),waypoint(lane,-294),plaza,waypoint(lane,-294),waypoint(lane,n.homeZ)];
}
export function cityResidents(elapsed=0,chat=null,pauses={},monitorOwen=false){
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 return CITY_NPCS.map(n=>{
  if(chat?.id===n.id&&Number.isFinite(chat.x)&&Number.isFinite(chat.z))return {...n,x:chat.x,z:chat.z,yaw:chat.yaw||0,moving:false,activity:"会話中"};
  if(n.fixed){const mission=monitorOwen&&n.id===INVESTOR_ID;return {...n,...(mission?{x:34,z:-581}:{}),moving:false,yaw:n.x>0?Math.PI/2:-Math.PI/2,activity:n.id===INVESTOR_ID?"企業経営相談中":"営業中"};}
  const points=routine(n),segments=points.map((a,i)=>({a,b:points[(i+1)%points.length],travel:gap(a,points[(i+1)%points.length])/1.5}));
  const cycle=segments.reduce((sum,s)=>sum+s.a.wait+s.travel,0);
  let at=(Math.max(0,t-(pauses[n.id]||0))+n.offset)%cycle;
  for(const s of segments){
   if(at<s.a.wait)return {...n,x:s.a.x,z:s.a.z,yaw:Math.atan2(s.b.x-s.a.x,s.b.z-s.a.z),moving:false,activity:s.a.activity};
   at-=s.a.wait;
   if(at<=s.travel&&s.travel>0){const f=at/s.travel;return {...n,x:s.a.x+(s.b.x-s.a.x)*f,z:s.a.z+(s.b.z-s.a.z)*f,yaw:Math.atan2(s.b.x-s.a.x,s.b.z-s.a.z),moving:true,activity:"移動中"};}
   at-=s.travel;
  }
  return {...n,x:points[0].x,z:points[0].z,yaw:0,moving:false,activity:"自宅で休憩中"};
 });
}
export function cityNearby(p){
 if(!isCity(p))return [];
 const shops=CITY_SHOPS.map(s=>({...s,distance:gap(p,s),available:gap(p,s)<=4.2&&cityLineOfSight(p,s)}));
 const people=cityResidents(p.elapsed,p.cityChat,p.cityPauses,p.monitorOwen).map(n=>({id:"city-npc-"+n.id,npc:n.id,name:n.name,x:n.x,z:n.z,distance:gap(p,n),available:gap(p,n)<=3.2&&cityLineOfSight(p,n),activity:n.activity}));
 return [...shops,...people].sort((a,b)=>a.distance-b.distance);
}
export function beginCityChat(p,id){
 const n=cityResidents(p.elapsed,p.cityChat,p.cityPauses,p.monitorOwen).find(n=>n.id===id);
 if(!isCity(p)||!n||gap(p,n)>3.2||!cityLineOfSight(p,n))return null;
 if(p.cityChat?.id!==id){endCityChat(p);p.cityChat={id,x:n.x,z:n.z,yaw:Math.atan2(p.x-n.x,p.z-n.z),start:p.elapsed};}return n;
}
export function endCityChat(p){
 const c=p?.cityChat;if(!c)return;
 if(Number.isFinite(c.start)&&Number.isFinite(p.elapsed)){
  p.cityPauses??={};p.cityPauses[c.id]=(p.cityPauses[c.id]||0)+Math.max(0,p.elapsed-c.start);
 }
 delete p.cityChat;
}
export function restoreCityPauses(raw,elapsed=0){
 const pauses={};for(const n of CITY_NPCS){const x=raw?.[n.id];if(Number.isFinite(x)&&x>=0)pauses[n.id]=Math.min(x,Math.max(0,elapsed));}return pauses;
}
export const CITY_TOPICS=Object.freeze({hello:"こんにちは",life:"ここでの暮らしは？",work:"どんな仕事を？",news:"最近の話題は？",farewell:"またね"});
const roleTalk={
 "投資の神様・企業取締役":"ステーション内の企業に長期出資し、取締役として資金繰りや設備投資の判断をしています。",
 "造船技師":"乾ドックでは新造艦の骨格や配管を確認しています。大きな艦ほど工程管理が大切です。",
 "整備士":"貨物船が多いので、機械や電装の点検で忙しいですよ。",
 "医療スタッフ":"医療相談所で乗員や住民の日常の健康を支えています。",
 "学生":"ここが私の故郷です。いつか地表の学校にも通ってみたいな。",
 "ステーション住民":"居住区で家族と暮らしています。中央広場が気に入っています。",
 "管理職員":"港湾管制と居住区の設備をみんなで維持しています。",
 "植物管理員":"広場の植物は、人工照明と循環水で育てています。",
 "貨物船乗員":"次の出港まで休憩中です。港に戻ると地元のお店に寄るんです。"
};
export function cityReply(id,topic,count=0){
 const n=CITY_NPCS.find(n=>n.id===id);if(!n||!Object.hasOwn(CITY_TOPICS,topic))return null;
 switch(topic){
  case "hello":return count>=3?"また会えましたね！ 今日も良い航行を。":"こんにちは。ステーションへようこそ。";
  case "life":return ["人工重力のおかげで普通に歩けます。仕事の後は広場やカフェで一息つきます。","ここには住宅やお店もあるんです。外は宇宙でも、私たちにとっては日常の街です。"][count%2];
  case "work":return roleTalk[n.role]||"私は"+n.role+"です。地元の住民や入港した船の乗員に来てもらっています。";
  case "news":return ["造船所に新しい艦が入渠するそうです。港の管制盤で建造計画を見られますよ。","散歩なら中央広場がおすすめです。カフェで休む人も多いですよ。"][count%2];
  case "farewell":return "またお会いしましょう。お気をつけて。";
 }
}
