import {PORTABLE_GEAR} from './surface-security.mjs?v=20261225-custom';
import {GEAR_DESIGNS,GEAR_FINISHES,GEAR_ACCENTS,GEAR_OWNERS,appearanceLabel,gearAppearance,appearanceColors} from './gear-appearance.mjs?v=20261225-custom';
/** Compact mobile-friendly game controls. Model callbacks revalidate the current
 * scene and selected contact at the instant of every action. */
export function installPlayerPortableUI({host,getState,onEquip,onReturn,onReady,onReload,onFire,onTarget,onCustomize,notify}){
 const root=document.createElement('section');root.id='player-portable';root.hidden=true;
 root.style.cssText='position:absolute;left:8px;top:23%;z-index:3585;max-width:min(250px,68vw);max-height:60vh;overflow:auto;color:#edf8ff;background:#102635ed;border:1px solid #568798;border-radius:9px;padding:6px;font:12px/1.35 system-ui';
 root.innerHTML=`<details data-rack><summary>武器庫（陳列品をタップ）</summary><div data-shelves></div><button data-return>返却</button><details data-custom><summary>外装カスタマイズ</summary><label>装備者 <select data-owner aria-label="装備者"></select></label><label>モデル種別 <select data-item aria-label="モデル種別"></select></label><label>デザイン <select data-design aria-label="デザイン"></select></label><label>外装色 <select data-finish aria-label="外装色"></select></label><label>識別色 <select data-accent aria-label="識別色"></select></label><output data-preview></output><button data-apply>外装を保存</button><button data-reset>標準外装</button><output data-custom-status></output></details></details><div data-carry><output data-ammo></output><div data-combat><button data-ready>構える</button><div data-controls><select data-target aria-label="敵対目標"></select><div><button data-fire>発射</button><button data-reload>リロード</button></div></div></div></div><output data-message aria-live="polite"></output>`;
 const q=s=>root.querySelector('[data-'+s+']'),target=q('target');
 const options=(el,list)=>{el.replaceChildren();for(const [value,name] of list){const option=document.createElement('option');option.value=value;option.textContent=name;el.append(option);}};
 options(q('owner'),GEAR_OWNERS.map((id,i)=>[id,i?'保安員'+i:'プレイヤー']));
 options(q('item'),Object.entries(PORTABLE_GEAR).map(([k,g])=>[k,appearanceLabel(k)+' / '+g.name]));
 options(q('finish'),Object.entries(GEAR_FINISHES).map(([k,v])=>[k,v.name]));
 options(q('accent'),Object.entries(GEAR_ACCENTS).map(([k,v])=>[k,v.name]));
 for(const label of q('custom').querySelectorAll('label'))label.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between';
 const rows=Object.entries(PORTABLE_GEAR).map(([key,g])=>{
  const button=document.createElement('button');button.type='button';button.style.width='100%';q('shelves').append(button);
  return {key,g,button};
 });
 for(const el of root.querySelectorAll('button,select'))el.style.cssText='min-height:38px;max-width:100%;margin:2px 1px;font-size:12px';
 for(const el of root.querySelectorAll('output'))el.style.display='block';
 root.addEventListener('pointerdown',e=>e.stopPropagation());root.addEventListener('pointerup',e=>e.stopPropagation());root.addEventListener('keydown',e=>e.stopPropagation());root.addEventListener('click',e=>e.stopPropagation());
 host?.append(root);let selected='',signature='',lastZone='none',customSignature='';
 const choice=()=>({design:q('design').value,finish:q('finish').value,accent:q('accent').value});
 const preview=()=>{const k=q('item').value,colors=appearanceColors(k,choice()),out=q('preview');if(!colors)return;out.textContent=appearanceLabel(k,choice())+'（外観のみ）';const rgb=c=>'rgb('+c.map(v=>Math.round(v*255)).join(',')+')';out.style.cssText='display:block;margin:4px 0;padding:6px;border-radius:5px;background:'+rgb(colors.body)+';border-left:6px solid '+rgb(colors.accent)+';color:'+(choice().finish==='ceramic'||choice().finish==='desert'?'#192632':'#fff');};
 const setChoice=style=>{options(q('design'),GEAR_DESIGNS[q('item').value].map(d=>[d.id,d.name]));q('design').value=style.design;q('finish').value=style.finish;q('accent').value=style.accent;preview();};
 const syncCustom=(force=false)=>{const {appearances,members}=getState(),owner=q('owner').value,key=q('item').value,style=gearAppearance(key,appearances?.[owner]?.[key]);if(!style)return;const next=JSON.stringify([owner,key,style]);if(force||customSignature!==next){customSignature=next;setChoice(style);}const locked=owner!=='player'&&!!members?.[owner]?.equipped;q('apply').disabled=locked;q('reset').disabled=locked;q('custom-status').textContent=locked?'装備を返却してから変更できます':'外観のみ変更・性能は変わりません';};
 q('owner').onchange=()=>{const s=getState(),k=q('owner').value==='player'?s.player?.equipped:s.members?.[q('owner').value]?.preferred;if(k)q('item').value=k;syncCustom(true);};q('item').onchange=()=>syncCustom(true);
 for(const el of [q('design'),q('finish'),q('accent')])el.onchange=preview;
 q('custom').ontoggle=()=>{if(q('custom').open){const s=getState();if(q('owner').value==='player'&&s.player?.equipped)q('item').value=s.player.equipped;syncCustom(true);}};
 q('apply').onclick=()=>{result(onCustomize?.(q('owner').value,q('item').value,choice()));syncCustom(true);};
 q('reset').onclick=()=>{const key=q('item').value;result(onCustomize?.(q('owner').value,key,gearAppearance(key)));syncCustom(true);};
 const result=r=>{if(!r)return;q('message').textContent=r.message||'';if(r.ok&&r.message)notify?.(r.message);};
 for(const row of rows)row.button.onclick=()=>result(onEquip(row.key));q('return').onclick=()=>result(onReturn());
 q('ready').onclick=()=>{const s=getState();onReady(!s.player?.ready);};
 q('reload').onclick=()=>result(onReload());q('fire').onclick=()=>result(onFire(selected));
 target.onchange=()=>{selected=target.value;onTarget(selected);};
 const equipDisplayed=key=>{
  const s=getState();if(s.zone!=='rack'||!Object.hasOwn(PORTABLE_GEAR,key))return false;
  if(s.player?.equipped===key){result({ok:true,message:appearanceLabel(key,s.appearances?.player?.[key])+' は携行中です'});return true;}
  result(onEquip(key));return true;
 };
 return {equipDisplayed,update(){
  const {zone,player,stock,appearances,targets=[],canAct}=getState(),gear=PORTABLE_GEAR[player?.equipped];
  root.hidden=zone!=='rack'&&!gear;
  q('rack').hidden=zone!=='rack';q('carry').hidden=!gear;q('combat').hidden=zone!=='combat';
  if(lastZone!==zone){q('message').textContent='';q('rack').open=false;if(zone!=='combat'){selected='';onTarget('');}lastZone=zone;}
  if(root.hidden)return;
  if(zone==='rack'){
   if(q('custom').open)syncCustom();
   for(const {key,g,button} of rows){
    const count=stock?.[key]??0,held=player?.equipped===key;
    const label=appearanceLabel(key,appearances?.player?.[key])+' ｜ '+g.name+' ｜ 在庫 '+count+(held?' ・携行中／補給':' ・携行');
    if(button.textContent!==label)button.textContent=label;button.disabled=!held&&count<=0;
   }
   q('return').disabled=!gear;
  }
  q('ammo').textContent=gear?appearanceLabel(player.equipped,appearances?.player?.[player.equipped])+'　'+player.ammo+' / '+gear.charges+'　予備 '+player.reserve:'';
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
