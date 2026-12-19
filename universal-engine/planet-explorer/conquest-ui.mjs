import {HOLD_SOL,CAPTURE_RADIUS,TAX_RADIUS} from "./conquest-system.mjs?v=20261219-conquest";
// A compact on-planet display; navigation uses the existing settlement travel.
export function installConquestUI({getGuild,getContext,getLedger,visit,notify}){
 const host=document.querySelector(".canvas-wrap")||document.body;
 const root=document.createElement("section");root.id="conquest-hud";root.hidden=true;
 root.innerHTML='<button type="button" data-toggle>⚑ コンクエスト</button><div data-live hidden></div><div data-list hidden></div>';
 const style=document.createElement("style");style.textContent=`
 #conquest-hud{position:absolute;left:10px;top:86px;z-index:39;max-width:min(410px,calc(100% - 20px));color:#e8f5fa;font:13px system-ui;pointer-events:none}
 #conquest-hud[hidden],#conquest-hud [hidden]{display:none!important}
 #conquest-hud button,#conquest-hud [data-list],#conquest-hud [data-live]{pointer-events:auto;background:#0c2635ec;border:1px solid #487489;border-radius:7px;color:#e8f5fa}
 #conquest-hud button{padding:5px 9px;font:inherit;cursor:pointer}
 #conquest-hud [data-live],#conquest-hud [data-list]{padding:9px;margin-top:5px;max-height:43vh;overflow:auto}
 #conquest-hud [data-list] p,#conquest-hud [data-live] p{margin:4px 0}
 #conquest-hud .conquest-point{display:flex;gap:6px;align-items:center;justify-content:space-between;padding:5px 0;border-top:1px solid #3b5361}
 #conquest-hud progress{width:100%;accent-color:#4cdd9a}
 `;document.head.append(style);host.append(root);
 const toggle=root.querySelector("[data-toggle]"),live=root.querySelector("[data-live]"),list=root.querySelector("[data-list]");
 let expanded=false,last="",lastList="";
 toggle.onclick=()=>{expanded=!expanded;list.hidden=!expanded;lastList="";update();};
 const line=(h,t)=>{const p=document.createElement("p");p.textContent=t;h.append(p);return p;};
 function update(){
  const g=getGuild(),ctx=getContext();root.hidden=!ctx?.ground;if(root.hidden){list.hidden=true;expanded=false;return;}
  const a=g.conquest.active,m=g.data.membership,near=ctx.nearest;
  const key=[g.current?.id,m?.kills,m?.conquests,Math.floor(a?.held*100),a?.wave,a?.units.filter(u=>u.hp>0).length,near?.id,Math.floor(near?.distance),near?.owner,g.wage,getLedger()?.market?.balance].join("|");
  if(key!==last){last=key;live.replaceChildren();live.hidden=!a&&!m;
   if(m)line(live,g.displayName(g.current.name)+"｜貢献度 "+g.rate+"%｜給与 "+g.wage.toLocaleString()+" UC/SOL");
   if(a){line(live,"拠点防衛："+(ctx.points.find(p=>p.id===a.site)?.name||a.site));line(live,a.held.toFixed(2)+" / "+HOLD_SOL+" SOL｜奪還部隊 "+(a.wave+1)+"/5波｜残存 "+a.units.filter(u=>u.hp>0).length);
    const progress=document.createElement("progress");progress.max=HOLD_SOL;progress.value=a.held;live.append(progress);line(live,"攻略圏（半径"+CAPTURE_RADIUS+"m）を離れず奪還部隊を撃退");
   }else if(near){const owner=g.conquest.faction(near.owner);line(live,near.name+"： "+(owner?.name||"無所属")+" / "+Math.round(near.distance)+"m");}
  }
  list.hidden=!expanded;
  if(!expanded)return;
  const listKey=[ctx.body,g.current?.id,a?.id,...ctx.points.map(p=>p.id+":"+p.owner+":"+Math.round(p.distance/25))].join("|");
  if(listKey===lastList)return;lastList=listKey;list.replaceChildren();
  line(list,"惑星内コンクエストポイント（攻略圏 "+CAPTURE_RADIUS+"m・課税圏 "+TAX_RADIUS+"m）");
  for(const p of ctx.points){const row=document.createElement("div");row.className="conquest-point";const label=document.createElement("span"),owner=g.conquest.faction(p.owner),policy=g.conquest.policy(p.owner);
   label.textContent=p.name+" ｜ "+(owner?.mark||"")+" "+(owner?.name||"未設定")+" ｜ "+(p.distance<1000?Math.round(p.distance)+"m":(p.distance/1000).toFixed(1)+"km")+" ｜ 採掘"+policy.mining+"%／売買"+policy.trade+"%";
   const b=document.createElement("button");b.type="button";b.textContent="移動";b.disabled=!!a;b.onclick=()=>{const r=visit(p);if(r?.message)notify(r.message);};row.append(label,b);list.append(row);
  }
  if(!m)line(list,"勢力加盟・新勢力創設は空母の任務受付で行います。");
 }
 return {update};
}
