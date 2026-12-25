// ASTRA-01 pressurised habitat. Coordinates share the dock's walk/world frame.
export const CITY_ENTRY_Z=-173;
export const CITY_MIN_Z=-382;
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
 building("office","管理事務所",1,-363,"public",[.35,.49,.61])
]);
export const CITY_SHOPS=Object.freeze(CITY_BUILDINGS.filter(b=>b.kind==="shop").map(b=>({id:"city-shop-"+b.id,shop:b.id,name:b.name,x:b.side*29,z:b.z})));
export const CITY_PLAZA={x:0,z:-293};
export const isCity=p=>!!p&&p.z<CITY_ENTRY_Z;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wall=(x0,x1,z0,z1)=>rect(x0,x1,z0,z1);
export function cityWalls(){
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
 for(const side of [-1,1])list.push(wall(side*10-3,side*10+3,-302,-286));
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
 return "居住・公共区";
}
const resident=(id,name,role,color,skin,side,z,workX,workZ,homeX,homeZ,offset)=>({id,name,role,color,skin,side,z,workX,workZ,homeX,homeZ,offset});
const clerk=(id,name,role,shop,color,skin)=>{const b=CITY_BUILDINGS.find(b=>b.id===shop);return {id,name,role,shop,color,skin,fixed:true,x:b.side*34,z:b.z};};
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
 resident("omar","オマル","貨物船乗員",[.58,.49,.36],[.60,.42,.30],1,-200,29,-209,28,-330,238)
]);
const waypoint=(x,z,wait=0,activity="移動中")=>({x,z,wait,activity});
function routine(n){
 // Doors face the central boulevard. Routes follow door centerlines and cross streets.
 const homeSide=Math.sign(n.homeX),workSide=Math.sign(n.workX);
 const plaza=waypoint(3,-294,24,"広場で休憩中");
 const home=waypoint(n.homeX,n.homeZ,48,"自宅で休憩中");
 const work=waypoint(n.workX,n.workZ,62,"仕事・用事中");
 return [home,waypoint(homeSide*5,n.homeZ),waypoint(5,-314),waypoint(5,n.workZ),waypoint(workSide*5,n.workZ),work,
 waypoint(workSide*5,n.workZ),waypoint(3,n.workZ),plaza,waypoint(3,n.homeZ),waypoint(homeSide*5,n.homeZ)];
}
export function cityResidents(elapsed=0,chat=null,pauses={}){
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 return CITY_NPCS.map(n=>{
  if(chat?.id===n.id&&Number.isFinite(chat.x)&&Number.isFinite(chat.z))return {...n,x:chat.x,z:chat.z,yaw:chat.yaw||0,moving:false,activity:"会話中"};
  if(n.fixed)return {...n,moving:false,yaw:n.x>0?Math.PI/2:-Math.PI/2,activity:"営業中"};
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
 const people=cityResidents(p.elapsed,p.cityChat,p.cityPauses).map(n=>({id:"city-npc-"+n.id,npc:n.id,name:n.name,x:n.x,z:n.z,distance:gap(p,n),available:gap(p,n)<=3.2&&cityLineOfSight(p,n),activity:n.activity}));
 return [...shops,...people].sort((a,b)=>a.distance-b.distance);
}
export function beginCityChat(p,id){
 const n=cityResidents(p.elapsed,p.cityChat,p.cityPauses).find(n=>n.id===id);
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
  case "hello":return count>=3?"また会えましたね！ 今日も良い航行を。":"こんにちは。ASTRA-01へようこそ。";
  case "life":return ["人工重力のおかげで普通に歩けます。仕事の後は広場やカフェで一息つきます。","ここには住宅やお店もあるんです。外は宇宙でも、私たちにとっては日常の街です。"][count%2];
  case "work":return roleTalk[n.role]||"私は"+n.role+"です。地元の住民や入港した船の乗員に来てもらっています。";
  case "news":return ["造船所に新しい艦が入渠するそうです。港の管制盤で建造計画を見られますよ。","散歩なら中央広場がおすすめです。カフェで休む人も多いですよ。"][count%2];
  case "farewell":return "またお会いしましょう。お気をつけて。";
 }
}
