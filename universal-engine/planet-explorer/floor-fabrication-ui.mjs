import {ROLES,transactFloor} from "./floor-fabrication.mjs?v=20261219-engine-service";
const names=["ブロック","クランク","コンロッド","ピストン","シリンダー","ヘッド"];
export function installFloorFabrication(panel,model,ledger,enabled,log){
 const section=document.createElement("details");section.innerHTML=`<summary>汎用床上組立・自作エンジン</summary>
 <small>下階の専用4×3m区画。寸法mm、外形面合わせ・仮想ボルト（穴検証なし）。</small>
 <div><input data-f-name placeholder="部品名" maxlength="40"><select data-f-shape><option value="cube">角材</option><option value="cylinder">円柱</option></select></div>
 <div>幅・高さ・奥行 <input data-f-w type="number" value="1000" min="1" max="3800"><input data-f-h type="number" value="100" min="1" max="2400"><input data-f-d type="number" value="300" min="1" max="3000"><button data-f="create">構造材生成</button></div>
 <div><select data-f-stock></select><button data-f="import">加工品を床へ</button></div>
 <div>移動部品 <select data-f-part></select> 基準 <select data-f-base></select></div>
 <div>移動量 mm <input data-f-step type="number" value="100" min="1" max="1000"></div>
 <div><button data-f="x-">X−</button><button data-f="x+">X＋</button><button data-f="z-">Z−</button><button data-f="z+">Z＋</button><button data-f="y-">Y−</button><button data-f="y+">Y＋</button><button data-f="rot-">↶90°</button><button data-f="rot+">↷90°</button></div>
 <div><select data-f-axis>${["x","-x","y","-y","z","-z"].map(x=>'<option>'+x+'</option>').join("")}</select><button data-f="mate">面合わせ</button><button data-f="bolt">締結＋</button><button data-f="unbolt">分解−</button><button data-f="return">棚へ返却</button><button data-f="discard">構造材撤去</button></div>
 <small data-f-info></small><details><summary>自作車体</summary><small>車両を整備床に移し全付属部品を外してから、選択した単品／締結グループを車体へ。幅500〜990、長さ1000〜1950、高さ250mm以下（取付穴は手動確認）。</small><button data-f="mountFrame">自作フレーム搭載</button><button data-f="returnFrame">フレームを床へ</button><small data-f-frame></small></details><details><summary>単気筒エンジン製造・取付</summary>
 <div data-f-roles></div><div>内径 mm <input data-f-bore type="number" value="65"> ストローク mm <input data-f-stroke type="number" value="40"> ロッド中心間 mm <input data-f-rodLength type="number" value="75"></div>
 <div>仮定トルク Nm <input data-f-torque type="number" value="18"> 上限 rpm <input data-f-maxRPM type="number" value="6000"></div>
 <button data-f="build">エンジン組立</button><button data-f="dismantle">単品分解</button><button data-f="mount">車両へ移載</button><button data-f="unmount">床へ戻す</button>
 <label>クランク角試験 <input data-f-phase type="range" min="0" max="360" value="0"></label><small data-f-engine></small></details>`;
 const q=k=>section.querySelector("[data-f-"+k+"]"),num=k=>q(k).value.trim()===""?NaN:Number(q(k).value);
 for(const i of section.querySelectorAll("input[type=number]"))i.style.width="58px";
 for(const [i,role] of ROLES.entries()){const label=document.createElement("label"),select=document.createElement("select");select.dataset.fRole=role;label.style.display="block";label.append(names[i]+" ",select);q("roles").append(label);}
 const fill=(el,items)=>{const old=el.value;el.replaceChildren(new Option("選択",""),...items.map(p=>new Option(p.name+" #"+p.id.slice(-6),p.id)));if(items.some(p=>p.id===old))el.value=old;};
 let stamp="";function refresh(){const f=model.floor,stocks=ledger?.inventory.items.filter(i=>["mill","lathe"].includes(i.stock.kind))??[],next=JSON.stringify([f.parts.map(p=>p.id),stocks.map(p=>p.id)]);if(next!==stamp){stamp=next;fill(q("stock"),stocks);fill(q("part"),f.parts);fill(q("base"),f.parts);for(const el of section.querySelectorAll("[data-f-role]"))fill(el,f.parts.filter(p=>p.stock));}
 const p=f.get(q("part").value),base=f.get(q("base").value),b=f.bolts.find(j=>p&&base&&[j.a,j.b].includes(p.id)&&[j.a,j.b].includes(base.id));q("info").textContent=p?`個体 #${p.id.slice(-8)}｜${Math.round(p.w*1000)}×${Math.round(p.h*1000)}×${Math.round(p.d*1000)} mm｜連結 ${f.group(p.id).length}部品｜選択間 ${b?.count??0}本`:"床上 "+f.parts.length+"部品";
 q("frame").textContent=f.frame?"搭載済 #"+f.frame.id.slice(-8):"標準フレーム";const e=f.engine;q("engine").textContent=e?` #${e.id.slice(-8)}｜${e.location==="floor"?"床上":"車両搭載"}｜${e.spec.displacement} cc｜${e.spec.torque} Nm（設定値）`:"6個の加工品から組立。ピストンと中心貫通穴を確認。燃焼・他の穴・強度は未検証。";}
 section.addEventListener("click",ev=>{ev.stopPropagation();const button=ev.target.closest("button[data-f]");if(!button||!enabled()||model.drive)return;const a=button.dataset.f,id=q("part").value,base=q("base").value;const r=transactFloor(model,ledger,f=>{
  if(a==="create")f.create(q("name").value,q("shape").value,num("w")/1000,num("h")/1000,num("d")/1000);
  else if(a==="import"){const item=ledger.inventory.items.find(i=>i.id===q("stock").value);f.import(item);ledger.inventory.remove(item.id);}
  else if(a==="return"){const p=f.get(id);if(!p?.stock)throw Error("加工品を選択");ledger.inventory.add(p.stock,p.name);f.remove(id);}
  else if(a==="discard"){if(!f.get(id)||f.get(id).stock)throw Error("構造材のみ撤去可能");f.remove(id);}
  else if(a==="mate")f.mate(base,id,q("axis").value);
  else if(a==="bolt"||a==="unbolt")f.bolt(base,id,a==="bolt"?1:-1);
  else if(a==="build")f.build([...section.querySelectorAll("[data-f-role]")].map(e=>e.value),Object.fromEntries(["bore","stroke","rodLength","torque","maxRPM"].map(k=>[k,num(k)])));
  else if(a==="dismantle")f.dismantle();
  else if(a==="mountFrame")f.mountFrame(model,id);
  else if(a==="returnFrame")f.returnFrame(model);
  else if(a==="mount")f.mount(model);
  else if(a==="unmount")f.unmount(model);
  else{const d=num("step")/1000;if(!Number.isFinite(d)||d<=0||d>1)throw Error("移動量1〜1000mm");const sign=a.endsWith("-")?-1:1;f.move(id,a[0]==="x"?sign*d:0,a[0]==="y"?sign*d:0,a[0]==="z"?sign*d:0,a.startsWith("rot")?sign*Math.PI/2:0);}
 });log(r.message);refresh();});
 q("part").addEventListener("change",refresh);q("base").addEventListener("change",refresh);q("phase").addEventListener("input",()=>{if(enabled()&&!model.drive&&model.floor.engine?.location==="floor")model.floor.phase=num("phase")*Math.PI/180;});
 panel.append(section);refresh();return {update(){section.hidden=!!model.drive||!!model.fleet?.drive;if(section.hidden)section.open=false;if(section.open)refresh();}};
}
