// Axial bands, in mm above tool tip; only the specified cutting disks remove stock.
export function normalizeCustomTool(input){
 if(!input||typeof input.name!=="string"||!input.name.trim()||input.name.trim().length>60||!Array.isArray(input.bands)||input.bands.length<1||input.bands.length>8)throw Error("工具名と1～8段の断面を入力");
 let prev=0;
 const bands=input.bands.map((b,i)=>{
  if(!Array.isArray(b)||b.length!==2||b.some(v=>typeof v!=="number"||!Number.isFinite(v)))throw Error("各行は高さ,直径（mm）");
  const [end,diameter]=b;
  if(end<=prev||end-prev<.05-1e-9||end>25||diameter<.5||diameter>40)throw Error("高さは昇順・0.05～25mm、直径0.5～40mm");
  const result={start:prev,end,diameter};prev=end;return Object.freeze(result);
 });
 return Object.freeze({name:input.name.trim(),bands:Object.freeze(bands),diameter:Math.max(...bands.map(b=>b.diameter)),length:prev});
}
export function parseCustomTool(name,source){
 if(typeof source!=="string"||source.length>1000)throw Error("断面入力が長すぎます");
 const bands=source.trim().split(/\n/).filter(v=>v.trim()).map(line=>line.trim().split(/[,，\s]+/).map(Number));
 return normalizeCustomTool({name,bands});
}
export function customToolDefinition(p){return {name:p.name,bands:p.bands.map(b=>[b.end,b.diameter])};}
