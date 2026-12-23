import {PORTABLE_GEAR} from './surface-security.mjs?v=20261224-player';
/** Compact mobile-friendly game controls. Model callbacks revalidate the current
 * scene and selected contact at the instant of every action. */
export function installPlayerPortableUI({host,getState,onEquip,onReturn,onReady,onReload,onFire,onTarget,notify}){
 const root=document.createElement('section');root.id='player-portable';root.hidden=true;
 root.style.cssText='position:absolute;left:8px;top:23%;z-index:3585;max-width:min(230px,64vw);color:#edf8ff;background:#102635ed;border:1px solid #568798;border-radius:9px;padding:6px;font:12px/1.35 system-ui';
 root.innerHTML=`<details data-rack><summary>プレイヤー武器庫</summary><label>装備 <select data-equipment aria-label="携行装備"></select></label><div><button data-equip>取得・補給</button><button data-return>返却</button></div><output data-stock></output></details><div data-carry><output data-ammo></output><div data-combat><button data-ready>構える</button><div data-controls><select data-target aria-label="敵対目標"></select><div><button data-fire>発射</button><button data-reload>リロード</button></div></div></div></div><output data-message aria-live="polite"></output>`;
 const q=s=>root.querySelector('[data-'+s+']'),equipment=q('equipment'),target=q('target');
 for(const [key,g] of Object.entries(PORTABLE_GEAR)){const option=document.createElement('option');option.value=key;option.textContent=g.name;equipment.append(option);}
 for(const el of root.querySelectorAll('button,select'))el.style.cssText='min-height:38px;max-width:100%;margin:2px 1px;font-size:12px';
 for(const el of root.querySelectorAll('output'))el.style.display='block';
 root.addEventListener('pointerdown',e=>e.stopPropagation());root.addEventListener('pointerup',e=>e.stopPropagation());root.addEventListener('keydown',e=>e.stopPropagation());root.addEventListener('click',e=>e.stopPropagation());
 host?.append(root);let selected='',signature='',lastZone='none';
 const result=r=>{if(!r)return;q('message').textContent=r.message||'';if(r.ok&&r.message)notify?.(r.message);};
 q('equip').onclick=()=>result(onEquip(equipment.value));q('return').onclick=()=>result(onReturn());
 q('ready').onclick=()=>{const s=getState();onReady(!s.player?.ready);};
 q('reload').onclick=()=>result(onReload());q('fire').onclick=()=>result(onFire(selected));
 target.onchange=()=>{selected=target.value;onTarget(selected);};
 return {update(){
  const {zone,player,stock,targets=[],canAct}=getState(),gear=PORTABLE_GEAR[player?.equipped];
  root.hidden=zone!=='rack'&&!gear;
  q('rack').hidden=zone!=='rack';q('carry').hidden=!gear;q('combat').hidden=zone!=='combat';
  if(lastZone!==zone){q('message').textContent='';if(zone==='rack'&&gear)equipment.value=player.equipped;if(zone!=='rack')q('rack').open=false;if(zone!=='combat'){selected='';onTarget('');}lastZone=zone;}
  if(root.hidden)return;
  if(zone==='rack'){
   q('stock').textContent='武器庫在庫 '+(stock?.[equipment.value]??0)+'｜取得済み装備は下に表示';q('equip').disabled=false;q('return').disabled=!gear;
  }
  q('ammo').textContent=gear?gear.name+'　'+player.ammo+' / '+gear.charges+'　予備 '+player.reserve:'';
  q('ready').textContent=player?.ready?'納める':'構える';q('ready').disabled=!gear||!canAct;
  q('controls').hidden=!player?.ready;
  const list=zone==='combat'&&player?.ready?targets:[],next=JSON.stringify(list.map(t=>[String(t.id),t.name,t.hp,t.compatible]));
  if(next!==signature){
   signature=next;target.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent='敵対目標を選択';target.append(empty);
   for(const t of list){const option=document.createElement('option');option.value=String(t.id);option.textContent=t.name+' HP '+Math.ceil(t.hp)+(t.compatible?'':'（装備非対応）');option.disabled=!t.compatible;target.append(option);}
  }
  if(!list.some(t=>String(t.id)===selected&&t.compatible)){if(selected){selected='';onTarget('');}}target.value=selected;
  q('fire').disabled=!canAct||!selected||!player?.ready||!player.ammo||player.cooldown>0;
  q('reload').disabled=!canAct||!player?.ready||!player.reserve||player.ammo===gear?.charges||player.cooldown>0;
 }};
}
