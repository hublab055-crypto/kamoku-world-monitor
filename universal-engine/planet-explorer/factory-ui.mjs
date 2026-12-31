import {FactoryRunner,FACTORY_NODES} from "./factory-program.mjs";
import {sourceItems,pickCargo,placeCargo} from "./gantry-cargo.mjs?v=20261231-bridge-decisions";
import {handlingAction} from "./hangar-handling.mjs?v=20261231-bridge-decisions";
const check=(condition,message)=>{if(!condition)throw Error(message);};
const result=r=>check(r?.ok,r?.message??"設備操作失敗");
export function factoryAdapter(model,ledger,machine){
 const h=model.handling;
 function ensure(){
  check(!model.drive&&!model.fleet?.drive&&!model.removalMotion&&!model.engineService?.busy&&!model.floorError&&!model.fleetError,"車両走行・整備・保存異常のため停止");
  check(!h.stopped&&!h.cargoError&&!h.hook,"クレーン停止または吊り具保持中");
 }
 function goto(station){
  result(handlingAction(model,ledger,crane=>crane.gotoStation(station)));
  return ()=>!h.transit;
 }
 return {
  ensure,
  acquire(recipe){
   ensure();check(!h.cargo&&!h.transit,"クレーンを空にして停止してください");
   const stock=sourceItems(model,ledger,"shelf");
   check(recipe.ids.every(id=>stock.some(p=>p.id===id&&["lathe","mill"].includes(p.stock?.kind)&&p.stock.mode!=="micron")),"格子素材を棚から選択してください");
   check(recipe.dest!=="service"||!h.serviceStock,"整備台が使用中");
   check(recipe.dest!=="shelf"||ledger.inventory.items.length<=15,"完成品棚の15枠を超えています。棚を整理してください");
   machine.acquire();
   try{if(h.hand==="hook")result(handlingAction(model,ledger,crane=>crane.selectHand("jaw2")));}
   catch(e){machine.release(false);throw e;}
  },
  execute(op,job){
   switch(op){
    case "source":return goto("shelf");
    case "pick":result(pickCargo(model,ledger,"shelf",job.id));break;
    case "machine":check(h.cargo?.id===job.id,"把持個体不一致");return goto("machine");
    case "mount":check(h.cargo?.id===job.id,"把持個体不一致");result(placeCargo(model,ledger,"machine"));break;
    case "remove":result(pickCargo(model,ledger,"machine",job.id));break;
    case "destination":check(h.cargo?.id===job.id,"搬送個体不一致");return goto(job.dest);
    case "place":check(h.cargo?.id===job.id,"搬送個体不一致");result(placeCargo(model,ledger,job.dest));break;
    default:return machine.execute(op,job);
   }
  },
  release(state){
   // No blind retries or teleportation on failure. Preserve the part at its last owner.
   if(state!=="complete"&&h.transit)h.stopped=true;
   machine.release(state!=="complete");
   ledger.gantry.save(model.snapshot());
  }
 };
}
export function installFactoryUI({panel,container,model,ledger,enabled,log}){
 if(!ledger?.factory)return {running:false,update(){}};
 const machine=ledger.factory,runner=new FactoryRunner(factoryAdapter(model,ledger,machine));
 const section=document.createElement("details");section.innerHTML=`<summary>無人製造プログラム</summary>
 <small>複合機を空にして、棚の素材を選択。選択した個体だけを順番に製造。</small>
 <div><label>素材（複数選択可）<select data-f-stock multiple size="4" style="width:100%"></select></label></div>
 <div><label>形状 <select data-f-shape><option value="box">角材</option><option value="circle">丸材</option></select></label></div>
 <div><label>NC <select data-f-nc style="max-width:100%"></select></label></div>
 <div><label>搬送先 <select data-f-dest><option value="shelf">工作品棚</option><option value="assembly">組立台</option><option value="service">整備台（1個）</option></select></label></div>
 <div><label><input type="checkbox" data-f-check>外形幅検査</label> <input data-f-width type="number" min=".001" step=".001" value="40" style="width:58px"> ± <input data-f-tol type="number" min=".001" step=".001" value=".05" style="width:55px"> mm</div>
 <details><summary>工程ノード</summary><ol data-f-nodes style="padding-left:22px"></ol></details>
 <div><button type="button" data-f-start>自動運転</button> <button type="button" data-f-pause>一時停止</button> <button type="button" data-f-stop>停止</button></div>
 <output data-f-status aria-live="polite" style="display:block;white-space:pre-line"></output>`;
 const q=k=>section.querySelector("[data-f-"+k+"]");
 const nodes=FACTORY_NODES.map(n=>{const li=document.createElement("li");li.textContent=n.label;return li;});q("nodes").append(...nodes);
 const status=document.createElement("div");status.style.cssText="position:absolute;right:8px;bottom:76px;z-index:3752;background:#142432;color:white;padding:6px;border-radius:6px;font-size:11px;max-width:180px";
 status.innerHTML='<output data-f-mini></output><button type="button" data-f-mini-stop style="margin-left:4px">製造停止</button>';status.hidden=true;container.append(status);
 let stockStamp="",ncStamp="",lastMessage="",lastPaint=-Infinity;
 function choices(){
  const items=sourceItems(model,ledger,"shelf").filter(p=>["lathe","mill"].includes(p.stock?.kind)&&p.stock.mode!=="micron"),stamp=items.map(p=>p.id+":"+p.name).join("|");
  if(stamp!==stockStamp){const selected=new Set([...q("stock").selectedOptions].map(o=>o.value));q("stock").replaceChildren(...items.map(p=>new Option(p.name+" #"+p.id.slice(-6),p.id)));for(const o of q("stock").options)o.selected=selected.has(o.value);stockStamp=stamp;}
  const programs=machine.programs(),ns=JSON.stringify(programs.map(p=>p.name));
  if(ns!==ncStamp||!q("nc").options.length){const old=q("nc").value;q("nc").replaceChildren(new Option("現在のNC設定","current"),...programs.map((p,i)=>new Option(p.name,String(i))));if([...q("nc").options].some(o=>o.value===old))q("nc").value=old;ncStamp=ns;}
 }
 function paint(){
  const busy=runner.running;
  for(const k of ["stock","shape","nc","dest","check","width","tol","start"])q(k).disabled=busy;
  q("pause").disabled=q("stop").disabled=!busy;q("pause").textContent=runner.paused?"再開":"一時停止";
  nodes.forEach((li,i)=>{li.style.fontWeight=busy&&runner.cursor===i?"bold":"normal";li.style.color=busy&&runner.cursor===i?"#8de7ff":"";});
  const total=runner.recipe?.ids.length??0;
  q("status").textContent=runner.message+"\n完成 "+runner.completed+"/"+total+" 個"+(runner.paused?"｜工程終了待ち/一時停止":"");
  status.hidden=!busy||!panel.hidden&&panel.open&&section.open;
  status.querySelector("[data-f-mini]").textContent="無人製造 "+runner.completed+"/"+total+"｜"+(runner.node?.label??"待機");
  if(runner.message!==lastMessage){lastMessage=runner.message;if(["fault","stopped","complete"].includes(runner.state))log(runner.message);}
 }
 q("start").onclick=e=>{e.stopPropagation();if(!enabled())return;try{
  const idx=q("nc").value,nc=idx==="current"?machine.currentNC():{kind:"program",operations:machine.programs()[Number(idx)]?.operations};
  runner.start({ids:[...q("stock").selectedOptions].map(o=>o.value),shape:q("shape").value,dest:q("dest").value,nc,tolerance:q("check").checked?{width:Number(q("width").value),plusMinus:Number(q("tol").value)}:null});
 }catch(err){if(!runner.running)runner.message=err.message;log(err.message);}paint();};
 q("pause").onclick=e=>{e.stopPropagation();runner.pause();paint();};
 const stop=e=>{e.stopPropagation();runner.stop();paint();};
 q("stop").onclick=stop;status.querySelector("[data-f-mini-stop]").onclick=stop;
 section.addEventListener("toggle",()=>{if(section.open&&!runner.running)choices();paint();});
 panel.append(section);
 return {get running(){return runner.running;},update(){runner.tick();const now=performance.now();if(now-lastPaint<100&&runner.message===lastMessage)return;lastPaint=now;if(!runner.running&&section.open&&panel.open&&!panel.hidden)choices();paint();}};
}
