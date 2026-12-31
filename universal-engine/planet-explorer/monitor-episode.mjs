// Scripted campaign state is persisted with the existing monitor save.
export const RELIEF_SECONDS=300;
export const RESCUE_STAGES=Object.freeze(["distress","federal","civilian","help","warning","battle","pirateRescue","relief","retreat","owenRadio","invitation"]);
export const COMMS=Object.freeze({
 reentry:["機関士","艦長！ エネルギー発生器に異常発生。出力が急激に低下しています！"],
 crash:["副官","緊急着陸に成功しました。主エネルギー残量はゼロ。交換部品を作るため、鉄資源を探しましょう。"],
 scan:["副官","地表スキャンを開始します。鉄を含む隕鉄を探しましょう。"],
 distress:["スターウェイ社・民間船","こちら連邦のスターウェイ社の民間船です。現在海賊の攻撃を受けています。助けてください。"],
 federal:["連邦軍","了解。ただ、現在その星系に我が軍の艦船がいません。現在急行していますが、5分かかります。持ちこたえられそうですか？"],
 civilian:["スターウェイ社・民間船","バリアが損傷した為、時間がありません。"],
 help:["副官","艦長、助けましょう。"],
 warning:["副官 → 海賊船","海賊船に告ぐ。貴艦は連邦の船を攻撃している。ただちに攻撃をやめ、進路を変えろ。"],
 battle:["艦内緊急放送","当艦は海賊船と交戦状態に入った。総員宇宙服を着用。M01搭乗員は直ちにスクランブル発進、保安要員は武器を携行し、対空戦闘を開始。非戦闘員はポッドに退避。"],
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
