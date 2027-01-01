// Jaw, tongue, rounding, spread. Timestamps refer to the spoken UTF-16 string.
const shapes=[
 [.82,.12,.02,.16],[.22,.67,0,.82],[.25,.36,.79,0],[.53,.52,0,.51],[.64,.18,.88,0]
];
const shut=[0,0,0,0],neutral=[.39,.3,.1,.15];
const vowels=["あぁかがさざただなはばぱまゃやらわ","いぃきぎしじちぢにひびぴみりゐ","うぅくぐすずつづぬふぶぷむゅゆるゔ","えぇけげせぜてでねへべぺめれゑ","おぉこごそぞとどのほぼぽもょよろを"];
// Preserve original UTF-16 indices so a TTS word boundary can re-anchor a reading.
const readings=Object.entries({船長:"せんちょう",艦長:"かんちょう",副官:"ふくかん",機関室:"きかんしつ",機関士:"きかんし",大気圏:"たいきけん",重力:"じゅうりょく",突入:"とつにゅう",着陸:"ちゃくりく",離陸:"りりく",準備:"じゅんび",完了:"かんりょう",了解:"りょうかい",確認:"かくにん",航行:"こうこう",宇宙:"うちゅう",報告:"ほうこく",異常:"いじょう",電源:"でんげん",全員:"ぜんいん",警戒:"けいかい",緊急:"きんきゅう",救助:"きゅうじょ"});
function readingOf(line){
 let text="";const indices=[];
 for(let i=0;i<line.length;){
  const [key,value]=readings.find(([k])=>line.startsWith(k,i))||[line[i],line[i]];
  text+=value;
  for(let j=0;j<value.length;j++)indices.push(i+Math.floor(j*key.length/value.length));
  i+=key.length;
 }
 indices.push(line.length);return {text,indices};
}
export function speechTrack(line,rate=1){
 const {text,indices}=readingOf(line);
 const cues=[];
 let cursor=0,previous=neutral;
 const add=(index,pose,duration)=>{
  cues.push({index:indices[index],pose,at:cursor});cursor+=duration/Math.max(.1,rate);
 };
 for(let index=0;index<text.length;){
  const cp=text.codePointAt(index),start=index;
  index+=cp>65535?2:1;
  let kana=String.fromCodePoint(cp>=0x30a1&&cp<=0x30f6?cp-96:cp);
  if(/[\s、。！？,.!?…]/.test(kana)){add(start,shut,/[、,]/.test(kana)?.17:.28);continue;}
  if("んっ".includes(kana)){add(start,shut,.11);continue;}
  if(kana==="ー"){add(start,previous,.11);continue;}
  const seal="まみむめもばびぶべぼぱぴぷぺぽ".includes(kana);
  if(seal)add(start,shut,.053);
  if(/[ゃゅょャュョ]/.test(text[index]||"")){
   const small=text.charCodeAt(index++);
   kana=String.fromCharCode(small>0x309f?small-96:small);
  }
  const v=vowels.findIndex(s=>s.includes(kana));
  if(v<0&&/[一-龯]/.test(kana)){
   add(start,neutral,.095);add(start,[.21,.24,.13,0],.09);previous=neutral;
  }else{
   previous=shapes[v]||neutral;add(start,previous,seal?.079:.121);
  }
 }
 add(text.length,shut,.12);
 let anchor=0,offset=0;
 return {
  boundary(index,seconds){
   if(!Number.isInteger(index)||index<0||index>=line.length||!Number.isFinite(seconds))return;
   const cue=cues.find(c=>c.index>=index);
   if(cue&&cue.at>=offset){anchor=seconds;offset=cue.at;}
  },
  sample(seconds){
   const t=offset+Math.max(0,seconds-anchor);
   let lo=0,hi=cues.length;
   while(lo+1<hi){const m=(lo+hi)>>1;if(cues[m].at<=t)lo=m;else hi=m;}
   const c=cues[lo],next=cues[lo+1];
   if(!next)return shut;
   const u=Math.max(0,Math.min(1,1-(next.at-t)/Math.min(.044,(next.at-c.at)*.55)));
   return c.pose.map((x,i)=>x+(next.pose[i]-x)*u*u*(3-2*u));
  }
 };
}
