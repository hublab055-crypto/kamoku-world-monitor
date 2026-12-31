// Scripted campaign state is persisted with the existing monitor save.
export const RELIEF_SECONDS=300;
export const RESCUE_WAVES=Object.freeze([32,42,52]);
export const RESCUE_WAVE_PAUSE=5;
export function prepareRescueWave(r){
 if(!Number.isInteger(r.wave)||r.wave<1||r.wave>RESCUE_WAVES.length){
  r.wave=1;r.waveElapsed=0;r.wavePause=0;r.waveCleared=0;r.federalArrived=false;
 }
 return r;
}
export function waveTargets(templates,r,pointAt){
 const offsets=[[-58,9,-315],[64,20,-365],[5,-17,-255]];
 return templates.slice(0,r.wave===1?2:3).map((base,i)=>{
  const id=base.id+"-wave-"+r.wave,saved=r.targets[id],hp=Math.round(base.maxHp*(.70+.15*r.wave));
  return {...base,id,name:base.name+" / W"+r.wave,hp:saved?.hp??hp,maxHp:hp,
   shield:saved?.shield??Math.round(32+18*r.wave),maxShield:100,surrendered:!!saved?.surrendered,
   position:saved?.position??pointAt(offsets[i].map((n,k)=>k===2?n-(r.wave-1)*45:n)),
   velocity:[0,0,0],shieldFlash:0};
 });
}
export function advanceRescueWave(story,dt,targets){
 const r=prepareRescueWave(rescueState(story)),step=Math.max(0,Math.min(.12,Number(dt)||0));
 if(r.federalArrived)return r;
 r.elapsed+=step;
 if(r.wavePause>0){
  r.wavePause=Math.max(0,r.wavePause-step);
  if(r.wavePause===0)r.wave++,r.waveElapsed=0;
  return r;
 }
 r.waveElapsed+=step;
 for(const t of targets){
  r.targets[t.id]={hp:t.hp,shield:t.shield,position:[...t.position],surrendered:!!t.surrendered};
  if(t.hp<=0&&!r.casualties.some(c=>c.id===t.id))r.casualties.push({id:t.id,missing:true,needsRescue:true});
 }
 const live=targets.filter(t=>t.hp>0&&!t.surrendered);
 r.civilianHull=Math.max(12,r.civilianHull-step*.045*live.length);
 if(targets.length&&(!live.length||r.waveElapsed>=RESCUE_WAVES[r.wave-1])){
  r.waveCleared=r.wave;r.survivingPirates=!!r.survivingPirates||live.length>0;
  if(r.wave===RESCUE_WAVES.length)r.federalArrived=true;
  else r.wavePause=RESCUE_WAVE_PAUSE;
 }
 return r;
}
// Assigned operators are part of the existing four-person security crew.
export const RESCUE_M01=Object.freeze([{id:"story-m01-1",pilot:"security-3",name:"M01 1号機",readyAt:10},{id:"story-m01-2",pilot:"security-4",name:"M01 2号機",readyAt:14}].map(Object.freeze));
export const isRescueM01=id=>id==="story-m01"||RESCUE_M01.some(m=>m.id===id);
export const RESCUE_STAGES=Object.freeze(["distress","federal","civilian","help","warning","battle","pirateRescue","relief","retreat","owenRadio","invitation"]);
export const COMMS=Object.freeze({
 reentry:["機関士","艦長！ エネルギー発生器に重力場細動が発生。再同期できません。出力が急激に低下しています！"],
 crash:["副官","緊急着陸に成功しました。主エネルギー残量はゼロ。交換部品を作るため、鉄資源を探しましょう。"],
 scan:["副官","地表スキャンを開始します。鉄を含む隕鉄を探しましょう。"],
 distress:["スターウェイ社・民間船","こちら連邦のスターウェイ社の民間船です。現在海賊の攻撃を受けています。助けてください。"],
 federal:["連邦軍","了解。ただ、主力艦隊は数SOL前、1.5光SOL以内の5箇所で検知された異常重力波を調査中です。守備隊が到着するまで海賊の増援を3波しのいでください。持ちこたえられそうですか？"],
 civilian:["スターウェイ社・民間船","バリアが損傷した為、時間がありません。"],
 help:["副官","艦長、助けましょう。"],
 warning:["副官 → 海賊船","海賊船に告ぐ。貴艦は連邦の船を攻撃している。ただちに攻撃をやめ、進路を変えろ。"],
 battle:["艦内緊急放送","当艦は海賊船と交戦状態に入った。総員宇宙服を着用。M01搭乗員2名は作業ユニットを防衛用へ換装、準備次第発進。残る保安要員は対空戦闘を開始。非戦闘員はポッドに退避。"],
 pirateRescue:["副官","海賊船から脱出ポッドを確認。負傷者を保護し、連邦軍の医療班に引き渡しますか？"],
 relief:["連邦軍","こちら連邦軍救援艦隊。救援に到着した。海賊船は直ちに戦闘を中止せよ。"],
 retreat:["海賊船・敵性通信","お前達の船のIDを覚えたからな……。これでどこの宙域でも我々の私掠船に追われる事だろう。"],
 owenRadio:["オーウェン・ベケット","スターウェイ社のオーウェン・ベケットです。皆さんのおかげで助かりました。ぜひ弊社の本社へお越しください。"],
 invitation:["副官","すごいですね。あのオーウェン・ベケットですよ。スターウェイ社の本社へ向かいましょう。"],
 delivery:["オーウェン・ベケット","報酬も約束されていないのに助けていただいた。信用はお金で買えません。あなたの会社を弊社の輸送委託先として採用したいのです。"]
});
export function rescueState(story){
 return story.rescue??=( {elapsed:0,civilianHull:82,targets:{},casualties:[],federalArrived:false,threat:false,decision:null,contract:false} );
}
export function advanceRelief(story,dt,targets){
 const r=rescueState(story);
 r.elapsed=Math.min(RELIEF_SECONDS,r.elapsed+Math.max(0,Math.min(.12,Number(dt)||0)));
 for(const t of targets){
  if(!Number.isFinite(t.hp))continue;
  r.targets[t.id]={hp:t.hp,shield:t.shield,position:[...t.position]};
  if(t.hp<=0&&!r.casualties.some(c=>c.id===t.id))r.casualties.push({id:t.id,missing:true,needsRescue:true});
 }
 // Civilian damage is bounded while the escort is drawing enemy attention.
 const live=targets.filter(t=>t.hp>0).length;
 r.civilianHull=Math.max(12,r.civilianHull-dt*.045*live);
 if(r.elapsed>=RELIEF_SECONDS)r.federalArrived=true;
 return r;
}
export function recordRetreat(story,shipId,survived){
 const r=rescueState(story);r.threat=!!survived;
 if(survived)r.wantedShipId=String(shipId||"player-ship");
 return r;
}
export function acceptStarway(story,company){
 const r=rescueState(story),name=String(company||"").trim().slice(0,64);
 if(!name)return false;
 r.company=name;r.contract=true;return true;
}
