// Educational escapement kinematics: alternating lock/release, no contact-force solver.
const check=(x,m)=>{if(!x)throw Error(m);};
export function escapementState(time,{teeth=20,beats=2,swing=12}={}){
 check(Number.isFinite(time)&&time>=0&&Number.isInteger(teeth)&&teeth>=8&&teeth<=40&&Number.isFinite(beats)&&beats>=.25&&beats<=8&&Number.isFinite(swing)&&swing>=4&&swing<=25,"脱進機の設定範囲外");
 const beat=time*beats,k=Math.floor(beat),f=beat-k,sign=k%2?-1:1;
 // The wheel remains locked for 70% of a half swing, then advances half a tooth.
 const release=Math.max(0,Math.min(1,(f-.70)/.30)),step=180/teeth;
 return {wheelAngle:(k+release)*step,anchorAngle:sign*swing*Math.cos(Math.PI*f),ticks:k,phase:f<.70?(k%2?"出口爪ロック":"入口爪ロック"):"解放・送り",locked:f<.70,rate:beats*60/(2*teeth)};
}
export function installEscapementPreview(root,{getTeeth,canUse}){
 root.innerHTML='<summary>脱進機 動作プレビュー（概念モデル）</summary><canvas width="280" height="200" style="width:100%;height:auto;background:#102432" aria-label="脱進車とアンクルの動作"></canvas><p><label>振動（拍/秒） <input data-beats type="number" min=".25" max="8" step=".25" value="2" style="width:55px"></label> <button type="button" data-play>▶</button> <button type="button" data-reset>リセット</button></p><output></output><small>交互ロック・解放の運動学モデル。爪形状の実接触、衝突、トルク、時計精度は保証しません。</small>';
 const c=root.querySelector("canvas"),ctx=c.getContext("2d"),status=root.querySelector("output"),play=root.querySelector("[data-play]");let t=0,playing=false,last=0,frame=0;
 const paint=()=>{if(!ctx)return;try{const n=Number(getTeeth()),q=escapementState(t,{teeth:n,beats:Number(root.querySelector("[data-beats]").value)}),rad=Math.PI/180;
 ctx.clearRect(0,0,280,200);ctx.save();ctx.translate(140,123);ctx.rotate(q.wheelAngle*rad);ctx.beginPath();for(let i=0;i<n;i++)for(const [frac,r] of [[0,50],[.62,70],[.75,63],[.93,50]]){const a=(i+frac)*2*Math.PI/n,x=r*Math.cos(a),y=r*Math.sin(a);if(i===0&&frac===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fillStyle="#476779";ctx.fill();ctx.strokeStyle="#c3e3ee";ctx.stroke();ctx.beginPath();ctx.arc(0,0,7,0,2*Math.PI);ctx.stroke();ctx.restore();
 ctx.save();ctx.translate(140,33);ctx.rotate(q.anchorAngle*rad);ctx.lineWidth=7;ctx.strokeStyle=q.locked?"#ffd17d":"#82e7bc";ctx.beginPath();ctx.moveTo(-43,46);ctx.lineTo(-25,17);ctx.lineTo(0,0);ctx.lineTo(25,17);ctx.lineTo(43,46);ctx.stroke();ctx.beginPath();ctx.arc(0,0,5,0,2*Math.PI);ctx.stroke();ctx.restore();status.textContent=q.phase+" / "+q.ticks+"拍 / 脱進車 "+q.rate.toFixed(2)+" rpm（平均）";
 }catch(e){status.textContent=e.message;}};
 function stop(){playing=false;cancelAnimationFrame(frame);play.textContent="▶";}
 function tick(now){if(!playing||!root.open||!canUse()||!root.getClientRects().length){stop();return;}t+=Math.min(.1,Math.max(0,(now-last)/1000));last=now;paint();frame=requestAnimationFrame(tick);}
 root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();if(!canUse())return;if(b===play){if(playing)stop();else{playing=true;last=performance.now();play.textContent="Ⅱ";frame=requestAnimationFrame(tick);}}else if(b.hasAttribute("data-reset")){stop();t=0;paint();}});
 root.addEventListener("toggle",()=>{if(!root.open)stop();else paint();});
 root.addEventListener("input",()=>paint());return {paint,stop};
}
