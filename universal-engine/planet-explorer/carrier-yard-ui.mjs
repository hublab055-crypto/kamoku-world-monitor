import {openCarrierWalk} from "./carrier-walk-ui.mjs?v=20261214-1";
import {CELL_METRES,DECK_METRES,cityReport,route} from "./carrier-city.mjs";
import {ROOM_NAMES,newYard,restoreYard,fabricate,install,recover,changeOccupancy,commitYard} from "./carrier-yard.mjs";
const KEY="ue.carrier-yard.v1", anchor=document.getElementById("viewport-design");
if(anchor)mount(anchor);
function mount(anchor){
 const open=document.createElement("button");open.type="button";open.id="viewport-carrier-yard";open.textContent="母艦建造（試験）";open.setAttribute("aria-haspopup","dialog");anchor.after(open);
 const dialog=document.createElement("dialog");dialog.id="carrier-yard-dialog";dialog.setAttribute("aria-labelledby","carrier-yard-title");
 // Static markup only: saved/player strings are rendered with textContent.
 dialog.innerHTML=`<style>
 #carrier-yard-dialog{width:min(660px,96vw);max-height:90dvh;overflow:auto;background:#142632;color:#e9f4f9;border:1px solid #7c9aa7;border-radius:10px;padding:12px;font:14px/1.5 system-ui}
 #carrier-yard-dialog::backdrop{background:#0009}
 #carrier-yard-dialog h2{font-size:18px;margin:0}
 #carrier-yard-dialog .cy-row{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin:7px 0}
 #carrier-yard-dialog .cy-row label{display:flex;align-items:center;gap:4px}
 #carrier-yard-dialog button,#carrier-yard-dialog select,#carrier-yard-dialog input{font:inherit;min-height:32px;max-width:100%;background:#263e4d;color:#fff;border:1px solid #849ba8;border-radius:5px;padding:3px 7px}
 #carrier-yard-dialog input[type=number]{width:74px}
 #carrier-yard-dialog button:disabled{opacity:.45}
 #carrier-yard-dialog button:focus-visible{outline:3px solid #fff}
 #carrier-yard-dialog .cy-grid{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:2px}
 #carrier-yard-dialog .cy-grid button{padding:2px;font-size:clamp(9px,2.5vw,12px);min-height:36px;overflow-wrap:anywhere}
 #carrier-yard-dialog .cy-grid .built{background:#536b7d}
 #carrier-yard-dialog .cy-grid .room{background:#28676b}
 #carrier-yard-dialog .cy-grid .path{background:#736129}
 #carrier-yard-dialog .cy-grid [aria-pressed=true]{outline:2px solid #ffd77b;outline-offset:-2px}
 #carrier-yard-dialog output{display:block;overflow-wrap:anywhere}
 </style>
 <div class="cy-row"><h2 id="carrier-yard-title">母艦造船所</h2><button type="button" data-act="walk">3D艦内を歩く</button><button type="button" data-act="close">閉じる</button></div>
 <p>独立した建造試験モード。試験部品のみ使用し、既存の工作品・宇宙船には影響しません。8m区画・階高4.6m。端末内に自動保存します。</p>
 <div class="cy-row"><label>甲板<input data-field="deck" type="number" min="1" max="65" value="1"></label><label>X<input data-field="x" type="number" min="-128" max="128" value="0"></label><label>Z<input data-field="z" type="number" min="-128" max="128" value="0"></label><button data-act="center">座標へ</button></div>
 <small>選択座標を中心に9×9区画を表示。タップで選択。茶色はドックからの経路。</small>
 <div class="cy-grid" data-field="grid" role="group" aria-label="甲板平面図"></div>
 <output data-field="selected"></output>
 <div class="cy-row"><label>製造品<select data-field="kind"></select></label><button data-act="fabricate">試験部品を1個製造</button></div>
 <div class="cy-row"><label>在庫<select data-field="inventory"></select></label><button data-act="install">選択区画へ建造・内装</button><button data-act="recover">分解・在庫へ</button></div>
 <div class="cy-row"><label>入居者・組織ID<input data-field="id" maxlength="120" placeholder="例：guild-01"></label></div>
 <div class="cy-row"><button data-act="lease">テナント入居</button><button data-act="endLease">退去</button><button data-act="moveIn">住民入居</button><button data-act="moveOut">住民退居</button></div>
 <output data-field="report"></output><output data-field="status" role="status" aria-live="polite"></output>`;
 document.body.append(dialog);
 const f=n=>dialog.querySelector('[data-field="'+n+'"]');
 const act=n=>dialog.querySelector('[data-act="'+n+'"]');
 let yard=newYard(),stored=null,blocked=false,pos={x:0,z:0,deck:0},center={x:0,z:0};
 const status=s=>{f("status").textContent=s;};
 for(const [kind,label] of Object.entries(ROOM_NAMES))f("kind").add(new Option(label,kind));
 function load(){
  blocked=false;
  try{stored=localStorage.getItem(KEY);yard=stored===null?newYard():restoreYard(stored);status("建造データを読み込みました");}
  catch(e){blocked=true;status("保存データを読めません。上書きしません: "+e.message);}
 }
 function commit(next){
  if(blocked||localStorage.getItem(KEY)!==stored)throw Error("保存データが変更されました。閉じて開き直してください");
  const raw=JSON.stringify(next);yard=commitYard(localStorage,KEY,next);stored=raw;status("保存しました");render();
 }
 function sync(){f("deck").value=pos.deck+1;f("x").value=pos.x;f("z").value=pos.z;}
 function choose(p){pos=p;sync();render();}
 function render(){
  const cells=yard.city.cells, map=new Map(cells.map(c=>[[c.x,c.z,c.deck].join(","),c]));
  const k=[pos.x,pos.z,pos.deck].join(","),c=map.get(k);
  const path=c?cells.filter(b=>b.room==="dock").map(b=>route(yard.city,b,c)).find(Boolean):null;
  const pathSet=new Set(path||[]), grid=f("grid"),fragment=document.createDocumentFragment();
  for(let z=center.z-4;z<=center.z+4;z++)for(let x=center.x-4;x<=center.x+4;x++){
   const key=[x,z,pos.deck].join(","),b=map.get(key),button=document.createElement("button");
   button.type="button";button.textContent=b?(ROOM_NAMES[b.room]||"構造"):"·";
   button.title="X "+x+" / Z "+z+" / "+(pos.deck+1)+"階";
   button.setAttribute("aria-label",button.title+" "+button.textContent);
   button.setAttribute("aria-pressed",String(key===k));
   button.className=pathSet.has(key)?"path":b?(b.room?"room":"built"):"";
   button.disabled=Math.abs(x)>128||Math.abs(z)>128;button.addEventListener("click",()=>choose({x,z,deck:pos.deck}));fragment.append(button);
  }
  grid.replaceChildren(fragment);
  f("selected").textContent="選択: "+(pos.deck+1)+"階 X"+pos.x+" Z"+pos.z+" ("+(pos.x*CELL_METRES)+"m, "+(pos.deck*DECK_METRES).toFixed(1)+"m, "+(pos.z*CELL_METRES)+"m) "+(c?("構造ID "+c.structureId+" / "+(ROOM_NAMES[c.room]||"未内装")+(c.tenant?" / "+c.tenant.id:"")+" / 住民 "+c.residents.join(", ")):"未建造");
  const list=f("inventory"),previous=list.value;list.replaceChildren(new Option("在庫を選択",""));for(const i of yard.inventory)list.add(new Option(ROOM_NAMES[i.kind]+" / "+i.id,i.id));list.value=previous;if(list.selectedIndex<0)list.selectedIndex=0;
  const report=cityReport(yard.city);
  f("report").textContent="構造 "+report.structuralCells+"区画 / 人口 "+report.population+" / テナント "+report.tenants+" / 試験在庫 "+yard.inventory.length+" / "+(report.readyForCity?"基本設備・経路条件を充足":"不足設備: "+report.missing.map(k=>ROOM_NAMES[k]).join("、")+" / 未接続区画 "+report.inaccessible.length)+"（航行可否の判定ではありません）";
  for(const n of ["fabricate","install","recover","lease","endLease","moveIn","moveOut"])act(n).disabled=blocked;
 }
 open.addEventListener("click",()=>{if(dialog.open)return;load();sync();render();dialog.showModal();});
 dialog.addEventListener("click",e=>{
  if(e.target.closest("dialog")!==dialog)return;
  const action=e.target.closest("[data-act]")?.dataset.act;if(!action)return;
  try{
   if(action==="close"){dialog.close();return;}
   if(action==="center"){const x=f("x").valueAsNumber,z=f("z").valueAsNumber,deck=f("deck").valueAsNumber-1;if(![x,z,deck].every(Number.isSafeInteger)||Math.abs(x)>128||Math.abs(z)>128||deck<0||deck>64)throw Error("整数座標・階を確認");center={x,z};choose({x,z,deck});return;}
   if(blocked)throw Error("保存データのエラーを解消してください");
   if(action==="walk"){openCarrierWalk(yard.city,pos,dialog);return;}
   if(action==="fabricate"){if(!globalThis.crypto?.randomUUID)throw Error("安全なID生成が利用できません");commit(fabricate(yard,f("kind").value,crypto.randomUUID()));}
   else if(action==="install")commit(install(yard,pos,f("inventory").value));
   else if(action==="recover")commit(recover(yard,pos));
   else commit(changeOccupancy(yard,pos,action,f("id").value.trim()));
  }catch(err){status(err.message);}
 });
}
