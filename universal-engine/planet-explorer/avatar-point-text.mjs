import {partControls,facialParts,normalizeAppearance,hairStyles} from "./avatar-review-parameters.mjs?v=trio23-rin41c";
import {normalizeFacePoints} from "./avatar-point-data.mjs?v=points2";

const format="UE-FACE/1";
const controls=[...facialParts,"head","hair"].flatMap(part=>partControls[part].controls);
// Include all sliders that influence the portrait. No role, outfit, body,
// network IDs or other characters are copied into a shared face preset.
export function exportFaceText(fit){
 const appearance=normalizeAppearance(fit.appearance);
 const sliders=Object.fromEntries(controls.map(({key})=>[key,appearance[key]]));
 return JSON.stringify({format,model:fit.model,hairStyle:appearance.hairStyle,sliders,points:normalizeFacePoints(fit.points)});
}
export function importFaceText(text,fit){
 if(!text.trim()||text.length>16000)throw Error("顔設定のテキストを貼り付けてください");
 let data;
 try{data=JSON.parse(text);}catch{throw Error("JSONの先頭から末尾まで貼り付けてください");}
 if(data?.format!==format)throw Error("UE-FACE/1 形式の顔設定を選んでください");
 if(data.model!==fit.model)throw Error("別モデルの設定です。先に元のモデルを選んでください");
 if(typeof data.hairStyle!=="string"||!Object.hasOwn(hairStyles,data.hairStyle))throw Error("髪型が不正です");
 const appearance={...fit.appearance,hairStyle:data.hairStyle};
 for(const {key,min,max} of controls){
  const n=data.sliders?.[key];
  if(!Number.isInteger(n)||n<min||n>max)throw Error(key+" の数値を確認してください");
  appearance[key]=n;
 }
 return {...fit,appearance,points:normalizeFacePoints(data.points,true)};
}
