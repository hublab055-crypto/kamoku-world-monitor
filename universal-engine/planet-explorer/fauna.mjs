import {WildlifeHerds,HERD_SPECIES} from "./fauna-herds.mjs";
/** Wild ancestors and tamable animals for Planet Explorer. All coordinates are local metres. */
export const WILD_SPECIES=Object.freeze({
 horse:{name:"野生馬",ancestor:"野生馬（初期の馬の系統）",icon:"🐎",gait:7.5},
 cattle:{name:"オーロックス",ancestor:"ウシの野生祖先",icon:"🐂"},
 sheep:{name:"ムフロン",ancestor:"ヒツジに近縁な野生種",icon:"🐏"},
 goat:{name:"ベゾアールヤギ",ancestor:"家畜ヤギの野生祖先",icon:"🐐"},
 chicken:{name:"セキショクヤケイ",ancestor:"ニワトリの主要な野生祖先",icon:"🐓"},
 dog:{name:"オオカミ",ancestor:"イヌの野生祖先",icon:"🐺"},
 cat:{name:"リビアヤマネコ",ancestor:"ネコの野生祖先",icon:"🐈"}
});
export const FAUNA_CATALOG=Object.freeze({...WILD_SPECIES,...HERD_SPECIES});
export const HORSE_GAITS=Object.freeze({walk:7.5,trot:10.5,gallop:14.5});
export const TACK=Object.freeze({
 bit:{name:"ハミ",cost:{metal:1}},reins:{name:"手綱",cost:{fiber:2}},
 saddle:{name:"クラ",cost:{wood:2,fiber:2}},horseshoes:{name:"蹄鉄",cost:{metal:2}}
});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const initial=()=>[
 ["horse",16,13],["horse",49,-30],["horse",-45,62],
 ["cattle",-32,-37],["cattle",-59,-25],["sheep",-15,76],["sheep",-4,88],
 ["goat",-67,29],["goat",-76,35],["chicken",30,-35],["chicken",36,-39],
 ["dog",82,-57],["cat",29,55]
].map(([kind,x,z],i)=>({id:"fauna-"+(i+1),kind,x,z,homeX:x,homeZ:z,yaw:(i*2.4)%6.28,
 tame:false,trust:0,following:false,stamina:100,hunger:62,grazing:false,gear:{bit:false,reins:false,saddle:false,horseshoes:false}}));
export class FaunaWorld {
 constructor(saved=null){
  this.residents=initial();this.animals=this.residents;this.herds=new WildlifeHerds();
  this.selectedId=null;this.mountId=null;this.custodyMountId=null;this.gait="trot";this.elapsed=0;
  if(saved?.version===1&&Array.isArray(saved.animals)){
   for(const source of saved.animals){
    const dest=this.animals.find(a=>a.id===source.id&&a.kind===source.kind);
    if(!dest)continue;
    for(const key of ["x","z","yaw","stamina","trust"])
     if(Number.isFinite(source[key]))dest[key]=key==="stamina"?clamp(source[key],0,100):source[key];
    dest.tame=Boolean(source.tame);dest.following=Boolean(source.following&&dest.tame);
    if(Number.isFinite(source.hunger))dest.hunger=clamp(source.hunger,0,100);
    if(dest.kind==="horse")for(const key of Object.keys(TACK))dest.gear[key]=Boolean(source.gear?.[key]);
   }
   this.mountId=this.animals.some(a=>a.id===saved.mountId&&a.kind==="horse"&&a.tame)?saved.mountId:null;
   this.custodyMountId=this.animals.some(a=>a.id===saved.custodyMountId&&a.kind==="horse"&&a.tame)?saved.custodyMountId:null;
   if(this.mountId===this.custodyMountId)this.mountId=null;
   this.gait=Object.hasOwn(HORSE_GAITS,saved.gait)?saved.gait:"trot";
  }
 }
 get(id){return this.animals.find(a=>a.id===id)||null;}
 get selected(){return this.get(this.selectedId);}
 get mount(){return this.get(this.mountId);}
 get custodyMount(){return this.get(this.custodyMountId);}
 select(id){if(!this.get(id))return false;this.selectedId=id;return true;}
 range(animal,actor){return Math.hypot(animal.x-actor.x,animal.z-actor.z);}
 tame(id,actor){
  const a=this.get(id);
  if(!a)return {ok:false,message:"動物が見つかりません"};
  if(this.range(a,actor)>3.6)return {ok:false,message:"動物から3.6m以内へ近づいてください"};
  if(a.tame)return {ok:true,message:WILD_SPECIES[a.kind].name+"はすでに人になれています"};
  if(!["horse","cattle","sheep","goat","chicken"].includes(a.kind))return {ok:false,message:"この動物の家畜化はまだできません"};
  a.trust=Math.min(3,a.trust+1);
  if(a.trust>=3){a.tame=true;a.following=true;return {ok:true,message:WILD_SPECIES[a.kind].icon+" "+WILD_SPECIES[a.kind].name+"がなつきました。呼ぶ・給餌ができます"};}
  return {ok:true,message:WILD_SPECIES[a.kind].icon+" 信頼 "+a.trust+"/3。もう一度『なつかせる』を試してください"};
 }
 equip(id,part,actor,resources){
  const a=this.get(id),spec=TACK[part];
  if(!a||a.kind!=="horse"||!a.tame)return {ok:false,message:"飼いならした馬を選択してください"};
  if(!spec)return {ok:false,message:"不明な馬具です"};
  if(this.range(a,actor)>4)return {ok:false,message:"馬の近くで装備してください（4m以内）"};
  if(a.gear[part])return {ok:true,message:spec.name+"は装備済みです"};
  if(!resources||Object.entries(spec.cost).some(([k,v])=>(resources[k]||0)<v))
   return {ok:false,message:spec.name+"の材料が足りません（"+Object.entries(spec.cost).map(([k,v])=>k+"×"+v).join("・")+"）"};
  for(const [k,v]of Object.entries(spec.cost))resources[k]-=v;
  a.gear[part]=true;
  return {ok:true,message:"🐎 "+spec.name+"を装備しました"};
 }
 canMount(a){return Boolean(a&&a.kind==="horse"&&a.tame&&a.gear.bit&&a.gear.reins&&a.gear.saddle);}
 board(id,actor){
  const a=this.get(id);
  if(this.mountId)return {ok:false,message:"先に降馬してください"};
  if(!this.canMount(a))return {ok:false,message:"騎乗には馴致とハミ・手綱・クラが必要です"};
  if(this.range(a,actor)>3.5)return {ok:false,message:"馬の3.5m以内へ近づいてください"};
  if(actor.altitudeM>12.01||actor.jumpY>.01)return {ok:false,message:"地上に立ってから騎乗してください"};
  actor.clearMoveTarget?.();
  const location=actor.locationAt?.(a.x,a.z);
  actor.x=a.x;actor.z=a.z;
  if(location){actor.lat=location.lat;actor.lon=location.lon;}
  this.mountId=a.id;a.following=false;
  a.yaw=actor.yaw;
  return {ok:true,message:"🐎 騎乗しました。剣・槍・弓を使用できます"};
 }
 /** An arrest interrupts riding even where ordinary dismount is blocked.
  * Preserve the horse, tack, stamina and tame state in the ordinary fauna save.
  */
 impoundMount(actor){
  const horse=this.mount;
  if(!horse)return {ok:false,id:this.custodyMountId,message:"騎乗していません"};
  horse.x=actor.x;horse.z=actor.z;horse.yaw=actor.yaw;
  horse.following=false;horse.grazing=false;
  this.custodyMountId=horse.id;this.mountId=null;
  actor.mountRiding=false;actor.walkSpeed=5;
  actor.jumpY=0;actor.jumpV=0;actor.clearMoveTarget?.();
  return {ok:true,id:horse.id,message:"🐎 馬を安全に預けました"};
 }
 /** Return the same horse near the released avatar. Never auto-remount.
  * Safe cardinal candidate positions avoid walls, shore edges and obstacles.
  */
 releaseCustodyMount(actor,canStand=()=>true){
  const horse=this.custodyMount;
  if(!horse){this.custodyMountId=null;return {ok:false,message:"預かった馬はいません"};}
  const candidates=[];
  // Scan several nearby rings before giving up, for sloping station entrances.
  // Search a larger station-yard area when the first ring falls on steep banks.
  // The actual terrain callback still decides whether each point is safe.
  for(const radius of [3,4.5,6,8,12,16,22,30]){
   for(let i=0;i<16;i++){
    const angle=i*Math.PI/8;
    candidates.push([Math.cos(angle)*radius,Math.sin(angle)*radius]);
   }
  }
  const choice=candidates.find(([dx,dz])=>canStand(actor.x+dx,actor.z+dz));
  if(!choice)return {ok:false,message:"馬を戻せる安全な地形がありません"};
  horse.x=actor.x+choice[0];horse.z=actor.z+choice[1];horse.yaw=actor.yaw;
  horse.following=false;horse.grazing=false;
  this.selectedId=horse.id;this.custodyMountId=null;this.mountId=null;
  actor.mountRiding=false;actor.walkSpeed=5;actor.jumpY=0;actor.jumpV=0;
  return {ok:true,id:horse.id,x:horse.x,z:horse.z,message:"🐎 預けていた馬が近くに戻りました"};
 }
 dismount(actor,canStand=()=>true){
  const a=this.mount;if(!a)return {ok:false,message:"騎乗していません"};
  // Verify that the ground beside the horse is traversable; never dismount into water or a wall.
  const dx=Math.cos(actor.yaw)*2.1,dz=-Math.sin(actor.yaw)*2.1;
  if(!canStand(actor.x+dx,actor.z+dz))return {ok:false,message:"降りる場所が危険です。平坦な場所へ移動してください"};
  a.x=actor.x;a.z=actor.z;a.yaw=actor.yaw;this.mountId=null;
  // Dismount the rider to the side rather than leaving the avatar inside the horse mesh.
  const sideX=actor.x+dx,sideZ=actor.z+dz;
  const location=actor.locationAt?.(sideX,sideZ);
  actor.x=sideX;actor.z=sideZ;
  if(location){actor.lat=location.lat;actor.lon=location.lon;}
  actor.clearMoveTarget?.();
  a.following=false;
  return {ok:true,message:"🐎 降馬しました"};
 }
 call(id,actor){
  const a=this.get(id);
  if(!a||!a.tame)return {ok:false,message:"飼いならした動物のみ呼べます"};
  if(this.mountId===id)return {ok:false,message:"現在騎乗中です"};
  a.following=true;
  return {ok:true,message:"📯 "+WILD_SPECIES[a.kind].name+"を呼びました"};
 }
 pasture(id,actor){
  const a=this.get(id);
  if(!a||!a.tame)return {ok:false,message:"飼いならした動物を選択してください"};
  if(this.mountId===id)return {ok:false,message:"先に馬から降りてください"};
  if(this.range(a,actor)>6)return {ok:false,message:"放牧には動物の6m以内へ近づいてください"};
  a.following=false;
  return {ok:true,message:WILD_SPECIES[a.kind].icon+" 放牧しました。草を食んで過ごします。呼ぶと再び追従します"};
 }
 feed(id,food,actor,resources){
  const a=this.get(id);
  if(!a)return {ok:false,message:"動物が見つかりません"};
  if(this.range(a,actor)>3.8)return {ok:false,message:"給餌するには動物の3.8m以内へ近づいてください"};
  const diets={
   horse:["straw","carrot","apple"],cattle:["straw","carrot","apple"],
   sheep:["straw","carrot"],goat:["straw","carrot","apple"],
   chicken:["wheat"],dog:[],cat:[]
  };
  if(!diets[a.kind]?.includes(food))return {ok:false,message:"この動物には選択した餌を与えられません"};
  if(!resources||!Number.isSafeInteger(resources[food])||resources[food]<1)
   return {ok:false,message:"餌がありません。畑・果樹から収穫してください"};
  if(a.hunger>=99)return {ok:false,message:"お腹がいっぱいです"};
  resources[food]--;a.hunger=clamp(a.hunger+(food==="straw"?26:food==="wheat"?20:40),0,100);
  a.grazing=false;
  return {ok:true,message:WILD_SPECIES[a.kind].icon+" "+WILD_SPECIES[a.kind].name+"に"+
   ({straw:"麦わら",carrot:"ニンジン",apple:"リンゴ",wheat:"小麦"}[food])+"を与えました（満腹度 "+Math.round(a.hunger)+"%）"};
 }
 setGait(gait){
  if(!Object.hasOwn(HORSE_GAITS,gait))return false;
  this.gait=gait;return true;
 }
 speed(){
  if(!this.mount)return 5;
  const tired=this.mount.stamina<12;
  return tired?HORSE_GAITS.walk:HORSE_GAITS[this.gait];
 }
 advance(dt,actor,passable=()=>true,vehicle=null,context=null){
  dt=clamp(dt,0,.1);this.elapsed+=dt;
  if(context){
   const previous=this.herds.members;
   this.herds.stream(actor,context,passable);
   if(previous!==this.herds.members){
    this.animals=context.planet.id==="terra"?this.residents.concat(this.herds.members):this.herds.members;
    if(!this.selected)this.selectedId=null;
   }
   this.herds.advance(dt,this.elapsed,actor,vehicle,context,
    (a,dx,dz,distance)=>this.step(a,dx,dz,distance,passable));
   if(context.planet.id!=="terra")return;
  }
  const ridden=this.mount;
  if(ridden){
   ridden.x=actor.x;ridden.z=actor.z;ridden.yaw=actor.yaw;
   const fatigue={walk:.06,trot:.20,gallop:.58}[this.gait];
   ridden.stamina=clamp(ridden.stamina+(actor.moving?-fatigue*(ridden.gear.horseshoes?.86:1):.38)*dt,0,100);
  }
  for(let i=0;i<this.residents.length;i++){
   const a=this.residents[i];
   a.grazing=false;a.moving=false;
   a.hunger=clamp(a.hunger-.024*dt,0,100);
   if(a===ridden||a===this.custodyMount)continue;
   // Speed-dependent alert radius. Stop grazing immediately and run away
   // from the actual vehicle rather than the camera or the on-foot player.
   if(!a.tame){
    const near=vehicle&&[vehicle.x,vehicle.z].every(Number.isFinite);
    const range=near?Math.hypot(a.x-vehicle.x,a.z-vehicle.z):Infinity;
    const alert=near?Math.min(65,12+Math.abs(vehicle.speed||0)*1.5):0;
    if(near&&range<alert){a.fleeFor=3.8;a.threatX=vehicle.x;a.threatZ=vehicle.z;}
    else a.fleeFor=Math.max(0,(a.fleeFor||0)-dt);
    if(a.fleeFor>0){
     const dx=a.x-a.threatX,dz=a.z-a.threatZ,angle=Math.hypot(dx,dz)>.01?Math.atan2(dx,dz):a.yaw;
     const speed={horse:10,cattle:6.8,sheep:6,goat:7,chicken:3.4,dog:9,cat:7.5}[a.kind]||6;
     a.fleeing=true;
     for(const offset of [0,.38,-.38,.8,-.8,1.35,-1.35]){
      if(this.step(a,Math.sin(angle+offset),Math.cos(angle+offset),speed*dt,passable))break;
     }
     continue;
    }
   }
   a.fleeing=false;
   if(["horse","cattle","sheep","goat","chicken"].includes(a.kind)&&
    !a.following&&a.hunger<91&&Math.sin(this.elapsed*.75+i*2.1)>.05){
    a.grazing=true;a.hunger=clamp(a.hunger+.30*dt,0,100);
   }
   const dx=actor.x-a.x,dz=actor.z-a.z,distance=Math.hypot(dx,dz);
   if(a.grazing)continue;
   if(a.following&&a.tame&&distance>3.3){
    const speed=a.kind==="horse"?6.8:3.1;
    this.step(a,dx,dz,Math.min(speed*dt,Math.max(0,distance-2.8)),passable);
   }else if(!a.following&&!a.tame&&distance<230){
    // A vehicle can scatter the village animals far beyond their grazing
    // range. Return home once safe instead of freezing outside that radius.
    if(Math.hypot(a.x-a.homeX,a.z-a.homeZ)>=13){
     this.step(a,a.homeX-a.x,a.homeZ-a.z,dt*1.3,passable);
    }else{
     const angle=this.elapsed*.24+i*2.39;
     this.step(a,Math.sin(angle),Math.cos(angle),dt*(a.kind==="chicken"?.17:.32),passable);
    }
   }
   if(!actor.moving)a.stamina=clamp(a.stamina+.13*dt,0,100);
  }
 }
 step(a,dx,dz,distance,passable){
  const length=Math.hypot(dx,dz)||1;
  const x=a.x+dx/length*distance,z=a.z+dz/length*distance;
  if(passable(a.x,a.z,x,z)){
   a.x=x;a.z=z;a.yaw=Math.atan2(dx,dz);a.moving=distance>0;return true;
  }
  return false;
 }
 snapshot(){
  return {version:1,mountId:this.mountId,custodyMountId:this.custodyMountId,gait:this.gait,
   animals:this.residents.map(a=>({id:a.id,kind:a.kind,x:a.x,z:a.z,yaw:a.yaw,stamina:a.stamina,trust:a.trust,
    tame:a.tame,following:a.following,hunger:a.hunger,gear:{...a.gear}}))};
 }
}