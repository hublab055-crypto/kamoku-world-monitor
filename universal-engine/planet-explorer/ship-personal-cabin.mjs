// Player's dedicated port-side cabin, in ship-local metres on the upper deck.
import {normalizeCabinLife} from "./ship-cabin-life.mjs?v=20261228-life";
import {LIVING_FURNITURE} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
export const CABIN_BOUNDS=Object.freeze({x1:-10.03,x2:-3.58,z1:-4.48,z2:4.55});
export const CABIN_DOOR=Object.freeze({x:CABIN_BOUNDS.x2,z1:-3.72,z2:-1.82});
export const CABIN_THEMES=Object.freeze({
 classic:{label:"クラシック",floor:[.36,.22,.12],wall:[.48,.34,.23],wood:[.29,.16,.08],fabric:[.14,.22,.26],accent:[.85,.64,.31],linen:[.87,.80,.66]},
 natural:{label:"ナチュラル",floor:[.65,.48,.32],wall:[.83,.80,.70],wood:[.67,.48,.31],fabric:[.59,.65,.49],accent:[.91,.82,.65],linen:[.88,.84,.76]},
 mono:{label:"モノトーン",floor:[.38,.39,.43],wall:[.80,.83,.85],wood:[.26,.29,.33],fabric:[.36,.39,.44],accent:[.82,.86,.90],linen:[.92,.93,.92]},
 industrial:{label:"インダストリアル",floor:[.29,.28,.25],wall:[.40,.40,.42],wood:[.32,.20,.13],fabric:[.14,.15,.17],accent:[.73,.48,.26],linen:[.62,.65,.66]}
});
export const CABIN_CATALOG=Object.freeze({
 bed:{label:"ベッド",width:1.35,depth:2.15},
 sofa:{label:"ソファ",width:1.25,depth:1.9},
 table:{label:"ローテーブル",width:.65,depth:1.05},
 storage:{label:"チェスト",width:1.45,depth:.45},
 desk:{label:"デスク",width:1.45,depth:.65},
 chair:{label:"チェア",width:.62,depth:.65},
 wardrobe:{label:"衣装クローゼット",width:1.72,depth:.65},
 shoes:{label:"靴の展示棚",width:1.40,depth:.49},
 accessories:{label:"時計・眼鏡・小物棚",width:1.50,depth:.48},
 plant:{label:"観葉植物",width:.50,depth:.50},
 bookcase:{label:"本棚",width:1.10,depth:.42},
 lamp:{label:"フロアランプ",width:.42,depth:.42},
 doubleBed:{label:"ダブルベッド",width:1.80,depth:2.15},
 loveseat:{label:"ラブソファ",width:1.05,depth:1.65},
 armchair:{label:"ラウンジチェア",width:.82,depth:.85},
 bench:{label:"ベンチ",width:1.40,depth:.55},
 dining:{label:"ダイニングテーブル",width:1.35,depth:.85},
 kitchen:{label:"ミニキッチン",width:1.55,depth:.65},
 display:{label:"ガジェット展示ケース",width:1.35,depth:.52},
 gearRack:{label:"携行装備ディスプレイ",width:1.75,depth:.55},
 service:{label:"小型整備台",width:1.45,depth:.70},
 media:{label:"大型モニター",width:1.65,depth:.40}
});
const own=(o,key)=>typeof key==="string"&&Object.hasOwn(o,key);
const finite=Number.isFinite;
const round=n=>Math.round(n*1000)/1000;
export const cabinContains=(x,z)=>finite(x)&&finite(z)&&x>CABIN_BOUNDS.x1&&x<CABIN_BOUNDS.x2&&z>CABIN_BOUNDS.z1&&z<CABIN_BOUNDS.z2;
export const cabinFootprint=f=>{
 const d=CABIN_CATALOG[f.kind],turned=f.turn%2!==0,w=turned?d.depth:d.width,h=turned?d.width:d.depth;
 return {x1:f.x-w/2,x2:f.x+w/2,z1:f.z-h/2,z2:f.z+h/2};
};
export const CABIN_WALLS=Object.freeze([
 {x1:-10.09,x2:-9.97,z1:-4.54,z2:4.61},
 {x1:-10.09,x2:-3.52,z1:-4.54,z2:-4.42},
 {x1:-10.09,x2:-3.52,z1:4.49,z2:4.61},
 {x1:-3.64,x2:-3.52,z1:-4.54,z2:CABIN_DOOR.z1},
 {x1:-3.64,x2:-3.52,z1:CABIN_DOOR.z2,z2:4.61}
].map(Object.freeze));
const hits=(a,b,margin=0)=>a.x1-margin<b.x2&&a.x2+margin>b.x1&&a.z1-margin<b.z2&&a.z2+margin>b.z1;
const inside=(a)=>a.x1>=CABIN_BOUNDS.x1+.14&&a.x2<=CABIN_BOUNDS.x2-.14&&a.z1>=CABIN_BOUNDS.z1+.14&&a.z2<=CABIN_BOUNDS.z2-.14;
const doorway={x1:-4.82,x2:-3.58,z1:CABIN_DOOR.z1-.08,z2:CABIN_DOOR.z2+.08};
export function cabinBlocked(cabin,x,z,r=.27){
 const point={x1:x-r,x2:x+r,z1:z-r,z2:z+r};
 return CABIN_WALLS.some(b=>hits(point,b))||cabin.items.some(f=>hits(point,cabinFootprint(f)));
}
function fits(items,f){
 const b=cabinFootprint(f);
 return inside(b)&&!hits(b,doorway,.03)&&!items.some(o=>o.id!==f.id&&hits(b,cabinFootprint(o),.06));
}
const defaults=()=>[
 ...LIVING_FURNITURE.map(f=>({kind:f.kind,x:f.x,z:f.z,turn:0})),
 {kind:"wardrobe",x:-9.43,z:-3.24,turn:1},
 {kind:"accessories",x:-9.53,z:-.9,turn:1},
 {kind:"shoes",x:-9.53,z:1.12,turn:1},
 {kind:"desk",x:-8.42,z:3.77,turn:0},
 {kind:"plant",x:-6.98,z:3.86,turn:0}
].map((f,n)=>({...f,id:"f"+(n+1)}));
export function defaultCabin(){return {version:1,theme:"classic",nextId:10,items:defaults(),life:normalizeCabinLife()};}
export function normalizeCabin(data){
 if(data?.version!==1||!Array.isArray(data.items))return defaultCabin();
 const items=[];
 for(const raw of data.items.slice(0,32)){
  if(!raw||!own(CABIN_CATALOG,raw.kind)||!/^f[1-9]\d{0,6}$/.test(raw.id)||items.some(i=>i.id===raw.id)||!finite(raw.x)||!finite(raw.z))continue;
  const f={id:raw.id,kind:raw.kind,x:round(raw.x),z:round(raw.z),turn:Number.isInteger(raw.turn)?((raw.turn%4)+4)%4:0};
  if(fits(items,f))items.push(f);
 }
 const next=Math.max(1,...items.map(i=>Number(i.id.slice(1))+1));
 return {version:1,theme:own(CABIN_THEMES,data.theme)?data.theme:"classic",nextId:next,items,life:normalizeCabinLife(data.life)};
}
export const cabinEditAllowed=i=>!!i&&!i.seated&&!i.buggyMounted&&!i.cabinActivity&&i.deck==="upper"&&cabinContains(i.x,i.z);
// A quarter-metre flood fill ensures an occupant cannot be boxed away from the door.
// Actual walking continues to use the engine's continuous collision test.
function escapeAvailable(cabin,occupant){
 if(!cabinContains(occupant.x,occupant.z))return true;
 const step=.20,origin={x:-4.02,z:(CABIN_DOOR.z1+CABIN_DOOR.z2)/2};
 const point=(x,z)=>({x:origin.x+x*step,z:origin.z+z*step});
 const key=(x,z)=>x+","+z,queue=[[0,0]],seen=new Set([key(0,0)]);
 if(cabinBlocked(cabin,origin.x,origin.z))return false;
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],p=point(x,z);
  if(Math.hypot(p.x-occupant.x,p.z-occupant.z)<.31)return true;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,k=key(nx,nz),q=point(nx,nz);
   if(seen.has(k)||!cabinContains(q.x,q.z)||cabinBlocked(cabin,q.x,q.z))continue;
   seen.add(k);queue.push([nx,nz]);
  }
 }
 return false;
}
const fail=message=>({ok:false,message});
const checked=(next,occupants)=>{
 for(const p of occupants||[]){
  if(p.deck&&p.deck!=="upper"||!cabinContains(p.x,p.z))continue;
  if(cabinBlocked(next,p.x,p.z)||!escapeAvailable(next,p))return fail("人の位置や出入口への通路をふさげません");
 }
 return {ok:true,cabin:next,message:"個室の変更を保存しました"};
};
export function editCabin(input,action,occupants=[]){
 const next=normalizeCabin(input);
 if(action.type==="theme"){
  if(!own(CABIN_THEMES,action.theme))return fail("不明な内装です");
  next.theme=action.theme;return checked(next,occupants);
 }
 if(action.type==="reset")return checked({...defaultCabin(),life:next.life},occupants);
 const f=next.items.find(i=>i.id===action.id);
 if(action.type==="remove"){
  if(!f)return fail("家具が見つかりません");
  next.items=next.items.filter(i=>i!==f);return checked(next,occupants);
 }
 if(action.type==="add"){
  if(!own(CABIN_CATALOG,action.kind)||next.items.length>=32)return fail("これ以上配置できません");
  if(action.x!==undefined||action.z!==undefined)return fail("家具追加は空き位置を自動選択します");
  for(let z=-3.9;z<=4.1;z+=.25)for(let x=-9.45;x<=-4.05;x+=.25){
   const candidate={id:"f"+next.nextId,kind:action.kind,x:round(x),z:round(z),turn:0};
   if(!fits(next.items,candidate))continue;
   const result=checked({...next,nextId:next.nextId+1,items:[...next.items,candidate]},occupants);
   if(result.ok)return {...result,selected:candidate.id};
  }
  return fail("家具を置ける空きスペースがありません");
 }
 if(!f)return fail("家具を選択してください");
 if(action.type==="move"&&finite(action.x)&&finite(action.z)){f.x=round(action.x);f.z=round(action.z);}
 else if(action.type==="rotate")f.turn=(f.turn+1)%4;
 else return fail("不明な操作です");
 if(!fits(next.items,f))return fail("壁・出入口・他の家具と重なります");
 return {...checked(next,occupants),selected:f.id};
}

